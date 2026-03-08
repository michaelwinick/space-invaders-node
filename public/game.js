(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const levelEl = document.getElementById("level");
  const livesEl = document.getElementById("lives");
  const messageEl = document.getElementById("message");
  const restartBtn = document.getElementById("restartBtn");

  const leftBtn = document.getElementById("leftBtn");
  const rightBtn = document.getElementById("rightBtn");
  const fireBtn = document.getElementById("fireBtn");

  const width = canvas.width;
  const height = canvas.height;

  const keys = {
    left: false,
    right: false,
    fire: false
  };

  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2.1 + 0.6,
    speed: Math.random() * 18 + 8
  }));

  const state = {
    status: "start",
    level: 1,
    score: 0,
    lives: 3,
    player: null,
    aliens: [],
    playerShots: [],
    alienShots: [],
    shields: [],
    direction: 1,
    edgeCooldown: 0,
    shotCooldown: 0,
    enemyShotTimer: 0,
    spawnProtection: 0,
    highScore: Number(localStorage.getItem("spaceInvadersHighScore") || 0)
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function intersects(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function createAliens(level) {
    const cols = 10;
    const rows = 5;
    const alienWidth = 48;
    const alienHeight = 28;
    const gapX = 14;
    const gapY = 14;
    const startX = 90;
    const startY = 70;

    const aliens = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        aliens.push({
          x: startX + col * (alienWidth + gapX),
          y: startY + row * (alienHeight + gapY),
          w: alienWidth,
          h: alienHeight,
          row,
          col,
          alive: true,
          points: (rows - row) * 10
        });
      }
    }
    return aliens;
  }

  function createShields() {
    const shields = [];
    const baseY = height - 170;
    const startX = 140;
    const shieldGap = 190;

    for (let i = 0; i < 4; i += 1) {
      for (let y = 0; y < 3; y += 1) {
        for (let x = 0; x < 6; x += 1) {
          if (y === 2 && (x === 0 || x === 5)) {
            continue;
          }
          shields.push({
            x: startX + i * shieldGap + x * 14,
            y: baseY + y * 14,
            w: 12,
            h: 12,
            hp: 3
          });
        }
      }
    }

    return shields;
  }

  function resetPlayer() {
    state.player = {
      x: width / 2 - 32,
      y: height - 74,
      w: 64,
      h: 28,
      speed: 420
    };
  }

  function startLevel(level) {
    state.level = level;
    state.aliens = createAliens(level);
    state.playerShots = [];
    state.alienShots = [];
    state.direction = 1;
    state.edgeCooldown = 0;
    state.enemyShotTimer = 0.8;
    state.shotCooldown = 0;
    state.spawnProtection = 1;
    resetPlayer();
    if (level === 1) {
      state.shields = createShields();
    }
  }

  function resetGame() {
    state.status = "start";
    state.score = 0;
    state.lives = 3;
    startLevel(1);
    updateHud();
    messageEl.textContent = "Press SPACE or tap FIRE to begin";
    messageEl.style.display = "block";
  }

  function updateHud() {
    scoreEl.textContent = String(state.score);
    levelEl.textContent = String(state.level);
    livesEl.textContent = String(state.lives);
  }

  function firePlayerShot() {
    if (state.shotCooldown > 0 || state.status === "game-over") {
      return;
    }
    state.playerShots.push({
      x: state.player.x + state.player.w / 2 - 2,
      y: state.player.y - 8,
      w: 4,
      h: 12,
      speed: 520
    });
    state.shotCooldown = 0.22;
  }

  function fireAlienShot() {
    const aliveAliens = state.aliens.filter((alien) => alien.alive);
    if (aliveAliens.length === 0) {
      return;
    }

    // Pick one random shooter from bottom-most aliens to mimic classic behavior.
    const bottomByColumn = new Map();
    for (const alien of aliveAliens) {
      const existing = bottomByColumn.get(alien.col);
      if (!existing || alien.y > existing.y) {
        bottomByColumn.set(alien.col, alien);
      }
    }

    const shooters = Array.from(bottomByColumn.values());
    const shooter = shooters[Math.floor(Math.random() * shooters.length)];

    state.alienShots.push({
      x: shooter.x + shooter.w / 2 - 2,
      y: shooter.y + shooter.h,
      w: 4,
      h: 12,
      speed: 300 + state.level * 24
    });
  }

  function updateStars(dt) {
    for (const star of stars) {
      star.y += star.speed * dt;
      if (star.y > height) {
        star.y = -5;
        star.x = Math.random() * width;
      }
    }
  }

  function updatePlayer(dt) {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    state.player.x += dir * state.player.speed * dt;
    state.player.x = clamp(state.player.x, 0, width - state.player.w);

    if (keys.fire) {
      firePlayerShot();
    }
  }

  function moveShots(dt) {
    state.playerShots.forEach((shot) => {
      shot.y -= shot.speed * dt;
    });
    state.alienShots.forEach((shot) => {
      shot.y += shot.speed * dt;
    });

    state.playerShots = state.playerShots.filter((shot) => shot.y + shot.h >= 0);
    state.alienShots = state.alienShots.filter((shot) => shot.y <= height);
  }

  function getAlienSpeed() {
    const alive = state.aliens.filter((alien) => alien.alive).length;
    const total = state.aliens.length;
    const base = 26 + state.level * 7;
    const ramp = 1 + (1 - alive / total) * 1.8;
    return base * ramp;
  }

  function updateAliens(dt) {
    const aliveAliens = state.aliens.filter((alien) => alien.alive);
    if (aliveAliens.length === 0) {
      state.status = "between-levels";
      messageEl.textContent = `Wave cleared. Level ${state.level + 1} incoming...`;
      messageEl.style.display = "block";
      window.setTimeout(() => {
        if (state.status === "between-levels") {
          startLevel(state.level + 1);
          state.status = "running";
          messageEl.style.display = "none";
          updateHud();
        }
      }, 1200);
      return;
    }

    const speed = getAlienSpeed();
    const step = speed * state.direction * dt;
    for (const alien of aliveAliens) {
      alien.x += step;
    }

    const minX = Math.min(...aliveAliens.map((alien) => alien.x));
    const maxX = Math.max(...aliveAliens.map((alien) => alien.x + alien.w));

    if ((minX <= 24 && state.direction < 0) || (maxX >= width - 24 && state.direction > 0)) {
      for (const alien of aliveAliens) {
        alien.y += 22;
      }
      state.direction *= -1;
    }

    const alienReachedBottom = aliveAliens.some((alien) => alien.y + alien.h >= state.player.y);
    if (alienReachedBottom) {
      gameOver("The invasion broke through.");
    }
  }

  function damageShieldFromShot(shot, shotArray) {
    for (const shield of state.shields) {
      if (shield.hp > 0 && intersects(shot, shield)) {
        shield.hp -= 1;
        shotArray.splice(shotArray.indexOf(shot), 1);
        return true;
      }
    }
    return false;
  }

  function handleCollisions() {
    for (const shot of [...state.playerShots]) {
      if (damageShieldFromShot(shot, state.playerShots)) {
        continue;
      }

      const hitAlien = state.aliens.find((alien) => alien.alive && intersects(shot, alien));
      if (hitAlien) {
        hitAlien.alive = false;
        state.playerShots.splice(state.playerShots.indexOf(shot), 1);
        state.score += hitAlien.points;
      }
    }

    for (const shot of [...state.alienShots]) {
      if (damageShieldFromShot(shot, state.alienShots)) {
        continue;
      }

      if (state.spawnProtection <= 0 && intersects(shot, state.player)) {
        state.alienShots.splice(state.alienShots.indexOf(shot), 1);
        state.lives -= 1;
        state.spawnProtection = 1.25;
        resetPlayer();

        if (state.lives <= 0) {
          gameOver("You were overwhelmed.");
          return;
        }
      }
    }

    if (state.score > state.highScore) {
      state.highScore = state.score;
      localStorage.setItem("spaceInvadersHighScore", String(state.highScore));
    }
  }

  function gameOver(reason) {
    state.status = "game-over";
    messageEl.textContent = `${reason} Press R or Restart.`;
    messageEl.style.display = "block";
  }

  function update(dt) {
    updateStars(dt);

    if (state.status !== "running") {
      return;
    }

    state.shotCooldown = Math.max(0, state.shotCooldown - dt);
    state.enemyShotTimer -= dt;
    state.spawnProtection = Math.max(0, state.spawnProtection - dt);

    if (state.enemyShotTimer <= 0) {
      fireAlienShot();
      state.enemyShotTimer = Math.max(0.38, 1.05 - state.level * 0.06);
    }

    updatePlayer(dt);
    moveShots(dt);
    updateAliens(dt);
    handleCollisions();
    updateHud();
  }

  function drawBackground() {
    ctx.fillStyle = "#030915";
    ctx.fillRect(0, 0, width, height);

    for (const star of stars) {
      ctx.fillStyle = "rgba(190, 215, 255, 0.9)";
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    const g = ctx.createLinearGradient(0, height * 0.5, 0, height);
    g.addColorStop(0, "rgba(7, 19, 44, 0)");
    g.addColorStop(1, "rgba(19, 39, 80, 0.7)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  function drawPlayer() {
    const p = state.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = state.spawnProtection > 0 ? "#b8f2e6" : "#7de2d1";
    ctx.beginPath();
    ctx.moveTo(p.w / 2, 0);
    ctx.lineTo(p.w, p.h);
    ctx.lineTo(0, p.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAliens() {
    for (const alien of state.aliens) {
      if (!alien.alive) {
        continue;
      }
      const tint = ["#f7b538", "#ffd166", "#7de2d1", "#66c7f4", "#f4a261"][alien.row];
      ctx.fillStyle = tint;
      ctx.fillRect(alien.x, alien.y, alien.w, alien.h);
      ctx.fillStyle = "#14213d";
      ctx.fillRect(alien.x + 10, alien.y + 8, 7, 7);
      ctx.fillRect(alien.x + alien.w - 17, alien.y + 8, 7, 7);
    }
  }

  function drawShields() {
    for (const shield of state.shields) {
      if (shield.hp <= 0) {
        continue;
      }
      const color = shield.hp === 3 ? "#8be28b" : shield.hp === 2 ? "#d8f793" : "#f7c46b";
      ctx.fillStyle = color;
      ctx.fillRect(shield.x, shield.y, shield.w, shield.h);
    }
  }

  function drawShots() {
    ctx.fillStyle = "#f8f9fa";
    for (const shot of state.playerShots) {
      ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
    }

    ctx.fillStyle = "#ff5d73";
    for (const shot of state.alienShots) {
      ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
    }
  }

  function drawFooter() {
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.font = "16px Space Grotesk";
    ctx.fillText(`HIGH SCORE ${state.highScore}`, 22, height - 20);
  }

  function draw() {
    drawBackground();
    drawShields();
    drawAliens();
    drawShots();
    drawPlayer();
    drawFooter();
  }

  function startIfNeeded() {
    if (state.status === "start") {
      state.status = "running";
      messageEl.style.display = "none";
    }
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (key === "arrowleft" || key === "a") {
      keys.left = true;
    }
    if (key === "arrowright" || key === "d") {
      keys.right = true;
    }
    if (key === " " || key === "spacebar") {
      keys.fire = true;
      startIfNeeded();
      event.preventDefault();
    }
    if (key === "r") {
      resetGame();
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      keys.left = false;
    }
    if (key === "arrowright" || key === "d") {
      keys.right = false;
    }
    if (key === " " || key === "spacebar") {
      keys.fire = false;
    }
  });

  function bindHoldButton(button, onStart, onEnd) {
    const stop = () => onEnd();
    button.addEventListener("pointerdown", () => {
      onStart();
      startIfNeeded();
    });
    button.addEventListener("pointerup", stop);
    button.addEventListener("pointerleave", stop);
    button.addEventListener("pointercancel", stop);
  }

  bindHoldButton(leftBtn, () => {
    keys.left = true;
  }, () => {
    keys.left = false;
  });

  bindHoldButton(rightBtn, () => {
    keys.right = true;
  }, () => {
    keys.right = false;
  });

  fireBtn.addEventListener("pointerdown", () => {
    keys.fire = true;
    startIfNeeded();
    firePlayerShot();
  });
  fireBtn.addEventListener("pointerup", () => {
    keys.fire = false;
  });
  fireBtn.addEventListener("pointerleave", () => {
    keys.fire = false;
  });

  restartBtn.addEventListener("click", () => {
    resetGame();
  });

  let previous = performance.now();
  function tick(now) {
    const dt = Math.min((now - previous) / 1000, 0.033);
    previous = now;

    update(dt);
    draw();

    requestAnimationFrame(tick);
  }

  resetGame();
  requestAnimationFrame(tick);
})();
