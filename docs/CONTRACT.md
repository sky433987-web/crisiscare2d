# CrisisCare 2D: module contract (v1, 2026-12-06)

Only the main session edits `index.html`. Each module is a plain classic script in its own file and registers itself through the globals below. A missing or broken module must never break the game, so every module wraps its top-level code in `try { … } catch (e) { console.warn(…) }`.

## Load order (end of `<body>`, after the inline main script)

```html
<script src="js/config.js"></script>
<script src="js/art.js"></script>
<script src="js/cases-flood.js"></script>
<script src="js/stories.js"></script>
<script src="js/cpr.js"></script>
<script src="js/sos.js"></script>
<script src="js/telemetry.js"></script>
<script>boot()</script>
```

- These are classic scripts, not ES modules, so the main script's top-level `const` and `let` are shared global bindings.
- Use bare names (`CASES`, `G`), never `window.CASES`: top-level `const` and `let` are not window properties.
- A module may add its own globals on `window` (for example `window.CCBeat`, `window.CCT`, `window.CC_CFG`).

## Globals from main

### Read
`G` (current run), `S` (`S.screen`, `S.diff`), `LV`, `DIFF`, `VERSION`, `GW=48`, `GH=32`.

### Call
| Function | Notes |
|---|---|
| `go(name, patch)`, `render()` | Screen changes |
| `$(id)` | Element by id |
| `sprite(rows, scale, pal=PAL)` | Returns an inline SVG string |
| `bar(v0to100, color)` | Returns HTML for a 10-segment bar |
| `modal(html, borderColor)` | Full-dim overlay inside `#mod` |
| `card(html, borderColor)` | Light overlay inside `#mod` |
| `BTN(bg, text, onclickJs, textClass)` | Returns pixel button HTML |
| `cap(a,b,v)`, `shuf(arr)` | Clamp; shuffled copy |
| `vib(pattern)` | Safe `navigator.vibrate` |
| `penFor()` | Vitals penalty for the current difficulty |
| `ls.get(k)`, `ls.set(k, v)` | localStorage with prefix `cc2d_`; never throws |
| `caseById(id)` | Searches `CASES` at call time; returns the case object or `null` |

### Extend (add, don't replace)
- `CASES[lv]`: `push` new case objects, each with a unique `id`.
- `ITEMS`: add 12×12 item icons. New keys are prefixed (`fl_…`).
- `CU`: add close-up draw functions.
- `PAL`: you may add new single-letter colour keys. Never change existing ones.
- `SCREENS`: add new screens (for example `SCREENS.sos`).
- `MINIGAMES`, `STORIES`: see below.

### Event bus
`CC.on(evt, fn)` and `CC.emit(evt, data)`. Handlers are wrapped in try/catch.

## Existing case ids

| Level | Ids |
|---|---|
| lv0, earthquake | `q_bleed` (drag, guided first case), `q_frac` (mc), `q_unresp` (mc: unconscious, not breathing → call 1669 + CPR) |
| lv1, flood | `f_recov` (mc: recovery position), `f_hypo` (mc), `f_abr` (mc) |
| lv2, fire | `w_burn`, `w_smoke`, `w_sdr` (all mc) |

- `mc` cases: `{id, s, o:[[text, 1|0, riskIfWrong]...], st:[4], tip}`.
- `drag` cases: see the next section.

## Drag case shape (engine in main; see `q_bleed` in index.html)

```js
{id, kind:'drag', art:'elec', who:'ชื่อ', s:'อาการ 1-2 บรรทัด',
 zones:{key:[x,y,w,h], ..., body:[x,y,w,h]},   // 48×32 grid; body = whole patient area (decoys count only here)
 steps:[{item, zone, hold?:seconds, coach:'guided hint (html)', holdCoach?, real?:'ชีวิตจริง: …', early?:'why this step must come first', ok:'feedback'}],
 decoys:{itemKey:'risk text, max 2 short sentences'},
 st:['4 real-life steps, one mentions 1669'], tip:'…'}
```

- **Close-up art.** `CU[art](R, P, s)` draws on a 48×32 canvas. `R(x,y,w,h,color)` and `P(x,y,color)` draw pixels. `s` is `{t, vit, done, placed, pressing, fx}`:
  - `t` increments every 120 ms
  - `vit` 0–100 drives the face colour: ≥70 `#E8B48A`, 40–69 `#D6C3B0`, <40 `#BFB5AE` with eyes closed
  - `done` is the item keys already applied
  - `placed`: the item for a `hold` step is on, waiting for the hold
  - `pressing`: the player is holding
  - `fx`: the decoy key just used, so you can show its consequence while the risk card is open
