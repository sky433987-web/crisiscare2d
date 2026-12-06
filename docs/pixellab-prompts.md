# PixelLab shot list: CrisisCare 2D animations

A practical list of animations to generate in PixelLab, in priority order. Make priority 1 first, because those frames carry the lesson itself. Priority 3 is only polish.

## Ground rules (apply to every prompt)

- **Size.** Scenes today are 48×32 canvases. Generate characters at **64×64** (or 48×48 for busts and small props), side view, on a transparent background. If main upscales the scene canvases to **96×64**, these sprites drop in at 1:1. At 48×32 they have to be drawn at half size, which loses detail.
- **Every prompt contains:** `pixel art, side view, no blood, no gore, transparent background`.
- **Rescuer:** always `teal medical scrubs (#0D9488)`, darker teal shadow `#0f766e`, white sleeves at the cuff, skin `#fcd9b6`. Rescuer hands come from the bottom or side of the frame, as in the close-ups.
- **Palette** (matches index.html): outline `#0b1220`, patient shirt `#F59E0B`, trousers `#475569`, healthy skin `#E8B48A`, pale skin `#D6C3B0`, very pale skin `#BFB5AE`, accent red `#E11D48` (a few pixels at most).
- **Consistency.** Make the patient once, then reuse that character, or its seed or reference image, for every patient animation. Do the same for the rescuer and the nurse.
- **Style.** Calm and clinical, never scary. No visible wounds beyond a small bandage or gauze patch. No distressed faces on children.
- **Export.** A horizontal sprite sheet (frames left to right, no padding) as a PNG. Name it `cc_<id>_<w>x<h>_<frames>f.png`, for example `cc_cpr_64x64_4f.png`.

## Priority 1: animations that carry information

| # | id | Frames | Size | What it teaches in the game |
|---|---|---|---|---|
| 1 | `pt_breath` | 4 (loop, ~400 ms/frame) | 64×64 | Look at the chest: it rises and falls, so the patient is breathing. An unconscious patient who breathes normally goes into the recovery position (`f_recov`). |
| 2 | `pt_nobreath` | 2 (loop, ~600 ms/frame) | 64×64 | Same pose, but the chest does **not** move. Unresponsive and not breathing (or only gasping) means call 1669 and start chest compressions now (`q_unresp`). |
| 3 | `pt_shiver` | 4 (loop, ~120 ms/frame) | 64×64 | Shivering after a long time in flood water means hypothermia. Remove wet clothes and wrap in something dry; no heat lamp or fire close by (`f_hypo`). |
| 4 | `pt_smoke_cough` | 6 (loop, ~150 ms/frame) | 64×64 | Coughing with soot after smoke means move them to fresh air and call 1669 if breathing is hard (`w_smoke`). |
| 5 | `rs_cpr` | 4 (loop, timed to 110/min) | 64×64 | Straight arms, heel of the hand on the centre of the chest, a full push and full release. The rhythm teaches 100–120 per minute (CPR minigame). |
| 6 | `rs_press` | 4 (loop, ~240 ms/frame) | 48×48 | Two hands press gauze firmly on a forearm wound and hold. This is direct pressure, the first step for heavy bleeding (`q_bleed`). |
| 7a | `ns_talk` | 4 | 48×48 | Coach nurse talking: plays while a coach line is on screen. |
| 7b | `ns_point` | 4 | 48×48 | Coach nurse pointing right: draws the eye to the next item or zone in guided mode. |
| 7c | `ns_thumb` | 4 | 48×48 | Coach nurse thumbs-up: a correct step or the end of a case. |

### Prompts

**1. `pt_breath`: patient breathing**
```
pixel art, side view, no blood, no gore, transparent background, adult Thai man lying flat on his back on the ground, head to the left, eyes closed, orange t-shirt (#F59E0B), slate grey trousers (#475569), healthy skin tone (#E8B48A), dark outline (#0b1220), calm normal breathing: chest and belly slowly rise and fall, 4-frame seamless loop, only the torso moves, 64x64 sprite, limited 16-colour palette
```

**2. `pt_nobreath`: patient not breathing**
```
pixel art, side view, no blood, no gore, transparent background, the same adult Thai man lying flat on his back, head to the left, eyes closed, mouth slightly open, pale grey skin tone (#BFB5AE), orange t-shirt (#F59E0B), slate grey trousers (#475569), dark outline (#0b1220), completely still chest with no breathing movement, 2-frame loop where only a few hair pixels shift, 64x64 sprite, limited 16-colour palette
```

