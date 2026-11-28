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
| **Setup** | Everything is created in the Flagsmith dashboard (see the [setup guide](#setup-guide-runs-on-localhost)). Alternatively, `sendless setup` creates the flags, metrics and experiment through the Flagsmith CLI with **your own `flagsmith login`**. |
| **Rollout** | The winner is rolled out on the same flag. From then on, the flag still decides every abandoned cart. |

---

## Setup guide (runs on localhost)

Part A happens in the Flagsmith dashboard and Part B on your machine. **Do Part A first, because Flagsmith can take a few hours to process the very first event.**

### Part A: Flagsmith dashboard (about 40 minutes)

**A1. Project and warehouse**
1. At [app.flagsmith.com](https://app.flagsmith.com), create a project called `sendless`. Do everything below in its **Development** environment.
2. Go to **Environment Settings → Warehouse**, select **Flagsmith**, click **Enable** and confirm. Then click **Send your first event**.
   - The status moves from *Pending Connection* to *Connected*. This can take a few hours, but you can carry on meanwhile.
   - You can't create an experiment until the warehouse is enabled.
3. Open **SDK Keys** and copy the **client-side environment key**. You'll need it in step B2.

**A2. Flags.** Go to **Features → Create Feature**. Names and values must match exactly, including case.

| Flag | Type | Enabled | Value |
|---|---|---|---|
| `nudges_enabled` | standard | on | leave empty (this is the kill switch) |
| `nudge_channel` | standard | on | `whatsapp` |
| `discount_percent` | standard | on | `10` |
| `cart_nudge` | multivariate | on | `reminder` (the control) |

On `cart_nudge`, add two variations:
- value `holdout`, **key** `holdout`
- value `discount`, **key** `discount`

Leave both at 0% weight, because the experiment sets the split. A variation without a key records no exposures.

**A3. Segment for WhatsApp consent**
1. Go to **Segments → Create Segment** and name it `no_whatsapp_consent`. Add one rule: trait `whatsapp_opt_in`, *Exactly Matches (=)*, value `false`.
2. Go to **Features → `nudge_channel` → Segment Overrides**. Add `no_whatsapp_consent`, enable it, and set the value to `email`.

**A4. Metrics.** Go to **Metrics → Create Metric** and create these four. Event names are case-sensitive, and an event that matches no metric is silently ignored.

| Name | Event | Measure | Direction |
|---|---|---|---|
| Revenue per abandoned cart | `revenue` | Sum | higher is better |
| Came back to cart | `returned_to_cart` | Occurrence | higher is better |
| Orders from abandoned carts | `order_placed` | Occurrence | higher is better |
| Opted out of messages | `opted_out` | Occurrence | lower is better |

**A5. Experiment.** Go to **Experiments → Create Experiment**.
1. **Setup:** give it a name, paste the hypothesis from [The experiment](#the-experiment), and pick the flag `cart_nudge`.
2. **Rollout:** set it to 100%, then click **Split evenly**. That gives `holdout` 33%, `discount` 33% and `reminder` 34%.
3. **Measurement:** make **Revenue per abandoned cart** the primary metric, expected direction *increase*. If the wizard lets you add more metrics, add the other three; *Opted out* takes *should not increase*.
4. **Review & Launch:** click **Create Experiment**, which starts it right away.

> **Optional shortcut instead of A2, A4 and A5:** with the [Flagsmith CLI](https://docs.flagsmith.com/integrating-with-flagsmith/CLI) logged in (`flagsmith login && flagsmith init`), run `sendless setup --start`. It doesn't create the segment, so A3 is still a dashboard step. Use either the dashboard or the CLI, not both, or the metrics end up duplicated.

### Part B: Run it on localhost (about 15 minutes)

**B1. Install.** You need Python 3.11 or newer and git.

```bash
git clone https://github.com/anupama003/sendless.git
cd sendless
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
pytest                       # 77 tests, no network or keys needed
```

**B2. Configure.**

```bash
cp .env.example .env
```

Open `.env` and set `FLAGSMITH_ENVIRONMENT_KEY` to the key from A1. `.env` is git-ignored.

To try the store with no Flagsmith account, set `SENDLESS_FLAGS=local`. Arms are then assigned locally and nothing is sent.

**B3. Open one terminal per job.** You need three, and there are two ways to get them.

*Option 1: VS Code tasks.* Open the folder in VS Code, press `Cmd/Ctrl+Shift+P`, choose **Tasks: Run Task**, and pick a task. Each opens its own named terminal tab, and the tasks find `.venv` on their own.

| Task | What it does |
|---|---|
| `1. Start both stores` | real-visitor store at <http://127.0.0.1:8000> (a cart counts as abandoned after 120 s), and the simulation store at <http://127.0.0.1:8001> (after 2 s), side by side. Leave them running. |
| `2. Simulate shoppers` | sends simulated shoppers through the 8001 store. It asks how many and for a seed; use a new seed for fresh shoppers. |
| `3. Verdict: simulated traffic` / `3. Verdict: real visitors` | the local read-out from `sim.db` or `real.db` |
| `4. Sensitivity sweep (offline)` | reruns the experiment for different shares of price-sensitive shoppers; nothing is sent to Flagsmith |

To pin a terminal, right-click its tab and choose **Move Terminal into Editor Area**. Then right-click the editor tab and choose **Pin**.

*Option 2: terminal tabs.* Open three tabs (`Cmd+T` in Terminal or iTerm). In each one, run `cd sendless && source .venv/bin/activate` first, then:

```bash
# Tab 1: the store for real visitors
SENDLESS_ABANDON_AFTER_S=120 SENDLESS_DB=real.db sendless serve --port 8000
```

```bash
# Tab 2: the store for simulated shoppers
SENDLESS_ABANDON_AFTER_S=2 SENDLESS_DB=sim.db sendless serve --port 8001
```

```bash
# Tab 3: send shoppers, then read the results
sendless simulate --url http://127.0.0.1:8001 --abandon-after 2 --shoppers 600 --seed 1
sendless verdict --db sim.db --source sim
```

**B4. Check it works (about 5 minutes)**
1. **Try it yourself.** Open <http://127.0.0.1:8000> and add something to the cart. After 2 minutes, open **Messages**: you'll see a reminder, a discount, or nothing.
2. **Send a test batch.** Simulate 30 shoppers. The output should show no `error` lines.
3. **Check Flagsmith.** Under **Identities**, `s-…` shoppers appear with the traits `whatsapp_opt_in`, `cart_value` and `source`.
4. **Check the segment.** Open a shopper whose `whatsapp_opt_in` is `false`: `nudge_channel` should show `email`. If it shows `whatsapp`, change the segment rule's value to `False` and check again.
5. **Check the kill switch (optional).** Turn off `nudges_enabled` and simulate 5 shoppers. They finish as "not in experiment". Then turn it back on.

**B5. Run the experiment.** Simulate 600 shoppers, then repeat with new seeds if you want more data. Both stores send events to the same Flagsmith experiment, and the `source` trait (`real` or `sim:main`) keeps the two kinds of traffic apart.

**B6. Let real people in.** Nobody else can reach `localhost`. Pick one way to share the store:
- **A quick tunnel from your laptop** (stays up while your laptop is on):
  ```bash
  brew install cloudflared
  cloudflared tunnel --url http://127.0.0.1:8000
  ```
  Share the `https://…trycloudflare.com` address it prints.
- **A GitHub Codespace** on this repo, using the same steps. In the **Ports** tab, set port 8000 to **Public**. It stops after 30 idle minutes by default.
- **A container host:** deploy the `Dockerfile` (Render, Railway, Fly.io) with `FLAGSMITH_ENVIRONMENT_KEY` and `SENDLESS_ABANDON_AFTER_S=120`. Mount a disk at `/data` to keep the database.

**B7. Read the results**
- **In Flagsmith:** open **Experiments**, then the experiment, and click **Refresh results** (at most every 5 minutes). Each arm shows *Collecting data* until it has 50 identities. After that it shows lift, the 95% credible interval, win probability and chance to be best.
- **Locally:** run the `3. Verdict` tasks. Read the verdict once, after the planned traffic.
- **The sensitivity sweep:** `sendless sweep`, about 3 minutes, offline.

**B8. Ship the winner.** On the experiment page, click **End Experiment** and choose the winning variation. It becomes `cart_nudge`'s value for every new abandoned cart, with no redeploy. An ended experiment can't be restarted, so do this last.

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
