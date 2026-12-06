# CrisisCare 2D

A pixel-art game for practising first aid during disasters (earthquake, flood, fire). Play it on your phone in Thai: you learn as you play, with no long tutorial. Each level is based on a real incident in Thailand, and you help one character until they recover.

Built for **SBAC Hack the Crisis: Code for a safe world**.

## Play

| What | Link |
|---|---|
| Play the game | https://sky433987-web.github.io/crisiscare2d/ |
| Pitch on stage (straight into พี่ต้น's flood story, easy mode, no pre-test) | https://sky433987-web.github.io/crisiscare2d/?demo=1 |
| Booth mode (a "ผู้เล่นใหม่" (new player) button so one device can be shared) | https://sky433987-web.github.io/crisiscare2d/?booth=1 |
| SOS mode for a real emergency | https://sky433987-web.github.io/crisiscare2d/#sos |
| Booth dashboard (laptop or big screen) | https://sky433987-web.github.io/crisiscare2d/booth/ |
| Booth dashboard with sample data | https://sky433987-web.github.io/crisiscare2d/booth/?demo=1 |

On a phone, choose "Add to Home Screen" to install it like an app. It plays offline after the first visit.

## Features

- **Guided first case.** A ghost hand shows what to drag, and the hints fade out as the player gets it. There is no how-to-play screen to read first.
- **Drag & Treat.** Drag items from the first-aid bag onto the patient in the right order. Some items are common myths (pliers, alcohol, a tourniquet for a snakebite…) and show what goes wrong.
- **Stories from real incidents.** Each level has its own fictional character, injured several times in a row, with a recovery bar that ends at "หายดี" (fully recovered).
  - `quake25`: the 2025 earthquake felt in Bangkok
  - `flood11a`: the 2011 flood
  - `flood11b`: Mae Sai, 2024
  - `fire_north`: northern forest fires, 2023
- **CPR in rhythm.** Tap the chest at 100–120 presses per minute. Pillow mode uses the phone's motion sensor to count presses on a real pillow.
- **SOS.** Call 1669, a CPR beat helper, step cards for each symptom, and a script of what to tell 1669.
- **Learning measurement.** A pre-test and post-test for each story, shown on the booth dashboard.
- **Privacy.** No names, no GPS. Data is sent only if `sheetUrl` is set, and players can turn it off at any time.

## Run locally

```powershell
python -m http.server 8765
```

Then open http://localhost:8765/?nosw. `?nosw` turns off the service worker so you always see the latest code; use `?sw=1` to test offline mode on localhost.

Other URL options: `?cprtest` adds CPR test helpers (`__cprtest.sim(110,30)`). `?booth=0` turns booth mode off.

## Folder layout

| File | What it is |
|---|---|
| `index.html` | Main game: screens, the drag & treat engine, story mode, the original cases and quiz |
| `js/config.js` | **The only settings file.** `sheetUrl`, event name, consent mode, pitch story |
| `js/art.js` | Pixel art at 96×64 (Endesga 32-based palette, automatic outlines): the disaster scenes, the four drag close-ups (electrocution, AED, bleeding, snakebite) and the 16×16 item icons. If it fails to load, the game falls back to the original art |
| `js/cases-flood.js` | Flood-level cases: electrocution in flood water, AED, snakebite |
| `js/stories.js` | The 4 stories from real incidents, with a quiz for each |
| `js/cpr.js` | CPR minigame and pillow mode |
| `js/sos.js` | SOS screen |
| `js/telemetry.js` | Anonymous play statistics sent to Google Sheets |
| `booth/` | Booth dashboard (`index.html`) and the Google Apps Script backend (`Code.gs`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA (installable, works offline) |
| `docs/CONTRACT.md` | Rules for how the modules connect to `index.html` |
| `docs/research-real-cases.md` | Sources for the real incidents and the first-aid guidance |
| `docs/pixellab-prompts.md` | Prompts for making animations in PixelLab |

## Turn on booth statistics

Follow [booth/DEPLOY.md](booth/DEPLOY.md):
1. Create a Google Sheet.
2. Paste in `Code.gs`.
3. Deploy it as a Web app.
4. Copy the URL ending in `/exec` into `sheetUrl` in `js/config.js`, then push.

## Medical content

- All first-aid text comes from `docs/research-real-cases.md`.
- Anything not yet confirmed carries a `TODO-VERIFY` comment in the code. Search for it to find every point a nurse or Red Cross trainer should check before release.
- This game teaches the basics only. It does not replace a first-aid course. **In a real emergency, call 1669.**
