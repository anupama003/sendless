# Multi-aspect export and cropping blueprint

The master is **16:9, 1920×1080, 30 fps**. The three motion sequences are built responsive in Remotion: each one is registered at 16:9, 9:16 and 1:1, and re-lays itself out for the frame. You never crop them; you render them. Live-action and screen-capture shots are reframed by the rules below.

## Safe zones

| Format | Canvas | Hard safe (all text and UI) | Platform overlays to avoid |
|---|---|---|---|
| **16:9** YouTube, website | 1920×1080 | 90 px in from every edge (title safe at about 5%) | YouTube progress bar and controls: bottom 120 px when paused |
| **9:16** Shorts, Reels, TikTok | 1080×1920 | x 60–1020 · y **220–1540** | Top 220 px (status bar, search, "Shorts"); bottom **380 px** (caption, music, CTA); right 120 px between y 900 and 1500 (like, comment and share stack) |
| **1:1** LinkedIn feed | 1080×1080 | 70 px in from every edge | None burned in, but LinkedIn crops previews to 1.91:1 in some layouts, so keep the headline in the middle 1080×566 band for the first 2 s |

The Remotion scenes already respect these zones:
- the 9:16 versions start content at y 230–340 and stop it 380 px above the bottom;
- every layout scales from a 1080-px short side through `layoutFor()` in `src/theme.ts`.

## How each scene adapts

| Scene | 16:9 | 9:16 | 1:1 |
|---|---|---|---|
| **RaceSplit** (Act 2) | Panes side by side, each 900 px wide | Panes stacked; legacy on top, Flagsmith below (the eye reads top-down, and "after" lands lower, by the thumb) | Side by side at 480 px; badge text wraps onto two lines; the brief-change card parks top right |
| **ConnectDecide**: connect (Act 3) | Editor centred; zoom origin locked to the key line | Same editor at 920 px wide; the terminal moves below instead of offset right | Same as 16:9, scaled |
| **ConnectDecide**: decision tree | Left-to-right, six nodes; side branches below the main lane | Top-to-bottom; side branches to the right; caption in the gap beside the arm node | Top-to-bottom, compressed spacing; the three gates sit in one row |
| **ProofStack** (Act 4) | Three counters in a row; three role cards in a row | Counters stacked; cards stacked; everything inside y 230–1540 | Counters in three columns (56 px numerals); cards stacked |

## Reframing live action and screen capture

1. **Shoot wide, frame for 16:9, and protect a centre column.** For every documentary shot in Act 1 and Act 4, keep the subject's face and hands inside the centre 608 px column of the 1920 frame (a 9:16 slice of a 1080-tall frame is 1080 × 9⁄16 ≈ 608 px wide). A centred 9:16 crop then keeps them.
2. **Screen captures: record at 1440 × 2560 as well as 1920 × 1080.**
   - Footnote's shop and inbox are responsive, so for 9:16 capture the browser at **430 × 932** (phone) and scale ×2.5. That's better than cropping the desktop capture, because the layout really changes: two-column shelf, stacked cart, full-width chat.
   - For 1:1, capture at **1080 × 1080** directly.
3. **The console:** for 9:16, use the phone layout. The icon rail hides and the source tabs scroll; the active tab is scrolled into view automatically. Don't crop the desktop console; the KPI row becomes unreadable.
4. **Push-ins:** keep the end frame of every push-in inside the safe zone of the *smallest* format the shot will be used in. A 1.04× push that ends on a flag row is fine. A 2.4× macro zoom is done inside Remotion (ConnectDecide), so it reframes correctly in every format.

## Typography scale per format

| Element | 16:9 | 9:16 | 1:1 |
|---|---|---|---|
| Scene headline (Rethink Sans 500, −4.5%) | 52 px | 56 px | 48 px |
| Counter numerals (DM Mono 500) | 88 px | 76 px | 56 px |
| Body / labels (Golos Text) | 19–23 px | 19–23 px | 16–20 px |
| Burned-in captions | 44 px, bottom third, 2 lines max | 52 px, centred in y 1180–1500 | 44 px, y 860–980 |
| Minimum on-screen text | 18 px | 22 px | 16 px |

## Cut-downs

| Cut | Length | Built from |
|---|---|---|
| YouTube master | 5:00 | the full script |
| Shorts / Reels / TikTok | 0:45 | Hook (0:00–0:15) → breakthrough snap (0:35–0:42) → `RaceSplit-9x16` 1:20–1:35 → `ProofStack-9x16` counters → CTA |
| LinkedIn feed | 1:30 | 0:05–0:25 problem → `RaceSplit-1x1` → `ConnectDecide-1x1` tree → `ProofStack-1x1` → CTA. Burn in captions; feed autoplay is muted. |

## Render commands

```bash
cd video/remotion
npm install
npx remotion studio src/index.ts                 # preview and scrub every composition
node render-all.mjs                              # all 9 → out/<Scene>-<aspect>.mp4
node render-all.mjs 9x16                         # one aspect only
npx remotion render src/index.ts RaceSplit-16x9 out/RaceSplit-16x9.mp4
```

Output is H.264 with CRF 18 (see `remotion.config.ts`). It's ready for Premiere, Resolve or CapCut, and for direct upload.
