# SendLess on Footnote: deep-dive video package

A 5-minute (300 s) explainer of how Footnote, the demo shoe shop, runs SendLess on Flagsmith. It follows a five-act structure: hook → comparison → technical walkthrough → proof → CTA.

| File | What it is |
|---|---|
| `remotion/out/SendLess-Footnote-deep-dive.mp4` | **The full video**, rendered by `FullVideo` (16:9, 3:41, voiceover included). Not committed because of its size; render it with the command below. |
| [remotion/src/full/](remotion/src/full) | The full edit: five acts cut to the ElevenLabs voiceover in `remotion/public/vo/` |
| [script.md](script.md) | Timecoded AV script and motion storyboard, 0:00–5:00, plus the capture list |
| [remotion/](remotion) | Renderable motion sequences: `RaceSplit` (Act 2), `ConnectDecide` (Act 3: macro zoom, handshake, decision tree) and `ProofStack` (Act 4: counters and role cards), each at 16:9, 9:16 and 1:1 |
| [export-blueprint.md](export-blueprint.md) | Safe zones, per-scene layout adaptation, type scale and cut-downs for 16:9, 9:16 and 1:1 |
| [thumbnail.md](thumbnail.md) | 3 thumbnail concepts, overlay copy, image-generation prompts and a Figma/Canva layer spec |

## Render

```bash
cd video/remotion
npm install                 # Remotion 4.0.541, React 19.1.10
npx remotion studio src/index.ts
npx remotion render src/index.ts FullVideo out/SendLess-Footnote-deep-dive.mp4   # the whole video
node render-all.mjs         # → out/RaceSplit-16x9.mp4 … out/ProofStack-1x1.mp4
```

The first render downloads Remotion's headless browser. Fonts (Rethink Sans, Golos Text, DM Mono) load from Google Fonts, and rendering waits until they're ready. Framer Motion isn't used: Remotion renders frame by frame, so all motion is computed from the frame number (`interpolate`, `spring`, `Easing.bezier(.22, 1, .36, 1)`). That way every render comes out identical.

## The full edit

- **Voiceover:** ElevenLabs, voice "Jack John – Conversational and Upbeat", model Eleven v4. It's one file per act in `remotion/public/vo/`, 208 s of narration in all.
- **Length:** the edit follows the voice, so it runs **3:41**, not 5:00. Padding it to five minutes would leave about 90 s of silence. For a full 5:00, write more narration and generate it the same way; `src/full/timeline.ts` re-times every scene from the new lengths.
- **Timing:** each scene starts when its sentence starts. Sentence times are estimated from character counts within each act's take (see `cue()` in `timeline.ts`).
- **Look:** taken from the references:
  - deep violet and indigo grounds with blurred colour blobs, and pastel lavender and sky scenes (the Envato "SaaS Product Promo");
  - violet-to-pink gradient words with serif-italic accents, cursor-driven UI cards, and curves that draw on between nodes (Grami);
  - a data grid that zooms into one card, and bars that grow (the Envato "SaaS UI Data Visuals").

  Problem scenes are desaturated grey with a handheld wobble, and snap to colour with a white flash at "What if…".
- **Credits:** on the end card: "Voice: ElevenLabs · Product photos: Unsplash". ElevenLabs' free plan asks for attribution; check your plan's terms before any commercial use.

## What this video does and doesn't claim

- **Footnote is a demo shop. It has no customers.** So there are no customer testimonials. Act 4 shows the maker's own work and "what each role gets" cards, which are statements of results, not quotes.
- **Every number comes from this repo or from a named public source:**
  - **3×** dashboard overcount (2.4× if only taps count);
  - **25–36%** break-even margin across five seeds;
  - **5 of 5** benchmarks reproduced;
  - **900** calibrated shoppers and **300** crowd shoppers with 0 errors;
  - **₹0.8631** per WhatsApp message;
  - Baymard **70%** abandonment;
  - Klaviyo's **400,000+** profiles needed for global holdouts.
- **Simulated data is labelled "calibrated simulation" on screen.**
- **The comparison counts steps; it doesn't claim timings.** The code path is six steps and a deploy per change; the Flagsmith path is one field and no deploy. Neither was timed.
- **Claims left out because they aren't true of this project:** productivity percentages, rollout-time reductions, "zero downtime", and latency-based auto-fallback.
