/*:
 * @plugindesc Battle portraits, turn order, commands and combat effects.
 * @help Load after LastFiveMinutesMV. Solo fights choose their only valid target
 * automatically. Groups keep the engine's manual target picker.
 */
(function() {
    'use strict';

    var extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        extractSaveContents.call(this,contents);
        var peter = $gameActors.actor(1);
        if (peter) peter.setFaceImage('LFM_StoryFaces',0);
    };

    function commitSingleTarget(scene, targets) {
        if (targets.length !== 1) return false;
        BattleManager.inputtingAction().setTarget(targets[0].index());
        scene.selectNextCommand();
        return true;
    }

    var selectEnemy = Scene_Battle.prototype.selectEnemySelection;
    Scene_Battle.prototype.selectEnemySelection = function() {
        if (!commitSingleTarget(this, $gameTroop.aliveMembers())) {
            selectEnemy.call(this);
        }
    };

    var selectAlly = Scene_Battle.prototype.selectActorSelection;
    Scene_Battle.prototype.selectActorSelection = function() {
        var action = BattleManager.inputtingAction();
        var targets = action.isForDeadFriend() ? $gameParty.deadMembers() : $gameParty.aliveMembers();
        if (!commitSingleTarget(this, targets)) selectAlly.call(this);
    };

    function dockList(window) {
        var height = window.fittingHeight(2);
        window.move(0, Graphics.boxHeight - height, Graphics.boxWidth, height);
        window.refresh();
    }

    var createSkillWindow = Scene_Battle.prototype.createSkillWindow;
    Scene_Battle.prototype.createSkillWindow = function() {
        createSkillWindow.call(this);
        dockList(this._skillWindow);
    };

    var createItemWindow = Scene_Battle.prototype.createItemWindow;
    Scene_Battle.prototype.createItemWindow = function() {
        createItemWindow.call(this);
        dockList(this._itemWindow);
    };

    var updateItemHelp = Window_BattleItem.prototype.updateHelp;
    Window_BattleItem.prototype.updateHelp = function() {
        if (this.maxItems() === 0) {
            this._helpWindow.setText('No usable items. Find Healing Potions in supply caches.');
        } else {
            updateItemHelp.call(this);
        }
    };

    function illustratedActor(actor) {
        if (!actor || actor !== $gameParty.battleMembers()[0]) return null;
        var scene = SceneManager._scene;
        var spriteset = scene instanceof Scene_Battle && scene._spriteset;
        return spriteset && spriteset._lfmHeroSprite;
    }

    function renderedHeight(artwork) {
        return artwork.height * Math.abs(artwork.scale.y);
    }

    // MV targets unscaled sprites by default. Adapt the illustrated battlers
    // so effects follow the dimensions and position visible on screen.
    function animationTarget(artwork) {
        return {
            get x() { return artwork.x; },
            get y() { return artwork.y; },
            get height() { return renderedHeight(artwork); },
            get parent() { return artwork.parent; },
            setBlendColor: function(color) { artwork.setBlendColor(color); },
            hide: function() { artwork.renderable = false; },
            show: function() { artwork.renderable = true; }
        };
    }

    function startIllustratedAnimation(owner, artwork, animation, mirror, delay) {
        var sprite = new Sprite_Animation();
        sprite.setup(animationTarget(artwork), animation, mirror, delay);
        owner.parent.addChild(sprite);
        owner._animationSprites.push(sprite);
    }

    // MV still routes front-view actor effects through its hidden battler.
    // Keep MV's animation lifecycle and reposition those effects on Peter's art.
    var setupAnimation = Sprite_Actor.prototype.setupAnimation;
    Sprite_Actor.prototype.setupAnimation = function() {
        var hero = illustratedActor(this._actor);
        if (!hero) return setupAnimation.call(this);
        while (this._battler.isAnimationRequested()) {
            var request = this._battler.shiftAnimation();
            var animation = $dataAnimations[request.animationId];
            if (!animation) continue;
            var delay = animation.position === 3 ? 0 : request.delay;
            startIllustratedAnimation(this, hero, animation, request.mirror, delay);
        }
    };

    var setupDamagePopup = Sprite_Actor.prototype.setupDamagePopup;
    Sprite_Actor.prototype.setupDamagePopup = function() {
        var hero = illustratedActor(this._actor);
        if (!hero) return setupDamagePopup.call(this);
        if (!this._battler.isDamagePopupRequested()) return;
        var popup = new Sprite_Damage();
        popup.x = hero.x;
        popup.y = hero.y - renderedHeight(hero) * 0.61;
        popup.setup(this._battler);
        this._damages.push(popup);
        this.parent.addChild(popup);
        this._battler.clearDamagePopup();
        this._battler.clearResult();
    };

    var startEnemyAnimation = Sprite_Enemy.prototype.startAnimation;
    Sprite_Enemy.prototype.startAnimation = function(animation, mirror, delay) {
        if (this._lfmScaledName) {
            startIllustratedAnimation(this, this, animation, mirror, delay);
        } else {
            startEnemyAnimation.call(this, animation, mirror, delay);
        }
    };

    var enemyDamageOffsetY = Sprite_Enemy.prototype.damageOffsetY;
    Sprite_Enemy.prototype.damageOffsetY = function() {
        return this._lfmScaledName ? -renderedHeight(this) * 0.56 : enemyDamageOffsetY.call(this);
    };

    var updateEnemyStateSprite = Sprite_Enemy.prototype.updateStateSprite;
    Sprite_Enemy.prototype.updateStateSprite = function() {
        if (!this._lfmScaledName) return updateEnemyStateSprite.call(this);
        var sprite = this._stateIconSprite;
        var scale = Math.abs(this.scale.y);
        if (!scale) return;
        sprite.scale.set(1 / scale, 1 / scale);
        sprite.y = Math.max(22 - this.y, -renderedHeight(this) - 8) / scale;
    };
}());
