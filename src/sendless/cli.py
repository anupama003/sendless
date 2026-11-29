"""`sendless serve | setup | simulate | crowd | dataset | economics | sweep | verdict`."""

from __future__ import annotations

import argparse
import logging
import os
import sys
from collections.abc import Sequence
from dataclasses import replace
from pathlib import Path

from sendless.config import DEFAULT_ABANDON_AFTER_S, ConfigError, Settings, load_dotenv
from sendless.sim.model import SWEEPABLE

DEFAULT_SHARES = "0.1,0.2,0.3,0.4,0.5,0.6"


def _serve(args: argparse.Namespace) -> int:
    import uvicorn

    Settings.from_env()  # fail fast on bad settings, before uvicorn starts
    uvicorn.run("sendless.web:app_from_env", factory=True, host=args.host, port=args.port)
    return 0


def _setup(args: argparse.Namespace) -> int:
    from sendless.setup_flagsmith import FlagsmithCLIError, setup

    settings = Settings.from_env()
    try:
        state = setup(settings.flagsmith_environment_key, args.start)
    except FlagsmithCLIError as exc:
        print(f"Flagsmith setup failed: {exc}", file=sys.stderr)
        return 1
    print(f"Experiment {state['experiment_id']} is {state['status']}. Metrics: {', '.join(state['metrics'])}.")
    print("Now add the segment override on nudge_channel in the dashboard (README, step 3).")
    return 0


def _simulate(args: argparse.Namespace) -> int:
    from sendless.sim.driver import simulate
    from sendless.sim.model import load_population

    summary = simulate(args.url, load_population(args.population), args.shoppers, args.source,
                       args.abandon_after, args.concurrency, args.seed)
    for outcome, count in summary.outcomes.most_common():
        print(f"{count:>6}  {outcome}")
    return 1 if summary.errors else 0


PUBLIC_URL_FILE = Path("public-url.txt")  # written by scripts/public-link.sh


def _crowd_url(url: str | None) -> str:
    if url:
        return url
    if PUBLIC_URL_FILE.exists() and PUBLIC_URL_FILE.read_text(encoding="utf-8").strip():
        return PUBLIC_URL_FILE.read_text(encoding="utf-8").strip()
    raise ValueError("no --url given and no public-url.txt; start scripts/public-link.sh or pass --url")


def _crowd(args: argparse.Namespace) -> int:
    from sendless.sim.crowd import load_crowd, run_crowd
    from sendless.sim.model import load_population

    url = _crowd_url(args.url)
    base = load_population(args.population)
    crowd = load_crowd(args.crowd, base)
    if args.rate is not None:
        if args.rate <= 0:
            raise ValueError("--rate must be above 0")
        crowd = replace(crowd, arrivals_per_minute=args.rate)
    minutes = args.shoppers / crowd.arrivals_per_minute * args.pace
    print(f"Sending {args.shoppers} crowd shoppers ({args.source}) to {url}, arriving over about {minutes:.0f} min.")
    summary = run_crowd(url, crowd, base, args.shoppers, args.abandon_after, args.concurrency, args.seed,
                        args.pace, args.source)
    for title, counts in (("Who came", summary.segments), ("On what", summary.devices),
                          ("What happened", summary.outcomes)):
        print(f"\n{title}:")
        for name, count in counts.most_common():
            print(f"{count:>6}  {name}")
    return 1 if summary.errors else 0


def _dataset(args: argparse.Namespace) -> int:
    from collections import Counter

    from sendless.sim.retail import calibration, generate, load_profile, write_csv, write_db

    weights = [float(w) for w in args.weights.split(",")]
    profile = load_profile(args.profile)
    data = generate(profile, args.sessions, args.seed, weights)
    write_db(data, args.db)
    if args.csv:
        write_csv(data, args.csv)
    print(f"{data.sessions:,} shopping sessions with a cart; {len(data.rows):,} abandoned "
          f"({len(data.rows) / data.sessions:.1%}) went into the experiment, labelled sim:retail, in {args.db}.")
    print("\nAgainst the published benchmarks in retail.toml:")
    print(f"{'':>20}{'target':>9}{'achieved':>10}")
    for c in calibration(profile, data):
        print(f"{c.name:>20}{c.target:>9.2%}{c.achieved:>10.2%}")
    for title, counts in (("Why the bag was left", Counter(r.reason for r in data.rows)),
                          ("Device", Counter(r.device for r in data.rows)),
                          ("Arm", Counter(r.exposure.arm for r in data.rows))):
        print(f"\n{title}:")
        for name, count in counts.most_common():
            print(f"{count:>9,}  {name}")
    return 0


def _economics(args: argparse.Namespace) -> int:
    from sendless.economics import analyse, render
    from sendless.store import Store

    if not args.db.exists():
        print(f"No database at {args.db}.", file=sys.stderr)
        return 1
    print(render(analyse(Store(args.db).all_exposures(), args.margin, args.source), args.monthly_carts, args.current))
    return 0


def _sweep(args: argparse.Namespace) -> int:
    from sendless.sim.driver import sweep
    from sendless.sim.model import load_population

    values = [float(s) for s in args.values.split(",")]
    print(f"{args.param:>22}  {'net ₹/cart: holdout':>20}{'reminder':>10}{'discount':>10}  decision")
    points = sweep(load_population(args.population), args.param, values, args.shoppers, args.concurrency,
                   seed=args.seed)
    for point in points:
        net = {s.arm: s.net_per_cart for s in point.verdict.arms}
        print(f"{point.value:>22.0%}  {net['holdout']:>20.0f}{net['reminder']:>10.0f}"
              f"{net['discount']:>10.0f}  {point.verdict.decision} {point.verdict.arm or ''}")
    return 0


