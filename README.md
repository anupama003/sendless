# SendLess

**Does an abandoned-cart discount earn money, or just give it away?** SendLess answers that with a Flagsmith Experimentation A/B test. Every abandoned cart gets one of three treatments: no message, a reminder, or a reminder with a discount. The verdict uses the number a merchant actually banks: **net revenue per abandoned cart**, meaning what the shopper paid after any discount, minus what the WhatsApp message cost.

**Why this matters:** about 70% of online carts are abandoned ([Baymard, 70.22%](https://baymard.com/lists/cart-abandonment-rate)), so every store sends recovery messages. But the dashboards of email and WhatsApp tools report *attributed* revenue. That counts every order that follows a message, including the ones that would have happened anyway. The honest measure is a **holdout**: a random group that gets nothing. Klaviyo's built-in [global holdout groups](https://www.klaviyo.com/product/whats-new/global-holdout-groups) need 400,000+ profiles. Smaller stores [work around it by hand](https://community.klaviyo.com/marketing-30/how-to-use-global-holdout-testing-for-a-specific-flow-e-g-abandon-cart-17000). SendLess gives any store a holdout on its abandoned-cart flow, with Flagsmith deciding, measuring and rolling out the result.

**Three screens**, designed after [Dayclose](https://designprompts.dev/showcase/dayclose):
- **Typography:** Rethink Sans, Golos Text and DM Mono.
- **Surfaces:** hairline panels.
- **Motion:** quiet, with the `cubic-bezier(.22, 1, .36, 1)` easing.

| Screen | Path | What it shows |
|---|---|---|
| **Shop: Footnote, a shoe shop** (dark) | `/` | six pairs with real photos, add-to-bag with a live bag count and toast |
| **Inbox** (dark) | `/messages` | a WhatsApp-style chat with typing dots, the bag inside the message, quick replies and a back button; or an email |
| **Merchant console** (light) | `/console` | the decision, net revenue per arm, guardrail, the traffic a real test needs, what it's worth at your size, and the live Flagsmith settings |

Product photos are from [Unsplash](https://unsplash.com/license), chosen with no brand marks visible. Icons are drawn in the [Lucide](https://lucide.dev) style.

**Video:** the [5-minute deep-dive package](video/README.md) has the script, Remotion motion sequences in 16:9, 9:16 and 1:1, an export blueprint and thumbnails.

Built for **Toggle Wars: the Flagsmith Experimentation Hackathon** (Track 1, "Test Something Real").

**New here?** [SendLess, in plain words](docs/the-story.md) explains the problem, the test, a shopper's journey and what is real and what is pretend, without jargon.

**Run an online retail business?** [SendLess for online retailers](docs/for-retailers.md) covers what it's worth for a medium or large retailer, on a 200,000-session dataset calibrated to published benchmarks:
- Dashboards credit a cart reminder with **2.4–3×** the revenue it really adds.
- A 10% discount wins on revenue, but keeps more *profit* than a plain reminder only above roughly a **25–36% gross margin**. At 100,000 abandoned carts a month, the same discount falls behind a plain reminder at a 25% margin in all five generated datasets (by up to ₹27 lakh a year), and wins clearly at 45% in four of five (by ₹50–75 lakh a year).

The guide also covers how to plug it into Shopify, Braze, MoEngage or your own stack in a few weeks.

---

## The experiment

| | |
|---|---|
| **Hypothesis** | Both nudges bring back more abandoned carts than sending nothing. A plain reminder earns at least as much **net** revenue per abandoned cart as a discount, because much of the discount goes to shoppers who would have bought anyway. |
| **Flag** | `cart_nudge`, a multivariate flag. Its value `reminder` is the control. Its variants are `holdout` (no message) and `discount`. |
| **Unit** | One shopper whose cart sat idle for `SENDLESS_ABANDON_AFTER_S`. That shopper is the Flagsmith identity. A cart that is bought straight away never enters the experiment. |
| **Split** | Flagsmith decides: 34% reminder, 33% holdout, 33% discount. |
| **Traffic** | Real visitors through a public tunnel, plus simulated shoppers who use the **same app over HTTP** (see [What the simulation is for](#what-the-simulation-is-for)). Each shopper carries a `source` trait: `real`, `sim:v2` (the calibrated population), or `sim:main` (the first, uncalibrated run). |

### Metrics (Flagsmith events, sent by the app's own code)

| Event | Fires when | Aggregation | Role | Expected direction |
|---|---|---|---|---|
| `returned_to_cart` | an abandoned shopper opens their cart again, by any route | Occurrence | early signal (fires within minutes) | increase |
| `order_placed` | that cart becomes an order | Occurrence | conversion | increase |
| `revenue` | same moment; value = rupees paid after any discount | **Sum** | **decision metric** | increase |
| `opted_out` | the shopper taps "Stop promotions" or "Unsubscribe" | Occurrence | **guardrail** | `not_increase` |
| `message_cost` | a WhatsApp nudge is sent; value = rupees ([₹0.8631](https://ecorpit.com/whatsapp-business-api-cost-india-d2c-2026/), Meta's India marketing rate, from the `message_cost_whatsapp` flag) | **Sum** | cost (email counts as free) | `not_increase` |

`returned_to_cart` counts organic returns too. That makes the holdout arm comparable: it measures how many shoppers come back with no help at all.

### Decision rule (fixed before the first run)

1. Every arm needs at least 50 abandoned carts. This matches Flagsmith's own "collecting data" threshold.
2. A challenger (holdout or discount) is **held back** if there is a 90% or greater chance that it makes more shoppers opt out than the reminder does.
3. Among the challengers left, the one most likely to earn more **net** revenue per abandoned cart (paid minus messaging cost) **replaces the reminder** if that chance is 95% or greater. Otherwise, keep the reminder.

Read the verdict **once**, after the planned traffic. Checking it again and again until it says "switch" would inflate false wins.

If the holdout wins, the honest answer is "send less", which is where the name comes from.

---

## How Flagsmith is used

| Feature | What it does here |
|---|---|
| **Multivariate experiment flag** | `cart_nudge` decides the arm for each abandoned cart. `get_experiment_flag` also records the `$flag_exposure` event ([flags.py](src/sendless/flags.py)). |
| **Identities and traits** | Each shopper is an identity with the traits `whatsapp_opt_in`, `cart_value` and `source`, set when the cart is abandoned. |
| **Segment override** | `nudge_channel` is `whatsapp` by default. The segment `no_whatsapp_consent` (`whatsapp_opt_in = false`) overrides it to `email`, so a shopper who didn't consent to WhatsApp never gets a WhatsApp message. |
| **Remote config** | `discount_percent` sets the offer in the discount arm. `message_cost_whatsapp` sets the rupee cost of each WhatsApp message. Both can be changed without a redeploy. |
| **Kill switch** | `nudges_enabled`. Turn it off and no shopper gets a message, and no new carts enter the experiment. |
| **Experimentation** | Up to five metrics (Occurrence and Sum), including the opt-out guardrail. Bayesian lift, credible intervals and chance to be best appear in the dashboard, and the console reads the same live settings. |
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
| `message_cost_whatsapp` | standard | on | `0.8631` (rupees per WhatsApp marketing message; if this flag is missing, the app uses the same rate and the console says so) |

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
| Messaging cost | `message_cost` | Sum | lower is better |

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
pytest                       # 134 tests, no network or keys needed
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
| `1. Start both stores` | real-visitor store at <http://127.0.0.1:8000> (a cart counts as abandoned after 60 s), and the simulation store at <http://127.0.0.1:8001> (after 2 s), side by side. Leave them running. |
| `2. Simulate shoppers` | sends simulated shoppers through the 8001 store. It asks how many and for a seed; use a new seed for fresh shoppers. |
| `3. Verdict: simulated traffic` / `3. Verdict: real visitors` | the local read-out from `sim.db` or `real.db` |
| `4. Sensitivity sweep (offline)` | reruns the experiment for different shares of price-sensitive shoppers; nothing is sent to Flagsmith |

To pin a terminal, right-click its tab and choose **Move Terminal into Editor Area**. Then right-click the editor tab and choose **Pin**.

*Option 2: terminal tabs.* Open three tabs (`Cmd+T` in Terminal or iTerm). In each one, run `cd sendless && source .venv/bin/activate` first, then:

```bash
# Tab 1: the store for real visitors
SENDLESS_ABANDON_AFTER_S=60 SENDLESS_DB=real.db sendless serve --port 8000
```

```bash
# Tab 2: the store for simulated shoppers
SENDLESS_ABANDON_AFTER_S=2 SENDLESS_DB=sim.db sendless serve --port 8001
```

```bash
# Tab 3: send shoppers, then read the results
sendless simulate --url http://127.0.0.1:8001 --abandon-after 2 --shoppers 600 --seed 1
sendless verdict --db sim.db --source sim:v2
```

**B4. Check it works (about 5 minutes)**
1. **Try it yourself.** Open <http://127.0.0.1:8000> and add something to the cart. After about a minute, open **Messages**: you'll see a reminder, a discount, or nothing.
2. **Send a test batch.** Simulate 30 shoppers. The output should show no `error` lines.
3. **Check Flagsmith.** Under **Identities**, `s-…` shoppers appear with the traits `whatsapp_opt_in`, `cart_value` and `source`.
4. **Check the segment.** Open a shopper whose `whatsapp_opt_in` is `false`: `nudge_channel` should show `email`. If it shows `whatsapp`, change the segment rule's value to `False` and check again.
5. **Check the kill switch (optional).** Turn off `nudges_enabled` and simulate 5 shoppers. They finish as "not in experiment". Then turn it back on.

**B5. Open the merchant console** at <http://127.0.0.1:8001/console>. Use the switcher to choose **Simulated (calibrated)**, **Real visitors** or **All traffic**; the page refreshes every 15 seconds. It opens only from this machine. To open it through a tunnel, put `SENDLESS_CONSOLE_TOKEN=<something random>` in `.env` and visit `/console?token=<that value>` once. The token is swapped for a cookie straight away.

**B6. Run the experiment.** Simulate 600 shoppers, then repeat with new seeds if you want more data. Both stores send events to the same Flagsmith experiment, and the `source` trait (`real` or `sim:v2`) keeps the two kinds of traffic apart.

**B7. Let real people in.** Nobody else can reach `localhost`. Pick one way to share the store:
- **A self-healing link from your laptop** (stays up while your laptop is on):
  ```bash
  brew install cloudflared
  scripts/public-link.sh 8000
  ```
  It opens a free Cloudflare quick tunnel and writes the `https://…trycloudflare.com` address to `public-url.txt`. Quick tunnels get dropped after a few hours, so the script checks the link every 30 seconds and opens a new one if it stops answering. **The address changes when that happens**, so read it from `public-url.txt` before you share it.
- **A GitHub Codespace** on this repo, using the same steps. In the **Ports** tab, set port 8000 to **Public**. It stops after 30 idle minutes by default. The VS Code task `Public link to the shop (port 8000, self-healing)` runs the script for you.
- **A container host:** deploy the `Dockerfile` (Render, Railway, Fly.io) with `FLAGSMITH_ENVIRONMENT_KEY` and `SENDLESS_ABANDON_AFTER_S=120`. Mount a disk at `/data` to keep the database.

**B7b. No real visitors yet? Send a crowd through the public link.** `sendless crowd` sends a varied crowd of simulated shoppers in through the public link, the same way a visitor arrives. There are four kinds of shopper with different behaviour, five devices and five languages, as browser headers only. They arrive one at a time at random moments, about 20 a minute, and pause between clicks like people do. Everything is in [crowd.toml](src/sendless/sim/crowd.toml), and every number in it is an assumption.
```bash
sendless crowd --abandon-after 60 --shoppers 300 --seed 2026     # reads the link from public-url.txt
sendless verdict --db real.db --source sim:crowd
```
To send it from other computers on the internet, open the repo's **Actions** tab, choose **Outside crowd**, click **Run workflow** and paste the link. Three GitHub machines each send a share of the crowd. They need no secrets. The crowd is always labelled `sim:...`; the tool refuses any label that doesn't start with `sim:`. It shows up in the console under **Simulated crowd (public link)** and never under **Real visitors**.

**B7c. A retailer-scale dataset and what it's worth.** `sendless dataset` generates a large pretend dataset for a medium-to-large online retailer, offline, from [retail.toml](src/sendless/sim/retail.toml). Every number in that file is SOURCED, DERIVED, CALIBRATED or ASSUMPTION. Generation prints the published benchmarks it reproduces. `sendless economics` turns any experiment into revenue, discount, messaging cost and gross profit at your margin and volume, with 90% intervals:
```bash
sendless dataset --sessions 200000 --db retail.db --csv retail.csv
sendless economics --db retail.db --source sim:retail --margin 0.45 --monthly-carts 100000 --current discount
SENDLESS_DB=retail.db sendless serve --port 8002     # console: http://127.0.0.1:8002/console?source=sim:retail
```

**B8. Read the results**
- **In Flagsmith:** open **Experiments**, then the experiment, and click **Refresh results** (at most every 5 minutes). Each arm shows *Collecting data* until it has 50 identities. After that it shows lift, the 95% credible interval, win probability and chance to be best.
- **Locally:** run the `3. Verdict` tasks. Read the verdict once, after the planned traffic.
- **The sensitivity sweep:** `sendless sweep`, about 3 minutes, offline.

**B9. Ship the winner.** On the experiment page, click **End Experiment** and choose the winning variation. It becomes `cart_nudge`'s value for every new abandoned cart, with no redeploy. An ended experiment can't be restarted, so do this last.

---

## What the simulation is for

Track 1 allows simulated traffic. The obvious criticism is that a simulator just returns the result its author typed in. So SendLess doesn't treat simulated shoppers as evidence about real customers. They do two jobs:

1. **A load test of the real pipeline.**
   - Simulated shoppers click through the real app over HTTP ([sim/driver.py](src/sendless/sim/driver.py)).
   - Every exposure and event goes through the real Flagsmith SDK calls, exactly as a real visitor's would.
   - The simulator never sees the arm. It only sees what a person would: whether a message arrived, its channel, and whether it carries an offer.
2. **A power analysis.**
   - The console and `sendless verdict` turn the simulated gap between arms into "a real test needs about N abandoned carts per arm" (80% power, 95% confidence). That's the number a merchant needs before switching their own traffic on.

The evidence about real customers comes from **real visitors**, tagged `source=real`. They go through the same flag and experiment.

### The assumptions are labelled, and where possible sourced

[population.toml](src/sendless/sim/population.toml) was committed before the calibrated run (`sim:v2`). Each number is marked **SOURCED** or **ASSUMPTION**:

| Number | Value | Basis |
|---|---|---|
| Carts abandoned | 70% | **Sourced:** [Baymard's average documented abandonment rate](https://baymard.com/lists/cart-abandonment-rate), 70.22% |
| Email reminder lift over no message | about 1.4× | **Sourced (calibrated):** the visit lift of the women's-merchandise email arm in [Hillstrom's randomized test](https://llenar70.github.io/allye-doc/blog/causal-post) of 64,000 customers, 15.1% vs 10.6%. The men's arm lifted visits 1.73×, and we use the smaller lift. That test was a 2008 catalogue email, not cart recovery, so it anchors the size of a message's effect, not its exact value. |
| WhatsApp message cost | ₹0.8631 | **Sourced:** Meta's India marketing rate, per [several Meta partners](https://ecorpit.com/whatsapp-business-api-cost-india-d2c-2026/) |
| Price-sensitive shoppers | 30% | **Assumption, swept** |
| Unwelcome messages | 4% of readers | **Assumption, swept.** An annoyed reader opts out and **stays away even if they'd have come back on their own**. So a message can lose money, and sending nothing can win. |
| Read rates, buy rates, organic return | see the file | **Assumptions** |

### Sweep results (offline, local flags, 600 shoppers per row)

`sendless sweep` reruns the whole experiment through the real app for each value of one assumption. Each row has about 140 abandoned carts per arm, so neighbouring rows are noisy. Read the trend, not single cells.

```
       price_sensitive   net ₹/cart: holdout  reminder  discount  decision
                   10%                   145       242       407  SWITCH discount
                   20%                   218       353       358  KEEP reminder
                   30%                   138       456       335  KEEP reminder
                   40%                    89       328       416  KEEP reminder
                   50%                   122       302       401  KEEP reminder
                   60%                    96       297       310  KEEP reminder

   annoyance_when_read   net ₹/cart: holdout  reminder  discount  decision
                    0%                   123       273       404  KEEP reminder
                    4%                   136       311       391  KEEP reminder
                   10%                   125       337       469  KEEP reminder
                   20%                   133       269       397  KEEP reminder
                   30%                   136       204       412  SWITCH discount
```

How to read it:

- **Sending nothing earns the least in all 11 rows.** That holds even when 30% of readers find the message unwelcome and stay away. With these assumptions, messaging pays.
- **Reminder vs discount is noise at this size.** The winner swaps between neighbouring rows, at 10% and at 30% annoyance, for no mechanistic reason. That's the power analysis at work: about 140 carts per arm can't separate the two. The console's "how much traffic a real test needs" card gives the real number, and a merchant should run their own traffic at that size before switching.

Run on 29 Nov 2026 with the committed population. The output is pasted as printed.

---

## Results

> **Catalogue note:** the live runs below (`sim:v2` and `sim:crowd`) used the shop's first, general catalogue, with six items at ₹449–1,999. The shop now sells six pairs of shoes at ₹1,990–6,490, so runs from now on will show bigger baskets. The retailer-scale dataset has its own basket model, so it isn't affected.

### Simulated, calibrated population (`sim:v2`), live through Flagsmith

900 simulated shoppers, seed 7, sent over HTTP to the store on port 8001 on 29 Nov 2026. Every arm assignment came from the running Flagsmith experiment. This is the output of `sendless verdict --db sim.db --source sim:v2`, pasted as printed:

```text
arm         carts  came back  ordered  ₹ paid/cart  ₹ net/cart  opt-out  ₹ discount  ₹ messages  P(net > reminder)
holdout       207      15.5%     7.7%          146       145.7     0.0%           0           0                 4%
reminder      232      30.2%    12.5%          259       258.7     1.7%           0         129
discount      208      33.2%    17.8%          356       355.0     1.4%        7661         118                89%

KEEP: Nothing beats the reminder on net revenue per abandoned cart with 95% confidence.
To confirm today's holdout-vs-reminder gap in a real test (80% power): 583 abandoned carts per arm.
To confirm today's discount-vs-reminder gap in a real test (80% power): 1,164 abandoned carts per arm.
```

What this does and doesn't show:
- **The pipeline works end to end:** Flagsmith assigns the arm, the store sends the message, Flagsmith receives the events, the message cost is subtracted, and the pre-registered rule makes the call.
- **The decision is KEEP.** The discount leads by about ₹96 per cart, but an 89% chance is below the 95% bar, so the rule says keep the reminder. That's the rule doing its job, not a failure.
- **It isn't evidence about real shoppers.** The population is an assumption (see the sources table). Its only output is the traffic a real test would need: about 1,200 abandoned carts per arm to settle discount against reminder.

### Simulated crowd through the public link (`sim:crowd`)

300 crowd shoppers, seed 2026, sent by `sendless crowd` from this laptop through the public Cloudflare link into the store on port 8000. That store uses a 60-second abandonment window and the live Flagsmith experiment, and shoppers arrived at about 19 a minute over 15 minutes. The mix was 98 busy browsers, 80 deal hunters, 68 first-timers and 54 loyal regulars, on 5 kinds of device. There were 0 errors. The table also includes the 3 abandoned bags from a 6-shopper smoke test labelled `sim:crowd-smoke`. Output of `sendless verdict --db real.db --source sim:crowd`, as printed:

```text
arm         carts  came back  ordered  ₹ paid/cart  ₹ net/cart  opt-out  ₹ discount  ₹ messages  P(net > reminder)
holdout        59      11.9%     6.8%          152       152.4     0.0%           0           0                29%
reminder       85      24.7%    10.6%          205       204.6     4.7%           0          44
discount       57      28.1%    14.0%          187       186.9     5.3%         959          30                42%

KEEP: Nothing beats the reminder on net revenue per abandoned cart with 95% confidence.
To confirm today's holdout-vs-reminder gap in a real test (80% power): 2,246 abandoned carts per arm.
To confirm today's discount-vs-reminder gap in a real test (80% power): 17,595 abandoned carts per arm.
```

How to read it:
- **The discount brings back the most shoppers but doesn't earn the most.** It brings back 28%, against 25% for the reminder, but it earns less per bag. Two things cause that.
  - **The 10% is given to everyone who orders**, including loyal regulars who would have paid full price. That's the "attributed revenue" trap from the top of this page.
  - **Luck in what was in the bags.** Discount orders averaged about ₹1,335, against ₹1,934 for reminder orders. The 10% explains only about ₹150 of that gap. The rest is chance in which products ended up in the bags, which is what you'd expect with about 30 orders per arm.
- **Messages hurt more here.** About 5% of messaged shoppers opted out, because busy browsers get annoyed twice as often in [crowd.toml](src/sendless/sim/crowd.toml). The holdout's chance of beating the reminder rose from 4% to 29%.
- **Nothing is proven, and the rule says so.** With about 60–85 bags per arm, it keeps the reminder. Telling discount and reminder apart in this kind of crowd would take about 17,600 abandoned bags per arm. A small shop would rather not run its discount on a hunch for that long.
- **Uneven split:** the reminder arm got 85 bags against 57–59 for the others. That is unlikely to be luck under an even split (p ≈ 0.03), so check the variant weights on the `cart_nudge` experiment in Flagsmith.

### Retailer-scale pretend dataset (`sim:retail`)

There are 200,000 shopping sessions in this dataset, and 153,176 abandoned carts went into the experiment. It was generated offline from [retail.toml](src/sendless/sim/retail.toml) with seed 1. It doesn't go through Flagsmith, because that would use up the free plan's 50,000 requests a month several times over. It reproduces the published benchmarks:

| Benchmark | Target | Achieved | Source |
|---|---|---|---|
| Email open rate | 50.50% | 50.35% | Klaviyo abandoned-cart average |
| Email click rate | 6.25% | 6.49% | Klaviyo |
| Email placed-order rate | 3.33% | 3.24% | Klaviyo |
| Email unsubscribe rate | 0.60% | 0.56% | Klaviyo |
| Holdout order rate | 2.30% | 2.23% | derived from Hillstrom's randomized email test |

`sendless verdict` says **SWITCH to the discount**, with a 100% chance it earns more *net revenue* per abandoned cart: ₹79.8 against ₹66.3 for the reminder and ₹44.0 for the holdout.

`sendless economics` at a 45% gross margin and 100,000 abandoned carts a month says the *profit* gap is not proven:
- The discount keeps ₹31.5 per cart and the reminder ₹29.6. The gap is +₹2.0, with a 90% interval of −₹0.2 to +₹4.1.
- At a 25% margin, the discount loses ₹26.6 lakh a year.
- The break-even margin is about 36%, with a 90% interval of 28–43%.
- A dashboard would credit the reminder with ₹6.30–8.01 crore a year. It really adds ₹2.67 crore of revenue and ₹1.17 crore of profit over sending nothing.

Seed 1 is the most cautious of five generated datasets. Across all five, the break-even is 25–36%, and at 45% margin the discount wins clearly in four ([scripts/retail_robustness.py](scripts/retail_robustness.py)).

The full reading, the sensitivity sweep and the rollout plan are in [SendLess for online retailers](docs/for-retailers.md).

### Real visitors (`source = real`)

> Fill this in from `sendless verdict --db real.db --source real` once real people have used the tunnel link. **Don't** copy numbers from anywhere else.

| Arm | Abandoned carts | Came back | Ordered | ₹ net per cart | Opted out |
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
| [sim/](src/sendless/sim) | pre-registered population, shopper behaviour, HTTP driver, sweep, and the outside crowd ([crowd.py](src/sendless/sim/crowd.py), [crowd.toml](src/sendless/sim/crowd.toml)) |
| [verdict.py](src/sendless/verdict.py) | local Bayesian read-out and the decision rule |
| [economics.py](src/sendless/economics.py) | revenue, discount, messaging cost and gross profit per arm; dashboard vs incremental; break-even margin; at your volume |
| [sim/retail.py](src/sendless/sim/retail.py) | the retailer-scale dataset generator, calibrated by [retail.toml](src/sendless/sim/retail.toml) |
| [setup_flagsmith.py](src/sendless/setup_flagsmith.py) | flags, metrics and experiment through the Flagsmith CLI |

To do a dry run with no Flagsmith account, set `SENDLESS_FLAGS=local`. Arms are then assigned by hash and nothing is sent.

---

## From demo to a real store

The experiment, flags and events stay the same. Only the ends change:

- **Abandonment.** Replace the idle-cart worker with your platform's abandoned-checkout webhook, such as Shopify or WooCommerce.
- **Delivery.** Replace the inbox page with the WhatsApp Business Platform or an email provider. Put a signed token in the message link instead of relying on the cookie.
- **Scale.** Turn on Flagsmith local evaluation with a server-side key, so a decision doesn't need a network call.

## Honest limits

- **Simulated shoppers aren't evidence about real customers.** They test the pipeline and size a real test. Only `source=real` traffic measures real behaviour, and a few hours of real visitors won't reach the carts a decision needs. The console says how many it would take.
- **Mixed populations in Flagsmith.** The first simulated run (`sim:main`) used an uncalibrated population. Flagsmith's experiment page pools all traffic, so compare it against the console's **All traffic** view. The console's **Simulated (calibrated)** and **Real visitors** views keep the populations apart.
- **Message costs.** WhatsApp is costed at Meta's India marketing rate before 18% GST. Email is treated as free, and the cost covers the message only, not the platform fee.
- **Timing.** Real visitors count as abandoned after 60 seconds and simulated shoppers after 2 seconds, with one message each. Real recovery flows send a sequence over hours or days.
- **Each shopper enters the experiment once**, on their first abandoned cart. A shopper who buys in the split second while Flagsmith is deciding isn't counted locally; Flagsmith still holds their exposure.
- **The `X-Traffic-Source` header is trusted.** The simulator uses it to label its shoppers. A visitor who sets it by hand only mislabels their own traffic.
- **Opening a link is a GET request.** A link previewer that fetches it would count as a return. A real WhatsApp or email integration should use a signed, single-use token.
- **Several comparisons.** Two challengers are compared against the control at 95%, with no correction for multiple comparisons. Treat a borderline result as "collect more data".

```bash
pytest --cov      # 134 tests, about 93% line coverage
```
