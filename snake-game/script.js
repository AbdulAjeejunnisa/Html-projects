"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");
const levelElement = document.getElementById("level");
const statusElement = document.getElementById("status");
const speedElement = document.getElementById("speed");
const themeToggle = document.getElementById("themeToggle");

const gridSize = 20;
const tileCount = canvas.width / gridSize;
let snake;
let food;
let direction;
let nextDirection;
let score;
let best = Number(localStorage.getItem("snake-best") || 0);
let loopId = null;
let running = false;
let paused = false;

bestElement.textContent = best;

function resetGame() {
  snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreElement.textContent = "0";
  levelElement.textContent = "1";
  spawnFood();
  draw();
  statusElement.textContent = "Ready.";
}

function setStatus(text, isError = false) {
  statusElement.textContent = text;
  statusElement.style.color = isError ? "var(--danger)" : "var(--muted)";
}

function spawnFood() {
  const openCells = [];
  for (let y = 0; y < tileCount; y += 1) {
    for (let x = 0; x < tileCount; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) openCells.push({ x, y });
    }
  }
  if (!openCells.length) {
    endGame("You filled the board. Perfect run.");
    return;
  }
  food = openCells[Math.floor(Math.random() * openCells.length)];
}

function drawGrid() {
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  for (let i = 0; i <= tileCount; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * gridSize, 0);
    ctx.lineTo(i * gridSize, canvas.height);
    ctx.moveTo(0, i * gridSize);
    ctx.lineTo(canvas.width, i * gridSize);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  ctx.fillStyle = "#fb7185";
  ctx.beginPath();
  ctx.roundRect(food.x * gridSize + 4, food.y * gridSize + 4, gridSize - 8, gridSize - 8, 6);
  ctx.fill();
  snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? "#4ade80" : "#22c55e";
    ctx.beginPath();
    ctx.roundRect(part.x * gridSize + 2, part.y * gridSize + 2, gridSize - 4, gridSize - 4, 5);
    ctx.fill();
  });
}

function update() {
  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const crashedWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const crashedSelf = snake.some((part) => part.x === head.x && part.y === head.y);
  if (crashedWall || crashedSelf) {
    endGame("Game over. Press Restart to play again.");
    return;
  }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreElement.textContent = score;
    levelElement.textContent = String(Math.floor(score / 60) + 1);
    if (score > best) {
      best = score;
      localStorage.setItem("snake-best", String(best));
      bestElement.textContent = best;
    }
    spawnFood();
  } else {
    snake.pop();
  }
  draw();
}

function tick() {
  if (!running || paused) return;
  update();
  const base = Number(speedElement.value);
  const levelBonus = Math.min(45, Math.floor(score / 60) * 8);
  loopId = window.setTimeout(tick, Math.max(55, base - levelBonus));
}

function startGame() {
  if (running && !paused) return;
  running = true;
  paused = false;
  setStatus("Playing.");
  clearTimeout(loopId);
  tick();
}

function pauseGame() {
  if (!running) return;
  paused = !paused;
  setStatus(paused ? "Paused." : "Playing.");
  if (!paused) tick();
}

function endGame(message) {
  running = false;
  paused = false;
  clearTimeout(loopId);
  setStatus(message, true);
  draw();
}

function changeDirection(name) {
  const moves = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const move = moves[name];
  if (!move) return;
  const reversing = move.x + direction.x === 0 && move.y + direction.y === 0;
  if (!reversing) nextDirection = move;
}

document.addEventListener("keydown", (event) => {
  const keys = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
  if (event.code === "Space") {
    event.preventDefault();
    running ? pauseGame() : startGame();
  }
  if (keys[event.key]) {
    event.preventDefault();
    changeDirection(keys[event.key]);
  }
});

document.querySelectorAll("[data-dir]").forEach((button) => button.addEventListener("click", () => changeDirection(button.dataset.dir)));
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("pauseBtn").addEventListener("click", pauseGame);
document.getElementById("restartBtn").addEventListener("click", () => {
  clearTimeout(loopId);
  resetGame();
  startGame();
});
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("snake-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

if (localStorage.getItem("snake-theme") === "dark") document.body.classList.add("dark");
if (!CanvasRenderingContext2D.prototype.roundRect) setStatus("Your browser needs canvas roundRect support.", true);
resetGame();