def _verdict(args: argparse.Namespace) -> int:
    from sendless.store import Store
    from sendless.verdict import decide, render, select

    db = Path(args.db or os.environ.get("SENDLESS_DB", "sendless.db"))
    if not db.exists():
        print(f"No database at {db}. Run the app first.", file=sys.stderr)
        return 1
    print(render(decide(select(Store(db).all_exposures(), args.source))))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="sendless", description="Abandoned-cart nudges, A/B tested with Flagsmith.")
    commands = parser.add_subparsers(dest="command", required=True)

    serve = commands.add_parser("serve", help="run the storefront and the abandonment worker")
    serve.add_argument("--host", default="127.0.0.1")
    serve.add_argument("--port", type=int, default=8000)
    serve.set_defaults(run=_serve)

    setup = commands.add_parser("setup", help="create flags, metrics and the experiment with the Flagsmith CLI")
    setup.add_argument("--start", action="store_true", help="also start the experiment")
    setup.set_defaults(run=_setup)

    population = Path(__file__).parent / "sim" / "population.toml"
    simulate = commands.add_parser("simulate", help="send simulated shoppers through a running storefront")
    simulate.add_argument("--url", default="http://127.0.0.1:8000")
    simulate.add_argument("--shoppers", type=int, default=600)
    simulate.add_argument("--concurrency", type=int, default=16)
    simulate.add_argument("--source", default="sim:v2", help="traffic label stored on each shopper")
    simulate.add_argument("--seed", type=int, default=1)
    simulate.add_argument("--abandon-after", type=float,
                          default=float(os.environ.get("SENDLESS_ABANDON_AFTER_S", DEFAULT_ABANDON_AFTER_S)),
                          help="the app's SENDLESS_ABANDON_AFTER_S, so shoppers know how long to wait")
    simulate.add_argument("--population", type=Path, default=population)
    simulate.set_defaults(run=_simulate)

    crowd = commands.add_parser("crowd", help="send a varied, paced crowd of simulated shoppers to the public link")
    crowd.add_argument("--url", help="the shop's public link (default: public-url.txt)")
    crowd.add_argument("--shoppers", type=int, default=300)
    crowd.add_argument("--concurrency", type=int, default=100)
    crowd.add_argument("--seed", type=int, default=1)
    crowd.add_argument("--rate", type=float, help="arrivals per minute (default: crowd.toml)")
    crowd.add_argument("--pace", type=float, default=1.0, help="1 = people's speed, 0.5 = twice as fast, 0 = instant")
    crowd.add_argument("--source", default="sim:crowd", help="traffic label; must start with 'sim:'")
    crowd.add_argument("--abandon-after", type=float,
                       default=float(os.environ.get("SENDLESS_ABANDON_AFTER_S", DEFAULT_ABANDON_AFTER_S)),
                       help="the shop's SENDLESS_ABANDON_AFTER_S (60 for the real-visitor store)")
    crowd.add_argument("--crowd", type=Path, default=Path(__file__).parent / "sim" / "crowd.toml")
    crowd.add_argument("--population", type=Path, default=population)
    crowd.set_defaults(run=_crowd)

    dataset = commands.add_parser("dataset", help="generate a large retailer-scale pretend dataset (offline)")
    dataset.add_argument("--sessions", type=int, default=200_000, help="shopping sessions with a cart")
    dataset.add_argument("--db", type=Path, default=Path("retail.db"))
    dataset.add_argument("--csv", type=Path, help="also write one CSV line per abandoned cart")
    dataset.add_argument("--seed", type=int, default=1)
    dataset.add_argument("--weights", default="1,1,1", help="holdout,reminder,discount split, e.g. 10,45,45")
    dataset.add_argument("--profile", type=Path, default=Path(__file__).parent / "sim" / "retail.toml")
    dataset.set_defaults(run=_dataset)

    economics = commands.add_parser("economics", help="revenue, discount, messaging cost and profit at your scale")
    economics.add_argument("--db", type=Path, default=Path("retail.db"))
    economics.add_argument("--source", required=True, help="which traffic to read: sim:retail, real, sim:v2 ...")
    economics.add_argument("--margin", type=float, default=0.45, help="your gross margin, e.g. 0.45")
    economics.add_argument("--monthly-carts", type=int, default=100_000, help="your abandoned carts a month")
    economics.add_argument("--current", default="discount", help="what you send today: holdout, reminder or discount")
    economics.set_defaults(run=_economics)

    sweep = commands.add_parser("sweep", help="re-run the experiment offline for several price-sensitive shares")
    sweep.add_argument("--param", default="price_sensitive", choices=SWEEPABLE,
                       help="which population assumption to vary")
    sweep.add_argument("--values", default=DEFAULT_SHARES, help="comma-separated values between 0 and 1")
    sweep.add_argument("--shoppers", type=int, default=600)
    sweep.add_argument("--concurrency", type=int, default=32)
    sweep.add_argument("--seed", type=int, default=1)
    sweep.add_argument("--population", type=Path, default=population)
    sweep.set_defaults(run=_sweep)

    verdict = commands.add_parser("verdict", help="local Bayesian read-out from the app's database")
    verdict.add_argument("--db", help="database path (default: SENDLESS_DB)")
    verdict.add_argument("--source", required=True,
                         help="which traffic to read: real, sim, sim:main ... (never mix them silently)")
    verdict.set_defaults(run=_verdict)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(name)s: %(message)s")
    load_dotenv()
    args = build_parser().parse_args(argv)
    try:
        return int(args.run(args))
    except (ConfigError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
