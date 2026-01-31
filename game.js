const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-board');
const healthFill = document.getElementById('health-fill');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOver');

// 1. تحميل الصور
const playerImg = new Image();
playerImg.src = 'plane.png'; 
const enemyImg = new Image();
enemyImg.src = 'rock.png';
const shieldPowerupImg = new Image();
shieldPowerupImg.src = 'shield_powerup.png';
const doubleShotPowerupImg = new Image();
doubleShotPowerupImg.src = 'double_shot_powerup.png';

// 2. تحميل الأصوات
const laserSound = new Audio('laser.wav');
laserSound.volume = 0.3;
const explosionSound = new Audio('explosion.wav');
explosionSound.volume = 0.5;
const backgroundMusic = new Audio('background_music.mp3');
backgroundMusic.loop = true;
backgroundMusic.volume = 0.2;

let width, height, player, enemies, bullets, particles, powerups, score, health, gameActive;
let enemySpeed = 3;
let spawnRate = 0.04;
let lastTouchX = -1; // لتتبع حركة الإصبع بدقة
let shieldActive = false;
let doubleShotActive = false;
let shieldTimer, doubleShotTimer;
let stars = []; // لنجوم الخلفية

function init() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    score = 0;
    health = 100;
    gameActive = false; // اللعبة تبدأ متوقفة عند شاشة البداية
    enemies = [];
    bullets = [];
    particles = [];
    powerups = [];
    player = { x: width / 2, y: height - 100, w: 60, h: 60 };
    enemySpeed = 3;
    spawnRate = 0.04;
    shieldActive = false;
    doubleShotActive = false;
    healthFill.style.width = health + "%";
    scoreEl.innerText = `النقاط: 0`;

    // إنشاء نجوم الخلفية
    for(let i = 0; i < 50; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 2 + 1,
            speed: Math.random() * 0.5 + 0.1,
            opacity: Math.random()
        });
    }

    startScreen.style.display = 'block';
    gameOverScreen.style.display = 'none';
    backgroundMusic.pause(); // إيقاف الموسيقى عند العودة لشاشة البداية
    animate();
}

function startGame() {
    gameActive = true;
    startScreen.style.display = 'none';
    backgroundMusic.play();
}

// 2. نظام الانفجارات (جزيئات صغيرة)
function createExplosion(x, y, color) {
    explosionSound.currentTime = 0;
    explosionSound.play();
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 20,
            color: color,
            size: Math.random() * 4
        });
    }
}

// 3. نظام هدايا الطاقة
function spawnPowerup(x, y) {
    if (Math.random() < 0.15) { // فرصة 15% لظهور هدية
        let type = Math.random() < 0.5 ? 'shield' : 'doubleShot';
        powerups.push({
            x: x, y: y, size: 30, speed: 2, type: type,
            img: type === 'shield' ? shieldPowerupImg : doubleShotPowerupImg
        });
    }
}

// 4. التحكم (لمس وحركة)
window.addEventListener('touchmove', (e) => {
    if (!gameActive) return;
    let touch = e.touches[0];
    if (lastTouchX !== -1) {
        player.x += touch.clientX - lastTouchX;
    }
    lastTouchX = touch.clientX;
    // إبقاء اللاعب داخل الشاشة
    if (player.x < 0) player.x = 0;
    if (player.x > width - player.w) player.x = width - player.w;
});

window.addEventListener('touchend', () => {
    lastTouchX = -1;
});

window.addEventListener('touchstart', (e) => {
    if(!gameActive) return;
    e.preventDefault(); // منع سلوك اللمس الافتراضي للمتصفح (مثل التكبير/التصغير)
    laserSound.currentTime = 0;
    laserSound.play();
    if (doubleShotActive) {
        bullets.push({ x: player.x + player.w / 4 - 2, y: player.y, w: 4, h: 15, speed: 10 });
        bullets.push({ x: player.x + player.w * 3 / 4 - 2, y: player.y, w: 4, h: 15, speed: 10 });
    } else {
        bullets.push({ x: player.x + player.w / 2 - 2, y: player.y, w: 4, h: 15, speed: 10 });
    }
});


function updateStars() {
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > height) {
            star.y = 0;
            star.x = Math.random() * width;
        }
    });
}

