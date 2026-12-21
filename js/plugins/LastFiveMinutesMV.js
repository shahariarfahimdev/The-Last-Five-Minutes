/*:
 * @plugindesc Speaker dialogue, staged battles, the chamber countdown and cave hazards.
 * @author The Last Five Minutes
 * @help Runs with the RPG Maker MV event commands in this project.
 * Dialogue uses a separate portrait box for each speaker. Story battles
 * stage Peter and his opponent together. The final countdown begins only
 * after the chamber guide finishes the briefing.
 */
(function() {
    "use strict";
    var LFM = window.LFM = {};
    var checkpoint = null;
    var CHAMBER = 5;

    function now() { return performance.now(); }
    function play(name) {
        AudioManager.playSe({name:name,volume:85,pitch:100,pan:0});
    }
    function game() { return $gameSystem; }
    function remaining() { return Math.max(0, game()._lfmDeadline - now()); }
    function inChamber() { return $gameMap && $gameMap.mapId() === CHAMBER && game(); }
    function active() { return inChamber() && game()._lfmDeadline > 0; }

    function reset() {
        for (var id = 30; id <= 35; id++) $gameSwitches.setValue(id,false);
        [40,81,82,83,90,91,105,106].forEach(function(id) { $gameSwitches.setValue(id,false); });
        game()._lfmRelayIndex = 0;
        game()._lfmPulseHitAt = 0;
        game()._lfmChamberStartedAt = 0;
        $gameVariables.setValue(2,0);
        game()._lfmFailed = false;
        game()._lfmWarning = false;
        game()._lfmWarningUntil = 0;
        game()._lfmWarningText = '';
        game()._lfmTimerTick = 0;
        game()._lfmClockPaused = false;
        game()._lfmStage = 0;
        game()._lfmLastPenaltyAt = null;
        game()._lfmPenaltyExpired = false;
        game()._lfmPrepared = true;
        game()._lfmTimerPending = true;
        game()._lfmTimerStartsAt = 0;
        game().disableSave();
        game()._lfmDeadline = 0;
    }

    LFM.startChamberCountdown = function() {
        if (inChamber() && game()._lfmTimerPending && !game()._lfmTimerStartsAt) {
            game()._lfmTimerStartsAt = now() + 650;
        }
    };

    LFM.chamberSeconds = function() {
        return active() ? Math.ceil(remaining() / 1000) : null;
    };

    LFM.clockPaused = function() { return active() && game()._lfmClockPaused; };
    LFM.penalize = function(seconds,reason) {
        if (!active()) return false;
        var stamp = now();
        if (game()._lfmLastPenaltyAt !== null &&
                game()._lfmLastPenaltyAt !== undefined &&
                stamp-game()._lfmLastPenaltyAt < 850) return false;
        game()._lfmLastPenaltyAt = stamp;
        game()._lfmMistakes = (game()._lfmMistakes || 0)+1;
        game()._lfmDeadline -= seconds*1000;
        game()._lfmPenaltyExpired = remaining() <= 0;
        game()._lfmWarningText = reason+'  •  −'+seconds+' SECONDS';
        game()._lfmWarningUntil = stamp+3450;
        play('Buzzer2');
        return true;
    };
    LFM.chamberStage = function() { return active() ? game()._lfmStage : 0; };

    LFM.powerReady = function() {
        return $gameSwitches.value(31) && $gameSwitches.value(32) && $gameSwitches.value(33);
    };
    function say(interpreter,lines) {
        $gameMessage.setFaceImage('',0);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        lines.forEach(function(line) { $gameMessage.add(line); });
        interpreter.setWaitMode('message');
    }

    var chamberObjectives = [
        [105,26,'Open the ancient seal','Use the tablet near the entrance. Recall the pillar order from the caverns.'],
        [81,17,'Find the west fuse','Look for the chest beside the barrels in the upper-left wing.'],
        [31,6,'Restart Generator A','Use the blue generator below the west fuse chest.'],
        [82,18,'Find the east fuse','Look for the chest beside the barrels in the upper-right wing.'],
        [32,7,'Restart Generator B','Use the green generator below the east fuse chest.'],
        [83,19,'Open the coolant valve','Look for the green lever just north of the east fuse chest.'],
        [33,8,'Restart Generator C','Use the red generator at the top of the center aisle.'],
        [34,9,'Calibrate the center panel','Use the amber control panel on the center aisle, near the entrance.'],
        [0,20,'Echo the first relay','Look for a pulse at the center panel or consult your Journal.',0],
        [0,21,'Echo the second relay','Use the next relay in the recorded sequence.',1],
        [0,22,'Echo the third relay','Reproduce the last signal from the center panel.',2],
        [35,10,'Defeat the guardian','Head up the center aisle. Guard when the guardian charges.'],
        [106,27,'Vent the core','Pull the pressure release east of the north console.'],
        [40,12,'Activate the Crystal Heart','Use the console just below the crystal at the north end.']
    ];

    LFM.chamberObjective = function() {
        if ($gameSwitches.value(40)) return null;
        var index = chamberObjectives.findIndex(function(step) {
            if (step[0]) return !$gameSwitches.value(step[0]);
            return !$gameSwitches.value(90) && (game()._lfmRelayIndex || 0) <= step[4];
        });
        if (index === -1) return null;
        var step = chamberObjectives[index];
        var marker = step[4] === undefined ? step[1] : [20,21,22][LFM.relayOrder()[step[4]]];
        return {number:index+1,total:chamberObjectives.length,eventId:marker,
            title:step[2],hint:step[3]};
    };

    LFM.showChamberObjective = function(interpreter) {
        var objective = LFM.chamberObjective();
        $gameMessage.setFaceImage('LFM_StoryFaces',2);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        if (objective) {
            $gameMessage.add('Engineer: '+objective.title+'.');
            $gameMessage.add(objective.hint);
        } else {
            $gameMessage.add('Engineer: The Heart is restored. The south gate is open.');
        }
        interpreter.setWaitMode('message');
    };

    LFM.relayOrder = function() {
        var patterns = [[0,1,2],[1,2,0],[2,0,1],[0,2,1],[1,0,2],[2,1,0]];
        return patterns[Math.abs($gameVariables.value(1))%patterns.length];
    };
    LFM.relayNames = function() {
        return LFM.relayOrder().map(function(index) {return ['Blue','Red','Amber'][index];});
    };
    LFM.selectRelay = function(interpreter,relay) {
        if (!$gameSwitches.value(34)) {
            say(interpreter,['Relay offline. Calibrate the center panel first.']);
            return;
        }
        if ($gameSwitches.value(90)) {
            say(interpreter,['All relays are synchronized.']);
            return;
        }
        var index = game()._lfmRelayIndex || 0;
        if (relay !== LFM.relayOrder()[index]) {
            game()._lfmRelayIndex = 0;
            LFM.penalize(30,'WRONG RELAY');
            say(interpreter,['Wrong relay. The sequence has reset.','Review the echo at the center panel or in Journal.']);
            return;
        }
        game()._lfmRelayIndex = index + 1;
        play('Decision2');
        if (index === 2) {
            $gameSwitches.setValue(90,true);
            say(interpreter,['All three relays are synchronized.','The guardian has awakened in the north hall.']);
        } else {
            say(interpreter,['Relay '+(index+1)+' of 3 synchronized.']);
        }
    };

    function pulsePhase() {
        if (!active()) return 0;
        if (LFM.clockPaused()) return 0;
        var shortened = game()._lfmStage >= 2 ? 500 : 0;
        var cycle = Math.floor((now()-game()._lfmChamberStartedAt) % (3800-shortened));
        return cycle >= 3000-shortened ? 2 : (cycle >= 2380-shortened ? 1 : 0);
    }

    var updatePlayer = Game_Player.prototype.update;
    Game_Player.prototype.update = function(sceneActive) {
        updatePlayer.call(this,sceneActive);
        if (!sceneActive || pulsePhase() !== 2 || this.y !== 11 ||
                !((this.x >= 2 && this.x <= 6) || (this.x >= 18 && this.x <= 22)) ||
                $gameMessage.isBusy() || now() < game()._lfmPulseHitAt) return;
        var actor = $gameParty.leader();
        if (!actor || actor.hp <= 1) return;
        game()._lfmPulseHitAt = now()+1050;
        actor.gainHp(-Math.min(24,actor.hp-1));
        play('Thunder1');
        if (!ConfigManager.lfmReduceFlash) $gameScreen.startFlash([90,213,255,100],18);
    };

    var createLowerLayer = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function() {
        createLowerLayer.call(this);
        if ($gameMap.mapId() !== CHAMBER) return;
        var tilemap = this._tilemap;
        [2,18].forEach(function(x) {
            var bitmap = new Bitmap(240,48);
            bitmap.fillRect(0,0,240,48,'#badffc');
            for (var i=0;i<240;i+=48) {
                bitmap.fillRect(i+2,3,44,42,'#2c90bd');
                bitmap.fillRect(i+5,22,38,4,'#dbffff');
            }
            var strip = new Sprite(bitmap);
            strip.z = 2;
            strip.update = function() {
                var phase = pulsePhase();
                this.x = $gameMap.adjustX(x)*48;
                this.y = $gameMap.adjustY(11)*48;
                this.visible = phase > 0;
                this.opacity = phase === 2 ? 220 : 70 + Math.round(Math.sin(now()/55)*39);
                this.tint = phase === 2 ? 0xffffff : 0xffbc66;
            };
            strip.update();
            tilemap.addChild(strip);
        });
    };

    LFM.armVictoryChoice = function() { $gameMessage._lfmVictoryChoice = true; };
    LFM.light = function() {
        $gameScreen.startTint($gameSwitches.value(19) ? [10,-8,-30,16] : [-57,-50,-27,34], 24);
    };
    LFM.batHit = function() {
        if ($gameMap.mapId() !== 4 || $gameMap.isEventRunning() || $gameMessage.isBusy()) return;
        if (now() < (game()._lfmBatCooldown || 0)) return;
        game()._lfmBatCooldown = now() + 1600;
        var actor = $gameParty.leader();
        if (actor.hp <= 1) return;
        actor.gainHp(-Math.min(actor.hp-1,18));
        play("Blow3");
        $gameScreen.startFlash([255,85,105,115],20);
    };

    var clearMessage = Game_Message.prototype.clear;
    Game_Message.prototype.clear = function() {
        clearMessage.call(this);
        this._lfmVictoryChoice = false;
    };
    var confirmChoice = Window_ChoiceList.prototype.callOkHandler;
    Window_ChoiceList.prototype.callOkHandler = function() {
        var victory = $gameMessage._lfmVictoryChoice && this.index() === 0;
        var inTime = active() && remaining() > 0;
        confirmChoice.call(this);
        if (!victory) return;
        if (!inTime) return LFM.fail(false);
        game()._lfmVictorySeconds = Math.ceil(remaining()/1000);
        game()._lfmDeadline = 0;
        game()._lfmTimerPending = false;
        $gameSwitches.setValue(40,true);
        game().enableSave();
        play("Decision2");
    };

    LFM.fail = function(defeated) {
        if (game()._lfmFailed || $gameSwitches.value(40)) return;
        game()._lfmFailed = true;
        game()._lfmDeadline = 0;
        game()._lfmTimerPending = false;
        game()._lfmDefeated = !!defeated;
        game()._lfmFailure = defeated ? 'The guardian defeated Peter.' : 'The countdown reached zero.';
        var scene = SceneManager._scene;
        var message = scene && scene._messageWindow;
        if (message) {
            message.subWindows().forEach(function(window) { window.deactivate(); window.close(); });
            message.terminateMessage();
        } else $gameMessage.clear();
        play("Explosion1");
        SceneManager.goto(Scene_CrystalGameOver);
    };

    function addClock(scene) {
        var clock = new Window_Base(Graphics.boxWidth-154,scene instanceof Scene_Menu ? 184 : 0,154,60);
        clock.opacity = 185;
        clock._lfmSecond = -1;
        clock.update = function() {
            Window_Base.prototype.update.call(this);
            this.visible = active() && (scene instanceof Scene_Map ||
                scene instanceof Scene_Menu || (scene instanceof Scene_Battle &&
                !scene._skillWindow.visible && !scene._itemWindow.visible));
            if (!this.visible) return;
            var second = Math.ceil(remaining()/1000);
            if (second === this._lfmSecond) return;
            this._lfmSecond = second;
            this.contents.clear();
            this.contents.fontSize = 24;
            this.changeTextColor(second <= 60 ? "#ffaaaa" : "#ffffff");
            this.drawText(("0"+Math.floor(second/60)).slice(-2)+":"+("0"+second%60).slice(-2),
                0,-6,this.contentsWidth(),"center");
        };
        var warning = new Window_Base(Graphics.boxWidth-421,66,421,54);
        warning.opacity = 180;
        warning.update = function() {
            Window_Base.prototype.update.call(this);
            this.visible = scene instanceof Scene_Map && clock.visible && now() < game()._lfmWarningUntil;
            if (this.visible && this._lfmMessage !== game()._lfmWarningText) {
                this._lfmMessage = game()._lfmWarningText;
                this.contents.clear();
                this.contents.fontSize = 18;
                this.changeTextColor("#ffcbad");
                this.drawText(this._lfmMessage,0,-9,this.contentsWidth(),"center");
            }
        };
        clock.hide();warning.hide();
        scene.addWindow(clock);scene.addWindow(warning);
        if (scene instanceof Scene_Map) {
            // MV captures the map as a blurred background when opening a menu.
            // Keep the live HUD out of that still image.
            var terminate = scene.terminate;
            scene.terminate = function() {
                clock.hide();
                warning.hide();
                terminate.call(this);
            };
        }
    }

    function countdownCanRun(manager) {
        if (!manager.isCurrentSceneStarted() || manager.isSceneChanging()) return false;
        var scene = manager._scene;
        if (!scene) return true;
        if (scene instanceof Scene_Battle) {
            return BattleManager._phase === 'input' && !scene.isBusy();
        }
        return scene instanceof Scene_Map && !$gameMessage.isBusy() &&
            !$gameMap.isEventRunning() && !scene._fadeDuration && !$gamePlayer.isTransferring();
    }

    // The clock counts field control and battle decisions. Menus, locked
    // event text and battle animations stop consuming the player's time.
    var updateScene = SceneManager.updateScene;
    SceneManager.updateScene = function() {
        if (inChamber() && game()._lfmPenaltyExpired && !game()._lfmFailed) {
            LFM.fail(false); return;
        }
        if (inChamber() && game()._lfmTimerPending && game()._lfmTimerStartsAt &&
                now() >= game()._lfmTimerStartsAt) {
            game()._lfmTimerPending = false;
            game()._lfmChamberStartedAt = now();
            game()._lfmTimerTick = game()._lfmChamberStartedAt;
            game()._lfmDeadline = game()._lfmChamberStartedAt + 300000;
            play("Decision2");
        }
        if (active()) {
            var tick = now();
            var elapsed = Math.max(0,tick-(game()._lfmTimerTick || tick));
            game()._lfmTimerTick = tick;
            game()._lfmClockPaused = !countdownCanRun(this);
            if (game()._lfmClockPaused) {
                game()._lfmDeadline += elapsed;
                game()._lfmChamberStartedAt += elapsed;
            }
            var left = remaining();
            if (left <= 0) { LFM.fail(false); return; }
            var stage = left <= 30000 ? 4 : left <= 60000 ? 3 : left <= 120000 ? 2 : left <= 240000 ? 1 : 0;
            if (stage > game()._lfmStage) {
                game()._lfmStage = stage;
                if (game()._lfmWarningUntil <= tick) {
                    game()._lfmWarningText = ['', '4:00  •  SEAL PRESSURE RISING','2:00  •  POWER BUS UNSTABLE',
                        '1:00  •  CORE AT CRITICAL PRESSURE','0:30  •  FINAL WINDOW'][stage];
                    game()._lfmWarningUntil = tick+3700;
                }
                play("Buzzer2");
                if (stage >= 2 && !ConfigManager.lfmReduceFlash && this._scene instanceof Scene_Map) {
                    $gameScreen.startTint([-23-stage*4,-18,-4+stage*5,22],40);
                }
            }
        }
        updateScene.call(this);
    };
    var startMap = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        startMap.call(this);
        var map = $gameMap.mapId();
        if (map === 1) {
            checkpoint = null;
            $gameScreen.startTint($gameSwitches.value(40) ? [0,0,0,0] : [-10,-7,0,8],1);
        } else if (map === 2) $gameScreen.startTint([-21,-11,0,14],1);
        else if (map === 6) $gameScreen.startTint([3,6,0,4],1);
        else if (map === 3) $gameScreen.startTint([-25,-12,12,12],1);
        else if (map === 4) LFM.light();
        else if (map === CHAMBER && !$gameSwitches.value(40)) {
            $gameScreen.startTint([-15,-17,5,12],1);
            if (!game()._lfmPrepared && !game()._lfmFailed) {
                if (!checkpoint) checkpoint = JsonEx.stringify(DataManager.makeSaveContents());
                reset();
            }
            addClock(this);
        }
    };
    var startBattle = Scene_Battle.prototype.start;
    Scene_Battle.prototype.start = function() {
        startBattle.call(this);
        if (inChamber() && (game()._lfmTimerPending || active())) addClock(this);
    };
    var startMenu = Scene_MenuBase.prototype.start;
    Scene_MenuBase.prototype.start = function() {
        startMenu.call(this);
        if (!this._lfmHasOwnClock && inChamber() && (game()._lfmTimerPending || active())) addClock(this);
    };
    var addGameEnd = Window_MenuCommand.prototype.addGameEndCommand;
    Window_MenuCommand.prototype.addGameEndCommand = function() {
        if (!(inChamber() && (game()._lfmTimerPending || active()))) addGameEnd.call(this);
    };
    var setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function() { checkpoint = null; setupNewGame.call(this); };
    var loadGame = DataManager.loadGame;
    DataManager.loadGame = function() {
        var loaded = loadGame.apply(this,arguments);
        if (loaded) checkpoint = null;
        return loaded;
    };

    function ResultCommands() { this.initialize.apply(this,arguments); }
    ResultCommands.prototype = Object.create(Window_Command.prototype);
    ResultCommands.prototype.constructor = ResultCommands;
    ResultCommands.prototype.initialize = function(won) {
        this._won = won;
        Window_Command.prototype.initialize.call(this,(Graphics.boxWidth-414)/2,this._won ? 302 : 253);
    };
    ResultCommands.prototype.windowWidth = function() { return 414; };
    ResultCommands.prototype.makeCommandList = function() {
        if (this._won) {
            this.addCommand('Return to Emerald Hollow','village');
            this.addCommand('Keep Exploring','explore');
        } else if (checkpoint && inChamber()) {
            this.addCommand('Retry Final Chamber','retry');
        }
        if (!this._won && LFM.hasCheckpoint && LFM.hasCheckpoint()) this.addCommand('Latest Checkpoint','checkpoint');
        this.addCommand('View Map Progress','maps');
        if (!this._won && DataManager.isAnySavefileExists()) this.addCommand('Load Saved Game','load');
        this.addCommand('Restart Adventure','restart');
        this.addCommand('End Game','title');
    };

    function Scene_CrystalGameOver() { this.initialize.apply(this,arguments); }
    Scene_CrystalGameOver.prototype = Object.create(Scene_Base.prototype);
    Scene_CrystalGameOver.prototype.constructor = Scene_CrystalGameOver;
    Scene_CrystalGameOver.prototype.create = function() {
        Scene_Base.prototype.create.call(this);
        this.createWindowLayer();
        var won = !!this._lfmWon;
        var header = new Window_Base(86,won ? 35 : 59,Graphics.boxWidth-172,won ? 247 : 170);
        header.contents.fontSize = 38;
        header.changeTextColor(won ? '#f2ce8a' : '#ffad9e');
        header.drawText(won ? 'VICTORY' : 'GAME OVER',0,5,header.contentsWidth(),'center');
        header.changeTextColor('#f2f5f2');
        header.contents.fontSize = 24;
        header.drawText(won ? 'The Crystal Heart is restored.' : (game()._lfmFailure ||
            'Peter fell before reaching the Heart.'),0,62,header.contentsWidth(),'center');
        header.contents.fontSize = 18;
        header.changeTextColor('#accaD2');
        header.drawText(won ? 'Emerald Hollow is safe.' : 'The village is still waiting for you.',
            0,98,header.contentsWidth(),'center');
        if (won && LFM.result) {
            var stats = LFM.result();
            header.contents.fontSize = 18;
            header.changeTextColor('#f6ddad');
            var time = Math.floor(stats.time/60)+':'+String(stats.time%60).padZero(2);
            header.drawText('Rating '+stats.rating+'     Time left '+time+'     Playtime '+stats.playtime,0,132,header.contentsWidth(),'center');
            header.drawText('Enemies '+stats.enemies+'     Puzzles '+stats.puzzles+'     Mistakes '+stats.mistakes+
                '     Secrets '+stats.secrets+'     Abilities '+stats.learned,0,167,header.contentsWidth(),'center');
        }
        this.addWindow(header);
        var commands = new ResultCommands(won);
        commands.setHandler('maps',LFM.openMaps);
        commands.setHandler('retry',this.retry.bind(this));
        commands.setHandler('checkpoint',function() { if (!LFM.loadCheckpoint()) commands.activate(); });
        commands.setHandler('village',this.returnToVillage.bind(this));
        commands.setHandler('explore',function(){ SceneManager.goto(Scene_Map); });
        commands.setHandler('load',function(){ SceneManager.push(Scene_Load); });
        commands.setHandler('restart',function(){
            AudioManager.stopMe();
            DataManager.setupNewGame();
            if (LFM.playOpening) LFM.playOpening(); else SceneManager.goto(Scene_Map);
        });
        commands.setHandler('title',function(){ SceneManager.goto(Scene_Title); });
        this.addWindow(commands);
    };
    Scene_CrystalGameOver.prototype.start = function() {
        Scene_Base.prototype.start.call(this);
        if (!this._lfmWon) {
            AudioManager.stopBgm();
            AudioManager.stopBgs();
            AudioManager.playMe($dataSystem.gameoverMe);
        }
        this.startFadeIn(24,false);
    };
    Scene_CrystalGameOver.prototype.retry = function() {
        if (!checkpoint) return;
        AudioManager.stopMe();
        DataManager.createGameObjects();
        DataManager.extractSaveContents(JsonEx.parse(checkpoint));
        $gameMap._interpreter.clear();
        $gamePlayer.reserveTransfer(CHAMBER,12,17,8,0);
        $gamePlayer.requestMapReload();
        SceneManager.goto(Scene_Map);
    };
    Scene_CrystalGameOver.prototype.returnToVillage = function() {
        if ($gameMap.mapId() !== 1) $gamePlayer.reserveTransfer(1,17,16,8,0);
        SceneManager.goto(Scene_Map);
    };

    function Scene_LFMVictory() { this.initialize.apply(this,arguments); }
    Scene_LFMVictory.prototype = Object.create(Scene_CrystalGameOver.prototype);
    Scene_LFMVictory.prototype.constructor = Scene_LFMVictory;
    Scene_LFMVictory.prototype._lfmWon = true;

    LFM.showVictory = function() {
        game().enableSave();
        SceneManager.goto(Scene_LFMVictory);
    };

    var goToScene = SceneManager.goto;
    SceneManager.goto = function(scene) {
        goToScene.call(this,scene === Scene_Gameover ? Scene_CrystalGameOver : scene);
    };
}());

