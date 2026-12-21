/*:
 * @plugindesc Peter's journal, story checkpoints and completion statistics.
 */
(function() {
    "use strict";

    var checkpointSlot = 90;
    var areas = {1:"Emerald Hollow",2:"Tiger's Territory",3:"Crystal Caverns",
        4:"Shadow Cave",5:"Final Chamber",6:"Forest Trail"};
    var milestones = [
        [1,"Meet the Elder","Visit the central shrine square in Emerald Hollow."],
        [76,"Read the village waymark","Examine the crystal behind the Elder to record the first PIN digit."],
        [11,"Cross the bridge and face the tiger","Follow the road in Tiger's Territory to the north side of the river."],
        [77,"Search the ruined guard post","The lockbox past the bridge holds the gate pass and the next waymark."],
        [14,"Find the cave mouth","Follow the Forest Trail past the creek. The cave mouth is at the north end."],
        [15,"Tune the cavern pillars","The tablet and its verse describe an order for the blue, green and red pillars."],
        [78,"Recover the Crystal Calibration","Inspect the revealed compartment above the pillars before going downstairs."],
        [19,"Light your torch in Shadow Cave","Face the orange brazier by the stairs and press Enter. Any orange brazier will work."],
        [102,"Pull both counterweight levers","Follow the orange braziers. Pull the west lever first, then the east. Each turns green when it latches."],
        [103,"Defeat the Dusk Sentinel","The sentinel guards the last waymark in the northern approach."],
        [79,"Finish the PIN note","Read the fourth waymark after clearing the cave's defenses."],
        [22,"Unlock the Final Chamber","Use the four discovered digits at the keypad in the north."],
        [40,"Stabilize the Crystal Heart","Enter after preparing. Use the journal and the Chamber tab for the remaining steps."],
        [41,"Go home","Return to Emerald Hollow and walk up to the Elder in the shrine square."]
    ];

    function system() { return $gameSystem; }
    function archive() {
        return system()._lfmJournal || (system()._lfmJournal = {});
    }
    function flag(id) { return $gameSwitches.value(id); }

    LFM.remember = function(key, title, text, category) {
        if (!system() || !key || !title || !text) return;
        archive()[key] = {title:title, text:text, category:category || "Discoveries"};
    };
    LFM.secret = function(key, title, text) {
        if (!Object.prototype.hasOwnProperty.call(archive(), key)) {
            system()._lfmSecrets = (system()._lfmSecrets || 0) + 1;
        }
        LFM.remember(key,title,text,"Discoveries");
    };
    LFM.currentObjective = function() {
        if ($gameMap.mapId() === 5 && !flag(40)) {
            var chamber = LFM.chamberObjective();
            if (chamber) return {title:chamber.title,text:chamber.hint};
        }
        var task = milestones.find(function(milestone) { return !flag(milestone[0]); });
        return task ? {title:task[1],text:task[2]} :
            {title:"Emerald Hollow is safe", text:"The adventure is complete. Your journal and maps remain available."};
    };
    LFM.journalEntries = function() {
        // The relay entry below includes the current order and the penalty.
        var entries = Object.keys(archive()).filter(function(key) {
            return key !== "relay-echo";
        }).map(function(key) {return archive()[key];});
        var recorded = [76,77,78,79].map(function(id,index) {
            return flag(id) ? $gameVariables.value(5+index) : "•";
        });
        entries.unshift({title:"Chamber PIN",category:"Clues",
            text:recorded.join("   ") + "   |   Digits appear here as Peter reads each waymark."});
        if (flag(15)) entries.push({title:"Pillar order",category:"Clues",
            text:"Sky, forest, flame. Blue, green, red. The chamber's ancient seal uses the same order."});
        if (flag(16)) entries.push({title:"Crystal Calibration",category:"Preparation",
            text:"Carry it to the center control panel. Recharge at the spring and save before entering the chamber."});
        if (flag(34)) entries.push({title:"Relay echo",category:"Clues",
            text:(LFM.relayNames ? LFM.relayNames().join(", ") : "Blue, red, amber") +
                ". A wrong relay resets the attempt and costs 30 seconds."});
        var visits = system()._lfmVisited || {};
        var names = Object.keys(areas).filter(function(id) {return visits[id];}).map(function(id) {return areas[id];});
        entries.push({title:"Travel record",category:"Discoveries",text:names.join("  •  ") || "Peter's House"});
        return entries;
    };

    function drawLines(win,text,y,width) {
        var line = "";
        String(text).split(/\s+/).forEach(function(word) {
            var candidate = line ? line + " " + word : word;
            if (line && win.textWidth(candidate) > width) {
                win.drawText(line,0,y,width);
                y += 29;
                line = word;
            } else line = candidate;
        });
        win.drawText(line,0,y,width);
        return y + 31;
    }

    function JournalTabs() { this.initialize.apply(this,arguments); }
    JournalTabs.prototype = Object.create(Window_HorzCommand.prototype);
    JournalTabs.prototype.constructor = JournalTabs;
    JournalTabs.prototype.windowWidth = function() { return Graphics.boxWidth-48; };
    JournalTabs.prototype.maxCols = function() { return 4; };
    JournalTabs.prototype.makeCommandList = function() {
        [["Objectives","objectives"],["Discoveries","discoveries"],["Field Guide","combat"],["Back","cancel"]]
            .forEach(function(tab) {this.addCommand(tab[0],tab[1]);},this);
    };

    function Scene_LFMJournal() { this.initialize.apply(this,arguments); }
    Scene_LFMJournal.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LFMJournal.prototype.constructor = Scene_LFMJournal;
    Scene_LFMJournal.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._page = 0;
        this._tab = "objectives";
        this._book = new Window_Base(24,96,Graphics.boxWidth-48,Graphics.boxHeight-120);
        this.addWindow(this._book);
        this._tabs = new JournalTabs(24,20);
        this._tabs.setHandler("cancel",this.popScene.bind(this));
        ["objectives","discoveries","combat"].forEach(function(symbol) {
            this._tabs.setHandler(symbol,function() {
                if (this._tab === symbol) this._page = (this._page + 1) % this.pageCount();
                else { this._tab = symbol; this._page = 0; }
                this.refresh();
                this._tabs.activate();
            }.bind(this));
        },this);
        this.addWindow(this._tabs);
        this.refresh();
    };
    Scene_LFMJournal.prototype.entries = function() {
        if (this._tab === "objectives") {
            var current = LFM.currentObjective();
            return [{title:"Next • "+current.title,text:current.text}].concat(milestones
                .filter(function(task) {return flag(task[0]);})
                .reverse().map(function(task) {return {title:"Completed",text:task[1]};}));
        }
        var combat = this._tab === "combat";
        var entries = LFM.journalEntries().filter(function(entry) {
            return combat ? entry.category === "Combat" || entry.category === "Preparation" : entry.category !== "Combat";
        });
        if (combat) {
            var actor = $gameParty.leader();
            if (actor) actor.skills().forEach(function(skill) {
                if (skill.stypeId && skill.description) entries.push({title:skill.name,text:skill.description});
            });
        }
        return entries;
    };
    Scene_LFMJournal.prototype.pageCount = function() { return Math.max(1,Math.ceil(this.entries().length/3)); };
    Scene_LFMJournal.prototype.refresh = function() {
        var win = this._book;
        win.contents.clear();
        win.contents.fontSize = 27;
        win.changeTextColor("#ebcb89");
        win.drawText("Peter's Field Journal",0,8,win.contentsWidth());
        win.contents.fontSize = 18;
        win.changeTextColor("#a8c5cc");
        win.drawText((this._page+1)+" / "+this.pageCount(),0,8,win.contentsWidth(),"right");
        win.contents.fillRect(0,56,win.contentsWidth(),1,"#596772");
        var y = 67;
        this.entries().slice(this._page*3,this._page*3+3).forEach(function(entry) {
            win.contents.fontSize = 22;
            win.changeTextColor("#ebcb89");
            win.drawText(entry.title,0,y,win.contentsWidth());
            win.contents.fontSize = 19;
            win.resetTextColor();
            y = drawLines(win,entry.text,y+35,win.contentsWidth()) + 11;
        });
        win.contents.fontSize = 16;
        win.changeTextColor("#a8c5cc");
        win.drawText("Select a tab. Select it again or use Page Up / Page Down to turn the page.",
            0,win.contentsHeight()-35,win.contentsWidth());
    };
    Scene_LFMJournal.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (!this.isActive()) return;
        var delta = Input.isTriggered("pagedown") ? 1 : Input.isTriggered("pageup") ? -1 : 0;
        if (delta) {
            var count = this.pageCount();
            this._page = (this._page + delta + count) % count;
            SoundManager.playCursor();
            this.refresh();
        }
    };
    LFM.openJournal = function() { SceneManager.push(Scene_LFMJournal); };

    var commands = Window_MenuCommand.prototype.makeCommandList;
    Window_MenuCommand.prototype.makeCommandList = function() {
        commands.call(this);
        var maps = this._list.findIndex(function(command) {return command.symbol === "lfmMaps";});
        this._list.splice(maps + 1,0,{name:"Journal",symbol:"lfmJournal",enabled:true});
    };
    var createMenu = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function() {
        createMenu.call(this);
        this._commandWindow.setHandler("lfmJournal",LFM.openJournal);
    };

    var checkpoint;
    LFM.storeCheckpoint = function() {
        if (!system() || $gameParty.inBattle() || $gameMap.mapId() === 5 ||
                typeof StorageManager === "undefined") return;
        try {
            checkpoint = JsonEx.stringify({save:DataManager.makeSaveContents(),frames:Graphics.frameCount});
            StorageManager.save(checkpointSlot,checkpoint);
        } catch (error) {
            console.warn("The checkpoint could only be kept in this session.",error);
        }
    };
    LFM.hasCheckpoint = function() {
        try { return !!checkpoint || StorageManager.exists(checkpointSlot); }
        catch (error) { return !!checkpoint; }
    };
    LFM.loadCheckpoint = function() {
        try {
            var entry = JsonEx.parse(checkpoint || StorageManager.load(checkpointSlot));
            var savedMap = entry.save.map.mapId();
            if (savedMap < 1 || savedMap > 12 || savedMap === 5) return false;
            DataManager.createGameObjects();
            DataManager.extractSaveContents(entry.save);
            Graphics.frameCount = entry.frames || 0;
            var player = $gamePlayer;
            $gameMap._interpreter.clear();
            player.reserveTransfer(savedMap,player.x,player.y,player.direction(),0);
            player.requestMapReload();
            AudioManager.stopMe();
            SceneManager.goto(Scene_Map);
            return true;
        } catch (error) {
            SoundManager.playBuzzer();
            return false;
        }
    };
    var mapStart = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        var transferred = this._transfer;
        mapStart.call(this);
        var id = $gameMap.mapId();
        if (transferred && [2,3,4,6].indexOf(id) !== -1 && !flag(40)) LFM.storeCheckpoint();
    };

    var winBattle = BattleManager.processVictory;
    BattleManager.processVictory = function() {
        if (system() && $gameTroop && $gameTroop.members) {
            system()._lfmEnemies = (system()._lfmEnemies || 0) + $gameTroop.members().length;
        }
        return winBattle.apply(this,arguments);
    };
    LFM.result = function() {
        var remaining = system()._lfmVictorySeconds || 0;
        var mistakes = system()._lfmMistakes || 0;
        var completed = [15,102,105,31,32,33,34,90,106,40].filter(flag).length;
        var learned = $gameParty.leader() ? $gameParty.leader().skills().length : 0;
        return {time:remaining,enemies:system()._lfmEnemies || 0,puzzles:completed,mistakes:mistakes,
            secrets:system()._lfmSecrets || 0,learned:learned,playtime:system().playtimeText(),
            rating:remaining >= 110 && !mistakes ? "S" : remaining >= 60 && mistakes < 2 ? "A" :
                remaining >= 25 ? "B" : "C"};
    };
}());
