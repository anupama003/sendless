# SendLess, in plain words

This is the whole project explained without jargon: the problem, the fix, the test, what a shopper does, what the computer does behind the scenes, and what is real and what is pretend.

---

## 1. The problem: the shop that keeps sending "you forgot something"

Picture a small online shoe shop called **Footnote**. It sells sneakers, loafers, brogues and Chelsea boots.

Out of every 10 people who put something in their bag, about **7 leave without paying**. That's normal everywhere; Baymard measured the average at 70%.

So the shop does what every shop does. An hour later it sends a WhatsApp: *"You left something in your bag."* Sometimes it adds *"Here's 10% off."*

Then the shop's dashboard says: *"Your messages brought in ₹50,000 this month!"*

**But that number is lying.** It counts *everyone* who bought after getting a message, including people who were coming back anyway. Imagine a waiter who takes credit for every customer who orders dessert, even the ones who walked in already wanting it.

There are three hidden costs:

1. **Free money given away.** A loyal customer who would have paid full price gets 10% off for nothing.
2. **The message itself costs money.** WhatsApp charges the shop about ₹0.86 for every marketing message in India.
3. **Some people get annoyed.** They hit "stop", and some of them never come back, even though they would have.

The only honest way to know whether the messages help is to **leave a random group alone** and compare. That group is called a **holdout**. Big tools like Klaviyo offer this, but only to stores with 400,000+ customers. Small shops can't.

## 2. The fix: a fair race between three choices

**SendLess** makes every abandoned bag a fair race between three choices:

| Choice | What the shopper gets | Nickname |
|---|---|---|
| A | Nothing at all | **holdout**, the "do nothing" group |
| B | A friendly reminder | **reminder**, what most shops do today |
| C | A reminder with 10% off | **discount** |

A coin toss decides who gets which. Because the coin is fair, the three groups are alike, so any difference in the money comes from the message and not from the people.

At the end we count the **money the shop actually keeps**:

> **net ₹ per abandoned bag = what the shopper paid (after any discount) − what the message cost**

Whichever choice keeps the most money wins. "Do nothing" is allowed to win.

## 3. The experiment, like a science-fair card

| | |
|---|---|
| **Question** | Does a discount earn more money than a plain reminder, and does either beat sending nothing? |
| **Who's in it** | Every shopper whose bag sits untouched long enough to count as abandoned |
| **Groups** | holdout / reminder / discount, split evenly at random |
| **Main score** | net ₹ per abandoned bag |
| **Safety check** | how many people press "stop messages" |
| **The rule, written before any data** | Each group needs at least 50 abandoned bags. A challenger replaces the reminder only if there is at least a **95% chance** it keeps more money. If there is a 90% chance it makes more people press "stop", it is held back, however much it earns. |

Writing the rule first matters. If you look at the scores every hour and stop the moment you like what you see, you'll fool yourself. The rule is like setting the finish line before the race starts.

## 4. One shopper's journey

Meet **Priya**. Here's what she does, and what happens behind the curtain at each step.

| What Priya does | What happens behind the scenes |
|---|---|
| Opens the shop and ticks "send me updates on WhatsApp" | The shop gives her a name tag (a cookie) and writes her down in its notebook. |
| Puts a pair of loafers and a court sneaker in her bag | The notebook records the bag and the time of the last change. |
| Closes the tab and goes away | Nothing happens yet. |
| *(60 seconds later)* | The **night watchman** walks the aisles every second. He spots Priya's untouched bag and asks the **referee (Flagsmith)**: "Which group is Priya in?" |
| | Flagsmith tosses the coin, for example "discount". It also reads the **light switches on the wall**: is messaging switched on, how big is the discount, WhatsApp or email, and what a WhatsApp costs. |
| | Priya ticked WhatsApp, so it's a WhatsApp. The shop writes "Priya: discount group, WhatsApp, cost ₹0.86" in the notebook **before** showing anything. Then the message appears in her inbox. |
| Opens her phone screen in the shop (`/messages`) and sees the chat | This is a pretend phone. No real WhatsApp is sent, but the cost is counted as if it had been. |
| Taps "Open my bag" | The shop tells Flagsmith "Priya came back". |
| Pays | The shop tells Flagsmith "Priya ordered" and how much she paid, after the 10% off. |
| *(or)* Taps "Stop promotions" | The shop tells Flagsmith "Priya opted out". That's the safety check. |

