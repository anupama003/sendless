# YouTube thumbnail package

**Canvas:** 1280×720 (16:9), exported as PNG under 2 MB.

**Keep clear:** the bottom-right 200×70 px, where YouTube draws the duration stamp.

**Test at 168×94 px**, the size on a phone home feed. If the words can't be read there, they're too small.

**Honesty rule:** every number on a thumbnail must appear, with its source, in the video. These three do: 3×, 25–36%, ₹0.86.

## Concept A: "The dashboard is lying" (curiosity gap plus a number)

- **Story:** someone stares at a big green "recovered revenue" figure. Two-thirds of it is struck through in red.
- **Emotion:** doubt turning to realisation. The brow is slightly raised and the lips pressed, rather than a cartoon shocked face.
- **Text overlay:** **`3× OVERCOUNTED`** (2 words)
- **Layout:**
  - Person on the left 45%, framed shoulders-up, with the face at the left third line.
  - On the right, a floating UI card showing **₹8.01 cr**, with **₹5.34 cr** struck through in crimson `#c32d3f`, and **₹2.67 cr real** in green `#276c4b`.
  - The headline sits across the top right.
- **Why it gets clicks:** a specific, surprising number, plus a familiar screen ("recovered revenue") shown to be wrong.

## Concept B: "Your discount loses money" (provocation plus human stakes)

- **Story:** a shoe box with a 10%-off sticker, a calculator, and a margin graph dipping below zero.
- **Emotion:** a merchant's hand hovering over a "Send discount" button and hesitating.
- **Text overlay:** **`DISCOUNTS LOSE MONEY?`** (3 words; the question mark keeps it honest, because it depends on margin)
- **Layout:**
  - A product hero shot (the Footnote court sneaker) at the centre right, on a deep night background `#0b0e0d`.
  - A crimson diagonal tag reading "−10%".
  - A small DM Mono callout in the lower left: `pays only above ~25–36% margin`.
- **Why it gets clicks:** it challenges a habit almost every e-commerce marketer has.

## Concept C: "Send less, keep more" (transformation, before and after)

- **Story:**
  - The left half is desaturated grey: a phone buried in identical "You forgot something!" notifications.
  - The right half is vivid: one clean message bubble, and a green profit line going up.
  - A hard diagonal split runs between them, the same colour-snap used in the video at 0:36.
- **Emotion:** relief. A calm face on the right side, lit warm.
- **Text overlay:** **`SEND LESS. KEEP MORE.`** (4 words)
- **Layout:**
  - Split at 52/48.
  - Text centred over the split, on a black plate with 8 px radius.
  - The SendLess mark in the top-left corner.
- **Why it gets clicks:** an obvious before and after, readable in half a second, and on brand.

**Recommendation:** A/B test **A vs C** with YouTube's "Test & compare". Make A the default, because a specific number usually beats a slogan for B2B audiences.

## Image-generation prompts

Generate the photographic base layer only. Add all text and UI cards in Figma or Canva, because generators misspell text and invent fake logos.

**A, base (Midjourney v6 / Flux 1.1 / Imagen 3):**
```
documentary-style photo of a South Asian e-commerce manager in her early 30s at a minimalist desk at dusk, looking at a laptop screen with a subtle expression of doubt, one eyebrow slightly raised, natural window light from the left, shallow depth of field, muted teal-grey palette, 35mm lens, f/2.0, candid not posed, no logos, no text on screen, negative space on the right half of the frame for graphics, 16:9 --ar 16:9 --style raw --v 6
```

**B, base:**
```
moody product photograph of a single white and tan leather court sneaker on a dark charcoal surface beside an open shoebox, a red price-reduction sticker with no text, a small pocket calculator out of focus behind, low-key studio lighting with soft rim light, deep near-black background #0b0e0d, high contrast, no brand marks, no readable text, 16:9 --ar 16:9 --style raw --v 6
```

**C, base (generate twice and split in Figma):**
```
left: overhead photo of a smartphone on a grey desk with its lock screen flooded by many identical generic notification banners, desaturated, flat grey light, cluttered, no readable text, no logos
right: the same smartphone on a warm-lit oak desk showing a single clean chat bubble, a calm person's hand resting beside it, soft golden light, vivid but natural colour, no readable text, no logos
--ar 16:9 --style raw --v 6
```

Avoid in every prompt: real brand logos, readable fake UI text, and faces of real or recognisable people.

## Figma / Canva layer spec (1280×720)

| # | Layer | Position (x, y, w, h) | Spec |
|---|---|---|---|
| 1 | Background photo | 0, 0, 1280, 720 | Generated base. Concept A: grade to −30% saturation on the left half only. |
| 2 | Vignette | 0, 0, 1280, 720 | Radial, `#0b0e0d`, 0% at centre → 45% at the corners |
| 3 | Headline plate | A: 640, 48, 592, 150 · B: 48, 48, 760, 150 · C: 300, 280, 680, 150 | Fill `#111413` at 92%, radius 8 |
| 4 | Headline text | inside the plate, 24 px padding | **Rethink Sans 600**, 84–96 px, tracking −4%, `#fdfffe`; max 2 lines; key word in crimson `#c32d3f` ("OVERCOUNTED", "LOSE", "KEEP") |
| 5 | UI proof card (A only) | 700, 260, 500, 300 | `#fdfffe`, radius 16, shadow `0 40 64 −32 #11141342`. **Golos Text 600** 40 px `₹8.01 cr` with a strikethrough on `₹5.34 cr` in `#c32d3f`, then **DM Mono 500** 56 px `₹2.67 cr real` in `#276c4b` |
| 6 | Number chip (B) | 48, 600, 420, 64 | **DM Mono 500** 30 px `pays only above ~25–36% margin`, `#eef2f1` on `#191e1c`, radius 8 |
| 7 | Split line (C) | diagonal from 640, 0 to 600, 720 | 6 px `#fdfffe`, with a 24 px crimson glow at 40% |
| 8 | Brand mark | 48, 640, 160, 40 | SendLess wave and dot mark plus wordmark, `#fdfffe`, 70% opacity |
| 9 | Keep-clear box | 1080, 650, 200, 70 | Nothing here: the YouTube timestamp |

**Export:** PNG, sRGB, 1280×720.

**Check it in three places:**
- at 168×94 px on a phone;
- on a dark YouTube background;
- in greyscale, as a colour-blind check (crimson against green must also differ in brightness: `#c32d3f` is about 47% lightness and `#276c4b` about 29%).
