const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const gameOverElement = document.getElementById('gameOver');
const finalScoreElement = document.getElementById('finalScore');

let score = 0;
let lives = 3;
let gameRunning = true;

const TANK_SIZE = 30;
const BULLET_SIZE = 5;
const BULLET_SPEED = 8;
const TANK_SPEED = 4;

const keys = {};

class Tank {
    constructor(x, y, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = TANK_SIZE;
        this.height = TANK_SIZE;
        this.color = color;
        this.isPlayer = isPlayer;
        this.direction = isPlayer ? 'up' : 'down';
        this.bullets = [];
        this.canShoot = true;
        this.shootCooldown = 500;
        this.moveTimer = 0;
        this.moveInterval = isPlayer ? 0 : 60 + Math.random() * 60;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);

        switch (this.direction) {
            case 'up': ctx.rotate(0); break;
            case 'down': ctx.rotate(Math.PI); break;
            case 'left': ctx.rotate(-Math.PI / 2); break;
            case 'right': ctx.rotate(Math.PI / 2); break;
        }

        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

        ctx.fillStyle = '#333';
        ctx.fillRect(-this.width / 2 + 5, -this.height / 2 + 5, this.width - 10, this.height - 10);

        ctx.fillStyle = this.color;
        ctx.fillRect(-5, -this.height / 2 - 8, 10, 10);

        ctx.restore();

        this.bullets.forEach(bullet => bullet.draw());
    }

    move(direction) {
        this.direction = direction;
        let newX = this.x;
        let newY = this.y;

        switch (direction) {
            case 'up': newY -= TANK_SPEED; break;
            case 'down': newY += TANK_SPEED; break;
            case 'left': newX -= TANK_SPEED; break;
            case 'right': newX += TANK_SPEED; break;
        }

        if (newX >= 0 && newX + this.width <= canvas.width &&
            newY >= 0 && newY + this.height <= canvas.height) {
            this.x = newX;
            this.y = newY;
        }
    }

    shoot() {
        if (this.canShoot) {
            let bulletX = this.x + this.width / 2 - BULLET_SIZE / 2;
            let bulletY = this.y + this.height / 2 - BULLET_SIZE / 2;
            let dir = this.direction;

            switch (dir) {
                case 'up': bulletY -= this.height / 2 + 5; break;
                case 'down': bulletY += this.height / 2 - 5; break;
                case 'left': bulletX -= this.width / 2 + 5; break;
                case 'right': bulletX += this.width / 2 - 5; break;
            }

            this.bullets.push(new Bullet(bulletX, bulletY, dir, this.isPlayer));
            this.canShoot = false;
            setTimeout(() => this.canShoot = true, this.shootCooldown);
        }
    }

    updateBullets(enemies, player) {
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();

            if (bullet.x < 0 || bullet.x > canvas.width ||
                bullet.y < 0 || bullet.y > canvas.height) {
                return false;
            }

            if (this.isPlayer) {
                for (let enemy of enemies) {
                    if (this.checkCollision(bullet, enemy)) {
                        enemies.splice(enemies.indexOf(enemy), 1);
                        score += 100;
                        scoreElement.textContent = score;
                        spawnEnemy();
                        return false;
                    }
                }
            } else {
                if (this.checkCollision(bullet, player)) {
                    lives--;
                    livesElement.textContent = lives;
                    if (lives <= 0) {
                        endGame();
                    }
                    return false;
                }
            }

            return true;
        });
    }

    checkCollision(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }

    aiMove(player) {
        if (this.moveTimer > 0) {
            this.moveTimer--;
            return;
        }

        this.moveTimer = this.moveInterval;

        const dx = player.x - this.x;
        const dy = player.y - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            this.move(dx > 0 ? 'right' : 'left');
        } else {
            this.move(dy > 0 ? 'down' : 'up');
        }

        if (Math.random() < 0.3) {
            this.shoot();
        }
    }
}

class Bullet {
    constructor(x, y, direction, isPlayer) {
        this.x = x;
        this.y = y;
        this.width = BULLET_SIZE;
        this.height = BULLET_SIZE;
        this.direction = direction;
        this.isPlayer = isPlayer;
    }

    draw() {
        ctx.fillStyle = this.isPlayer ? '#00ff88' : '#ff4757';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    update() {
        switch (this.direction) {
            case 'up': this.y -= BULLET_SPEED; break;
            case 'down': this.y += BULLET_SPEED; break;
            case 'left': this.x -= BULLET_SPEED; break;
            case 'right': this.x += BULLET_SPEED; break;
        }
    }
}

let player = new Tank(canvas.width / 2 - TANK_SIZE / 2, canvas.height - TANK_SIZE - 20, '#00ff88', true);
let enemies = [];

function spawnEnemy() {
    const x = Math.random() * (canvas.width - TANK_SIZE);
    const y = Math.random() * (canvas.height / 3);
    enemies.push(new Tank(x, y, '#ff4757', false));
}

function init() {
    for (let i = 0; i < 3; i++) {
        spawnEnemy();
    }
}

function update() {
    if (!gameRunning) return;

    if (keys['w'] || keys['W'] || keys['ArrowUp']) player.move('up');
    if (keys['s'] || keys['S'] || keys['ArrowDown']) player.move('down');
    if (keys['a'] || keys['A'] || keys['ArrowLeft']) player.move('left');
    if (keys['d'] || keys['D'] || keys['ArrowRight']) player.move('right');
    if (keys[' ']) player.shoot();

    player.updateBullets(enemies, player);

    enemies.forEach(enemy => {
        enemy.aiMove(player);
        enemy.updateBullets([], player);
    });

    enemies = enemies.filter(enemy => !player.checkCollision(player, enemy));
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#2a2a4e';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }

    player.draw();
    enemies.forEach(enemy => enemy.draw());
}

function gameLoop() {
    if (gameRunning) {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }
}

function endGame() {
    gameRunning = false;
    finalScoreElement.textContent = score;
    gameOverElement.classList.remove('hidden');
}

function restartGame() {
    score = 0;
    lives = 3;
    gameRunning = true;
    player = new Tank(canvas.width / 2 - TANK_SIZE / 2, canvas.height - TANK_SIZE - 20, '#00ff88', true);
    enemies = [];
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    gameOverElement.classList.add('hidden');
    init();
    gameLoop();
}

document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }
    if (e.key === 'r' || e.key === 'R') {
        if (!gameRunning) restartGame();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

init();
gameLoop();