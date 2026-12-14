/*:
 * @plugindesc Roaming tiger, readable tracks and approaching forest guides.
 * @help The tiger and track markers use the coordinates on Map002. Add a
 * <ForestGuide:3> note to an NPC event to let it approach once per save
 * when the player enters a range of 3 tiles.
 */
(function() {
    "use strict";

    var forest = window.LFMForest = {};
    var TIGER_MAP = 2;
    var TIGER_EVENT = 3;
    var TIGER_DEFEATED = 11;
    var patrolPosts = [[10,11], [11,10], [10,10]];

    function tigerIsActive() {
        return !$gameSwitches.value(TIGER_DEFEATED);
    }

    function playerDistance(character) {
        return Math.abs(character.x - $gamePlayer.x) + Math.abs(character.y - $gamePlayer.y);
    }

    function playerIsAvailable() {
        return !$gamePlayer.isTransferring() && !$gameMap.isEventRunning() && !$gameMessage.isBusy();
    }

    forest.showTracks = function(markerId) {
        var tiger = $gameMap.event(TIGER_EVENT);
        var marker = $gameMap.event(markerId);
        if (!tiger || !marker || !tigerIsActive()) return;
        var dx = tiger.x - marker.x;
        var dy = tiger.y - marker.y;
        var distance = Math.abs(dx) + Math.abs(dy);
        var direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'west' : 'east') : (dy < 0 ? 'north' : 'south');
        $gameMessage.setFaceImage('LFM_StoryFaces', 0);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        $gameMessage.add(distance <= 3 ? 'Peter: Fresh tracks. The tiger is very close.' : 'Peter: Fresh tracks lead ' + direction + ' from here.');
        var interpreter = $gameMap._interpreter;
        interpreter.setWaitMode('message');
    };

    var initializeEvent = Game_Event.prototype.initialize;
    Game_Event.prototype.initialize = function(mapId, eventId) {
        initializeEvent.call(this,mapId,eventId);
        this._lfmForestTiger = mapId === TIGER_MAP && eventId === TIGER_EVENT;
        var guide = /<ForestGuide:(\d+)>/i.exec(this.event().note || '');
        this._lfmForestGuideRange = guide ? Number(guide[1]) : 0;
        if (!this._lfmForestTiger || !tigerIsActive()) return;

        if ($gameSystem._lfmTigerPost === undefined) {
            $gameSystem._lfmTigerPost = Math.randomInt(patrolPosts.length);
        }
        this._lfmTigerPatrol = $gameSystem._lfmTigerPost % patrolPosts.length;
        this._lfmTigerPatrolStep = Math.random() < 0.5 ? -1 : 1;
        var post = patrolPosts[this._lfmTigerPatrol];
        this.locate(post[0], post[1]);
    };

    var updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function() {
        if (!this._lfmForestTiger || !tigerIsActive()) {
            updateSelfMovement.call(this);
            return;
        }
        if (!$gameSwitches.value(104) || !$gameSwitches.value(110) || this._locked ||
                !this.isNearTheScreen() || !this.checkStop(this.stopCountThreshold()) || !playerIsAvailable()) return;
        this.resetStopCount();
        if (playerDistance(this) <= 5 && $gamePlayer.y <= 13) {
            var huntDirection = this.findDirectionTo($gamePlayer.x, $gamePlayer.y);
            if (huntDirection) this.moveStraight(huntDirection);
            return;
        }
        var patrolIndex = this._lfmTigerPatrol;
        if (patrolIndex === undefined) patrolIndex = $gameSystem._lfmTigerPost || 1;
        var destination = patrolPosts[patrolIndex];
        if (this.x === destination[0] && this.y === destination[1]) {
            var step = this._lfmTigerPatrolStep || 1;
            if (patrolIndex + step < 0 || patrolIndex + step >= patrolPosts.length) step = -step;
            this._lfmTigerPatrolStep = step;
            patrolIndex += step;
            destination = patrolPosts[patrolIndex];
        }
        this._lfmTigerPatrol = patrolIndex;
        var direction = this.findDirectionTo(destination[0], destination[1]);
        if (direction) this.moveStraight(direction);
    };

    var updateEvent = Game_Event.prototype.update;
    Game_Event.prototype.update = function() {
        updateEvent.call(this);
        var range = this._lfmForestGuideRange;
        if (!range || this.isMoving() || this.isStarting() || !playerIsAvailable() || playerDistance(this) > range) return;
        if (!this.findDirectionTo($gamePlayer.x, $gamePlayer.y)) return;
        var seen = $gameSystem._lfmMetForestGuides;
        if (!seen) seen = $gameSystem._lfmMetForestGuides = {};
        var key = this._mapId + ':' + this.eventId();
        if (seen[key]) return;
        if (playerDistance(this) > 1) {
            var direction = this.findDirectionTo($gamePlayer.x,$gamePlayer.y);
            if (direction && this.canPass(this.x,this.y,direction)) this.moveStraight(direction);
            return;
        }
        this.start();
        seen[key] = true;
    };
}());
