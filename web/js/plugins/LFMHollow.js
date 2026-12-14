/*:
 * @plugindesc Dawn, daylight, dusk and warm village lanterns.
 * @help Mark a decorative street lantern event with <hollowLamp> in its note.
 * Village light follows the Elder briefing and the Crystal Heart ending.
 */
(function() {
    "use strict";

    var HOLLOW = 1;
    var ELDER_BRIEFED = 1;
    var HEART_RESTORED = 40;
    var FIRST_SIX_COTTAGES_VERSION = 28160217;
    var outdoorTones = {
        dawn: [-41, -37, -6, 20],
        day: [-5, 2, 0, 0],
        dusk: [-18, -31, -17, 9]
    };
    var indoorTones = {
        dawn: [4, -11, -21, 6],
        day: [0, 0, -8, 0],
        dusk: [6, -7, -19, 4]
    };

    function isCottage(mapId) {
        return mapId >= 7 && mapId <= 12;
    }

    function hour() {
        if ($gameSwitches.value(HEART_RESTORED)) return "dusk";
        return $gameSwitches.value(ELDER_BRIEFED) ? "day" : "dawn";
    }

    function updateHollowLight(scene, duration) {
        var mapId = $gameMap.mapId();
        var tones = mapId === HOLLOW ? outdoorTones : isCottage(mapId) ? indoorTones : null;
        if (!tones) return;
        var current = hour();
        if (scene._lfmVillageHour === current) return;
        scene._lfmVillageHour = current;
        $gameScreen.startTint(tones[current], duration);
    }

    var start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        start.call(this);
        this._lfmVillageHour = null;
        updateHollowLight(this, 1);
    };

    var update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        update.call(this);
        updateHollowLight(this, 180);
    };

    var reloadMapIfUpdated = Scene_Load.prototype.reloadMapIfUpdated;
    Scene_Load.prototype.reloadMapIfUpdated = function() {
        // Older town coordinates can now fall inside a house, fence or pond.
        var savedVersion = $gameSystem.versionId();
        if ($gameMap.mapId() === HOLLOW && savedVersion !== $dataSystem.versionId &&
                savedVersion < FIRST_SIX_COTTAGES_VERSION) {
            $gamePlayer.reserveTransfer(HOLLOW, 17, 16, 8, 0);
            $gamePlayer.requestMapReload();
            return;
        }
        reloadMapIfUpdated.call(this);
    };

    var lanternBitmap;
    function lanternTexture() {
        if (lanternBitmap) return lanternBitmap;
        var size = 136;
        var center = size / 2;
        lanternBitmap = new Bitmap(size, size);
        var context = lanternBitmap._context;
        var gradient = context.createRadialGradient(center, center, 1, center, center, center);
        gradient.addColorStop(0, "rgba(255,207,111,0.92)");
        gradient.addColorStop(0.18, "rgba(255,176,76,0.51)");
        gradient.addColorStop(0.52, "rgba(255,145,65,0.17)");
        gradient.addColorStop(1, "rgba(255,125,44,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);
        lanternBitmap._setDirty();
        return lanternBitmap;
    }

    function lanternGlow(event) {
        var lantern = new Sprite(lanternTexture());
        lantern.anchor.set(0.5, 0.5);
        lantern.blendMode = PIXI.BLEND_MODES.ADD;
        lantern.z = 5;
        lantern.opacity = 0;
        lantern.update = function() {
            this.x = event.screenX();
            this.y = event.screenY() - 120;
            var flicker = Math.sin(Graphics.frameCount / 9 + event.eventId() * 1.7) * 9;
            var target = hour() === "day" ? 21 : 135 + flicker;
            this.opacity += (target - this.opacity) / 12;
        };
        return lantern;
    }

    var createLowerLayer = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function() {
        createLowerLayer.call(this);
        if ($gameMap.mapId() !== HOLLOW) return;
        var tilemap = this._tilemap;
        $gameMap.events().forEach(function(event) {
            var data = event.event();
            if (data.meta && data.meta.hollowLamp) tilemap.addChild(lanternGlow(event));
        });
    };

    Scene_Title.prototype.drawGameTitle = function() {
        var title = this._gameTitleSprite.bitmap;
        var width = Graphics.width;
        title.fontFace = "Georgia";
        title.textColor = "#f9e5b2";
        title.outlineColor = "rgba(9,18,42,0.92)";
        title.outlineWidth = 5;
        title.fontSize = 29;
        title.drawText("THE LAST", 0, 78, width, 44, "center");
        title.fontSize = 58;
        title.drawText("FIVE MINUTES", 0, 115, width, 76, "center");
    };
}());