function update() {
    if (!gameActive) return;

    updateStars(); // تحديث حركة النجوم

    // ظهور الأعداء
    if (Math.random() < spawnRate) {
        enemies.push({ x: Math.random() * (width - 50), y: -60, size: Math.random() * 40 + 30, speed: enemySpeed + Math.random() * 2 });
    }

    // تحديث الرصاص
    bullets.forEach((b, bi) => {
        b.y -= b.speed;
        if (b.y < 0) bullets.splice(bi, 1);
    });

    // تحديث الجزيئات (الانفجار)
    particles.forEach((p, pi) => {
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0) particles.splice(pi, 1);
    });

    // تحديث هدايا الطاقة
    powerups.forEach((pu, pui) => {
        pu.y += pu.speed;
        // التقاط الهدية
        if (player.x < pu.x + pu.size &&
            player.x + player.w > pu.x &&
            player.y < pu.y + pu.size &&
            player.y + player.h > pu.y) {
            
            if (pu.type === 'shield') {
                shieldActive = true;
                clearTimeout(shieldTimer);
                shieldTimer = setTimeout(() => shieldActive = false, 5000); // الدرع لمدة 5 ثوانٍ
            } else if (pu.type === 'doubleShot') {
                doubleShotActive = true;
                clearTimeout(doubleShotTimer);
                doubleShotTimer = setTimeout(() => doubleShotActive = false, 7000); // طلقة مزدوجة لمدة 7 ثوانٍ
            }
            powerups.splice(pui, 1);
        }
        if (pu.y > height) powerups.splice(pui, 1);
    });

    // تحديث الصخور والتصادم
    enemies.forEach((e, ei) => {
        e.y += e.speed;

        // تصادم رصاصة مع صخرة
        bullets.forEach((b, bi) => {
            if (b.x < e.x + e.size && b.x + b.w > e.x && b.y < e.y + e.size && b.y + b.h > e.y) {
                createExplosion(e.x + e.size/2, e.y + e.size/2, '#ffaa00');
                enemies.splice(ei, 1);
                bullets.splice(bi, 1);
                score += 10;
                scoreEl.innerText = `النقاط: ${score}`;

                // فرصة ظهور هدية طاقة عند تدمير صخرة
                spawnPowerup(e.x, e.y);
            }
        });

        // تصادم طيارة مع صخرة
        if (player.x < e.x + e.size && player.x + player.w > e.x && player.y < e.y + e.size && player.y + player.h > e.y) {
            if (!shieldActive) {
                health -= 25;
                healthFill.style.width = health + "%";
                createExplosion(player.x + player.w/2, player.y, 'red');
                if (health <= 0) endGame();
            } else {
                // إذا كان الدرع نشطاً، يتم استهلاك الدرع وتدمير الصخرة فقط
                createExplosion(e.x + e.size/2, e.y + e.size/2, '#00ffff'); // انفجار بلون أزرق للدرع
                shieldActive = false; // إلغاء الدرع
                clearTimeout(shieldTimer);
            }
            enemies.splice(ei, 1); // دمر الصخرة في كلتا الحالتين
        }

        if (e.y > height) enemies.splice(ei, 1);
    });

    // زيادة الصعوبة تدريجياً
    if (score > 0 && score % 100 === 0) {
        enemySpeed += 0.1;
        spawnRate += 0.001;
    }
}

function draw() {
    ctx.clearRect(0, 0, width, height);

    // رسم النجوم
    stars.forEach(star => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size / 2, 0, Math.PI * 2);
        ctx.fill();
    });

    // رسم الطيارة
    ctx.drawImage(playerImg, player.x, player.y, player.w, player.h);
    if (shieldActive) {
        // رسم هالة الدرع حول الطائرة
        ctx.beginPath();
        ctx.arc(player.x + player.w / 2, player.y + player.h / 2, player.w * 0.8, 0, Math.PI * 2);
        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 5;
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#00ffff';
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // رسم الصخور
    enemies.forEach(e => ctx.drawImage(enemyImg, e.x, e.y, e.size, e.size));

    // رسم الرصاص
    ctx.fillStyle = doubleShotActive ? '#ff00ff' : '#00ff00'; // لون الليزر يتغير مع الطلقة المزدوجة
    ctx.shadowBlur = 10;
    ctx.shadowColor = doubleShotActive ? '#ff00ff' : '#00ff00';
    bullets.forEach(b => ctx.fillRect(b.x, b.y, b.w, b.h));
    ctx.shadowBlur = 0; 

    // رسم الانفجارات
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });

    // رسم هدايا الطاقة
    powerups.forEach(pu => {
        ctx.drawImage(pu.img, pu.x, pu.y, pu.size, pu.size);
    });
}

function animate() {
    update();
    draw();
    if (gameActive || startScreen.style.display === 'block') { // استمر في التحديث لرسم النجوم حتى في شاشة البداية
        requestAnimationFrame(animate);
    }
}

function endGame() {
    gameActive = false;
    gameOverScreen.style.display = 'block';
    document.getElementById('finalScore').innerText = `المجموع النهائي: ${score} نقطة!`;
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
}

function resetGame() {
    gameOverScreen.style.display = 'none';
    init(); // إعادة تهيئة اللعبة بالكامل
}

// البدء عند تحميل الصفحة
init();