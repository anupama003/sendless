/**
 * The story cut's narration, recorded as one ElevenLabs take per scene (public/vo/story/<id>.mp3),
 * female voice. Each sentence is spoken exactly as written; in-scene cues come from these strings.
 * Personas are an illustrated story; numbers come from this repo's calibrated simulation and live runs.
 */
export type Segment = { id: string; sentences: string[] };

export const SEGMENTS: Segment[] = [
  {
    "id": "priya-intro",
    "sentences": [
      "Meet Priya.",
      "She's on her way home, scrolling Footnote, a shoe shop she loves.",
      "She adds a pair of sneakers to her bag.",
      "Then her train arrives, and she puts the phone away."
    ]
  },
  {
    "id": "flood",
    "sentences": [
      "Within an hour, the shop wants her back.",
      "A WhatsApp. An email with ten percent off. A text message. A push notification.",
      "The same sneakers follow her around the web.",
      "Here's the thing: Priya was coming back anyway, after payday.",
      "Now she waits for a bigger discount. And after the fifth message, she taps stop."
    ]
  },
  {
    "id": "arjun",
    "sentences": [
      "Meet Arjun, who runs growth at Footnote.",
      "His dashboard says those messages brought in eight crore rupees this year.",
      "It counts every order that came after a message, including Priya's."
    ]
  },
  {
    "id": "meera",
    "sentences": [
      "Meet Meera, the founder.",
      "Every month there are more discounts and more message costs, but profit doesn't grow with them."
    ]
  },
  {
    "id": "dev",
    "sentences": [
      "And meet Dev, the engineer.",
      "When marketing wants fifteen percent instead of ten, it's a code change, a review, and a deploy. Every single time."
    ]
  },
  {
    "id": "problem",
    "sentences": [
      "So here's the real problem.",
      "Shops pay to message shoppers who were coming back anyway, give discounts to people who'd pay full price, and can't tell which message actually made money."
    ]
  },
  {
    "id": "breakthrough",
    "sentences": [
      "That's why we built SendLess, running on Flagsmith.",
      "The idea is simple. Every abandoned bag becomes a fair test.",
      "Some shoppers get nothing. Some get a friendly reminder. Some get a reminder with ten percent off.",
      "Flagsmith picks the group and keeps the score.",
      "And the shop keeps whichever one earns the most profit, not the most clicks.",
      "No guessing. No spam. No deploys."
    ]
  },
  {
    "id": "decide",
    "sentences": [
      "Here's how it works in Footnote.",
      "Priya leaves her sneakers in the bag.",
      "Two minutes later, SendLess asks Flagsmith three questions.",
      "Is messaging switched on? Did she agree to WhatsApp? And which group is she in?",
      "The answer is recorded before anything is sent."
    ]
  },
  {
    "id": "channels",
    "sentences": [
      "Priya said yes to WhatsApp, so she gets one message, on WhatsApp, with her sneakers in it.",
      "If she hadn't, it would be one email instead.",
      "And if she's in the holdout group, she gets nothing at all, which is how we learn what would have happened anyway."
    ]
  },
  {
    "id": "events",
    "sentences": [
      "When she taps, comes back, buys, or opts out, the shop tells Flagsmith. Even the cost of each WhatsApp message is counted."
    ]
  },
  {
    "id": "flags",
    "sentences": [
      "For Dev, the offer is now just a value in Flagsmith.",
      "Ten becomes fifteen in one click, live on the next bag, with no deploy.",
      "And one switch stops every message if something goes wrong."
    ]
  },
  {
    "id": "rule",
    "sentences": [
      "The decision follows a rule written before the first shopper: at least fifty bags per group, hold anything that drives people to opt out, and switch only at ninety-five percent confidence."
    ]
  },
  {
    "id": "tested",
    "sentences": [
      "We didn't have real customers, so we tested it with shoppers calibrated to published research.",
      "Two hundred thousand sessions that reproduce Klaviyo's open, click and order rates, plus nine hundred shoppers through the live experiment and three hundred through the public link, with zero errors."
    ]
  },
  {
    "id": "arjun-after",
    "sentences": [
      "Here's what changed.",
      "Arjun now sees the real number. Of the eight crore his dashboard claimed, about two point seven crore was truly added by the messages.",
      "Now he budgets on what's real."
    ]
  },
  {
    "id": "meera-after",
    "sentences": [
      "Meera learns where the discount pays. Above roughly a quarter to a third gross margin, it earns its keep. Below that, a plain reminder keeps more.",
      "At a hundred thousand abandoned bags a month, on low-margin shoes, that's up to twenty-seven lakh rupees a year back in profit."
    ]
  },
  {
    "id": "dev-priya-after",
    "sentences": [
      "Dev ships offer changes without touching the code.",
      "And Priya gets one message she actually wanted, and buys her sneakers."
    ]
  },
  {
    "id": "cta",
    "sentences": [
      "SendLess.",
      "Send the message only when it pays. Know the real lift. Change the offer, not the code.",
      "Getting started takes three steps: connect Flagsmith, set your rule, and let SendLess send and score.",
      "It's open source. Point it at your store, and let your shoppers decide."
    ]
  }
];
