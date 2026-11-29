# SendLess for online retailers

**Your abandoned-cart messages get credited with two to three times the money they actually make, and whether your discount pays depends on your margin, not your marketing. SendLess measures both on your own customers, with Flagsmith, in weeks.**

This page is for anyone who sells online through a cart: D2C brands, multi-category retailers, omnichannel chains, marketplace sellers, and subscription or SaaS businesses with a self-serve checkout. It explains what SendLess measures, what it found on a retailer-scale pretend dataset calibrated to published benchmarks, what that's worth in rupees, and how a medium or large company plugs it in.

> **Read this first.** The numbers below come from a **pretend dataset**: 200,000 shopping sessions generated from [retail.toml](../src/sendless/sim/retail.toml), and calibrated so they reproduce published industry benchmarks. They show what the method finds and how to read it. They are **not** a prediction for your store. The whole point of SendLess is that you run the test on your own shoppers.

---

## 1. The problem every online retailer has

- **About 7 in 10 carts are abandoned.** Baymard's average across 50 studies is 70.22%. Dynamic Yield's benchmarks put mobile near 80% and desktop near 70%.
- **So everyone sends recovery messages:** email, WhatsApp, SMS, push. Usually there's a discount in at least one of them.
- **The tools that send them report attributed revenue:** every order placed after a message, credited to that message. That includes shoppers who were coming back anyway.
- **Discounts quietly train shoppers.** In a 2026 CouponFollow survey, 51% of shoppers said they had abandoned a cart on purpose to get a discount email.
- **The honest measure is a holdout:** a random group that gets nothing, so you can see what would have happened anyway. Klaviyo's built-in global holdouts need 400,000+ profiles, and most teams never run one on their abandoned-cart flow.

**What that costs:** if you can't see the counterfactual, you can't tell whether your discount buys orders or just gives margin to people who would have paid in full.

## 2. What SendLess does

Every abandoned cart is randomly assigned, by Flagsmith, to one of three treatments:

| Arm | What the shopper gets |
|---|---|
| **holdout** | nothing |
| **reminder** | "You left something in your bag" |
| **discount** | the same, plus N% off (N is a Flagsmith remote-config value) |

For each arm it measures, per abandoned cart:

| Measure | Why it matters |
|---|---|
| Came back, ordered | the usual funnel numbers |
| **Revenue** (paid, after discount) | what most teams optimise |
| **Discount given away** | margin you hand over |
| **Message cost** | ₹0.86 per WhatsApp marketing message in India; email is cheaper |
| **Net revenue** = revenue − message cost | the pre-registered decision metric |
| **Gross profit** = revenue − cost of goods − message cost | what you actually keep; a discount comes straight out of it |
| **Opt-outs** | the guardrail; each one shrinks your future reach |
| **Incremental vs holdout** | the honest answer to "what did the message add?" |

A rule written before any data decides. Every arm needs 50+ carts. A challenger replaces the reminder only at a 95% chance of earning more, and it's held back if there's a 90% chance it raises opt-outs. The money report adds profit at your own gross margin and volume, with 90% intervals, and it never recommends a switch that's inside the noise.

## 3. A retailer-scale pretend dataset, calibrated to published numbers

```bash
sendless dataset --sessions 200000 --seed 1 --db retail.db --csv retail.csv
```

This generates 200,000 shopping sessions with a cart. 153,176 of them (76.6%) are abandoned and go into the experiment, about 51,000 per arm. Each shopper behaves through the same model the storefront simulator uses; only the inputs differ.

| Input | Value | Source |
|---|---|---|
| Abandonment by device | mobile 80%, desktop 70%, tablet 73% | Dynamic Yield benchmarks (via Statista and others) |
| Device mix | 65% mobile, 30% desktop, 5% tablet | assumption (India is mobile-first) |
| Why the bag was left | 42% just browsing, 23% extra costs, 30% checkout friction, 5% waiting for a coupon | Baymard (browsing, extra costs); CouponFollow (coupon waiting); the share is an assumption |
| Email open rate | 50.5% | Klaviyo abandoned-cart benchmark |
| Basket size | log-normal, mean ₹1,900 | Shiprocket Trends AOV ≈ ₹1,858 |
| Gross margin | 45% (and 25–60% in the report) | published e-commerce ranges, 30–55% |
| WhatsApp cost | ₹0.8631 per message | Meta India marketing rate, before GST |
| Discount response | price-motivated readers tap an offer ~2.5× as often as a reminder | **assumption**, swept below |