A shopper in the **holdout** group gets no message at all, which costs ₹0. If they come back on their own, that counts too. That's the point: it shows what happens without us.

## 5. The cast: who is who

| In the story | What it really is | Where it lives |
|---|---|---|
| **Footnote, the shop** | A small website (Python, FastAPI) | [web.py](../src/sendless/web.py), pages in [templates/](../src/sendless/templates) |
| **The notebook** | A database file on the laptop (SQLite) | `real.db` (the store on the public link), `sim.db` (the fast practice store) |
| **The night watchman** | A background loop that finds bags left alone too long | [nudges.py](../src/sendless/nudges.py) |
| **The referee and scoreboard** | **Flagsmith**: it tosses the coin, keeps score and works out the odds | flagsmith.com; the code that talks to it is [flags.py](../src/sendless/flags.py) |
| **The light switches on the wall** | Flagsmith flags you can change without touching code | `nudges_enabled` (the off switch), `discount_percent`, `nudge_channel`, `message_cost_whatsapp` |
| **The rule card** | Group names, events and scores, written once | [experiment.py](../src/sendless/experiment.py) |
| **The accountant** | Works out net ₹ per bag, the odds and the decision | [verdict.py](../src/sendless/verdict.py) |
| **The shop owner's window** | The merchant console: who's winning, by how much, and how much traffic a real test needs | [console.py](../src/sendless/console.py), at `/console` |
| **The front door to the street** | A free Cloudflare tunnel, so the internet can reach a shop running on a laptop | [scripts/public-link.sh](../scripts/public-link.sh) writes the address to `public-url.txt` |
| **The actors** | Pretend shoppers who click through the real shop | [sim/](../src/sendless/sim) |

### The map

```mermaid
flowchart LR
    subgraph Outside["The street (internet)"]
        P["Real people<br/>(if anyone uses the link)"]
        C["The crowd of actors<br/>(sendless crowd, or GitHub's machines)"]
    end
    D["Front door<br/>Cloudflare tunnel"]
    subgraph Laptop["The back room (your laptop)"]
        S["Footnote shop<br/>port 8000"]
        N[("Notebook<br/>real.db")]
        W["Night watchman"]
        M["Owner's window<br/>/console"]
    end
    F["Referee + scoreboard<br/>Flagsmith"]
    P --> D
    C --> D
    D --> S
    S --> N
    W --> N
    W -- "which group?" --> F
    S -- "came back / ordered / paid / stopped" --> F
    M --> N
```

The practice store on port 8001 works the same way but only for actors on this laptop. It counts a bag as abandoned after 2 seconds instead of 60, so a practice run takes minutes instead of hours.

## 6. What is real and what is pretend

This matters most, so here it is with nothing hidden.