**3. `pt_shiver`: shivering (hypothermia)**
```
pixel art, side view, no blood, no gore, transparent background, adult Thai woman sitting on the ground hugging her knees, soaked wet clothes with water drips, pale skin (#D6C3B0), bluish lips, small sweat-drop style water pixels falling, strong shivering: body jitters 1 pixel left and right, 4-frame loop, dark outline (#0b1220), 64x64 sprite, limited 16-colour palette
```

**4. `pt_smoke_cough`: coughing in smoke**
```
pixel art, side view, no blood, no gore, transparent background, adult Thai man bent forward coughing, one hand covering his mouth, small grey soot marks on cheek and shirt, light grey smoke puffs drifting past his face, orange t-shirt (#F59E0B), dark outline (#0b1220), coughing cycle: upright, hunch, cough with shoulders jerking, recover, 6-frame loop, 64x64 sprite, limited 16-colour palette
```
<!-- TODO-VERIFY: do not show "crawl low under smoke" as the lesson. docs/research-real-cases.md B6 marks it as unconfirmed. -->

**5. `rs_cpr`: rescuer chest compressions**
```
pixel art, side view, no blood, no gore, transparent background, rescuer kneeling beside a patient lying on his back, rescuer wears teal medical scrubs (#0D9488) with darker teal shadows (#0f766e), arms locked straight, shoulders directly above the hands, heel of one hand on the centre of the chest with the other hand stacked on top, chest compressions: frame 1 up, frame 2 pushing down, frame 3 fully down with the chest visibly compressed, frame 4 chest fully recoils, 4-frame loop, patient in orange t-shirt (#F59E0B), dark outline (#0b1220), 64x64 sprite
```
Play it on a timer, not on the 120 ms tick: 110 per minute is 545 ms per compression, so about 136 ms per frame.

**6. `rs_press`: pressing a wound**
```
pixel art, side view, close-up, no blood, no gore, transparent background, two rescuer hands in blue nitrile gloves with teal scrub sleeves (#0D9488) coming in from the bottom of the frame, pressing a folded white gauze pad firmly onto a forearm, small white bandage, at most two tiny red pixels at the edge of the gauze, press cycle: hands lower, press down with a 1-pixel squash, hold, slight release, 4-frame loop, dark outline (#0b1220), 48x48 sprite
```

**7. Coach nurse (one character, three animations)**

Base description (start every nurse prompt with it, then add one action line):
```
pixel art, side view, no blood, no gore, transparent background, friendly Thai female nurse, upper body bust, white nurse cap with a small red cross (#E11D48), dark brown hair (#7c3f1d), skin (#fcd9b6), teal medical scrubs (#0D9488) with darker teal shadow (#0f766e), dark outline (#0b1220), 48x48 sprite, limited 16-colour palette,
```
- **7a `ns_talk`:** `talking: mouth opens and closes, small head bob, eyebrows raise once, 4-frame loop`
- **7b `ns_point`:** `pointing to the right with her right arm extended, index finger out, small forward lean, 4 frames ending on the held point`
- **7c `ns_thumb`:** `smiling and giving a thumbs-up, arm raises from the side to the thumbs-up, tiny sparkle pixel near the thumb on the last frame, 4 frames`

## Priority 2: story beats

| # | id | Frames | Size | What it teaches in the game |
|---|---|---|---|---|
| 8 | `amb_arrive` | 6 (play once, then loop the last 2) | 96×48 | Ends every level: you called 1669, kept the patient safe, and help arrived. Shows the payoff of calling early. |
| 9 | `pt_recovered` | 4 (loop) | 64×64 | The "หายดี" epilogue: the hero always recovers, and the stars only change the recovery time. Positive closure, never a death scene. |

**8. `amb_arrive`: ambulance arriving**
```
pixel art, side view, no blood, no gore, transparent background, white Thai emergency ambulance van driving in from the left and stopping, orange and red stripe along the side, a small blue and red light bar on the roof, the number 1669 on the side panel, siren lights alternate red (#E11D48) and blue (#38bdf8) every frame with a soft glow halo, frames 1-4 drive in with wheel rotation and a slight body bounce, frames 5-6 stopped with the lights still flashing, dark outline (#0b1220), 96x48 sprite
```

