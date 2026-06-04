"use strict";

const boardElement = document.getElementById("board");
const difficultyElement = document.getElementById("difficulty");
const timerElement = document.getElementById("timer");
const scoreElement = document.getElementById("score");
const mistakesElement = document.getElementById("mistakes");
const hintsElement = document.getElementById("hints");
const messageElement = document.getElementById("message");
const themeToggle = document.getElementById("themeToggle");

const levels = {
  easy: { blanks: 34, mistakePenalty: 8, hintPenalty: 25 },
  medium: { blanks: 44, mistakePenalty: 12, hintPenalty: 40 },
  hard: { blanks: 52, mistakePenalty: 18, hintPenalty: 55 },
  expert: { blanks: 58, mistakePenalty: 25, hintPenalty: 75 },
};

let solution = [];
let puzzle = [];
let current = [];
let original = [];
let selectedIndex = null;
let timerId = null;
let seconds = 0;
let mistakes = 0;
let hints = 0;
let score = 1000;
let complete = false;

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function clone(board) {
  return board.map((row) => [...row]);
}

function canPlace(board, row, col, value) {
  for (let i = 0; i < 9; i += 1) {
    if (board[row][i] === value || board[i][col] === value) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r += 1) {
    for (let c = boxCol; c < boxCol + 3; c += 1) {
      if (board[r][c] === value) return false;
    }
  }
  return true;
}

function fillBoard(board) {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (board[row][col] !== 0) continue;
      for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
        if (canPlace(board, row, col, value)) {
          board[row][col] = value;
          if (fillBoard(board)) return true;
          board[row][col] = 0;
        }
      }
      return false;
    }
  }
  return true;
}

function makeSolution() {
  const board = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillBoard(board);
  return board;
}

function makePuzzle(fullBoard, blanks) {
  const draft = clone(fullBoard);
  const cells = shuffle(Array.from({ length: 81 }, (_, index) => index));
  for (let i = 0; i < blanks; i += 1) {
    const index = cells[i];
    draft[Math.floor(index / 9)][index % 9] = 0;
  }
  return draft;
}

function formatTime(total) {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function updateScore(delta) {
  score = Math.max(0, score + delta);
  scoreElement.textContent = score;
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (complete) return;
    seconds += 1;
    timerElement.textContent = formatTime(seconds);
    if (seconds % 30 === 0) updateScore(-5);
  }, 1000);
}

function setMessage(text, type = "neutral") {
  messageElement.textContent = text;
  messageElement.style.color = type === "bad" ? "var(--bad)" : type === "ok" ? "var(--ok)" : "var(--muted)";
}

function highlight(index) {
  selectedIndex = index;
  const row = Math.floor(index / 9);
  const col = index % 9;
  document.querySelectorAll(".cell").forEach((cell, cellIndex) => {
    const cellRow = Math.floor(cellIndex / 9);
    const cellCol = cellIndex % 9;
    const sameBox = Math.floor(cellRow / 3) === Math.floor(row / 3) && Math.floor(cellCol / 3) === Math.floor(col / 3);
    cell.classList.toggle("active", cellIndex === index);
    cell.classList.toggle("peer", cellIndex !== index && (cellRow === row || cellCol === col || sameBox));
  });
}

function render() {
  boardElement.innerHTML = "";
  current.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const cell = document.createElement("input");
      const index = rowIndex * 9 + colIndex;
      cell.className = "cell";
      cell.type = "text";
      cell.inputMode = "numeric";
      cell.maxLength = 1;
      cell.autocomplete = "off";
      cell.setAttribute("aria-label", `Row ${rowIndex + 1}, column ${colIndex + 1}`);
      cell.value = value || "";
      if (puzzle[rowIndex][colIndex] !== 0) {
        cell.classList.add("given");
        cell.readOnly = true;
      }
      cell.addEventListener("focus", () => highlight(index));
      cell.addEventListener("input", (event) => handleInput(event, rowIndex, colIndex));
      boardElement.appendChild(cell);
    });
  });
}

function handleInput(event, row, col) {
  if (complete) return;
  const clean = event.target.value.replace(/[^1-9]/g, "").slice(0, 1);
  event.target.value = clean;
  current[row][col] = clean ? Number(clean) : 0;
  event.target.classList.remove("invalid", "correct");
  if (!clean) return;
  if (Number(clean) !== solution[row][col]) {
    mistakes += 1;
    mistakesElement.textContent = mistakes;
    updateScore(-levels[difficultyElement.value].mistakePenalty);
    event.target.classList.add("invalid");
    setMessage("That value does not belong in this cell.", "bad");
    return;
  }
  event.target.classList.add("correct");
  setMessage("Good placement.", "ok");
  checkComplete();
}

function checkComplete() {
  const solved = current.every((row, r) => row.every((value, c) => value === solution[r][c]));
  if (!solved) return false;
  complete = true;
  clearInterval(timerId);
  updateScore(Math.max(50, 320 - seconds));
  setMessage(`Solved in ${formatTime(seconds)}. Final score: ${score}.`, "ok");
  return true;
}

function newGame() {
  try {
    solution = makeSolution();
    puzzle = makePuzzle(solution, levels[difficultyElement.value].blanks);
    current = clone(puzzle);
    original = clone(puzzle);
    selectedIndex = null;
    seconds = 0;
    mistakes = 0;
    hints = 0;
    score = 1000;
    complete = false;
    timerElement.textContent = "00:00";
    mistakesElement.textContent = "0";
    hintsElement.textContent = "0";
    scoreElement.textContent = "1000";
    setMessage("New puzzle ready.");
    render();
    startTimer();
  } catch (error) {
    console.error(error);
    setMessage("Unable to generate a puzzle. Please try again.", "bad");
  }
}

function revealHint() {
  if (complete) return;
  const empty = [];
  current.forEach((row, r) => row.forEach((value, c) => {
    if (value !== solution[r][c]) empty.push([r, c]);
  }));
  if (!empty.length) {
    checkComplete();
    return;
  }
  const [row, col] = empty[Math.floor(Math.random() * empty.length)];
  current[row][col] = solution[row][col];
  hints += 1;
  hintsElement.textContent = hints;
  updateScore(-levels[difficultyElement.value].hintPenalty);
  render();
  const cell = boardElement.children[row * 9 + col];
  cell.classList.add("correct");
  cell.focus();
  setMessage("Hint placed on the board.", "ok");
  checkComplete();
}

document.getElementById("newPuzzle").addEventListener("click", newGame);
document.getElementById("hintPuzzle").addEventListener("click", revealHint);
document.getElementById("resetPuzzle").addEventListener("click", () => {
  current = clone(original);
  complete = false;
  setMessage("Puzzle reset.");
  render();
});
document.getElementById("solvePuzzle").addEventListener("click", () => {
  current = clone(solution);
  complete = true;
  clearInterval(timerId);
  updateScore(-250);
  render();
  setMessage("Solved puzzle displayed.", "ok");
});
document.getElementById("checkPuzzle").addEventListener("click", () => {
  if (!checkComplete()) setMessage("No conflicts found so far. Keep going.");
});
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("sudoku-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

if (localStorage.getItem("sudoku-theme") === "dark") document.body.classList.add("dark");
newGame();