// Speaker-specific message windows and two-character front-view battles.
(function() {
    "use strict";

    var baseCanStart = Window_Message.prototype.canStart;
    Window_Message.prototype.canStart = function() {
        if ($gameMessage.hasText() && /^Objective:\s*/i.test($gameMessage.allText()) &&
                !$gameMessage.isChoice() && !$gameMessage.isNumberInput() &&
                !$gameMessage.isItemChoice()) {
            $gameMessage.clear();
            return false;
        }
        return baseCanStart.call(this);
    };

    var speakerPrefix = /^([A-Za-z][A-Za-z '\-]{0,30}):[ \t]*/;
    function messageSpeaker(raw) {
        var match = speakerPrefix.exec(raw);
        return match && $gameMessage.faceName() ? match[1] : "";
    }

    function speakerColor(name) {
        if (/^Peter$/i.test(name)) return "#f2cc88";
        if (/^Elder$/i.test(name)) return "#edd98d";
        return "#b5e5d2";
    }

    // The speaking box has a high-contrast backing behind the stock face.
    Window_Message.prototype.standardBackOpacity = function() { return 241; };

    Window_Message.prototype._refreshBack = function() {
        var margin = this._margin;
        var width = this._width - margin * 2;
        var height = this._height - margin * 2;
        var bitmap = new Bitmap(width, height);
        bitmap.fillAll(this._lfmTone ? "#202d36" : "#19222e");
        this._windowBackSprite.bitmap = bitmap;
        this._windowBackSprite.setFrame(0, 0, width, height);
        this._windowBackSprite.move(margin, margin);
    };

    Window_Message.prototype._refreshFrame = function() {
        var width = this._width;
        var height = this._height;
        var bitmap = new Bitmap(width, height);
        bitmap.fillRect(0, 0, width, 4, "#17212b");
        bitmap.fillRect(0, height - 4, width, 4, "#17212b");
        bitmap.fillRect(0, 0, 4, height, "#17212b");
        bitmap.fillRect(width - 4, 0, 4, height, "#17212b");
        bitmap.fillRect(3, 3, width - 6, 1, "#89a5ab");
        bitmap.fillRect(3, height - 4, width - 6, 1, "#89a5ab");
        bitmap.fillRect(3, 3, 1, height - 6, "#89a5ab");
        bitmap.fillRect(width - 4, 3, 1, height - 6, "#89a5ab");
        this._windowFrameSprite.bitmap = bitmap;
        this._windowFrameSprite.setFrame(0, 0, width, height);
    };

    var defaultMessageTextColor = Window_Message.prototype.textColor;
    Window_Message.prototype.textColor = function(index) {
        if (index === 0) return "#f6f4f0";
        if (index === 6) return "#ffdc8a";
        return defaultMessageTextColor.call(this, index);
    };

    function placeMessageWindow(messageWindow, speaker) {
        var width = speaker ? Math.min(710,Graphics.boxWidth-40) : Graphics.boxWidth;
        if (messageWindow.width !== width) {
            messageWindow.width = width;
            messageWindow.createContents();
        }
        if (/^Peter$/i.test(speaker)) {
            messageWindow.x = 20;
            messageWindow._lfmTone = [-30, -2, 24];
        } else if (speaker) {
            messageWindow.x = Graphics.boxWidth-width-20;
            messageWindow._lfmTone = [22, 8, -25];
        } else {
            messageWindow.x = 0;
            messageWindow._lfmTone = null;
        }
    }

    var defaultTone = Window_Message.prototype.updateTone;
    Window_Message.prototype.updateTone = function() {
        if (!this._lfmTone) return defaultTone.call(this);
        this.setTone.apply(this, this._lfmTone);
    };

    var defaultFontSize = Window_Message.prototype.standardFontSize;
    Window_Message.prototype.standardFontSize = function() {
        return this._lfmSpeaker ? 24 : defaultFontSize.call(this);
    };

    var defaultNewPage = Window_Message.prototype.newPage;
    Window_Message.prototype.newPage = function(textState) {
        defaultNewPage.call(this, textState);
        if (!this._lfmSpeaker) return;
        this.changeTextColor(speakerColor(this._lfmSpeaker));
        this.drawText(this._lfmSpeaker.toUpperCase(), textState.left, -3,
            this.contentsWidth() - textState.left);
        this.resetTextColor();
        textState.y = 34;
    };

    function wrapSpeech(messageWindow, text) {
        messageWindow.resetFontSettings();
        var available = messageWindow.contentsWidth() - messageWindow.newLineX() - 8;
        return text.split("\n").map(function(paragraph) {
            var lines = [];
            var line = "";
            paragraph.split(/ +/).forEach(function(word) {
                var candidate = line ? line + " " + word : word;
                var visible = candidate.replace(/\x1b[A-Z]+(?:\[[^\]]*\])?/gi, "");
                if (line && messageWindow.textWidth(visible) > available) {
                    lines.push(line);
                    line = word;
                } else {
                    line = candidate;
                }
            });
            lines.push(line);
            return lines.join("\n");
        }).join("\n");
    }

    Window_Message.prototype.startMessage = function() {
        var raw = $gameMessage.allText();
        var speaker = messageSpeaker(raw);
        this._lfmSpeaker = speaker;
        placeMessageWindow(this,speaker);
        if (speaker) {
            raw = raw.replace(speakerPrefix, "");
        }
        var text = this.convertEscapeCharacters(raw);
        this._textState = { index: 0, text: wrapSpeech(this, text) };
        this.newPage(this._textState);
        this.updatePlacement();
        this.updateBackground();
        this.open();
    };

    function Sprite_LFMBattleHero() { this.initialize.apply(this,arguments); }
    Sprite_LFMBattleHero.prototype = Object.create(Sprite.prototype);
    Sprite_LFMBattleHero.prototype.constructor = Sprite_LFMBattleHero;
    Sprite_LFMBattleHero.prototype.initialize = function() {
        Sprite.prototype.initialize.call(this);
        this.bitmap = ImageManager.loadPicture("LFM_PeterBattle");
        this.bitmap.smooth = true;
        this.anchor.x = 0.5;
        this.anchor.y = 1;
        this._baseX = 612;
        this._baseY = 428;
        this._lfmLunge = 0;
        this._lfmHit = 0;
        this.x = this._baseX;
        this.y = this._baseY;
        var self = this;
        this.bitmap.addLoadListener(function() {
            var maxHeight = $gameMap.mapId() === 5 ? 265 : 304;
            var scale = Math.min(1, 238 / self.bitmap.width, maxHeight / self.bitmap.height);
            self.scale.x = scale;
            self.scale.y = scale;
        });
    };
    Sprite_LFMBattleHero.prototype.update = function() {
        Sprite.prototype.update.call(this);
        var actor = $gameParty && $gameParty.battleMembers()[0];
        this.visible = !!actor;
        if (!actor) return;
        var dx = 0;
        if (this._lfmLunge > 0) {
            var progress = (30-this._lfmLunge)/29;
            dx -= Math.sin(Math.PI*progress)*124;
            this._lfmLunge--;
        }
        if (this._lfmHit > 0) {
            dx += Math.sin(this._lfmHit*Math.PI/2)*13;
            this.setBlendColor([255,80,80,Math.min(150,this._lfmHit*12)]);
            this._lfmHit--;
        } else {
            this.setBlendColor([0,0,0,0]);
        }
        this.x = this._baseX+dx;
        this.y = this._baseY+Math.sin(Graphics.frameCount/30)*2;
        this.opacity = actor.isDead() ? 105 : 255;
    };
    Sprite_LFMBattleHero.prototype.lfmAttack = function() { this._lfmLunge=30; };
    Sprite_LFMBattleHero.prototype.lfmHit = function() { this._lfmHit=18; };

    var createActors = Spriteset_Battle.prototype.createActors;
    Spriteset_Battle.prototype.createActors = function() {
        createActors.call(this);
        this._lfmHeroSprite = new Sprite_LFMBattleHero();
        this._battleField.addChild(this._lfmHeroSprite);
    };

    var enemyUpdateBitmap = Sprite_Enemy.prototype.updateBitmap;
    Sprite_Enemy.prototype.updateBitmap = function() {
        enemyUpdateBitmap.call(this);
        var name = this._enemy ? this._enemy.battlerName() : "";
        var sizes = {
            TrailTiger: [365, 240],
            TrailViper: [260, 260],
            TrailFox: [318, 207],
            ChamberGuardian: [300, 320]
        };
        var size = sizes[name];
        if (!size || this._lfmScaledName === name || !this.bitmap) return;
        this._lfmScaledName = name;
        this.bitmap.smooth = true;
        this.setHome(223, 428);
        var self = this;
        this.bitmap.addLoadListener(function() {
            var scale = Math.min(size[0] / self.bitmap.width, size[1] / self.bitmap.height);
            self.scale.x = scale;
            self.scale.y = scale;
        });
    };

    var enemyUpdatePosition = Sprite_Enemy.prototype.updatePosition;
    Sprite_Enemy.prototype.updatePosition = function() {
        enemyUpdatePosition.call(this);
        if (this._lfmLunge > 0) {
            var progress = (30-this._lfmLunge)/29;
            this.x += Math.sin(Math.PI*progress)*123;
            this._lfmLunge--;
        }
    };

    function battleSpriteset() {
        var scene = SceneManager._scene;
        return scene instanceof Scene_Battle ? scene._spriteset : null;
    }
    function enemySpriteFor(battler) {
        var set = battleSpriteset();
        if (!set) return null;
        for (var i=0;i<set._enemySprites.length;i++) {
            if (set._enemySprites[i]._enemy === battler) return set._enemySprites[i];
        }
        return null;
    }

    var startAction = BattleManager.startAction;
    BattleManager.startAction = function() {
        var subject = this._subject;
        startAction.call(this);
        var set = battleSpriteset();
        if (!set || !subject || !this._action.isForOpponent()) return;
        if (subject.isActor() && this._action.isPhysical() && set._lfmHeroSprite) {
            set._lfmHeroSprite.lfmAttack();
        }
        if (subject.isEnemy()) {
            var sprite = enemySpriteFor(subject);
            if (sprite) sprite._lfmLunge=30;
        }
    };

    var invokeNormalAction = BattleManager.invokeNormalAction;
    BattleManager.invokeNormalAction = function(subject,target) {
        invokeNormalAction.call(this,subject,target);
        if (!target || !target.result || target.result().hpDamage <= 0) return;
        var set = battleSpriteset();
        if (target.isActor() && set && set._lfmHeroSprite) set._lfmHeroSprite.lfmHit();
    };
}());