**9. `pt_recovered`: "หายดี" pose**
```
pixel art, side view, no blood, no gore, transparent background, the same adult Thai man from the patient sprites now standing, healthy skin (#E8B48A), orange t-shirt (#F59E0B), a clean white bandage on the forearm, big smile, waving one hand while a rescuer in teal medical scrubs (#0D9488) stands beside him giving a thumbs-up, gentle 1-pixel bob, 4-frame loop, dark outline (#0b1220), 64x64 sprite
```

## Priority 3: ambience (overlays, loop forever)

| # | id | Frames | Size | Level |
|---|---|---|---|---|
| 10 | `fx_dust` | 6 | 96×64 | lv0 earthquake: dust and small debris falling from the top. |
| 11 | `fx_flood` | 8 | 96×16 (tile horizontally) | lv1 flood: water surface rising and lapping; move the strip up slowly in code. |
| 12 | `fx_fire` | 6 | 16×24 | lv2 fire: a single flame that can be placed several times. |
| 13 | `fx_smoke` | 8 | 96×64 | lv2 fire: smoke drifting across the scene. |

```
10. pixel art, side view, no blood, no gore, transparent background, falling concrete dust and a few small grey debris chips drifting down from the top edge, light grey (#d6d3d1) and stone (#a8a29e) particles, sparse, seamless 6-frame loop, 96x64 overlay
11. pixel art, side view, no blood, no gore, transparent background, muddy flood water surface strip, small waves and white foam pixels moving left to right, sky blue (#38bdf8) to deep blue (#0284c7), horizontally tileable, seamless 8-frame loop, 96x16
12. pixel art, side view, no blood, no gore, transparent background, single campfire-style flame flickering, red (#dc2626) outer, orange (#f97316) middle, yellow (#fde047) core, seamless 6-frame loop, 16x24
13. pixel art, side view, no blood, no gore, transparent background, soft grey smoke clouds drifting slowly from left to right, dithered semi-transparent edges, dark grey (#475569) and light grey (#94a3b8), seamless 8-frame loop, 96x64 overlay
```

## How to drop it into the game

1. **Base64 the PNG** (keep sheets small; a 4-frame 64×64 sheet with a limited palette is only a few KB):
   ```bash
   # Git Bash
   base64 -w0 cc_cpr_64x64_4f.png > cpr.b64
   # any OS with Node
   node -e "console.log(require('fs').readFileSync(process.argv[1]).toString('base64'))" cc_cpr_64x64_4f.png
   ```
2. **Put it in the module that owns the scene** (for example `js/cpr.js`), not in index.html:
   ```js
   const SPR = {};
   function sheet(id, b64, fw, fh, n, ms) { const i = new Image(); i.src = 'data:image/png;base64,' + b64; SPR[id] = { i, fw, fh, n, ms }; }
   sheet('rs_cpr', 'iVBORw0KGgo…', 64, 64, 4, 136);   // 110/min → 136 ms per frame
   ```
3. **Slice frames with `drawImage`** inside the existing canvas loop. The close-up canvas is `#cu` (48×32) and is redrawn every 120 ms; scenes are `canvas[data-scene]`. `CU[art](R, P, s)` gets no context, so take it from the canvas:
   ```js
   function drawSpr(ctx, id, x, y, scale = 1, t = performance.now()) {
     const a = SPR[id]; if (!a || !a.i.complete) return;          // not loaded yet: skip, never throw
     const f = Math.floor(t / a.ms) % a.n;                          // time-based, independent of the 120 ms tick
     ctx.imageSmoothingEnabled = false;
     ctx.drawImage(a.i, f * a.fw, 0, a.fw, a.fh, x, y, a.fw * scale, a.fh * scale);
   }
   // inside CU.myArt(R, P, s): draw the pixel background with R/P first, then
   drawSpr($('cu').getContext('2d'), 'pt_breath', 8, 0, 0.5);       // 64×64 drawn at 32×32 on the 48×32 canvas
   ```
4. **Keep the R/P art as the fallback.** If the image has not loaded, draw the old pixels so the game never shows a blank patient.
5. **Respect reduced motion.** If `matchMedia('(prefers-reduced-motion: reduce)').matches`, draw frame 0 only. Keep the breathing and not-breathing pair animated anyway, because the movement is the lesson.
