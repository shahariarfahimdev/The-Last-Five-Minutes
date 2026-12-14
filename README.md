# The Last Five Minutes

**Cinematic Edition · A fantasy RPG by Shahariar Fahim**

Peter wakes in Emerald Hollow to a journey that ends in a five-minute race to restore the Heart. Explore the village, recover four digits from waymarks along the route, and use what you learned to unlock the Final Chamber. Start a new game and the chamber code changes.

## Play online

**[Launch The Last Five Minutes — Browser Edition](https://shahariarfahimdev.github.io/The-Last-Five-Minutes/)**

No installation required. Open the game in a modern browser and choose **New Game**. The GitHub Pages deployment has succeeded; full browser gameplay testing is pending.

[Deployment status](https://github.com/shahariarfahimdev/The-Last-Five-Minutes/actions/workflows/pages.yml) · [Report a bug](https://github.com/shahariarfahimdev/The-Last-Five-Minutes/issues)

## Play on Windows

[Download the Cinematic Edition for Windows](https://github.com/shahariarfahimdev/The-Last-Five-Minutes/releases/download/v1.0.0/The-Last-Five-Minutes-Windows.zip) · [Release notes](https://github.com/shahariarfahimdev/The-Last-Five-Minutes/releases/tag/v1.0.0)

1. Extract the entire Windows game ZIP.
2. Open the `TheLastFiveMinutes` folder and launch `Game.exe`. `Play.cmd` is an alternate launcher.
3. Choose **New Game** to see the opening and generate a fresh chamber code.

Keep the files from the archive together. The Windows build includes its own NW.js runtime.

![The Last Five Minutes Cinematic Edition title screen](docs/screenshots/title-screen.png)

| Action | Control |
| --- | --- |
| Move | Arrow keys |
| Dash | Hold Shift while moving |
| Interact or confirm | Enter, Z, or Space |
| Field menu or back | Esc or X |
| Move or select with a pointer | Click or tap a destination or menu choice |

Open **Settings** for separate audio levels and a **Reduce Flashes** option. The bedside journal and travel satchel are a good place to start. Outside, look for the Elder at the central shrine.

## What I built

- **A route through 12 maps.** Village conversations teach battle mechanics and supply clues for the journey through the forest, caverns, and Final Chamber. The field menu includes a journal and maps that update with discoveries.
- **A puzzle that changes each run.** Four numbered waymarks reveal a fresh chamber PIN. The journal records the digits as you find them, so you can focus on navigating and interpreting clues.
- **A phase-aware countdown.** The final clock runs during exploration and combat decisions. It pauses in menus, cutscenes, and locked battle animations. Incorrect seal and relay answers cost time.
- **A repeatable final encounter.** The chamber combines a seal, generators, a signal puzzle, and a multi-phase guardian. **Retry Final Chamber** restores the chamber entry state and supplies so a failed attempt can be retried without replaying the route.

## Implementation

The project uses RPG Maker MV 1.6.3 with JavaScript plugins and JSON map data. `LFMJourney.js` handles route events and chamber mechanisms, `LFMQuest.js` handles the waymark puzzle, and `LFMChronicle.js` implements the journal and checkpoints. `LastFiveMinutesMV.js` handles the final countdown and staged battles, while `LFMAscension.js` extends combat progression and the guardian encounter.

Use `js/plugins/` to explore the gameplay code and `data/` to inspect map layouts and events. `Map001.json` is Emerald Hollow and `Map007.json` through `Map012.json` are the village interiors. To edit or playtest, open the original full project in RPG Maker MV. The source snapshot requires that full project to run in the editor.


## Player guide

- Read Peter's bedside journal and travel satchel, then visit the Elder at the central shrine.
- Speak to cottage residents for supplies, combat lessons and clues. The village well restores HP and MP.
- Open Journal and Maps frequently. Four numbered waymarks reveal a randomized chamber PIN, also recorded under Item > Key Item.
- Attack uses your weapon; Magic and Techniques consume their indicated resources. Guard reduces damage and recovers MP. Use Item or the field Heal command to recover.
- Cross the bridge in Tiger's Territory, follow Forest Trail waymarks and bring the cavern calibration.
- In Shadow Cave, interact with an orange brazier to light the torch. Pull the west counterweight lever before the east. The Dusk Sentinel guards the final digit.

### Final chamber rules

The five-minute countdown begins after the Engineer's briefing. Exploration and combat decisions consume time; menus, cutscenes and locked battle animations pause it. Incorrect seal answers cost 45 seconds; incorrect relay answers cost 30 seconds. Open the seal, restore three generators, reproduce the signal recorded in the Journal, defeat the Chronos Guardian, vent the core and restore the Heart.

Manual saves are available outside the timed attempt. Retry Final Chamber restores the entry state and supplies. After victory, use the return relay and visit the Elder.

## Browser deployment

The browser export is included in `web/`, with its own entry point and runtime assets. GitHub Pages uses GitHub Actions to publish that directory. For local testing, run `python -m http.server 8080 --directory web` and open http://localhost:8080. For Vercel, select Other, root directory web, no build or install command, and output directory `.`. For GitHub Pages, publish the web directory using a Pages Actions workflow.

GitHub Pages: [Launch browser edition](https://shahariarfahimdev.github.io/The-Last-Five-Minutes/). Vercel deployment is pending; `web/vercel.json` contains the static hosting configuration.

## Developer

**Shahariar Fahim** · [GitHub profile](https://github.com/shahariarfahimdev)

## Credits

**Game design and development** by Shahariar Fahim. The game uses RPG Maker MV with stock engine assets and game-specific illustrations, including AI-assisted portraits, battle artwork, sprites, and title art.

RPG Maker MV © Gotcha Gotcha Games Inc./YOJI OJIMA 2015. RPG MAKER is a trademark of Gotcha Gotcha Games Inc. The engine, its materials, and bundled third-party components retain their respective terms. [RPG Maker terms](https://www.rpgmakerofficial.com/en/support/rule/)