- **Style.** Only a few red pixels; no gore. Rescuer hands come from the bottom of the frame; the teal sleeve is `#0D9488`.
- **Item icons.** `ITEMS[key] = {n:'ชื่อไทยสั้น', a:[12 strings × 12 chars]}`, using `PAL` letters:
  - `w` `#f8fafc`, `r` `#E11D48`, `R` `#9f1239`, `g` `#94a3b8`, `d` `#475569`, `k` `#1e293b`
  - `y` `#fde047`, `o` `#fb923c`, `b` `#38bdf8`, `c` `#0369a1`, `t` `#14b8a6`
  - `.` is transparent

## Minigames (`kind` other than `mc` and `drag`)

```js
MINIGAMES[kind] = { timed:false, mount(el, c, api){...}, unmount(){...} };
```

- **What main renders.** The HUD (case number, clock, vitals and risk bars), then a coach strip (nurse face, `c.s`, and `#coach`), then `<div id="mg">` (the minigame owns it; about 420 px tall fits a 375×812 phone with no scroll), then `#mod`.
- **Timer.** `timed:false` means there is no countdown and the clock shows "ฝึก".
- **What `api` provides.**
  - `api.guided`: `true` in easy mode or on first play. Show hints, fade them out.
  - `api.locked()`: `true` while a card or modal is open. Ignore input.
  - `api.coach(html)`: sets the coach line.
  - `api.step()`: one correct sub-step (small vibration). Optional.
  - `api.mistake(text, key)`: counts a mistake, lowers vitals, shows a short risk card and pauses; `locked()` is true until the player closes it.
  - `api.done({stars:1|2|3, acc?:0-100, note?})`: finished. Main scores it (3★ = 100, 2★ = 70, 1★ = 50; survival 1 / .75 / .5), shows the result modal with `c.st` and moves on. Main calls `unmount()` before the next render.
- **Minigame case shape.** `{id, kind:'cpr', who, s, st:[4], tip, ...game-specific fields}`.

## Stories (one character per level, based on a real incident)

```js
STORIES.push({
  id:'flood11a', lv:1, title:'…',
  incident:{when:'…', where:'…', fact:'2-3 factual sentences', src:'https://…'},
  hero:{name:'พี่ต้น', age:34, role:'…'},          // always fictional
  intro:['2-3 short lines'],
  chapters:[{id:'f_elec', bridge:'1 line shown before this chapter', s?:'override symptom text'}],
  epilogue:{3:'…', 2:'…', 1:'…'},                   // always recovers; stars change recovery time only
  qz:[{q:'…', o:[['correct',1],['wrong',0],['wrong',0]]}]   // 5 questions; option lengths within ~30%
});
```

Main builds the run from `chapters` using `caseById`. `who` becomes `hero.name`, and `ch.s` overrides `s`.

## Events main emits (telemetry listens)

| Event | Data |
|---|---|
| `screen` | `{name}` |
| `rendered` | `{name}` (after each render; modules bind handlers here) |
| `quiz` | `{kind:'pre'\|'post', story, qid, pick, ok}` (`pick` = index in the original, unshuffled options) |
| `quiz_done` | `{kind, story, score, n}` |
| `mistake` | `{story, case, type:'decoy'\|'order'\|'mc'\|'timeout'\|'mg', key}` |
| `case_done` | `{story, case, kind, stars, mistakes, ms, acc}` |
| `run_done` | `{story, stars, ms, pct}` |
| `new_player` | `{}` |
| `pause` | `{hidden}` |

## Screens from modules
- `SCREENS.sos = () => htmlString`.
- Bind handlers in `CC.on('rendered', e => e.name === 'sos' && …)`.
- Clean up in `CC.on('screen', e => e.name !== 'sos' && …)`.
- Main shows the SOS button on the menu when `SCREENS.sos` exists, and opens SOS at boot when `location.hash === '#sos'`.

## Rules for every module
- Thai UI. Text ≥12 px. Tap targets ≥48 px. One thumb, portrait. Reuse the pixel look (`.px` and `.pbtn` classes, colours from GDD §10).
- Medical text comes only from `docs/research-real-cases.md`. Anything not verified there carries a `TODO-VERIFY` comment.
- No personal data. No GPS sent anywhere. No network calls except telemetry to the configured Apps Script URL.
- Don't edit `index.html`, don't commit, don't delete other people's files.