| Real | Pretend |
|---|---|
| The shop, its pages, the bag, checkout | The shoppers: **we have no real customers** |
| Flagsmith's coin toss, flags, scoreboard and odds | WhatsApp and email: messages appear on a pretend phone screen inside the shop |
| Every event is sent by the shop's own code, the same code a real store would run | Payment: "Pay" just records the order |
| The ₹0.86 WhatsApp price (Meta's India rate for marketing messages) | How people react to messages: that comes from our assumptions |

The actors come in two troupes:

1. **The calibrated troupe** (`sim:v2`): one kind of shopper, whose numbers come from published studies where they exist (Baymard for abandonment, the Hillstrom email test for how much a reminder helps). Each number in [population.toml](../src/sendless/sim/population.toml) is marked **SOURCED** or **ASSUMPTION**. They run fast on the practice store.
2. **The crowd** (`sim:crowd`): a wider mix that comes in through the **front door** at human speed. See section 7.

**The pretend shoppers can't tell us what real shoppers will do.** They can tell us three useful things:
- the whole machine works end to end, through Flagsmith;
- the rule makes sensible calls (it refuses to crown a winner on thin evidence);
- **how many real abandoned bags a real test would need**, which is the number a shop owner needs before trusting the result.

Every pretend shopper carries a label (`sim:...`), and the crowd tool refuses any label that doesn't start with `sim:`. Real visitors are labelled `real`. The owner's window shows each kind on its own, so pretend data is never passed off as real.

## 7. The crowd: actors coming in from the street

We don't have real visitors, and there's no time to get them. So the **crowd** does the next best thing: it acts like many different people, coming in through the real front door.

| What changes | How | Does it change the result? |
|---|---|---|
| **Who they are** | 4 kinds of shopper: deal hunter (waits for an offer), loyal regular (often buys anyway), busy browser (easy to lose, gets annoyed more), first-timer (the calibrated shopper) | **Yes**, each kind behaves differently |
| **When they arrive** | One by one, at random moments, about 20 a minute | No, but it's realistic |
| **How fast they click** | They pause 1–6 seconds between clicks, and take 2–40 seconds to act on a message | No, but it's realistic |
| **What they're on** | Android phones, iPhones, Samsung Internet, Windows and Mac browsers | No, it only changes the browser headers |
| **What language** | English, Hindi, Tamil, Telugu, Bengali | No, it only changes the browser headers |
| **Where they come from** | Through the public link, the same path as a real visitor. Optionally from **three of GitHub's computers** at once (the "Outside crowd" workflow), so the traffic comes from other machines on the internet | No |

All of this is written down in [crowd.toml](../src/sendless/sim/crowd.toml), marked as assumptions.

**What the crowd adds over the practice run:** it tests the real path a visitor takes (internet → tunnel → shop → Flagsmith) at human speed, with a 60-second abandonment window, and with mixed kinds of shoppers instead of one.

**What it doesn't add:** truth about real people. It's still actors following our script.

## 8. What we built, step by step

1. **The shop** with a bag, checkout, a pretend phone inbox, and the owner's window.
2. **The Flagsmith set-up:** a three-way experiment (`cart_nudge`), an off switch, a discount-size switch, a channel switch that sends email instead of WhatsApp to people who didn't tick WhatsApp, and a cost-per-message switch.
3. **Events** for coming back, ordering, money paid, opting out and message cost, all sent by the shop itself.
4. **A careful night watchman:** it records the group *before* the message goes out, so a bag can never get a message without being counted. If Flagsmith is slow, it tries again later instead of losing the bag.
5. **The accountant:** net money per bag, odds, a safety check, and "how many bags would a real test need".
6. **Honest actors:** a calibrated troupe with sources, a **sensitivity sweep** that re-runs the test while changing one assumption at a time to see when the answer flips, and the crowd.
7. **A front door that fixes itself:** free tunnels drop after a few hours, so a watchdog checks the link every 30 seconds and opens a new one if it stops answering.
8. **A retailer-scale pretend city** of 200,000 shopping sessions, calibrated to published numbers, and an **accountant for profit**, not just revenue (section 10).
9. **134 automated tests**, so every part is checked each time something changes.

## 9. What the results say so far

**Calibrated troupe, 900 actors, through Flagsmith:**

| Group | Abandoned bags | Came back | Net ₹ per bag | Chance it beats the reminder |
|---|---|---|---|---|
| Do nothing | 207 | 15.5% | 146 | 4% |
| Reminder | 232 | 30.2% | 259 | — |
| 10% off | 208 | 33.2% | 355 | 89% |

**Decision: keep the reminder.** The discount is ahead, but an 89% chance is short of the 95% we promised ourselves. So the rule says "not proven yet", and a real test would need about **1,200 abandoned bags per group** to settle it. That's the rule doing its job: it doesn't crown a winner on a hunch.

**The crowd, 300 actors through the public link, mixed kinds of shopper:**

| Group | Abandoned bags | Came back | Net ₹ per bag | Chance it beats the reminder |
|---|---|---|---|---|
| Do nothing | 59 | 11.9% | 152 | 29% |
| Reminder | 85 | 24.7% | 205 | — |
| 10% off | 57 | 28.1% | 187 | 42% |

**Decision: keep the reminder again, but for a different reason.** In this crowd, the discount brings back the most people but keeps *less* money. Part of the reason is that loyal regulars get 10% off for nothing. Part is plain luck: the discount group's bags happened to hold cheaper things. With so few orders, luck that big is normal, and it's exactly why the rule refuses to call a winner yet. "More people came back" is not the same as "the shop kept more money".

**Why the two runs disagree:** the answer depends on *who your shoppers are*. With mostly calibrated first-timers, the discount looks good. In a crowd full of loyal regulars and easily annoyed busy browsers, it doesn't. That's exactly why a real shop needs to run this test on its own customers, and the tool tells it how many bags that takes.

## 10. From one small shop to a big retailer

Footnote is a corner shop. Picture a big chain instead: a department store with 100,000 abandoned bags a month, selling everything from phone chargers to perfume.

We can't borrow a real chain's customers, so we built a **pretend city of 200,000 shoppers**. We set its dials with numbers other people measured on real shops:
- how many people leave a bag on a phone versus a laptop (Dynamic Yield);
- why they leave it, such as "just browsing" or "shipping cost too much" (Baymard);
- how many open, tap, buy or unsubscribe after a reminder email (Klaviyo).

Then we checked that the pretend city reproduces those published numbers, and it does, to within a few tenths of a percent.

In the big pretend chain, three things show up:

1. **The scoreboard in the messaging tool exaggerates 2–3×.** It credits the reminder with ₹6–8 crore a year. Two out of three of those shoppers were coming back anyway, so the real extra money is about ₹2.7 crore.
2. **"More money in" isn't "more money kept".** The discount brings in the most revenue. But the shop pays for the goods, and the discount comes out of what's left. Whether it pays depends on the **margin**, the share of the price the shop keeps after paying for the goods. Perfume has a fat margin and phone chargers a thin one. Above a margin of very roughly 25–36%, the discount earns its keep; below it, the plain reminder keeps more.
3. **The fix is a switch, not a project.** With Flagsmith you can send the discount only in the high-margin aisles and the plain reminder everywhere else, with no code change.

The whole story for businesses, with the rupee figures and how a big company plugs it in, is in [SendLess for online retailers](for-retailers.md).

## 11. Words you'll hear

| Word | Plain meaning |
|---|---|
| **A/B test** | A fair race: split people at random, treat the groups differently, compare |
| **Holdout** | The group that gets nothing, so you can see what would have happened anyway |
| **Arm / variant** | One of the groups in the race |
| **Feature flag** | A switch you can flip from a website without changing code |
| **Remote config** | A flag that holds a value (like "10" for 10% off), not just on/off |
| **Segment** | A rule that picks some people out, like "didn't tick WhatsApp → send email" |
| **Exposure** | The moment a shopper is put into a group; counted once |
| **Guardrail** | A safety score; a winner that breaks it doesn't win |
| **Net revenue** | Money kept after discounts and message costs |
| **95% chance to beat** | Given what we've seen, how sure we are the challenger is really better, not just lucky |
| **Power / "bags needed"** | How much data you need before a real difference shows up clearly |
| **Tunnel** | A door from the internet to a program running on your laptop |
| **Simulation** | Pretend shoppers following written rules |
| **Gross margin** | The share of the price the shop keeps after paying for the goods |
| **Gross profit** | What the shop keeps: paid − cost of the goods − the message |
| **Calibrated** | Tuned until the pretend data reproduces numbers measured on real shops |
