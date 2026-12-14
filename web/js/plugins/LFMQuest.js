/*:
 * @plugindesc Four-waymark sequence and map guides that approach Peter.
 * @author The Last Five Minutes
 * @help Tag a guide event <approachGuide:4> to start its first page when a
 * player stops within four tiles. Set self switch A after its first briefing.
 * Variable 1 is the gate sequence; variables 5–8 hold its digits.
 * Switches 76–79 track which waymarks the player has read.
 */
(function() {
    'use strict';

    var Quest = window.LFMQuest = {};
    var lastSequence = 0;

    function randomSequence() {
        var sequence = 1000 + Math.randomInt(9000);
        return sequence === lastSequence ? 1000 + (sequence - 999) % 9000 : sequence;
    }

    function setSequence(sequence) {
        lastSequence = sequence;
        $gameVariables.setValue(1, sequence);
        String(sequence).split('').forEach(function(digit, index) {
            $gameVariables.setValue(5 + index, Number(digit));
        });
    }

    var setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function() {
        setupNewGame.apply(this, arguments);
        setSequence(randomSequence());
    };

    var extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        extractSaveContents.call(this, contents);
        var sequence = $gameVariables.value(1);
        setSequence(Number.isInteger(sequence) && sequence >= 1000 && sequence <= 9999
            ? sequence : randomSequence());
        Quest.updatePinNote();
    };

    Quest.allWaymarksRead = function() {
        return [76, 77, 78, 79].every(function(id) {
            return $gameSwitches.value(id);
        });
    };

    Quest.updatePinNote = function() {
        var note = $dataItems[5];
        if (note && !$gameParty.hasItem(note) && [76,77,78,79].some(function(id) {
            return $gameSwitches.value(id);
        })) {
            $gameParty.gainItem(note,1);
        }
    };

    function pinDigits() {
        return [76,77,78,79].map(function(id,index) {
            return $gameSwitches.value(id) ? String($gameVariables.value(5+index)) : '?';
        }).join('  ');
    }

    Quest.showPinNote = function(interpreter) {
        $gameMessage.setFaceImage('',0);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        $gameMessage.add('Chamber PIN note');
        $gameMessage.add('\\C[6]'+pinDigits()+'\\C[0]');
        $gameMessage.add('Read from left to right, starting at Waymark 1.');
        interpreter.setWaitMode('message');
    };

    var updateHelp = Window_ItemList.prototype.updateHelp;
    Window_ItemList.prototype.updateHelp = function() {
        if (this.item() === $dataItems[5]) {
            if (this._helpWindow) this._helpWindow.setText('Chamber PIN   '+pinDigits()+
                '\nUnrecorded digits appear as ?. Read from left to right.');
            return;
        }
        updateHelp.call(this);
    };

    // MV's number input normally accepts only OK. Treat cancel as an
    // abandoned attempt on the four-digit gate entry.
    var processHandling = Window_NumberInput.prototype.processHandling;
    Window_NumberInput.prototype.processHandling = function() {
        if (this.isOpenAndActive() && $gameMap.mapId() === 4 &&
                $gameMessage.numInputVariableId() === 2 &&
                (Input.isTriggered('cancel') || TouchInput.isCancelled())) {
            SoundManager.playCancel();
            $gameVariables.setValue(2, -1);
            this._messageWindow.terminateMessage();
            this.updateInputData();
            this.deactivate();
            this.close();
            return;
        }
        processHandling.call(this);
    };

    var onKeyDown = Input._onKeyDown;
    Input._onKeyDown = function(event) {
        var scene = SceneManager._scene;
        var keypad = scene instanceof Scene_Map && scene._messageWindow &&
            scene._messageWindow._numberWindow;
        if (keypad && keypad.isOpenAndActive() && $gameMap.mapId() === 4 &&
                $gameMessage.numInputVariableId() === 2 && /^[0-9]$/.test(event.key)) {
            event.preventDefault();
            var place = Math.pow(10, keypad._maxDigits - keypad.index() - 1);
            var current = Math.floor(keypad._number / place) % 10;
            keypad._number += (Number(event.key) - current) * place;
            keypad.refresh();
            if (keypad.index() < keypad._maxDigits - 1) keypad.select(keypad.index() + 1);
            return;
        }
        onKeyDown.call(this, event);
    };

    Quest.stepThroughDoor = function() {
        var door = $gameMap.event($gameMap._interpreter.eventId());
        if (door && !$gamePlayer.pos(door.x, door.y)) $gamePlayer.moveTowardCharacter(door);
    };

    Quest.selfSwitch = function(eventId, letter) {
        return $gameSelfSwitches.value([$gameMap.mapId(), eventId, letter || 'A']);
    };

    Quest.approach = function(guide) {
        var x = $gamePlayer.x;
        var y = $gamePlayer.y;
        if ($gameMap.distance(guide.x, guide.y, x, y) > 1) {
            var direction = guide.findDirectionTo(x, y);
            if (direction) guide.moveStraight(direction);
        }
        guide.turnTowardPlayer();
    };

    Quest.returnHome = function(guide) {
        var home = guide.event();
        if (!guide.pos(home.x, home.y)) {
            var direction = guide.findDirectionTo(home.x, home.y);
            if (direction) guide.moveStraight(direction);
        }
    };

    function nextApproachingGuide(map) {
        return map.events().find(function(guide) {
            var event = guide.event();
            if (!event || !guide.page() || guide.isMoving() || !guide.isTriggerIn([0])) return false;
            var range = event.meta && Number(event.meta.approachGuide);
            return range > 0 && guide.list() && guide.list().length > 1 &&
                !Quest.selfSwitch(guide.eventId()) &&
                map.distance(guide.x, guide.y, $gamePlayer.x, $gamePlayer.y) <= range;
        });
    }

    var updateMap = Game_Map.prototype.update;
    Game_Map.prototype.update = function(sceneActive) {
        updateMap.call(this, sceneActive);
        if (!sceneActive || this.isEventRunning() || this.isAnyEventStarting() ||
                $gameMessage.isBusy() || $gamePlayer.isMoving() || $gamePlayer.isTransferring()) return;
        var guide = nextApproachingGuide(this);
        if (guide) {
            if (this.distance(guide.x,guide.y,$gamePlayer.x,$gamePlayer.y) > 1) {
                var direction = guide.findDirectionTo($gamePlayer.x,$gamePlayer.y);
                if (direction && guide.canPass(guide.x,guide.y,direction)) guide.moveStraight(direction);
                return;
            }
            $gameTemp.clearDestination();
            guide.start();
        }
    };
}());