**Calibration.** The click, return and buy rates were tuned together until the generated data reproduced the published benchmarks. `sendless dataset` prints this check every time:

| Benchmark | Target | Achieved | Source |
|---|---|---|---|
| Email open rate | 50.50% | 50.35% | Klaviyo abandoned-cart average |
| Email click rate | 6.25% | 6.49% | Klaviyo abandoned-cart average |
| Email placed-order rate | 3.33% | 3.24% | Klaviyo abandoned-cart average |
| Email unsubscribe rate | 0.60% | 0.56% | Klaviyo abandoned-cart average |
| Holdout order rate | 2.30% | 2.23% | derived: 3.33% ÷ 1.43. In Hillstrom's randomized test of 64,000 customers, the women's-merchandise email lifted visits 1.43× over no email (15.1% vs 10.6%); the men's email lifted them 1.73×. We use the smaller lift, which makes the holdout stronger and the messages look *less* effective. |

A [2,000-row sample](sample-retail-dataset.csv) of the dataset is in this folder. Each row has the device, the reason, the arm, the channel, the basket value, and what happened.

## 4. What it found, and what it's worth

### Per abandoned cart (45% gross margin)

| Arm | Orders | Revenue | Discount | Messages | Net | **Profit** | Profit vs holdout (90%) |
|---|---|---|---|---|---|---|---|
| holdout | 2.2% | ₹44.0 | ₹0.0 | ₹0.00 | ₹44.0 | **₹19.8** | — |
| reminder | 3.5% | ₹66.7 | ₹0.0 | ₹0.45 | ₹66.3 | **₹29.6** | +₹9.8 (+7.7 to +11.8) |
| discount | 4.8% | ₹80.2 | ₹7.5 | ₹0.46 | ₹79.8 | **₹31.5** | +₹11.7 (+9.7 to +13.7) |

### At 100,000 abandoned carts a month (a mid-size retailer)

| | Reminder | Discount |
|---|---|---|
| What a messaging dashboard credits it with, a year, counting every order after a message | ₹8.01 crore | ₹9.63 crore |
| ...counting only orders from shoppers who tapped the message | ₹6.30 crore | ₹8.08 crore |
| What it really adds in revenue over sending nothing | **₹2.67 crore** | **₹4.29 crore** |
| What it really adds in profit over sending nothing | **₹1.17 crore** | **₹1.41 crore** |

### Five findings a retail team can act on

1. **Dashboards overstate the reminder 2.4–3×.** The reminder gets credit for ₹6.3–8.0 crore a year, depending on whether the dashboard counts every order after a message or only orders after a tap. It really adds ₹2.7 crore of revenue and ₹1.2 crore of profit. Two out of three orders after a reminder would have happened anyway. The discount is overstated 1.9–2.2×. Messages still pay for themselves many times over, since they cost ₹0.45 a cart. The real return is what you should budget and staff against.

2. **On revenue, the discount wins clearly.** The pre-registered revenue rule says **switch to the discount**, with a 100% chance. Most teams stop here.

3. **On profit, it depends on your margin.** Here is discount minus reminder, in profit per abandoned cart at 100,000 abandoned carts a month, for five independently generated 200,000-session datasets. "Clear" means the 90% interval excludes zero. Seed 1 is the committed `retail.db`, and it happens to be the most cautious of the five.

   | Seed | Break-even margin (90%) | at 25% margin | at 35% | at 45% | at 60% |
   |---|---|---|---|---|---|
   | 1 | 36% (28–43%) | −₹26.6 lakh/yr, clear | −₹1.5 lakh, noise | +₹23.7 lakh, noise | +₹61.4 lakh, clear |
   | 2 | 27% (23–31%) | −₹8.0 lakh, noise | +₹26.6 lakh, clear | +₹61.1 lakh, clear | +₹1.13 crore, clear |
   | 3 | 25% (22–29%) | −₹1.7 lakh, noise | +₹36.8 lakh, clear | +₹75.2 lakh, clear | +₹1.33 crore, clear |
   | 4 | 30% (24–35%) | −₹14.7 lakh, clear | +₹17.4 lakh, noise | +₹49.6 lakh, clear | +₹97.8 lakh, clear |
   | 5 | 26% (22–30%) | −₹4.2 lakh, noise | +₹31.1 lakh, clear | +₹66.4 lakh, clear | +₹1.19 crore, clear |

   The same 10% discount swings from losing money to earning over ₹1 crore a year, and **the only thing that changed is the margin**:
   - **At 25% (electronics-like):** it falls behind in all five datasets, clearly in two.
   - **At 45% (apparel-like):** it wins clearly in four of five, by ₹50–75 lakh a year.
   - **At 60% (beauty-like):** it wins clearly in all five.

