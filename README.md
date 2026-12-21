# The Last Five Minutes

**Cinematic Edition · Shahariar Fahim · Windows v1.0.0-final**

The village bells have stopped. Peter has time to talk to his neighbors, prepare for the forest and work out why the Crystal Heart is failing. Once the Engineer finishes the briefing in the Final Chamber, he has five minutes to bring it back.

![Windows title screen](docs/screenshots/title-screen.png)

## Play on Windows

1. Extract the entire `The_Last_Five_Minutes_Windows.zip` into a writable folder.
2. Open `TheLastFiveMinutes` and double-click `Game.exe`. The archive includes the NW.js player and the game assets.
3. Start a new game. Check Peter’s satchel, leave by the south door and find the Elder at the shrine.

Use the arrows to walk, Shift to dash, Enter to interact and Esc to open the field menu or go back. Check **Journal** for clues and **Maps** for the current destination. Save before the final briefing. The [player guide](PLAYER-GUIDE.txt) covers equipment, combat, checkpoints and troubleshooting.

## From the village to the Heart

![The route as shown in the field menu](docs/screenshots/route.png)

- Visit six village interiors and follow the road through Tiger’s Territory, Forest Trail, Crystal Caverns and Shadow Cave. There are twelve maps in all.
- Find four waymarks. Each supplies a digit of the PIN generated for this adventure. Review the digits in the Journal or on the Chamber PIN Note.
- Open the seal, power three generators and repeat the relay signal. Incorrect seal and relay responses cost 45 and 30 seconds respectively.
- Watch the Chronos Guardian’s cues. The clock runs while you choose an action and holds during locked battle animations, field menus and dialogue. After the battle, vent the core and activate the Heart. The return relay takes you back to Emerald Hollow.

![Peter faces the Chronos Guardian](docs/screenshots/guardian.png)

## How the game is organized

RPG Maker MV loads JSON map events and JavaScript plugins. In the Windows distribution, `package.json` starts `index.html` at 816 × 624. The editor project marker reads 1.6.3.

| Location | Contents |
| --- | --- |
| `data/` | Map data, including the village in Map001 and its interiors in Map007 through Map012 |
| `js/plugins/` | Project scripts. LFMQuest tracks digits, LFMChronicle keeps the journal and checkpoints, and LFMJourney handles mechanisms and homecoming. LastFiveMinutesMV owns the countdown. |
| `web/` | Browser distribution with its own database, assets and plugin manifest. See `web/data/System.json` for the menu configuration. |
| `docs/screenshots/` | Gameplay captures from Windows |

The root contains a source snapshot. Use the full private project for editing in RPG Maker MV. To preview the browser export locally, run `python -m http.server 8080 --bind 127.0.0.1 --directory web` and open <http://127.0.0.1:8080/>. The existing Pages workflow targets `web/`, which also holds the Vercel configuration.

## Release status and credits

An automated Windows playthrough reached the homecoming, credits and results. Testing on a separate PC without the editor and a complete browser playthrough remain open. The Windows archive is distributed separately. This branch has no new public release.

Shahariar Fahim directed the project and edited the village houses and other parts of the game in RPG Maker MV. He used OpenAI Codex for the initial build, eleven custom plugins and subsequent revisions. The game includes stock MV resources, project artwork and ImageGen contributions. Codex also performed automated testing and prepared the documentation. See [credits](credits.txt) for component sources and attribution limits and [the notice](NOTICE.md) for engine terms.
