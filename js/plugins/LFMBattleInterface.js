/*:
 * @plugindesc Battle command panel, status gauges and turn order.
 */
(function() {
    'use strict';

    var gold = '#edd098';
    var ink = '#f4f0e7';
    var dim = '#a7bbc2';
    var icons = {attack:76, skill:68, guard:81, item:176};
    var enemyPortraits = {21:3,22:4,23:5,24:6,25:6};
    var enemyLabels = {21:'Forest Tiger',22:'Cave Snake',23:'Shadow Fox',24:'Guardian',25:'Sentinel'};

    function plate(bitmap,width,height) {
        bitmap.fillRect(0,0,width,height,'#121e28');
        bitmap.fillRect(0,0,width,2,'#77664e');
        bitmap.fillRect(0,height-1,width,1,'#596773');
        bitmap.fillRect(0,2,1,height-3,'#596773');
        bitmap.fillRect(width-1,2,1,height-3,'#596773');
    }

    function skin(window) {
        window._refreshBack = function() {
            var w = this._width;
            var h = this._height;
            var image = new Bitmap(w,h);
            plate(image,w,h);
            this._windowBackSprite.bitmap = image;
            this._windowBackSprite.setFrame(0,0,w,h);
            this._windowBackSprite.move(0,0);
        };
        window._refreshFrame = function() {
            this._windowFrameSprite.bitmap = new Bitmap(1,1);
            this._windowFrameSprite.setFrame(0,0,1,1);
        };
        window.backOpacity = 248;
        window._refreshAllParts();
    }

    function write(bitmap,text,x,y,width,size,color,align) {
        bitmap.fontSize = size;
        bitmap.textColor = color;
        bitmap.outlineWidth = 0;
        bitmap.drawText(text,x,y,width,size+4,align || 'left');
    }

    function portrait(bitmap,sheet,index,x,y,size) {
        if (sheet.isReady()) bitmap.blt(sheet,(index%4)*144,Math.floor(index/4)*144,144,144,x,y,size,size);
    }

    function meter(bitmap,title,amount,max,x,y,width,color) {
        write(bitmap,title,x,y,44,15,dim);
        write(bitmap,amount+' / '+max,x+45,y,width-45,15,ink,'right');
        bitmap.fillRect(x,y+21,width,6,'#2d3c46');
        bitmap.fillRect(x,y+21,width*amount/max,6,color);
    }

    var createStatus = Scene_Battle.prototype.createStatusWindow;
    Scene_Battle.prototype.createStatusWindow = function() {
        createStatus.call(this);
        if ($gameParty.battleMembers().length !== 1) return;
        var status = this._statusWindow;
        status.move(236,448,Graphics.boxWidth-250,162);
        skin(status);
        status.createContents();
        status._lfmPortraits = ImageManager.loadFace('LFM_StoryFaces');
        status.drawItem = function(index) {
            var actor = $gameParty.battleMembers()[index];
            if (!actor) return;
            var bitmap = this.contents;
            bitmap.fillRect(0,8,91,104,'#293b46');
            portrait(bitmap,this._lfmPortraits,0,3,12,85);
            write(bitmap,actor.name(),108,2,285,23,ink);
            write(bitmap,'LV '+actor.level,423,6,96,15,gold,'right');
            meter(bitmap,'HP',actor.hp,actor.mhp,108,34,407,'#d88964');
            meter(bitmap,'MP',actor.mp,actor.mmp,108,64,194,'#6eb7dc');
            meter(bitmap,'TP',actor.tp,actor.maxTp(),321,64,194,'#7dc493');
            var action = actor.currentAction();
            var item = action && action.item();
            var chosen = item ? 'Selected  '+item.name : 'Choose an action';
            write(bitmap,chosen,108,99,407,15,dim);
        };
        status._lfmPortraits.addLoadListener(status.refresh.bind(status));
        status.refresh();
    };

    var updatePositions = Scene_Battle.prototype.updateWindowPositions;
    Scene_Battle.prototype.updateWindowPositions = function() {
        var status = this._statusWindow;
        if (!status._lfmPortraits) return updatePositions.call(this);
        status.setCursorRect(0,0,0,0);
        var actor = $gameParty.leader();
        var action = actor && actor.currentAction();
        var item = action && action.item();
        var key = item && item.name;
        if (key !== status._lfmActionKey) {
            status._lfmActionKey = key;
            status.refresh();
        }
    };

    Window_ActorCommand.prototype.numVisibleRows = function() { return 5; };
    Window_ActorCommand.prototype.lineHeight = function() { return 27; };
    Window_ActorCommand.prototype.standardPadding = function() { return 14; };

    var createCommands = Scene_Battle.prototype.createActorCommandWindow;
    Scene_Battle.prototype.createActorCommandWindow = function() {
        createCommands.call(this);
        if ($gameParty.battleMembers().length !== 1) return;
        var win = this._actorCommandWindow;
        win.move(14,442,208,168);
        skin(win);
        win.createContents();
        var sheet = ImageManager.loadSystem('IconSet');
        win.drawItem = function(index) {
            var rect = this.itemRectForText(index);
            var cmd = this._list[index];
            var icon = cmd.symbol === 'skill' && cmd.ext === 2 ? 79 : icons[cmd.symbol];
            if (this.index() === index) this.contents.fillRect(rect.x,rect.y,rect.width,rect.height-1,'#354850');
            if (icon && sheet.isReady()) {
                this.contents.blt(sheet,(icon%16)*32,Math.floor(icon/16)*32,32,32,
                    rect.x+4,rect.y+3,20,20);
            }
            write(this.contents,cmd.name,rect.x+35,rect.y,rect.width-38,19,this.isCommandEnabled(index) ? ink : dim);
        };
        var select = win.select;
        win.select = function(index) {
            select.call(this,index);
            if (this.contents) this.refresh();
        };
        sheet.addLoadListener(win.refresh.bind(win));
    };

    function turnStrip(scene) {
        var strip = new Sprite(new Bitmap(282,88));
        var faces = ImageManager.loadFace('LFM_StoryFaces');
        strip.x = Graphics.boxWidth-strip.bitmap.width-14;
        strip.y = $gameMap.mapId() === 5 ? 68 : 14;
        strip.update = function() {
            this.visible = !scene._skillWindow.visible && !scene._itemWindow.visible && !$gameMessage.isBusy();
            if (!this.visible) return;
            var turn = $gameTroop.turnCount();
            var preview = BattleManager.isInputting() || turn === 0;
            var battlers = preview ? BattleManager.allBattleMembers().slice().sort(function(a,b) {
                return b.agi-a.agi;
            }) : [BattleManager._subject].concat(BattleManager._actionBattlers || []);
            battlers = battlers.filter(function(battler) {return battler && battler.isAlive();}).slice(0,4);
            var title = preview ? 'TURN '+(turn+1)+'  •  AGILITY PREVIEW' : 'TURN '+turn+'  •  ACTION ORDER';
            var key = title+'|'+battlers.map(function(b){return b.name();}).join('|')+'|'+faces.isReady();
            if (this._lfmSignature === key) return;
            this._lfmSignature = key;
            var image = this.bitmap;
            image.clear();
            plate(image,image.width,image.height);
            write(image,title,12,6,258,15,gold);
            battlers.forEach(function(battler,i) {
                var id = battler.isActor() ? 0 : battler.enemyId();
                var width = battlers.length > 2 ? 62 : 128;
                var x = 12+i*(width+3);
                image.fillRect(x,27,width,48,i===0 && !preview ? '#39524f' : '#263944');
                portrait(image,faces,enemyPortraits[id] || 0,x+3,30,42);
                if (battlers.length <= 2) {
                    write(image,id ? (enemyLabels[id] || battler.name()) : 'Peter',x+49,40,width-52,14,ink);
                }
            });
        };
        return strip;
    }

    var createWindows = Scene_Battle.prototype.createAllWindows;
    Scene_Battle.prototype.createAllWindows = function() {
        createWindows.call(this);
        this.addChild(turnStrip(this));
    };

    var startPartyCommand = Scene_Battle.prototype.startPartyCommandSelection;
    Scene_Battle.prototype.startPartyCommandSelection = function() {
        if (BattleManager.canEscape() || $gameParty.battleMembers().length !== 1) {
            return startPartyCommand.call(this);
        }
        this.refreshStatus();
        this._statusWindow.open();
        this.commandFight();
    };

    Window_BattleLog.prototype.standardFontSize = function() { return 20; };

    // Plain battle cues must fit beside the turn strip. Keep MV escape codes intact.
    var drawLogLine = Window_BattleLog.prototype.drawLineText;
    Window_BattleLog.prototype.drawLineText = function(index) {
        var text = this._lines[index];
        if (/[\\\x1b]/.test(text)) return drawLogLine.call(this, index);
        var rect = this.itemRectForText(index);
        this.resetFontSettings();
        this.drawText(text, rect.x, rect.y, rect.width);
    };

    Window_BattleLog.prototype.windowWidth = function() {
        return Graphics.boxWidth-282-28;
    };
}());