4. **There's a break-even margin, and it's the number merchandising needs.** Across the five datasets, the 10% discount keeps more profit than a plain reminder only above about **25–36% gross margin** (median 27%). The break-even also moves with how shoppers respond to a discount, which is an assumption. Across the sweep below, it ranges from 18% to 35%. **What to do with it:** send the discount only in categories whose margin is clearly above your break-even, and the reminder everywhere else. That's a Flagsmith segment rule, with no code change.

5. **Each extra order the discount wins costs ₹612 in discount.** That's about a third of an average basket, because the discount also goes to the coupon waiters and friction-abandoners who'd have bought after a reminder.

**How much the discount assumption matters.** This is the break-even margin, with its 90% interval, as the two discount assumptions change (100,000 sessions each, seed 11). The committed values are 18% and 35%.

| Price-motivated readers who tap an offer → | 12% | 18% | 30% |
|---|---|---|---|
| ...and buy with it: 25% | 35% (21–49%) | 30% (20–40%) | 24% (19–30%) |
| 35% | 30% (20–40%) | 26% (19–32%) | 21% (17–25%) |
| 50% | 26% (19–32%) | 22% (18–26%) | 18% (16–21%) |

Both tables come from [scripts/retail_robustness.py](../scripts/retail_robustness.py). Its printed output is saved in [retail-robustness.txt](retail-robustness.txt).

The conclusion holds across the sweep: **a blanket discount is a margin decision, not a marketing one.** Below about 18% gross margin, the discount loses profit to a plain reminder under every assumption tried. At 25%, it loses under five of the nine.

### How much traffic you need

From the same data, at 80% power and 95% confidence:
- **6,325 abandoned carts per arm** to confirm that a reminder beats nothing on net revenue.
- **20,292 per arm** to confirm discount against reminder.

| Abandoned carts a month | Reminder vs nothing (3 arms) | Discount vs reminder (3 arms) | Verdict |
|---|---|---|---|
| 2,000 (small shop) | ~10 months | ~30 months | test the reminder only, with a small holdout |
| 20,000 (growing brand) | ~1 month | ~3 months | feasible |
| 100,000 (mid-size retailer) | ~6 days | ~3 weeks | easy |
| 1,000,000 (large retailer) | under a day | ~2 days | run it per category or per region |

These figures are for this dataset's gaps. Your own console works them out from your own data.

## 5. How a medium or large company plugs it in

SendLess ships a reference storefront, but at a real retailer the same few calls live in the systems you already run. These include:
- **Your cart service or commerce platform:** Shopify Plus, Adobe Commerce, Salesforce Commerce Cloud, commercetools, or your own.
- **Your engagement platform:** Braze, MoEngage, CleverTap, WebEngage, Netcore, Klaviyo, or your own sender.

```text
cart abandoned (your platform / CDP event)
   │
   ▼
your abandonment job ──► Flagsmith: get_identity_flags(customer_id, traits)          # kill switch, channel, discount %
                     ──► Flagsmith: get_experiment_flag("cart_nudge", customer_id)    # holdout | reminder | discount, logs exposure
   │
   ▼
engagement platform: send (or suppress, for holdout) with arm + discount as event properties
   │
   ▼
your order / web events ──► Flagsmith: track_event(event, customer_id, value)
                            returned_to_cart · order_placed · revenue · opted_out · message_cost
```

These are the same three calls the reference app makes, in [flags.py](../src/sendless/flags.py). Nothing else in your stack has to change.

**Rollout plan for a mid-to-large retailer:**

