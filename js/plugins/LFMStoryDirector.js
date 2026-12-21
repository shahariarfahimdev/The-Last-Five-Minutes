/*:
 * @plugindesc Cinematic opening, credits, title pages and accessible presentation.
 */
(function() {
    "use strict";
    var scenes = {
        opening: [
            ["","For generations, the Crystal Heart kept the valley warm."],
            ["","Then, before dawn, its light went out. The bells fell silent."],
            ["THE LAST FIVE MINUTES","Only one signal still reached Emerald Hollow."]
        ],
        closing: [
            ["","When the bells rang again, people left their doors open."],
            ["PETER'S JOURNAL","I thought I had to save the village. I didn't know how much of it I would carry with me."],
            ["THE LAST FIVE MINUTES","Shahariar Fahim directed the project and edited the village houses in RPG Maker MV."],
            ["CREDITS","OpenAI Codex developed the initial build and eleven custom plugins. RPG Maker MV supplied the engine and stock assets. OpenAI ImageGen contributed artwork. See credits.txt."]
        ]
    };

    function TimelineScene() { this.initialize.apply(this,arguments); }
    TimelineScene.prototype = Object.create(Scene_Base.prototype);
    TimelineScene.prototype.constructor = TimelineScene;
    TimelineScene.prototype.create = function() {
        Scene_Base.prototype.create.call(this);
        this._slide = 0;
        this._age = 0;
        this._black = new Sprite(new Bitmap(Graphics.width,Graphics.height));
        this._black.bitmap.fillAll("#020509");
        this.addChild(this._black);
        this._copy = new Sprite(new Bitmap(Graphics.width,Graphics.height));
        this.addChild(this._copy);
        this._skip = new Sprite(new Bitmap(Graphics.width,48));
        this._skip.y = Graphics.height - 58;
        this._skip.bitmap.fontSize = 16;
        this._skip.bitmap.textColor = "#9dabb1";
        this._skip.bitmap.drawText("Enter  Continue     Esc  Skip     Tap  Continue",0,0,Graphics.width,48,"center");
        this.addChild(this._skip);
        this.paint();
    };
    TimelineScene.prototype.start = function() {
        Scene_Base.prototype.start.call(this);
        AudioManager.stopBgs();
        AudioManager.playBgm({name:this._kind === 'opening' ? 'Dungeon1' : 'Theme6',volume:57,pitch:95,pan:0});
    };
    TimelineScene.prototype.paint = function() {
        var slide = scenes[this._kind][this._slide];
        var bitmap = this._copy.bitmap;
        bitmap.clear();
        bitmap.fontFace = "Georgia";
        bitmap.textColor = "#efcc8a";
        bitmap.fontSize = 38;
        bitmap.drawText(slide[0],48,175,Graphics.width-96,68,"center");
        bitmap.textColor = "#e9eeec";
        bitmap.fontSize = 24;
        var lines = [];
        var line = "";
        slide[1].split(" ").forEach(function(word) {
            var text = line ? line+" "+word : word;
            if (line && bitmap.measureTextWidth(text) > Graphics.width-192) {
                lines.push(line); line = word;
            } else line = text;
        });
        lines.push(line);
        lines.forEach(function(text,i) {bitmap.drawText(text,84,267+i*37,Graphics.width-168,40,"center");});
        this._copy.opacity = 0;
        this._skip.opacity = 0;
    };
    TimelineScene.prototype.update = function() {
        Scene_Base.prototype.update.call(this);
        if (!this.isActive() || this._leaving) return;
        this._age++;
        var fade = Math.min(1,this._age/43,Math.max(0,(350-this._age)/42));
        this._copy.opacity = Math.round(fade*255);
        this._skip.opacity = Math.min(190,Math.max(0,this._age-48)*5);
        if (Input.isTriggered("cancel") || TouchInput.isCancelled()) {
            this.finish();
        } else if (this._age >= 350 || (this._age > 15 &&
                (Input.isTriggered("ok") || TouchInput.isTriggered()))) {
            this._slide++;
            this._age = 0;
            if (this._slide >= scenes[this._kind].length) this.finish();
            else {
                AudioManager.playSe({name:"Wind3",volume:30,pitch:92,pan:0});
                this.paint();
            }
        }
    };
    TimelineScene.prototype.finish = function() {
        this._leaving = true;
        if (this._kind === "opening") {
            AudioManager.fadeOutBgm(0.8);
            SceneManager.goto(Scene_Map);
        } else {
            LFM.showVictory();
        }
    };
    function OpeningScene() { this.initialize.apply(this,arguments); }
    OpeningScene.prototype = Object.create(TimelineScene.prototype);
    OpeningScene.prototype.constructor = OpeningScene;
    OpeningScene.prototype._kind = "opening";
    function ClosingScene() { this.initialize.apply(this,arguments); }
    ClosingScene.prototype = Object.create(TimelineScene.prototype);
    ClosingScene.prototype.constructor = ClosingScene;
    ClosingScene.prototype._kind = "closing";

    LFM.playOpening = function() {
        LFM.remember("signal","The last signal","An interrupted message from the engineer brought Peter to the Elder.","Discoveries");
        SceneManager.goto(OpeningScene);
    };
    LFM.finishEpilogue = function() {
        LFM.remember("homecoming","Homecoming","Peter brought the Heart back to life. The lights of Emerald Hollow are burning again.","Discoveries");
        SceneManager.goto(ClosingScene);
    };

    Scene_Title.prototype.commandNewGame = function() {
        DataManager.setupNewGame();
        this._commandWindow.close();
        this.fadeOutAll();
        LFM.playOpening();
    };

    var pages = {
        help: ["How to Play","Talk to the Elder, then keep your Journal up to date. The four waymarks share the PIN to the final gate.",
            "Every area has supplies and clues. Save between areas and prepare before entering the Final Chamber.",
            "The clock starts after the briefing. It runs while you move or decide in battle and pauses in menus and locked sequences."],
        controls: ["Controls","Move with the arrow keys or tap a destination. Hold Shift to run.",
            "Use Enter or Z to interact and advance. Escape or X opens the menu, goes back, or skips the story cinematics.",
            "Journal and Maps are in the pause menu. Select a Journal tab again to turn its page. Touch works where supported."],
        credits: ["Credits","The Last Five Minutes","Shahariar Fahim directed the project and edited the houses in RPG Maker MV. OpenAI Codex created the initial build and eleven custom plugins.",
            "MV plugins by the RM CoreScript team and nz_prism. Art includes MV assets and OpenAI ImageGen illustrations. See credits.txt."]
    };
    var pageKey = "help";
    function TitlePage() { this.initialize.apply(this,arguments); }
    TitlePage.prototype = Object.create(Scene_MenuBase.prototype);
    TitlePage.prototype.constructor = TitlePage;
    TitlePage.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        var page = pages[pageKey];
        var panel = new Window_Base(55,84,Graphics.boxWidth-110,Graphics.boxHeight-168);
        this.addWindow(panel);
        panel.contents.fontSize = 32;
        panel.changeTextColor("#f3d297");
        panel.drawText(page[0],0,10,panel.contentsWidth(),"center");
        panel.contents.fontSize = 22;
        panel.resetTextColor();
        var y = 84, width = panel.contentsWidth()-32;
        page.slice(1).forEach(function(paragraph) {
            var line = "";
            paragraph.split(" ").forEach(function(word) {
                var text = line ? line+" "+word : word;
                if (line && panel.textWidth(text)>width) {
                    panel.drawText(line,16,y,width); y += 33; line = word;
                } else line = text;
            });
            panel.drawText(line,16,y,width);
            y += 55;
        });
        panel.contents.fontSize = 16;
        panel.changeTextColor("#a8c5cc");
        panel.drawText("Esc or Enter to return",0,panel.contentsHeight()-37,panel.contentsWidth(),"center");
    };
    TitlePage.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (this.isActive() && (Input.isTriggered("cancel") || Input.isTriggered("ok") ||
                TouchInput.isTriggered() || TouchInput.isCancelled())) {
            SoundManager.playCancel(); this.popScene();
        }
    };
    Window_TitleCommand.prototype.makeCommandList = function() {
        this.addCommand("New Game","newGame");
        this.addCommand("Continue Game","continue",this.isContinueEnabled() || LFM.hasCheckpoint());
        this.addCommand("How to Play","lfmHelp");
        this.addCommand("Settings","options");
        this.addCommand("Controls","lfmControls");
        this.addCommand("Credits","lfmCredits");
        if (Utils.isNwjs()) this.addCommand("Exit Game","lfmExit");
    };
    Window_TitleCommand.prototype.updatePlacement = function() {
        this.x = (Graphics.boxWidth-this.width)/2;
        this.y = Graphics.boxHeight-this.height-53;
    };
    var titleWindows = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function() {
        titleWindows.call(this);
        var win = this._commandWindow;
        [["lfmHelp","help"],["lfmControls","controls"],["lfmCredits","credits"]].forEach(function(pair) {
            win.setHandler(pair[0],function() {pageKey = pair[1]; SceneManager.push(TitlePage);});
        });
        win.setHandler("lfmExit",function() {SceneManager.exit();});
        var scene = this;
        win.setHandler("continue",function() {
            if (DataManager.isAnySavefileExists()) scene.commandContinue();
            else if (!LFM.loadCheckpoint()) win.activate();
        });
        this._lfmTitleLight = new Sprite(new Bitmap(8,8));
        this._lfmTitleLight.bitmap.drawCircle(4,4,3,"#f8db8b");
        this._lfmTitleLight.blendMode = PIXI.BLEND_MODES.ADD;
        this._lfmTitleLight.x = Graphics.width*0.9;
        this._lfmTitleLight.y = Graphics.height*0.37;
        this.addChildAt(this._lfmTitleLight,this.getChildIndex(this._windowLayer));
    };
    var titleUpdate = Scene_Title.prototype.update;
    Scene_Title.prototype.update = function() {
        titleUpdate.call(this);
        if (this._lfmTitleLight) {
            this._lfmTitleLight.opacity = 94+Math.round(Math.sin(Graphics.frameCount/39)*44);
            this._lfmTitleLight.y = Graphics.height*0.37+Math.sin(Graphics.frameCount/81)*12;
        }
    };

    ConfigManager.lfmReduceFlash = false;
    var saveConfig = ConfigManager.makeData, loadConfig = ConfigManager.applyData;
    ConfigManager.makeData = function() {
        var data = saveConfig.call(this); data.lfmReduceFlash = this.lfmReduceFlash; return data;
    };
    ConfigManager.applyData = function(data) {
        loadConfig.call(this,data); this.lfmReduceFlash = this.readFlag(data,"lfmReduceFlash");
    };
    var generalOptions = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function() {
        generalOptions.call(this); this.addCommand("Reduced Flashes","lfmReduceFlash");
    };
    var startFlash = Game_Screen.prototype.startFlash;
    Game_Screen.prototype.startFlash = function(color,duration) {
        if (!ConfigManager.lfmReduceFlash) return startFlash.call(this,color,duration);
    };
    var hitFlash = Sprite_Animation.prototype.startFlash;
    var screenFlash = Sprite_Animation.prototype.startScreenFlash;
    Sprite_Animation.prototype.startFlash = function(color,duration) {
        if (!ConfigManager.lfmReduceFlash) return hitFlash.call(this,color,duration);
    };
    Sprite_Animation.prototype.startScreenFlash = function(color,duration) {
        if (!ConfigManager.lfmReduceFlash) return screenFlash.call(this,color,duration);
    };

    var startEvent = Game_Event.prototype.start;
    Game_Event.prototype.start = function() {
        var page = this.page();
        if (page && this.isNormalPriority() && page.trigger === 0 &&
                page.image.characterName && !/^[!$]/.test(page.image.characterName) &&
                page.list.some(function(command) {return command.code === 101 && !!command.parameters[0];}) &&
                $gameMap.distance(this.x,this.y,$gamePlayer.x,$gamePlayer.y) === 1) {
            $gamePlayer.turnTowardCharacter(this);
        }
        startEvent.call(this);
    };
}());
