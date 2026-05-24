class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.score = 0;
        this.winTarget = 10;
        this.playerSpeed = 300;
        this.won = false;
        this.colors = [
            0xff4757, 0xff6b81, 0xffa502, 0xffdd59,
            0x2ed573, 0x1e90ff, 0x5352ed, 0xa55eea,
            0xff6348, 0x7bed9f
        ];
    }

    preload() {}

    create() {
        const { width, height } = this.cameras.main;

        this.bgGrid = this.add.graphics();
        this.drawGrid(width, height);

        this.createPlayer();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        this.scoreText = this.add.text(20, 20, '', {
            fontSize: '24px',
            fontFamily: 'Arial, sans-serif',
            color: '#2f3542',
            fontStyle: 'bold'
        });

        this.timerText = this.add.text(20, 52, '', {
            fontSize: '16px',
            fontFamily: 'Arial, sans-serif',
            color: '#57606f'
        });

        this.hintText = this.add.text(width / 2, height - 30, 'Arrow Keys / WASD to move', {
            fontSize: '14px',
            fontFamily: 'Arial, sans-serif',
            color: '#a4b0be'
        }).setOrigin(0.5);

        this.startTime = this.time.now;

        this.circles = this.physics.add.group();
        this.spawnCircle();

        this.physics.add.overlap(this.playerContainer, this.circles, this.eatCircle, null, this);

        this.tweens.add({
            targets: this.hintText,
            alpha: 0,
            duration: 4000,
            delay: 3000
        });

        this.updateUI();
    }

    drawGrid(width, height) {
        this.bgGrid.lineStyle(1, 0xdfe4ea, 0.5);
        for (let x = 0; x <= width; x += 40) {
            this.bgGrid.lineBetween(x, 0, x, height);
        }
        for (let y = 0; y <= height; y += 40) {
            this.bgGrid.lineBetween(0, y, width, y);
        }
    }

    createPlayer() {
        const { width, height } = this.cameras.main;
        this.player = this.add.graphics();
        this.player.fillStyle(0x2f3542, 1);
        this.player.fillRoundedRect(-22, -22, 44, 44, 4);
        this.player.lineStyle(3, 0x57606f, 1);
        this.player.strokeRoundedRect(-22, -22, 44, 44, 4);

        this.playerEyes = this.add.graphics();
        this.drawPlayerEyes(0x2f3542);

        this.playerContainer = this.add.container(width / 2, height / 2);
        this.playerContainer.setSize(44, 44);
        this.playerContainer.add([this.player, this.playerEyes]);
        this.physics.world.enable(this.playerContainer);
        this.playerContainer.body.setCollideWorldBounds(true);
        this.playerContainer.body.setCircle(22, 0, 0);
    }

    drawPlayerEyes(bodyColor) {
        this.playerEyes.clear();
        const isDark = ((bodyColor >> 16) & 0xff) * 0.299 +
                       ((bodyColor >> 8) & 0xff) * 0.587 +
                       (bodyColor & 0xff) * 0.114 < 140;
        const eyeColor = isDark ? 0xffffff : 0x2f3542;
        this.playerEyes.fillStyle(eyeColor, 1);
        this.playerEyes.fillCircle(-8, -4, 4);
        this.playerEyes.fillCircle(8, -4, 4);
        this.playerEyes.fillStyle(isDark ? 0x2f3542 : 0xffffff, 1);
        this.playerEyes.fillCircle(-7, -5, 2);
        this.playerEyes.fillCircle(9, -5, 2);
    }

    spawnCircle() {
        const { width, height } = this.cameras.main;
        const padding = 50;
        const x = Phaser.Math.Between(padding, width - padding);
        const y = Phaser.Math.Between(padding, height - padding);

        const radius = 16;
        const colorIdx = this.score % this.colors.length;
        const color = this.colors[colorIdx];

        const circleGfx = this.add.graphics();
        circleGfx.fillStyle(color, 1);
        circleGfx.fillCircle(0, 0, radius);
        circleGfx.lineStyle(2, Phaser.Display.Color.ValueToColor(color).darken(30).color, 1);
        circleGfx.strokeCircle(0, 0, radius);
        circleGfx.fillStyle(0xffffff, 0.35);
        circleGfx.fillCircle(-5, -5, 5);

        const container = this.add.container(x, y);
        container.setSize(radius * 2, radius * 2);
        container.add(circleGfx);
        this.physics.world.enable(container);
        container.body.setCircle(radius, 0, 0);
        container.body.setImmovable(true);

        this.circles.add(container);

        container.setScale(0);
        this.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            duration: 300,
            ease: 'Back.easeOut'
        });

        this.tweens.add({
            targets: container,
            scaleX: 1.12,
            scaleY: 1.12,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: 300
        });
    }

    eatCircle(player, circleObj) {
        if (this.won) return;

        const colorIdx = this.score % this.colors.length;
        const eatenColor = this.colors[colorIdx];
        this.score++;

        this.createEatParticles(circleObj.x, circleObj.y, eatenColor);

        circleObj.destroy();

        this.cameras.main.shake(100, 0.005);

        const bodyColors = [0x2f3542, 0x5352ed, 0x1e90ff, 0x2ed573, 0xffa502, 0xff6348, 0xa55eea, 0xff4757, 0xffdd59, 0xff6b81];
        const newColor = bodyColors[this.score % bodyColors.length];
        this.player.clear();
        this.player.fillStyle(newColor, 1);
        this.player.fillRoundedRect(-22, -22, 44, 44, 4);
        this.player.lineStyle(3, Phaser.Display.Color.ValueToColor(newColor).lighten(20).color, 1);
        this.player.strokeRoundedRect(-22, -22, 44, 44, 4);
        this.drawPlayerEyes(newColor);

        this.playerSpeed = 300 + this.score * 15;

        if (this.score >= this.winTarget) {
            this.winGame();
        } else {
            this.spawnCircle();
        }

        this.updateUI();
    }

    createEatParticles(x, y, color) {
        const particleCount = 12;
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const speed = Phaser.Math.Between(80, 200);
            const pSize = Phaser.Math.Between(3, 7);

            const p = this.add.graphics();
            p.fillStyle(color, 0.9);
            p.fillCircle(0, 0, pSize);
            p.setPosition(x, y);

            this.tweens.add({
                targets: p,
                x: x + Math.cos(angle) * speed,
                y: y + Math.sin(angle) * speed,
                alpha: 0,
                scaleX: 0.1,
                scaleY: 0.1,
                duration: Phaser.Math.Between(300, 600),
                ease: 'Cubic.easeOut',
                onComplete: () => p.destroy()
            });
        }
    }

    updateUI() {
        const remaining = this.winTarget - this.score;
        this.scoreText.setText(`Eaten: ${this.score} / ${this.winTarget}`);
        if (remaining > 0) {
            this.timerText.setText(`${remaining} circle${remaining !== 1 ? 's' : ''} remaining`);
        }
    }

    winGame() {
        this.won = true;
        this.playerContainer.body.setVelocity(0, 0);

        const elapsed = ((this.time.now - this.startTime) / 1000).toFixed(1);

        this.tweens.add({
            targets: this.playerContainer,
            scaleX: 1.3,
            scaleY: 1.3,
            duration: 300,
            yoyo: true,
            ease: 'Quad.easeInOut'
        });

        this.cameras.main.flash(500, 255, 255, 255);

        const { width, height } = this.cameras.main;

        const overlay = this.add.graphics();
        overlay.fillStyle(0x2f3542, 0.7);
        overlay.fillRect(0, 0, width, height);
        overlay.setAlpha(0);
        this.tweens.add({
            targets: overlay,
            alpha: 1,
            duration: 600
        });

        const winText = this.add.text(width / 2, height / 2 - 30, 'YOU WIN!', {
            fontSize: '64px',
            fontFamily: 'Arial, sans-serif',
            color: '#ffdd59',
            fontStyle: 'bold',
            stroke: '#2f3542',
            strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        const timeText = this.add.text(width / 2, height / 2 + 40, `Time: ${elapsed}s`, {
            fontSize: '24px',
            fontFamily: 'Arial, sans-serif',
            color: '#dfe4ea'
        }).setOrigin(0.5).setAlpha(0);

        const restartText = this.add.text(width / 2, height / 2 + 80, 'Click to play again', {
            fontSize: '18px',
            fontFamily: 'Arial, sans-serif',
            color: '#a4b0be'
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: winText,
            alpha: 1,
            scaleX: 1,
            scaleY: 1,
            duration: 500,
            delay: 400,
            ease: 'Back.easeOut'
        });

        this.tweens.add({
            targets: timeText,
            alpha: 1,
            duration: 400,
            delay: 800
        });

        this.tweens.add({
            targets: restartText,
            alpha: 1,
            duration: 400,
            delay: 1200
        });

        this.tweens.add({
            targets: restartText,
            alpha: 0.4,
            duration: 800,
            delay: 1600,
            yoyo: true,
            repeat: -1
        });

        this.input.once('pointerdown', () => {
            this.score = 0;
            this.playerSpeed = 300;
            this.won = false;
            this.scene.restart();
        });
    }

    update() {
        if (this.won || !this.playerContainer || !this.playerContainer.body) return;

        const body = this.playerContainer.body;
        body.setVelocity(0);

        let vx = 0, vy = 0;
        if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
        if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
        if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
        if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

        if (vx !== 0 && vy !== 0) {
            vx *= 0.7071;
            vy *= 0.7071;
        }

        body.setVelocity(vx * this.playerSpeed, vy * this.playerSpeed);
    }
}
