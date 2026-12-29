# Carga

A minimalist workout logger that runs in the browser and installs like an app. Available in Portuguese, English and Spanish.

**Live app:** https://nixy-06.github.io/Carga-/

## Features

- Log sets, reps and weight during a session, in kg or lb
- Drop sets, cluster sets, myo-reps, rest-pause, sets to failure and supersets
- "Machine busy" button that suggests a substitute without changing your routine
- Goals for heaviest weight, estimated 1RM, body weight, weekly workouts and weekly cardio minutes
- Cardio logging (11 types) with stopwatch and HIIT interval timer
- Unilateral exercises, logged left and right
- Shareable monthly summary image
- YouTube search link to check exercise form
- Import your history from Hevy, Strong, FitNotes or a spreadsheet (CSV)
- Backup reminder
- Create and edit your own splits, or start from a preset
- Import a routine from plain text, a photo or a PDF (on-device OCR, with a review screen)
- History, charts, personal records and weekly sets per muscle
- Detailed muscle map with 22 regions and last-trained view, in 2D or as a rotatable 3D model
- Plate calculator, per-exercise rest time and CSV export
- Load progression suggestions, optional reps in reserve (RIR) and deload weeks
- Ghost mode to compare with your last session
- Exercise library with instructions (67 exercises)
- Rest timer, configurable warm-up sets, streaks and milestones
- Selectable themes and animations
- Works offline: the app opens from the device and asks before applying an update; the photo/PDF reader can be downloaded in Settings (about 12 MB)

## Install

Open the live app on your phone, then:

- **Android (Chrome, Brave):** menu → *Add to Home screen* or *Install app*
- **iOS (Safari):** Share → *Add to Home Screen*

## Data and privacy

There is no account and no server-side storage: your data stays in your browser. Clearing site data erases it, so export a backup from the settings screen now and then.

## Run locally

No build step. Photo and PDF import load Tesseract.js and PDF.js from jsDelivr on demand.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The whole app (HTML, CSS and JavaScript) |
| `manifest.json` | PWA metadata |
| `sw.js` | Service worker for offline use |
| `musculos-v1.glb` | 3D muscle model (see credits below) |
| `icon-192.png`, `icon-512.png` | App icons |

## Credits

The 3D muscle model is adapted from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) and BodyParts3D, via [hoik-muscle-model](https://github.com/kalibismail/hoik-muscle-model), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). That license covers the model, not the rest of the app.
