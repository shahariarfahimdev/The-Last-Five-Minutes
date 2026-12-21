# The Last Five Minutes

**Cinematic Edition** · A single-player fantasy RPG by [Shahariar Fahim](https://github.com/shahariarfahimdev)

**[▶ Play in your browser](https://shahariarfahimdev.github.io/The-Last-Five-Minutes/)**　 ·　 [Player guide](PLAYER-GUIDE.txt)　 ·　 [Credits](CREDITS.md)

The bells of Emerald Hollow have gone silent. Before dawn, a broken transmission wakes Peter with news that the Crystal Heart is failing. He can spend all morning asking neighbors for clues. Once the Engineer finishes the final briefing, he has **five minutes** to save the valley.

<p align="center">
  <a href="https://shahariarfahimdev.github.io/The-Last-Five-Minutes/">
    <img src="docs/screenshots/title-screen.png" width="620" alt="Play The Last Five Minutes — Emerald Hollow at dawn">
  </a>
</p>

## Start in Emerald Hollow

Choose **New Game**, check the satchel beside Peter’s bed and walk south through the door. Look for the Elder at the shrine. Before you leave the village, read the first waymark.

| Emerald Hollow | Crystal Caverns |
| :---: | :---: |
| ![Peter in the village square](docs/screenshots/village.png) | ![The crystal pillars inside the caverns](docs/screenshots/caverns.png) |
| **The route through the valley** | **The Chronos Guardian** |
| ![The world map with discovered waymarks](docs/screenshots/route.png) | ![Peter choosing a command during the final battle](docs/screenshots/guardian.png) |

## What changes on each run

A new adventure generates a four-digit PIN. Each waymark reveals one digit, and the **Journal** keeps the discoveries in order. Across 12 maps, Peter follows tiger tracks, tunes crystal pillars and learns how to restore power to the Heart.

In the Final Chamber, time passes while you move or choose a battle command. Dialogue, field menus and locked battle animations pause the clock. A wrong seal answer costs 45 seconds. A missed relay costs 30. **Retry Final Chamber** restores the supplies you brought in.

## Controls

| Action | Input |
| --- | --- |
| Move or choose a command | Arrow keys |
| Dash | Hold Shift while moving |
| Talk, examine or confirm | Enter, Z or Space |
| Open the field menu or go back | Esc or X |
| Walk to a tile or select a command | Click or tap |
| Turn a Journal page | Q or W |

The browser link opens the published edition. The screenshots show the Windows build on this branch. For Windows, extract the complete game ZIP and open `TheLastFiveMinutes/Game.exe`. See the [player guide](PLAYER-GUIDE.txt) for saving, checkpoints and troubleshooting.

## Run this branch locally

With Python 3 installed, run the following command from the repository root.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open [localhost:8080](http://127.0.0.1:8080/) in a browser. The [web folder](web/) contains the playable export. The repository root contains a source snapshot for reviewing map events and JavaScript.

## Inside the project

| System | Source |
| --- | --- |
| Village, dungeons and interiors | [RPG Maker MV map data](data/) |
| Waymarks and the keypad | [LFMQuest.js](js/plugins/LFMQuest.js) |
| Journal and checkpoints | [LFMChronicle.js](js/plugins/LFMChronicle.js) |
| Chamber mechanisms and homecoming | [LFMJourney.js](js/plugins/LFMJourney.js) |
| Countdown and retries | [LastFiveMinutesMV.js](js/plugins/LastFiveMinutesMV.js) |
| Combat phases and skill progression | [LFMAscension.js](js/plugins/LFMAscension.js) |

## Credits

[See full credits and sources](CREDITS.md) for development contributions, plugin authors, artwork, music, fonts and software licenses.
