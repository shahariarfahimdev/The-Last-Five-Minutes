# Credits and sources

[Back to the game overview](../../README.md) · [Play the published edition](https://shahariarfahimdev.github.io/The-Last-Five-Minutes/)

## Development

**Shahariar Fahim** directed *The Last Five Minutes* and edited the village houses and other parts of the game in RPG Maker MV. He used [OpenAI Codex](https://openai.com/codex/) for the first playable build, eleven custom plugins and later revisions to maps, events, dialogue, combat and puzzles. Codex also ran automated tests and prepared documentation.

## Plugins

RPG Maker MV supplied [Community_Basic.js](../../web/js/plugins/Community_Basic.js) by the **RM CoreScript team** and [CustomLogo.js](../../web/js/plugins/CustomLogo.js) by **nz_prism**. Both match the installed MV distribution. The [plugin manifest](../../web/js/plugins.js) lists all 13 enabled scripts in load order.

| Project scripts | Role |
| --- | --- |
| [LastFiveMinutesMV](../../js/plugins/LastFiveMinutesMV.js) | Dialogue, staged battles, chamber clock and retry |
| [LFMQuest](../../js/plugins/LFMQuest.js) | Waymarks, journal digits and PIN entry |
| [LFMCombat](../../js/plugins/LFMCombat.js) | Targeting and impact effects |
| [LFMForest](../../js/plugins/LFMForest.js) | Tiger patrols, footprints and guides |
| [LFMBattleInterface](../../js/plugins/LFMBattleInterface.js) | Turn order, commands and gauges |
| [LFMRoute](../../js/plugins/LFMRoute.js) | Area maps, progress and recovery |
| [LFMHollow](../../js/plugins/LFMHollow.js) | Village lighting and title lettering |
| [LFMChronicle](../../js/plugins/LFMChronicle.js) | Journal, checkpoints and results |
| [LFMJourney](../../js/plugins/LFMJourney.js) | Bridge, cave mechanisms, chamber puzzles and return home |
| [LFMStoryDirector](../../js/plugins/LFMStoryDirector.js) | Cinematics, settings and credits |
| [LFMAscension](../../js/plugins/LFMAscension.js) | Skills, cooldowns and boss phases |

## Art and sound

The Windows distribution uses RPG Maker MV’s stock tiles, sprites, effects, icons and audio. The project art notes identify OpenAI ImageGen contributions to nine files, including the title illustration, battle art, portraits and animal walk cycles. The artist behind Peter’s reference image and the individual creators of 24 other graphics remain unverified. The [artwork directory](../../web/img/) preserves the project copies.

## Engine and software

RPG Maker MV © Gotcha Gotcha Games Inc./YOJI OJIMA 2015. The game uses MV CoreScript, PixiJS and its rendering extensions, FPSMeter, LZ-String, inline video helpers and the M+ font. The Windows edition runs on NW.js.

- [Full credits and license notices](credits.txt) include third-party authors, source links and attribution limits.
- [Windows file index](Source_Index.txt) groups the packaged files by origin.
- [Engine and asset terms](https://www.rpgmakerofficial.com/en/support/rule/) cover RPG Maker materials.
