const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");
const overScreen = document.getElementById("overScreen");
const playButton = document.getElementById("playButton");
const restartButton = document.getElementById("restartButton");
const homeButton = document.getElementById("homeButton");
const muteButton = document.getElementById("muteButton");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreLabel = document.getElementById("scoreLabel");
const finalScore = document.getElementById("finalScore");
const readyMessage = document.getElementById("readyMessage");

const menuAudio = document.getElementById("menuAudio");
const gameAudio = document.getElementById("gameAudio");
const overAudio = document.getElementById("overAudio");
const character = new Image();
character.src = "assets/character.jpg";

let state = "menu"; // menu, ready, playing, over
let score = 0;
let frame = 0;
let bird = { x: 112, y: 330, vy: 0, radius: 26 };
let obstacles = [];
let lastTime = 0;
let animationId = 0;
let muted = false;

const W = canvas.width;
const H = canvas.height;
const gravity = 0.15;
const flapPower = -5.8;
const obstacleWidth = 68;
const gapHeight = 270;
const obstacleSpeed = 1.35;



function stopAllAudio() {
  [menuAudio, gameAudio, overAudio].forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
}

function playAudio(audio, loop = false) {
  audio.loop = loop;
  audio.muted = muted;
  audio.currentTime = 0;
  audio.play().catch(() => {
    // Browsers may block sound until the player interacts with the page.
  });
}

function showScreen(screen) {
  menuScreen.classList.toggle("hidden", screen !== "menu");
  gameScreen.classList.toggle("hidden", screen !== "game");
  overScreen.classList.toggle("hidden", screen !== "over");
}

function startGame() {
  cancelAnimationFrame(animationId);
  stopAllAudio();
  showScreen("game");
  state = "ready";
  score = 0;
  frame = 0;
  bird = { x: 112, y: 330, vy: 0, radius: 23 };
  obstacles = [];
  scoreLabel.textContent = "0";
  readyMessage.classList.remove("hidden");
  playAudio(gameAudio, true);
  draw();
}

function beginFlying() {
  if (state === "ready") {
    state = "playing";
    readyMessage.classList.add("hidden");
    bird.vy = flapPower;
    lastTime = performance.now();
    animationId = requestAnimationFrame(loop);
  } else if (state === "playing") {
    bird.vy = flapPower;
  }
}

function addObstacle() {
  const margin = 105;
  const gapY = margin + Math.random() * (H - margin * 2 - gapHeight);
  obstacles.push({ x: W + 10, gapY, scored: false });
}

function circleRectCollision(cx, cy, radius, rx, ry, rw, rh) {
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

function endGame() {
  if (state === "over") return;
  state = "over";
  cancelAnimationFrame(animationId);
  stopAllAudio();
  finalScore.textContent = score;
  showScreen("over");
  playAudio(overAudio, false);
}

function update() {
  frame++;
  bird.vy += gravity;
  bird.y += bird.vy;

  if (frame % 165 === 1) addObstacle();

  for (const obstacle of obstacles) {
    obstacle.x -= obstacleSpeed;

    const topHeight = obstacle.gapY;
    const bottomY = obstacle.gapY + gapHeight;
    const bottomHeight = H - bottomY;

    if (
      circleRectCollision(bird.x, bird.y, bird.radius, obstacle.x, 0, obstacleWidth, topHeight) ||
      circleRectCollision(bird.x, bird.y, bird.radius, obstacle.x, bottomY, obstacleWidth, bottomHeight)
    ) {
      endGame();
      return;
    }

    if (!obstacle.scored && obstacle.x + obstacleWidth < bird.x) {
      obstacle.scored = true;
      score++;
      scoreLabel.textContent = score;
    }
  }

  obstacles = obstacles.filter(o => o.x + obstacleWidth > -5);

  if (bird.y - bird.radius < 0 || bird.y + bird.radius > H - 34) {
    endGame();
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#75dff2");
  sky.addColorStop(1, "#d7f7c4");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft clouds
  ctx.fillStyle = "#ffffffaa";
  for (let i = 0; i < 5; i++) {
    const x = ((i * 115 - frame * 0.35) % (W + 100) + W + 100) % (W + 100) - 50;
    const y = 95 + (i % 3) * 75;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.arc(x + 23, y - 9, 25, 0, Math.PI * 2);
    ctx.arc(x + 49, y, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#8bc34a";
  ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = "#6c9f35";
  ctx.fillRect(0, H - 34, W, 7);
}

function drawMoneyBlock(x, y, w, h, upsideDown = false) {
  if (h <= 0) return;
  ctx.save();
  ctx.fillStyle = "#17834b";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#37c879";
  ctx.fillRect(x + 5, y + 5, w - 10, Math.max(0, h - 10));
  ctx.strokeStyle = "#075c36";
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

  // Repeating cash-bundle bands and currency marks
  const bandY = upsideDown ? y + h - 27 : y + 8;
  ctx.fillStyle = "#e8ffd2";
  ctx.fillRect(x + 9, bandY, w - 18, 19);
  ctx.fillStyle = "#12683e";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("₹ ₹ ₹", x + w / 2, bandY + 10);
  if (h > 75) {
    ctx.fillStyle = "#eaffd9";
    ctx.font = "bold 25px Arial";
    ctx.fillText("₹", x + w / 2, y + h / 2);
  }
  ctx.restore();
}

function drawObstacles() {
  for (const o of obstacles) {
    drawMoneyBlock(o.x, 0, obstacleWidth, o.gapY, true);
    drawMoneyBlock(o.x, o.gapY + gapHeight, obstacleWidth, H - 34 - (o.gapY + gapHeight), false);
  }
}


function drawBird() {
  ctx.save();

  ctx.translate(bird.x, bird.y);
  ctx.rotate(Math.max(-0.25, Math.min(0.5, bird.vy * 0.04)));

  if (character.complete && character.naturalWidth > 0) {
    const imageWidth = 76;
    const imageHeight = imageWidth * (character.naturalHeight / character.naturalWidth);

    // Draw the original image without circular cropping
    ctx.drawImage(
      character,
      -imageWidth / 2,
      -imageHeight / 2,
      imageWidth,
      imageHeight
    );
  } else {
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(-30, -25, 60, 50);
  }

  ctx.restore();
}


function draw() {
  drawBackground();
  drawObstacles();
  drawBird();
}

function loop(now) {
  if (state !== "playing") return;
  const elapsed = now - lastTime;
  lastTime = now;
  // Keep the game speed consistent across common screen refresh rates.
  const steps = Math.min(2, Math.max(0.5, elapsed / 16.67));
  if (steps >= 0.5) update();
  if (state !== "over") {
    draw();
    animationId = requestAnimationFrame(loop);
  }
}

function goHome() {
  cancelAnimationFrame(animationId);
  stopAllAudio();
  state = "menu";
  showScreen("menu");
  playAudio(menuAudio, true);
}

playButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
homeButton.addEventListener("click", goHome);

canvas.addEventListener("pointerdown", event => {
  event.preventDefault();
  beginFlying();
});
window.addEventListener("keydown", event => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    if (state === "ready" || state === "playing") {
      event.preventDefault();
      beginFlying();
    }
  }
});

muteButton.addEventListener("click", () => {
  muted = !muted;
  [menuAudio, gameAudio, overAudio].forEach(audio => audio.muted = muted);
  muteButton.textContent = muted ? "×" : "♫";
});

// Start menu music after the first user gesture, as required by browser autoplay rules.
document.addEventListener("pointerdown", () => {
  if (state === "menu" && menuAudio.paused) playAudio(menuAudio, true);
}, { once: true });

showScreen("menu");
