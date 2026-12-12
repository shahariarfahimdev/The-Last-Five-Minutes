/*:
 * @plugindesc Menu-only world map and per-area progress.
 * @help Open the pause menu and select Maps. Switch tabs with Left/Right,
 * Enter or the mouse. The Chamber tab marks the current objective.
 */
(function() {
    'use strict';

    var areas = [
        {id:1,name:'Emerald Hollow',frame:[32,307,130,111],label:[27,419,142],tasks:[
            [1,'Speak with the village elder'],[76,'Record the shrine digit'],[41,'Celebrate with the villagers']]},
        {id:2,name:'Tiger’s Territory',frame:[141,166,134,112],label:[133,140,150],tasks:[
            [11,'Drive off the tiger'],[12,'Find the gate pass'],[77,'Record the guard-post digit']]},
        {id:6,name:'Forest Trail',frame:[290,123,128,107],label:[284,96,140],tasks:[
            [73,'Light the western waymark'],[74,'Light the eastern waymark'],[14,'Reach Crystal Caverns']]},
        {id:3,name:'Crystal Caverns',frame:[447,167,102,122],label:[428,291,140],turned:true,tasks:[
            [15,'Tune the three crystal pillars'],[16,'Recover the calibration'],[17,'Reach Shadow Cave']]},
        {id:4,name:'Shadow Cave',frame:[563,145,101,141],label:[550,117,126],turned:true,tasks:[
            [19,'Light your torch at a brazier'],[102,'Pull the west lever, then the east'],[103,'Defeat the Dusk Sentinel'],[22,'Record the last digit and unlock the gate']]},
        {id:5,name:'Final Chamber',frame:[679,198,89,111],label:[655,313,131],turned:true,tasks:[
            [[105,31,32,33],'Open the seal and restore power'],[90,'Reproduce the relay echo'],[35,'Defeat the Chronos Guardian'],[[106,40],'Vent pressure and stabilize the Heart']]}
    ];
    var waymarks = ['Village crystal shrine','Old guard post','Crystal compartment','Shadow Cave trail marker'];
    var gold = '#f3cd82';
    var light = '#f2f6f4';
    var muted = '#aebfc7';
    var green = '#a9e6be';

    function label(bitmap,text,x,y,width,size,color,align) {
        bitmap.fontSize = size;
        bitmap.textColor = color;
        bitmap.outlineWidth = 0;
        bitmap.drawText(text,x,y,width,size+5,align || 'left');
    }

    function drawIcon(bitmap,sheet,index,x,y) {
        var size = Window_Base._iconWidth;
        if (sheet.isReady()) {
            bitmap.blt(sheet,index%16*size,Math.floor(index/16)*size,size,size,x,y,22,22);
        }
    }

    function areaIdForMap(mapId) {
        // The six cottage interiors belong to the Emerald Hollow area.
        return mapId >= 7 && mapId <= 12 ? 1 : mapId;
    }

    function currentAreaId() {
        return areaIdForMap($gameMap.mapId());
    }

    function visited(area) {
        return currentAreaId() === area.id ||
            ($gameSystem._lfmVisited || {})[area.id] ||
            area.tasks.some(function(task) { return completed(task[0]); });
    }

    function completed(flag) {
        return [].concat(flag).every(function(id) { return $gameSwitches.value(id); });
    }

    var setupMap = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function(mapId) {
        setupMap.call(this,mapId);
        var visitedMaps = $gameSystem._lfmVisited || ($gameSystem._lfmVisited = {});
        visitedMaps[areaIdForMap(mapId)] = true;
    };

    function Scene_LFMMaps() { this.initialize.apply(this,arguments); }
    Scene_LFMMaps.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LFMMaps.prototype.constructor = Scene_LFMMaps;
    Scene_LFMMaps.prototype._lfmHasOwnClock = true;
    Scene_LFMMaps.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._tabs = ['World Map','Progress'];
        if (visited(areas[5])) this._tabs.push('Chamber');
        this._view = $gameMap.mapId() === 5 ? 2 : 0;
        this._chamberFloor = ImageManager.loadPicture('LFM_ChamberFloor');
        this._picture = new Sprite(ImageManager.loadPicture('LFM_RouteAtlas'));
        this._copy = new Sprite(new Bitmap(816,624));
        this._icons = ImageManager.loadSystem('IconSet');
        this.addChild(this._picture);
        this.addChild(this._copy);
        this._chamberFloor.addLoadListener(this.refreshAtlas.bind(this));
        this.refreshAtlas();
    };

    Scene_LFMMaps.prototype.refreshAtlas = function() {
        var bitmap = this._copy.bitmap;
        bitmap.clear();
        if (this._view === 0) {
            this.drawMap(bitmap);
        } else {
            bitmap.fillRect(26,92,764,481,'#152232');
            if (this._view === 1) this.drawProgress(bitmap);
            else this.drawChamber(bitmap);
        }
        this._tabs.forEach(function(tab,index) {
            var x = 38+index*133;
            var active = index === this._view;
            bitmap.fillRect(x,32,123,33,active ? '#3f554f' : '#344854');
            label(bitmap,tab,x,38,123,19,active ? gold : light,'center');
        },this);
        bitmap.fillRect(710,32,66,33,'#344854');
        label(bitmap,'Back',710,39,66,17,light,'center');
        label(bitmap,'← →  Switch view   •   Esc  Back',42,581,700,16,muted);
        this.drawClock();
    };

    Scene_LFMMaps.prototype.drawMap = function(bitmap) {
        var id = currentAreaId();
        var indoors = $gameMap.mapId() !== id;
        label(bitmap,'Gold paths connect each entrance.',41,68,670,17,muted);
        areas.forEach(function(area) {
            var p = area.label;
            label(bitmap,area.name,p[0],p[1],p[2],17,area.id === id ? gold : light,'center');
            if (area.id !== id) return;
            var f = area.frame;
            var u = indoors ? 0.5 : ($gamePlayer.x + 0.5) / $gameMap.width();
            var v = indoors ? 0.5 : ($gamePlayer.y + 0.5) / $gameMap.height();
            var x = f[0] + (area.turned ? 1-v : u) * f[2];
            var y = f[1] + (area.turned ? u : v) * f[3];
            bitmap.drawCircle(x,y,7,'#17202a');
            bitmap.drawCircle(x,y,5,'#fff1ad');
        });
        bitmap.drawCircle(637,420,6,'#fff1ad');
        label(bitmap,'You are here',650,408,124,17,light);

        label(bitmap,'Chamber PIN note',42,468,460,20,light);
        var count = 0;
        for (var i=0; i<waymarks.length; i++) {
            var seen = $gameSwitches.value(76+i);
            if (seen) count++;
            var x = i<2 ? 45 : 426;
            var y = i%2 ? 533 : 501;
            drawIcon(bitmap,this._icons,193,x,y);
            label(bitmap,(i+1)+'  '+waymarks[i],x+33,y,230,17,light);
            label(bitmap,seen ? 'Recorded' : 'Unread',x+250,y,89,16,seen ? green : muted,'right');
        }
        label(bitmap,count+' of 4 recorded',575,470,191,17,gold,'right');
    };

    Scene_LFMMaps.prototype.drawProgress = function(bitmap) {
        label(bitmap,'Area objectives and discoveries',41,68,670,17,muted);
        for (var i=0; i<areas.length; i++) {
            var area = areas[i];
            var x = 40 + i%2 * 374;
            var y = 108 + Math.floor(i/2)*151;
            var here = area.id === currentAreaId();
            bitmap.fillRect(x,y,360,139,here ? '#293d45' : '#1e3040');
            bitmap.fillRect(x,y,3,139,here ? gold : '#4e6d79');
            label(bitmap,area.name,x+14,y+10,205,19,here ? gold : light);
            var done = area.tasks.filter(function(task) {return completed(task[0]);}).length;
            label(bitmap,visited(area) ? done+'/'+area.tasks.length+' done' : 'Unvisited',
                x+241,y+11,105,16,done===area.tasks.length ? green : muted,'right');
            area.tasks.forEach(function(task,j) {
                var isDone = completed(task[0]);
                label(bitmap,isDone ? '✓' : '○',x+14,y+41+j*21,20,16,isDone ? green : muted);
                label(bitmap,task[1],x+40,y+41+j*21,303,16,isDone ? light : muted);
            });
        }
    };

    function dot(bitmap,x,y,radius,color) {
        bitmap.drawCircle(x,y,radius+2,'#0d1822');
        bitmap.drawCircle(x,y,radius,color);
    }

    function wrappedLabel(bitmap,text,x,y,width) {
        bitmap.fontSize = 17;
        var line = '';
        text.split(' ').forEach(function(word) {
            var next = line ? line+' '+word : word;
            if (line && bitmap.measureTextWidth(next)>width) {
                label(bitmap,line,x,y,width,17,muted);
                y += 23;
                line = word;
            } else {
                line = next;
            }
        });
        label(bitmap,line,x,y,width,17,muted);
    }

    Scene_LFMMaps.prototype.drawChamber = function(bitmap) {
        var objective = LFM.chamberObjective();
        var mapX = 42;
        var mapY = 126;
        var tile = 17;
        var inChamber = $gameMap.mapId() === 5;
        var floor = this._chamberFloor;
        label(bitmap,'Final Chamber floor plan',41,68,460,18,muted);
        label(bitmap,'NORTH ↑',mapX,mapY-23,120,16,muted);
        bitmap.fillRect(mapX-2,mapY-2,429,344,'#5c7379');
        if (floor.isReady()) {
            bitmap.blt(floor,0,0,floor.width,floor.height,mapX,mapY,425,340);
        }
        if (inChamber) {
            var goal = objective && $gameMap.event(objective.eventId);
            if (goal) dot(bitmap,mapX+(goal.x+0.5)*tile,mapY+(goal.y+0.5)*tile,8,gold);
            dot(bitmap,mapX+($gamePlayer.x+0.5)*tile,mapY+($gamePlayer.y+0.5)*tile,4,light);
        }
        dot(bitmap,52,490,5,light);
        label(bitmap,'You',64,479,80,16,light);
        dot(bitmap,132,490,6,gold);
        label(bitmap,'Next stop',146,479,125,16,gold);
        label(bitmap,'Entrance at the bottom',mapX,519,400,17,muted);
        bitmap.fillRect(486,126,287,344,'#1e3040');
        label(bitmap,objective ? 'NEXT STEP  '+objective.number+' / '+objective.total : 'COMPLETE',
            504,145,254,17,gold);
        label(bitmap,objective ? objective.title : 'The Heart is restored.',
            504,183,254,22,light);
        var hint = objective ? objective.hint : 'The south gate is open. Return to Emerald Hollow or keep exploring.';
        wrappedLabel(bitmap,hint,504,222,251);
        bitmap.fillRect(504,303,250,1,'#425a65');
        var fuses = Number(completed(81)) + Number(completed(82));
        var generators = Number(completed(31)) + Number(completed(32)) + Number(completed(33));
        var relays = completed(90) ? 3 : ($gameSystem._lfmRelayIndex || 0);
        label(bitmap,'Fuses        '+fuses+'/2',504,321,240,17,muted);
        label(bitmap,'Generators   '+generators+'/3',504,351,240,17,muted);
        label(bitmap,'Relays       '+relays+'/3',504,381,240,17,muted);
        var guardian = completed(35) ? 'Defeated' : (completed(90) ? 'Active' : 'Dormant');
        label(bitmap,'Guardian     '+guardian,
            504,411,240,17,completed(35) ? green : muted);
    };

    Scene_LFMMaps.prototype.drawClock = function() {
        var seconds = LFM.chamberSeconds();
        this._second = seconds;
        var bitmap = this._copy.bitmap;
        bitmap.clearRect(540,32,158,33);
        if (seconds === null) return;
        var clock = Math.floor(seconds/60).padZero(2)+':'+(seconds%60).padZero(2);
        bitmap.fillRect(565,32,133,33,'#344854');
        label(bitmap,'TIME '+clock,565,38,133,17,seconds<=60 ? '#ffaaaa' : gold,'center');
    };

    Scene_LFMMaps.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (!this.isActive()) return;
        if (LFM.chamberSeconds() !== this._second) this.drawClock();
        var pressed = TouchInput.isTriggered() && TouchInput.y>=32 && TouchInput.y<65;
        var x = TouchInput.x;
        if (Input.isTriggered('cancel') || TouchInput.isCancelled() || (pressed && x>=710 && x<776)) {
            SoundManager.playCancel();
            this.popScene();
            return;
        }
        var direction = Input.isTriggered('left') ? -1 :
            (Input.isTriggered('right') || Input.isTriggered('ok') ? 1 : 0);
        var clicked = Math.floor((x-38)/133);
        var tab = pressed && clicked>=0 && clicked<this._tabs.length &&
            x<38+clicked*133+123;
        if (direction || tab) {
            this._view = direction ? (this._view+direction+this._tabs.length)%this._tabs.length : clicked;
            SoundManager.playCursor();
            this.refreshAtlas();
        }
    };

    LFM.openMaps = function() { SceneManager.push(Scene_LFMMaps); };

    function healingAction(actor) {
        if (!actor || actor.isDead() || actor.hp >= actor.mhp) return null;
        var potion = $dataItems[1];
        var heal = $dataSkills[8];
        var action = new Game_Action(actor);
        if (actor.canUse(potion)) action.setItem(potion.id);
        else if (actor.hasSkill(heal.id) && actor.canUse(heal)) action.setSkill(heal.id);
        else return null;
        return action;
    }

    var makeCommands = Window_MenuCommand.prototype.makeCommandList;
    Window_MenuCommand.prototype.makeCommandList = function() {
        makeCommands.call(this);
        var itemIndex = this._list.findIndex(function(command) { return command.symbol==='item'; });
        this._list.splice(itemIndex+1,0,
            {name:'Maps',symbol:'lfmMaps',enabled:true},
            {name:'Heal',symbol:'lfmHeal',enabled:!!healingAction($gameParty.leader())});
    };

    var createCommands = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function() {
        createCommands.call(this);
        this._commandWindow.setHandler('lfmMaps',LFM.openMaps);
        this._commandWindow.setHandler('lfmHeal',this.healLeader.bind(this));
    };

    Scene_Menu.prototype.healLeader = function() {
        var actor = $gameParty.leader();
        var action = healingAction(actor);
        if (action) {
            actor.useItem(action.item());
            action.apply(actor);
            action.applyGlobal();
            SoundManager.playUseItem();
        }
        this._statusWindow.refresh();
        this._commandWindow.refresh();
        this._commandWindow.activate();
    };
}());
