# SendLess

**Does an abandoned-cart discount earn money, or just give it away?** SendLess is a small storefront that answers this with a Flagsmith Experimentation A/B test. Every abandoned cart gets one of three treatments: no message, a reminder, or a reminder with a discount. The verdict is based on what actually matters: **revenue per abandoned cart, after the discount**.

Most stores send the discount by default. Without a group that gets *no* message, nobody can tell how many of those shoppers would have come back anyway. SendLess includes that group (a holdout).

Built for **Toggle Wars: the Flagsmith Experimentation Hackathon** (Track 1, "Test Something Real").

---

## The experiment

| | |
|---|---|
| **Hypothesis** | Both nudges bring back more abandoned carts than sending nothing. A plain reminder earns at least as much revenue per abandoned cart as a discount, because much of the discount goes to shoppers who would have bought anyway. |
| **Flag** | `cart_nudge`, a multivariate flag. Its value `reminder` is the control. Its variants are `holdout` (no message) and `discount`. |
| **Unit** | One shopper whose cart sat idle for `SENDLESS_ABANDON_AFTER_S`. That shopper is the Flagsmith identity. A cart that is bought straight away never enters the experiment. |
| **Split** | Flagsmith decides: 34% reminder, 33% holdout, 33% discount. |
| **Traffic** | Real visitors to the deployed store, plus simulated shoppers who use the **same app over HTTP** (see [Simulated traffic](#simulated-traffic)). Each shopper carries a `source` trait (`real` or `sim:…`). |

### Metrics (Flagsmith events, sent by the app's own code)

| Event | Fires when | Aggregation | Role | Expected direction |
|---|---|---|---|---|
| `returned_to_cart` | an abandoned shopper opens their cart again, by any route | Occurrence | early signal (fires within minutes) | increase |
| `order_placed` | that cart becomes an order | Occurrence | conversion | increase |
| `revenue` | same moment; value = rupees paid after any discount | **Sum** | **decision metric** | increase |
| `opted_out` | the shopper taps "Stop these messages" | Occurrence | **guardrail** | `not_increase` |

`returned_to_cart` counts organic returns too. That makes the holdout arm comparable: it measures how many shoppers come back with no help at all.

### Decision rule (fixed before the first run)

1. Every arm needs at least 50 abandoned carts. This matches Flagsmith's own "collecting data" threshold.
2. A challenger (holdout or discount) is **held back** if there is a 90% or greater chance that it makes more shoppers opt out than the reminder does.
3. Among the challengers left, the one most likely to earn more revenue per abandoned cart **replaces the reminder** if that chance is 95% or greater. Otherwise, keep the reminder.

Read the verdict **once**, after the planned traffic. Checking it again and again until it says "switch" would inflate false wins.

If the holdout wins, the honest answer is "send less", which is where the name comes from.

---

## How Flagsmith is used

| Feature | What it does here |
|---|---|
| **Multivariate experiment flag** | `cart_nudge` decides the arm for each abandoned cart. `get_experiment_flag` also records the `$flag_exposure` event ([flags.py](src/sendless/flags.py)). |
| **Identities and traits** | Each shopper is an identity with the traits `whatsapp_opt_in`, `cart_value` and `source`, set when the cart is abandoned. |
| **Segment override** | `nudge_channel` is `whatsapp` by default. The segment `no_whatsapp_consent` (`whatsapp_opt_in = false`) overrides it to `email`, so a shopper who didn't consent to WhatsApp never gets a WhatsApp message. |
| **Remote config** | `discount_percent` sets the offer in the discount arm. You can change it without a redeploy. |
| **Kill switch** | `nudges_enabled`. Turn it off and no shopper gets a message, and no new carts enter the experiment. |
| **Experimentation** | Four metrics (Occurrence and Sum), including one guardrail. Bayesian lift, credible intervals and chance to be best are shown in the dashboard. |
| **Events** | `track_event` uses the shopper's identity and is sent immediately (`max_buffer_items=1`). |
| **Flagsmith CLI** | `sendless setup` creates the flags, metrics and experiment with **your own `flagsmith login`**. SendLess never handles an admin key. |
| **Rollout** | The winner is rolled out on the same flag. From then on, the flag still decides every abandoned cart. |

---

## Run it in GitHub Codespaces (recommended)

The repo includes a dev container and a task for every step, so nothing needs installing on your machine.

1. **Add the key as a secret first.** Go to GitHub → **Settings → Codespaces → Secrets → New secret**, name it `FLAGSMITH_ENVIRONMENT_KEY`, and give this repo access. Every terminal in the Codespace then has it, so you need no `.env`.
2. **Open the Codespace.** On the repo, click **Code → Codespaces → Create codespace on main**. The dependencies install on their own.
3. **Run the tasks.** Press `Ctrl/Cmd+Shift+P`, choose **Tasks: Run Task**, and run each of these in order. Each one opens its own named terminal tab.

| Task | What it does | Run it |
|---|---|---|
| `1. Flagsmith CLI: install` | installs the `flagsmith` command | once |
| `2. Flagsmith: login and pick project` | your own login, then pick the project and environment | once |
| `3. Flagsmith: create and start the experiment` | flags, metrics and experiment | once |
| `4. Start both stores` | real-visitor store on **8000** (abandons after 120 s) and simulation store on **8001** (after 2 s), side by side | keep running |
| `5. Simulate shoppers` | sends shoppers through the 8001 store; asks how many and for a seed | repeat with a new seed |
| `6. Verdict: simulated traffic` / `6. Verdict: real visitors` | local read-out from `sim.db` or `real.db` | whenever |
| `7. Sensitivity sweep (offline)` | the sweep table; nothing is sent to Flagsmith | once, for the README and video |

Both stores send events to the same Flagsmith experiment, and the `source` trait keeps the two kinds of traffic apart.

**To share the store with real visitors:**
1. In the **Ports** tab, right-click port 8000 and set **Port visibility → Public**.
2. Share the `…-8000.app.github.dev` address.

A Codespace stops after a period of inactivity: 30 minutes by default, and you can raise it to 240 under GitHub **Settings → Codespaces → Default idle timeout**. If you need the link to stay up all day, deploy the `Dockerfile` instead (step 5 below).

**To pin a terminal:** right-click its tab, choose **Move Terminal into Editor Area**, then right-click the editor tab and choose **Pin**. The two stores are good ones to pin.

## Build guide

Outside Codespaces, follow these steps in this order. **Step 1 comes first because Flagsmith can take hours to process the first events.**

### 0. Install (2 minutes)

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
pytest                 # 77 tests, no network or keys needed
```

### 1. Flagsmith project and warehouse (10 minutes, then the clock runs)

1. In [Flagsmith](https://app.flagsmith.com), create a project, for example `sendless`. Use its **Development** environment.
2. Connect the warehouse that Experimentation needs (Flagsmith's managed warehouse is the quickest option).
3. Copy the environment's **client-side SDK key** into `.env` as `FLAGSMITH_ENVIRONMENT_KEY`.

### 2. Flags, metrics and experiment (5 minutes)

```bash
brew install Flagsmith/tap/flagsmith      # or: curl -fsSL https://get.flagsmith.com | sh
flagsmith login && flagsmith init         # pick the sendless project and environment
sendless setup --start
```

This creates `cart_nudge` (control `reminder`, variants `holdout` and `discount`), `nudge_channel`, `discount_percent` (10), `nudges_enabled`, the four metrics and the experiment, then starts it. The IDs are saved in `flagsmith-state.json`, so running it again creates nothing new.

### 3. Segment override (2 minutes, in the dashboard)

1. **Segments → Create segment** `no_whatsapp_consent`, with the rule: trait `whatsapp_opt_in` *Exactly matches* `false`.
2. **Features → `nudge_channel` → Segment overrides**: add `no_whatsapp_consent`, enable it, and set the value to `email`.

### 4. Try it yourself (5 minutes)

```bash
SENDLESS_ABANDON_AFTER_S=20 sendless serve
```

1. Open <http://127.0.0.1:8000> and add something to the cart.
2. Wait 20 seconds, then open **Messages**. You'll see a reminder, a discount, or nothing, depending on your arm.
3. Tap the link and place the order.
4. In Flagsmith, the identity appears with its traits, and the events arrive.

### 5. Deploy publicly and share (20 minutes)

The `Dockerfile` runs on any container host (Render, Railway, Fly.io). Set these environment variables on the host:

- `FLAGSMITH_ENVIRONMENT_KEY`
- `SENDLESS_ABANDON_AFTER_S=120`

To keep the database across restarts, mount a disk at `/data`. Then share the link so real visitors join the experiment. Their identities carry `source=real`.

### 6. Simulated traffic (about 15 minutes per 600 shoppers)

Run a second copy of the app locally with a short abandonment window. It uses the **same Flagsmith environment and experiment**:

```bash
SENDLESS_ABANDON_AFTER_S=2 SENDLESS_DB=sim.db sendless serve --port 8001
sendless simulate --url http://127.0.0.1:8001 --abandon-after 2 --shoppers 600
```

Wait for the run to finish, then you can repeat it. Use a new `--seed` for fresh shoppers.

### 7. Read the results

- **Flagsmith dashboard → Experiments.** Look at lift, credible intervals, chance to be best, and the opt-out guardrail.
- **Local cross-check** from the app's own database:

  ```bash
  SENDLESS_DB=sim.db sendless verdict --source sim
  sendless verdict --source real            # on the deployed database
  ```

- **Sensitivity sweep.** This runs offline: nothing is sent to Flagsmith. It reruns the whole experiment through the real app for each assumed share of price-sensitive shoppers:

  ```bash
  sendless sweep
  ```

### 8. Ship the winner

1. In the dashboard, click **End experiment** and roll out the winning value on `cart_nudge`.
2. New abandoned carts now get the winner, with no redeploy.
3. To show the kill switch, turn `nudges_enabled` off. The next abandoned cart gets no message.

---

## Simulated traffic

Track 1 allows simulated traffic. The obvious criticism is that a simulator just returns the result its author typed in. Here is how SendLess addresses that:

1. **The app is real. Only the shoppers are simulated.**
   - Simulated shoppers click the same pages over HTTP ([sim/driver.py](src/sendless/sim/driver.py)).
   - Every event is sent by the storefront's own code ([web.py](src/sendless/web.py)), exactly as for a real visitor.
   - The simulator never sees the arm. It only sees what a person would: whether a message arrived, its channel, and whether it offers a discount.
2. **Every assumption is in one file, committed before the first run.**
   - [population.toml](src/sendless/sim/population.toml) holds them all: consent rate, organic return rate, read rates by channel, click rates, opt-out rate, buy rates.
   - They are labelled as assumptions, not measurements.
   - They describe *behaviour* (for example, "a price-sensitive shopper who gets an offer clicks more often"). None of them mentions an arm or a result.
3. **The winner comes out of the mechanisms.**
   - The discount only changes the behaviour of price-sensitive shoppers.
   - Everyone else who returns through a discount link pays less for an order they'd have placed anyway.
   - So which arm wins depends on how many shoppers are price-sensitive, and `sendless sweep` shows where the decision flips.
4. **Real visitors use the same experiment**, tagged `source=real`, so the two kinds of traffic can be compared.

### Sweep results (offline, local flags, 600 shoppers per row)

Output of `sendless sweep`, as printed (run on 29 Nov 2026):

```
 price-sensitive   ₹/cart holdout  reminder  discount  decision
             10%              135       330       290  KEEP reminder
             20%               42       407       328  KEEP reminder
             30%              173       246       405  KEEP reminder
             40%              130       306       402  KEEP reminder
             50%              100       264       451  SWITCH discount
             60%               92       228       506  SWITCH discount
```

How to read it:
- Each row is about 150 abandoned carts per arm, so neighbouring rows are noisy. Look at the trend, not single cells.
- Both nudges earn more than sending nothing.
- The discount only clears the 95% bar once about half the shoppers are price-sensitive. Below that, the reminder is kept.

So the real question for a store is how many of its shoppers are price-sensitive, and that is exactly what the live experiment measures.

---

## Results

> Fill this in from your own experiment. **Don't** copy numbers from anywhere else.

| Arm | Abandoned carts | Came back | Ordered | ₹ per cart | Opted out |
|---|---|---|---|---|---|
| holdout | | | | | |
| reminder | | | | | |
| discount | | | | | |

Flagsmith verdict: *(a screenshot of the experiment page)*

---

## How it works

```
shopper ─► storefront (FastAPI) ─► cart idle for N s ─► worker
                                                          │  get_identity_flags(traits)  → nudges_enabled, nudge_channel, discount_percent
                                                          │  get_experiment_flag         → holdout | reminder | discount   ($flag_exposure)
                                                          ▼
                                     message in the shopper's inbox (stands in for WhatsApp / email)
shopper taps link / comes back / buys / opts out ─► returned_to_cart · order_placed · revenue · opted_out ─► Flagsmith
```

| File | Job |
|---|---|
| [experiment.py](src/sendless/experiment.py) | flag names, arms, events, metrics and hypothesis, defined once |
| [web.py](src/sendless/web.py) | storefront pages; sends every experiment event |
| [nudges.py](src/sendless/nudges.py) | background worker: finds idle carts, asks Flagsmith, delivers the message |
| [flags.py](src/sendless/flags.py) | Flagsmith calls, and `LocalFlags` for dry runs |
| [store.py](src/sendless/store.py) | SQLite: shoppers, carts, one experiment row per abandoned cart |
| [sim/](src/sendless/sim) | pre-registered population, shopper behaviour, HTTP driver, sweep |
| [verdict.py](src/sendless/verdict.py) | local Bayesian read-out and the decision rule |
| [setup_flagsmith.py](src/sendless/setup_flagsmith.py) | flags, metrics and experiment through the Flagsmith CLI |

To do a dry run with no Flagsmith account, set `SENDLESS_FLAGS=local`. Arms are then assigned by hash and nothing is sent.

---

## From demo to a real store

The experiment, flags and events stay the same. Only the ends change:

- **Abandonment.** Replace the idle-cart worker with your platform's abandoned-checkout webhook, such as Shopify or WooCommerce.
- **Delivery.** Replace the inbox page with the WhatsApp Business Platform or an email provider. Put a signed token in the message link instead of relying on the cookie.
- **Scale.** Turn on Flagsmith local evaluation with a server-side key, so a decision doesn't need a network call.

## Honest limits

- **The simulated population is made of assumptions.** It shows the experiment working end to end and shows *how* the answer depends on price sensitivity. It does not measure your customers. The real-visitor traffic is the part that does.
- **Real and simulated traffic use different abandonment windows** (120 s and 2 s). They are kept apart by the `source` trait. Read them separately with `sendless verdict --source`.
- **There's no message cost in the revenue metric.** Each reminder or discount message would cost the store a little. Subtract your provider's rate per message to compare against the holdout.
- **Each shopper enters the experiment once**, on their first abandoned cart. A shopper who buys in the split second while Flagsmith is deciding is not counted locally. Flagsmith still holds their exposure.
- **The `X-Traffic-Source` header is trusted.** The simulator uses it to label its shoppers. A visitor who sets it by hand only mislabels their own traffic.
- **Opening a link is a GET request.** A link previewer that fetches it would count as a return. A real WhatsApp or email integration should use a signed, single-use token.
- **Several comparisons.** Two challengers are compared against the control at 95% with no correction for multiple comparisons. Treat a borderline result as "collect more data".

```bash
pytest --cov      # 77 tests, about 94% line coverage
```
