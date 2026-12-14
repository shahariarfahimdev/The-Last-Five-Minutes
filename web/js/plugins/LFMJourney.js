/*:
 * @plugindesc Bridge safety, cavern atmosphere, shadow mechanisms and chamber relays.
 */
(function() {
    "use strict";

    function flag(id) { return $gameSwitches.value(id); }
    function set(id,value) { $gameSwitches.setValue(id,value !== false); }
    function play(name,volume,pitch) {
        AudioManager.playSe({name:name,volume:volume || 70,pitch:pitch || 100,pan:0});
    }
    function say(interpreter,lines) {
        $gameMessage.setFaceImage("",0);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        lines.forEach(function(line) {$gameMessage.add(line);});
        interpreter.setWaitMode("message");
    }

    function rememberCounterweightOrder() {
        if (flag(101)) return;
        set(101);
        LFM.remember("carving","Shadow wall rubbing",
            "Pull the west counterweight lever, then the east. The Dusk Sentinel guards the last digit.","Clues");
    }

    LFM.lightCaveTorch = function(interpreter) {
        if (flag(19) && flag(101)) {
            say(interpreter,["The brazier lights the path. Peter’s torch is still burning."]);
            return;
        }
        set(19);
        rememberCounterweightOrder();
        LFM.light();
        play("Fire1",67,98);
        say(interpreter,["Peter lights his torch from the brazier.",
            "The old marks point to the west lever first, then the east.",
            "Follow the orange flames to the counterweights."]);
    };

    LFM.readCaveInscription = function(interpreter) {
        if (!flag(19)) {
            say(interpreter,["The marks are faint. Use a nearby orange brazier to light your torch."]);
            return;
        }
        rememberCounterweightOrder();
        say(interpreter,["The inscription reads: ‘West first, then east.’",
            "Both counterweights open the Dusk Sentinel’s ward."]);
    };

    LFM.weighPlate = function(interpreter,side) {
        if (!flag(19)) {
            say(interpreter,["Peter needs light to read the marks on this lever.",
                "Face the orange brazier beside this passage and press Enter."]);
            return;
        }
        rememberCounterweightOrder();
        if (flag(102)) { say(interpreter,["The counterweights are balanced."]); return; }
        if (side === "west") {
            if (flag(107)) {
                say(interpreter,["The west lever is latched. Follow the flames to the east lever."]);
                return;
            }
            set(107);
            play("Earth1",66,91);
            say(interpreter,["The west lever locks into place and turns green.",
                "Follow the orange flames to the east lever."]);
        } else if (!flag(107)) {
            play("Buzzer1",58,89);
            say(interpreter,["The east lever springs back. Pull the west counterweight lever first."]);
        } else {
            set(102);
            play("Earth2",75,98);
            LFM.remember("counterweights","Shadow mechanism","West, then east. The counterweights lifted the sentinel ward.","Clues");
            say(interpreter,["Stone withdraws ahead. The northern sentinel is exposed."]);
        }
    };

    LFM.checkSeal = function(interpreter,correct) {
        if (flag(105)) return say(interpreter,["The ancient seal is open."]);
        if (!correct) {
            LFM.penalize(45,"INCORRECT ANCIENT SEAL");
            return say(interpreter,["The seal rejects the answer.","Recall the three pillars you tuned in Crystal Caverns."]);
        }
        set(105);
        play("Magic2",77,92);
        $gameScreen.startFlash([121,217,254,75],20);
        LFM.remember("seal","Ancient seal","The chamber recognized the order used at the cavern pillars.","Clues");
        say(interpreter,["The seal opens. The west and east fuse lockers are live."]);
    };

    LFM.previewRelayEcho = function(interpreter) {
        $gameSystem._lfmEchoAt = Graphics.frameCount;
        var order = LFM.relayNames();
        LFM.remember("relay-echo","Relay echo",order.join(" → ")+". Reproduce these signals at the three relays.","Clues");
        if (interpreter) interpreter.wait(157);
    };

    var update = Scene_Map.prototype.update;
    LFM.checkBridgeCrossing = function() {
        if ($gameMap.mapId() === 2 && !flag(104) && $gamePlayer.y <= 13 &&
                !$gamePlayer.isMoving() && !$gamePlayer.isTransferring()) set(104);
        return flag(104);
    };
    LFM.checkHomecoming = function() {
        if ($gameMap.mapId() !== 1 || !flag(40) || flag(41) || flag(129) || $gamePlayer.isMoving() ||
                $gameMap.isEventRunning() || $gamePlayer.isTransferring()) return;
        var elder = $gameMap.event(6);
        if (elder && $gameMap.distance(elder.x,elder.y,$gamePlayer.x,$gamePlayer.y) === 1) set(129);
    };
    Scene_Map.prototype.update = function() {
        update.call(this);
        if (this.isActive()) {
            LFM.checkBridgeCrossing();
            LFM.checkHomecoming();
        }
    };

    var footstep = Game_Player.prototype.increaseSteps;
    Game_Player.prototype.increaseSteps = function() {
        footstep.call(this);
        if ($gameMap.isEventRunning()) return;
        if ($gameMap.mapId() === 6 && Graphics.frameCount >= ($gameSystem._lfmBoarAfter || 0)) {
            var player = this;
            var nearBoar = [7,15].some(function(id) {
                var animal = $gameMap.event(id);
                return animal && $gameMap.distance(animal.x,animal.y,player.x,player.y) <= 1;
            });
            if (nearBoar) {
                $gameSystem._lfmBoarAfter = Graphics.frameCount+130;
                var leader = $gameParty.leader();
                if (leader && leader.hp > 1) leader.gainHp(-Math.min(8,leader.hp-1));
                play("Growl",46,76);
                LFM.remember("boar","Trail boars","Give the boars room to pass. A cornered one can clip a traveler.","Combat");
            }
        }
        if ($gameMap.mapId() !== 4) return;
        if ($gameParty.steps()%4 === 0) play("Move1",16,76 + $gameParty.steps()%21);
        if ($gameParty.steps()%29 === 0) play("Darkness1",27,74);
        var bounds = this.y === 14 && this.x >= 13 && this.x <= 16;
        if (bounds && Graphics.frameCount > ($gameSystem._lfmRockAfter || 0)) {
            $gameSystem._lfmRockAfter = Graphics.frameCount + 100;
            var actor = $gameParty.leader();
            if (actor && actor.hp > 1) actor.gainHp(-Math.min(16,actor.hp-1));
            play("Earth1",59,84);
            $gameScreen.startShake(2,4,18);
        }
    };

    function addVignette(scene,braziers) {
        var sprite = new Sprite(new Bitmap(Graphics.width,Graphics.height));
        var bitmap = sprite.bitmap;
        var previous = "";
        sprite.update = function() {
            var lit = flag(19);
            var x = Math.round($gamePlayer.screenX()/6)*6;
            var y = Math.round(($gamePlayer.screenY()-22)/6)*6;
            var mapX = Math.round($gameMap.displayX()*8);
            var mapY = Math.round($gameMap.displayY()*8);
            var key = [x,y,mapX,mapY,lit].join("/");
            if (previous === key) return;
            previous = key;
            bitmap.clear();
            var context = bitmap._context;
            var radius = lit ? 350 : 185;
            var light = context.createRadialGradient(x,y,lit ? 93 : 47,x,y,radius);
            light.addColorStop(0,lit ? "rgba(18,12,18,0)" : "rgba(8,9,21,0.01)");
            light.addColorStop(0.64,lit ? "rgba(7,9,24,0.16)" : "rgba(7,8,21,0.46)");
            light.addColorStop(1,lit ? "rgba(5,8,22,0.52)" : "rgba(3,5,15,0.81)");
            context.fillStyle = light;
            context.fillRect(0,0,bitmap.width,bitmap.height);
            context.save();
            context.globalCompositeOperation = "destination-out";
            braziers.forEach(function(event) {
                var bx = event.screenX(), by = event.screenY()-28;
                var reach = 112;
                if (bx < -reach || bx > bitmap.width+reach || by < -reach || by > bitmap.height+reach) return;
                var lamp = context.createRadialGradient(bx,by,8,bx,by,reach);
                lamp.addColorStop(0,"rgba(0,0,0,0.90)");
                lamp.addColorStop(0.4,"rgba(0,0,0,0.55)");
                lamp.addColorStop(1,"rgba(0,0,0,0)");
                context.fillStyle = lamp;
                context.fillRect(bx-reach,by-reach,reach*2,reach*2);
            });
            context.restore();
            bitmap._setDirty();
        };
        scene.addChildAt(sprite,scene.getChildIndex(scene._windowLayer));
    }

    var ambientTextures = {};
    function glowTexture(color) {
        if (ambientTextures[color]) return ambientTextures[color];
        var bitmap = new Bitmap(96,96);
        var context = bitmap._context;
        var gradient = context.createRadialGradient(48,48,0,48,48,47);
        gradient.addColorStop(0,"rgba("+color+",0.72)");
        gradient.addColorStop(0.3,"rgba("+color+",0.24)");
        gradient.addColorStop(1,"rgba("+color+",0)");
        context.fillStyle = gradient;
        context.fillRect(0,0,96,96);
        bitmap._setDirty();
        ambientTextures[color] = bitmap;
        return bitmap;
    }
    function glow(scene,event,color,boost) {
        if (!event) return;
        var sprite = new Sprite(glowTexture(color));
        sprite.anchor.set(0.5,0.5);
        sprite.blendMode = PIXI.BLEND_MODES.ADD;
        sprite.z = 5;
        sprite.update = function() {
            var frame = Graphics.frameCount;
            this.x = event.screenX();
            this.y = event.screenY()-28;
            this.opacity = 94+Math.sin(frame/38+event.eventId())*21+(boost ? boost() : 0);
            this.scale.set(1+Math.sin(frame/66+event.eventId())*0.11);
        };
        scene._spriteset._tilemap.addChild(sprite);
    }
    function motes(scene,kind) {
        var veil = new Sprite(new Bitmap(Graphics.width,Graphics.height));
        var bitmap = veil.bitmap;
        veil.update = function() {
            var frame = Graphics.frameCount;
            if (frame%5) return;
            bitmap.clear();
            for (var i=0;i<13;i++) {
                var x = ((i*127+frame*(kind === 1 ? 0.12 : 0.2))%bitmap.width);
                var y = (i*103%bitmap.height)+Math.sin(frame/56+i*1.83)*12;
                var radius = i%3 === 0 ? 2.2 : 1.1;
                bitmap.drawCircle(x,y,radius,kind === 1 ? "rgba(247,213,126,.46)" : "rgba(143,194,236,.27)");
            }
        };
        scene.addChildAt(veil,scene.getChildIndex(scene._windowLayer));
    }
    var displays = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        displays.call(this);
        var mapId = $gameMap.mapId(), map = $gameMap;
        if (mapId === 4) {
            var braziers = map.events().filter(function(event) { return event.event().meta.CaveBrazier; });
            addVignette(this,braziers);
            braziers.forEach(function(event) { glow(this,event,"255,149,47"); },this);
        }
        if ([1,3,4,5,6].indexOf(mapId) >= 0) motes(this,mapId);
        if (mapId === 3) {
            [[4,"57,169,255"],[5,"78,246,148"],[6,"255,87,110"],[8,"125,228,255"],
                [12,"102,189,255"],[13,"102,189,255"]].forEach(function(pair) {
                glow(this,map.event(pair[0]),pair[1]);
            },this);
        }
        if (mapId === 5) {
            glow(this,map.event(11),"105,190,255",function(){return LFM.chamberStage()*18;});
            [[20,"51,157,255"],[21,"250,75,95"],[22,"255,179,50"]].forEach(function(pair,index) {
                glow(this,map.event(pair[0]),pair[1],function() {
                    var since = Graphics.frameCount-$gameSystem._lfmEchoAt;
                    var pulse = Math.floor(since/50);
                    return since >= 0 && since < 150 && LFM.relayOrder()[pulse] === index ? 120 : 0;
                });
            },this);
        }
    };
    var updateEvents = Game_Map.prototype.update;
    Game_Map.prototype.update = function(active) {
        updateEvents.call(this,active);
        if (active && this.mapId() === 5 && $gameSystem._lfmEchoAt !== undefined) {
            var since = Graphics.frameCount-$gameSystem._lfmEchoAt;
            if (since >= 0 && since < 150 && since%50 === 0) {
                play("Bell2",70,[82,100,121][LFM.relayOrder()[Math.floor(since/50)]]);
            }
        }
    };
}());
