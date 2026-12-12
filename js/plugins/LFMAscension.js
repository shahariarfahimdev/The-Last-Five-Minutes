/*:
 * @plugindesc Progression skills, cooldowns, telegraphed enemies and Chronos Guardian phases.
 */
(function() {
    "use strict";

    var unlocks = {1:28,11:29,122:30,15:31,102:32,123:33,124:34,108:35};
    var cooldowns = {28:1,29:1,30:1,31:2,32:2,33:2,34:1,35:3,36:3,37:3};
    var battlePhaseNotes = {
        1:"Awakening • Guard after the guardian draws its blade back.",
        2:"Corruption • Guard the shadows, then strike when the barrier drops.",
        3:"Desperation • Guard the fracture, then attack while time is exposed."
    };
    var tells = {
        24:"The Guardian raises a stone fist.",
        38:"Time gathers around its blade. Guard against the next attack.",
        39:"Temporal Shockwave is coming. Guard now.",
        40:"The Guardian raises a crystal barrier.",
        41:"Shadow manifestations close in.",
        42:"The Guardian reaches for Peter's energy.",
        43:"Reality Collapse is coming. Guard and recover.",
        7:"The Guardian is exposed. This is the opening."
    };
    function flag(id) { return $gameSwitches.value(id); }
    function leader() { return $gameParty && $gameParty.leader(); }

    LFM.learn = function(skillId) {
        var actor = leader(), skill = $dataSkills[skillId];
        if (!actor || !skill || actor.hasSkill(skillId)) return false;
        actor.learnSkill(skillId);
        if (LFM.remember) LFM.remember("skill"+skillId,skill.name,skill.description,"Combat");
        return true;
    };
    LFM.refreshTraining = function() {
        LFM.learn(27);
        Object.keys(unlocks).forEach(function(id) {
            if (flag(Number(id))) LFM.learn(unlocks[id]);
        });
    };
    var switchValue = Game_Switches.prototype.setValue;
    Game_Switches.prototype.setValue = function(id,value) {
        switchValue.call(this,id,value);
        if (value && unlocks[id]) LFM.learn(unlocks[id]);
    };
    var newGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function() {
        newGame.apply(this,arguments);
        LFM.refreshTraining();
    };
    var load = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        load.call(this,contents);
        LFM.refreshTraining();
    };
    var battleStart = Game_Battler.prototype.onBattleStart;
    Game_Battler.prototype.onBattleStart = function() {
        battleStart.call(this);
        this._lfmCooldown = {};
        this._lfmRiposte = false;
        this._lfmAwakened = false;
        this._lfmWard = 0;
    };
    var battleEnd = Game_Battler.prototype.onBattleEnd;
    Game_Battler.prototype.onBattleEnd = function() {
        battleEnd.call(this);
        this._lfmCooldown = {};
        this._lfmRiposte = false;
        this._lfmAwakened = false;
        if (this.isActor()) { this.forgetSkill(36); this.forgetSkill(37); }
    };
    var check = Game_BattlerBase.prototype.meetsSkillConditions;
    Game_BattlerBase.prototype.meetsSkillConditions = function(skill) {
        if (!check.call(this,skill)) return false;
        if (!this.isActor() || this.actorId() !== 1 || !$gameParty.inBattle()) return true;
        if (this._lfmCooldown && this._lfmCooldown[skill.id] > 0) return false;
        if (skill.id === 34) return this._lfmRiposte;
        if (skill.id === 36) return this._lfmAwakened;
        if (skill.id === 37) return this._lfmAwakened && this.hpRate() <= 0.36;
        return true;
    };
    var useItem = Game_Battler.prototype.useItem;
    Game_Battler.prototype.useItem = function(item) {
        useItem.call(this,item);
        if (!this.isActor() || !$gameParty.inBattle() || !DataManager.isSkill(item)) return;
        if (cooldowns[item.id]) {
            if (!this._lfmCooldown) this._lfmCooldown = {};
            this._lfmCooldown[item.id] = cooldowns[item.id]+1;
        }
        if (item.id === 34) this._lfmRiposte = false;
        if (item.id === 33 || item.id === 32) this._lfmWard = 1;
        if (item.id === 37) this._lfmWard = 1;
    };
    var turnEnd = Game_Battler.prototype.onTurnEnd;
    Game_Battler.prototype.onTurnEnd = function() {
        turnEnd.call(this);
        var times = this._lfmCooldown;
        if (times) Object.keys(times).forEach(function(id) {times[id] = Math.max(0,times[id]-1);});
        this._lfmWard = 0;
    };
    var guard = Game_Action.prototype.applyGuard;
    Game_Action.prototype.applyGuard = function(damage,target) {
        var value = guard.call(this,damage,target);
        return value > 0 && target._lfmWard && !target.isGuard() ? value*0.56 : value;
    };
    var apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function(target) {
        apply.call(this,target);
        if ($gameParty.inBattle() && this.item().id === 35 && this.isSkill() && target.result().isHit()) {
            this.subject().gainHp(35);
        }
        if ($gameParty.inBattle() && target.isActor() && target.result().hpDamage > 0 &&
                (target.isGuard() || target._lfmWard)) target._lfmRiposte = true;
    };

    function pattern(enemy) {
        var turn = $gameTroop.turnCount();
        switch (enemy.enemyId()) {
        case 21: return [21,44,45,7][turn%4];
        case 25: return [24,38,39,7][turn%4];
        case 24:
            var hp = enemy.hpRate();
            var phase = hp <= 0.25 ? 3 : hp <= 0.60 ? 2 : 1;
            if (enemy._lfmPhase !== phase) {
                enemy._lfmPhase = phase;
                enemy._lfmPhaseStart = turn;
                enemy._lfmNewPhase = true;
            }
            var nth = turn-enemy._lfmPhaseStart;
            return (phase === 1 ? [24,38,39,7] : phase === 2 ? [40,41,42,7] : [38,43,7])[nth%(phase === 3 ? 3 : 4)];
        default: return null;
        }
    }
    var makeActions = Game_Enemy.prototype.makeActions;
    Game_Enemy.prototype.makeActions = function() {
        makeActions.call(this);
        if (!this.numActions()) return;
        var next = pattern(this);
        if (!next) return;
        this.action(0).setSkill(next);
        this._lfmNextSkill = next;
        this._lfmBarrier = next === 40;
        this._lfmExposed = next === 7;
    };
    var calcDamage = Game_Action.prototype.makeDamageValue;
    Game_Action.prototype.makeDamageValue = function(target,critical) {
        var value = calcDamage.call(this,target,critical);
        if (target.isEnemy() && value > 0) {
            if (target._lfmBarrier && this.isPhysical()) value = Math.round(value*0.55);
            if (target._lfmExposed) value = Math.round(value*1.27);
            if (target.enemyId() === 24 && target.hpRate() > 0.25 && value >= target.hp) {
                value = Math.max(1,target.hp-Math.floor(target.mhp*0.23));
            }
        }
        return value;
    };
    var setup = BattleManager.setup;
    BattleManager.setup = function(troopId,canEscape,canLose) {
        setup.call(this,troopId,canEscape,canLose);
        this._lfmTellTurn = -1;
    };
    var battleMusic = BattleManager.playBattleBgm;
    BattleManager.playBattleBgm = function() {
        var id = $gameTroop._troopId;
        if ([21,24,25].indexOf(id) === -1) return battleMusic.call(this);
        AudioManager.playBgm({name:id === 24 ? "Dungeon3" : "Battle1",volume:86,
            pitch:id === 21 ? 104 : id === 24 ? 108 : 92,pan:0});
        AudioManager.stopBgs();
    };
    var startInput = BattleManager.startInput;
    BattleManager.startInput = function() {
        startInput.call(this);
        if (!this._logWindow || !$gameTroop || !leader()) return;
        var enemy = $gameTroop.aliveMembers()[0];
        var turn = $gameTroop.turnCount();
        if (!enemy || !enemy._lfmNextSkill || this._lfmTellTurn === turn) return;
        this._lfmTellTurn = turn;
        this._logWindow.clear();
        if (enemy._lfmNewPhase) {
            enemy._lfmNewPhase = false;
            this._logWindow.addText(battlePhaseNotes[enemy._lfmPhase]);
            if (enemy.enemyId() === 24 && enemy._lfmPhase >= 2 && !leader()._lfmAwakened) {
                var actor = leader();
                actor._lfmAwakened = true;
                actor.gainMp(Math.min(25,actor.mmp-actor.mp));
                LFM.learn(36); LFM.learn(37);
                this._logWindow.addText("Peter: The village is still waiting. I can hold this moment.");
                this._logWindow.addText("Awakening • Chrono Breaker and Last Stand unlocked.");
                AudioManager.playSe({name:"Powerup",volume:75,pitch:94,pan:0});
                $gameScreen.startFlash([186,208,255,90],24);
            }
        }
        if (enemy.enemyId() === 21 && enemy._lfmNextSkill === 44) {
            this._logWindow.addText("The tiger crouches. Guard its next lunge.");
        } else if (enemy.enemyId() === 21 && enemy._lfmNextSkill === 45) {
            this._logWindow.addText("The tiger coils to spring. Guard now.");
        } else if (tells[enemy._lfmNextSkill] && enemy.enemyId() !== 21) {
            this._logWindow.addText(tells[enemy._lfmNextSkill]);
        }
    };
    var cost = Window_BattleSkill.prototype.drawSkillCost;
    Window_BattleSkill.prototype.drawSkillCost = function(skill,x,y,width) {
        var left = this._actor && this._actor._lfmCooldown && this._actor._lfmCooldown[skill.id];
        if (left) {
            this.changeTextColor("#e7a783");
            this.drawText("Wait "+left,x,y,width,"right");
        } else cost.call(this,skill,x,y,width);
    };
    var enemySprite = Sprite_Enemy.prototype.update;
    Sprite_Enemy.prototype.update = function() {
        enemySprite.call(this);
        var enemy = this._enemy;
        if (!enemy) return;
        var phase = enemy._lfmPhase || (enemy.enemyId() === 25 ? 2 : 1);
        if (phase !== this._lfmTintPhase) {
            this._lfmTintPhase = phase;
            this.tint = phase === 3 ? 0xffa7c3 : phase === 2 ? 0xb1b9ee : 0xffffff;
        }
    };
}());