| Week | Step |
|---|---|
| 0 | Create the flags, segment and metrics in Flagsmith (the [setup guide](../README.md#part-a-flagsmith-dashboard-about-40-minutes)). Map your consent field to the `whatsapp_opt_in` trait. |
| 1 | **Shadow mode.** Call Flagsmith and log the arm, but keep sending what you send today. This checks the plumbing and the split. |
| 2–4 | **Run the test.** Use 1/3 each for speed, or **10/45/45** if a holdout feels expensive; that's a weights setting on the Flagsmith experiment. |
| at the planned size | Read the decision **once**. Run `sendless economics` with your real margin. |
| after | End the experiment in Flagsmith and the winner becomes the flag's value, with no deploy. Keep a **5% permanent holdout** so the dashboard number stays honest. Use segments to send the discount only where the margin is above break-even. |

**Industry metrics it maps to:**

| What your team already tracks | Where it comes from in SendLess |
|---|---|
| Cart abandonment rate | sessions vs abandoned carts in the dataset |
| Open, click and placed-order rate | the read, click and order flags on each row |
| Revenue per recipient (RPR) | revenue per cart in the reminder and discount arms |
| Unsubscribe rate | opt-out rate, the guardrail |
| **Incremental lift** | each arm vs the holdout, which dashboards don't show |
| **Profit per abandoned cart** | `sendless economics`, which dashboards don't show |

**Consent and compliance.**
- WhatsApp marketing needs an opt-in, so shoppers without one fall to email through a Flagsmith segment.
- Opt-out is a first-class metric and a guardrail.
- The `nudges_enabled` kill switch stops every message at once, with no deploy.

## 6. Why Flagsmith is the right engine for this

- **Assignment and exposure in one call.** `get_experiment_flag` returns the arm and records the exposure, so no customer gets a message without being counted.
- **Results without a data team.** Bayesian win probabilities, lift and credible intervals on the experiment page.
- **Remote config for the business levers:** discount size and message cost. Finance can change the cost and marketing can change the offer, with no deploy.
- **Segments** for consent (WhatsApp vs email) and, after the test, for margin-aware discounting by category.
- **Variant weights** for a small holdout, and a **kill switch** for incidents.
- **Open source and self-hostable**, for teams with data-residency rules. Environments separate staging from production.
- **Scales from the free tier to enterprise.** The free plan allows 50,000 API requests a month, which is enough for the reference shop's live runs. A large retailer moves to a paid plan or self-hosts.

## 7. Honest limits

- **It's pretend data.** It's calibrated to aggregate benchmarks (Klaviyo, Baymard, Dynamic Yield, Hillstrom), not to any one retailer, and it doesn't model per-shopper truth.
- **There's no published benchmark for an abandoned-cart holdout.** The holdout order rate is derived from Hillstrom's email lift on visits, not orders, using the smaller of its two email arms.
- **One seed isn't a finding.** Rupee figures from a single generated dataset vary by several lakh between seeds, so the five-seed table above is the one to quote.
- **How shoppers respond to a discount is an assumption.** It's swept above, and the conclusion holds across the sweep, but the exact break-even margin does not.
- **One message, not a multi-step flow.** Real flows send two or three touches; each extra touch adds cost and opt-out risk.
- **Opt-outs are counted, but their future cost isn't.** A shopper who opts out can't be messaged again, so the real cost of a pushy message is higher than shown here.
- **The large dataset is generated offline.** It uses the same model and pricing but doesn't go through Flagsmith, because 200,000 sessions would use up the free plan's 50,000 monthly requests several times over. The live Flagsmith runs (900 calibrated shoppers, and 300 crowd shoppers through the public link) are in the [README](../README.md#results).

## 8. Run it on your numbers

```bash
sendless dataset --sessions 200000 --db retail.db --csv retail.csv     # or point at your own exported data
sendless verdict --db retail.db --source sim:retail
sendless economics --db retail.db --source sim:retail --margin 0.38 --monthly-carts 250000 --current discount
```

In the merchant console, choose **Retailer-scale dataset**, then enter your gross margin, monthly abandoned carts and what you send today. The money card updates.

**Sources:**
- [Baymard cart abandonment](https://baymard.com/lists/cart-abandonment-rate)
- [Klaviyo abandoned cart benchmarks](https://www.klaviyo.com/blog/abandoned-cart-benchmarks)
- [Klaviyo global holdouts](https://www.klaviyo.com/product/whats-new/global-holdout-groups)
- [Dynamic Yield device benchmarks via Statista](https://www.statista.com/statistics/457078/cart-abandonment-rate-worldwide)
- [CouponFollow survey](https://couponfollow.com/research/the-great-abandonment)
- [Shiprocket Trends AOV](https://trends.shiprocket.in/)
- [Gross margin ranges](https://eightx.co/blog/average-ecommerce-gross-margin-by-revenue-band-2026)
- [Flagsmith pricing](https://flagsmith.com/pricing)
- Hillstrom's MineThatData E-Mail Analytics challenge dataset (64,000 customers)
