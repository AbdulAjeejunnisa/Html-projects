"use strict";

const barsElement = document.getElementById("bars");
const sizeInput = document.getElementById("sizeInput");
const speedInput = document.getElementById("speedInput");
const statusElement = document.getElementById("status");
const themeToggle = document.getElementById("themeToggle");

let values = [];
let sorting = false;
let stopRequested = false;

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function setStatus(text, isError = false) {
  statusElement.textContent = text;
  statusElement.style.color = isError ? "var(--active)" : "var(--muted)";
}

function makeArray() {
  const size = Number(sizeInput.value);
  values = Array.from({ length: size }, () => Math.floor(Math.random() * 90) + 10);
  stopRequested = false;
  renderBars();
  setStatus(`${size} items randomized.`);
}

function renderBars(active = [], pivot = null, sorted = []) {
  barsElement.innerHTML = "";
  values.forEach((value, index) => {
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${value}%`;
    bar.title = `Index ${index}: ${value}`;
    if (active.includes(index)) bar.classList.add("active");
    if (pivot === index) bar.classList.add("pivot");
    if (sorted.includes(index)) bar.classList.add("sorted");
    barsElement.appendChild(bar);
  });
}

async function step(active = [], pivot = null, sorted = []) {
  renderBars(active, pivot, sorted);
  await sleep(Number(speedInput.value));
  if (stopRequested) throw new Error("Sorting stopped by user.");
}

async function partition(left, right, sorted) {
  const pivotValue = values[right];
  let storeIndex = left;
  await step([], right, sorted);
  for (let i = left; i < right; i += 1) {
    await step([i, storeIndex], right, sorted);
    if (values[i] < pivotValue) {
      [values[i], values[storeIndex]] = [values[storeIndex], values[i]];
      await step([i, storeIndex], right, sorted);
      storeIndex += 1;
    }
  }
  [values[storeIndex], values[right]] = [values[right], values[storeIndex]];
  sorted.push(storeIndex);
  await step([storeIndex], storeIndex, sorted);
  return storeIndex;
}

async function quickSort(left, right, sorted) {
  if (left > right) return;
  if (left === right) {
    sorted.push(left);
    await step([left], null, sorted);
    return;
  }
  const pivotIndex = await partition(left, right, sorted);
  await quickSort(left, pivotIndex - 1, sorted);
  await quickSort(pivotIndex + 1, right, sorted);
}

async function startSort() {
  if (sorting) return;
  if (!values.length) makeArray();
  sorting = true;
  stopRequested = false;
  setStatus("QuickSort running.");
  try {
    await quickSort(0, values.length - 1, []);
    renderBars([], null, values.map((_, index) => index));
    setStatus("Array sorted successfully.");
  } catch (error) {
    console.warn(error.message);
    setStatus(error.message, true);
  } finally {
    sorting = false;
  }
}

document.getElementById("randomizeBtn").addEventListener("click", () => {
  if (sorting) {
    setStatus("Stop the current sort before randomizing.", true);
    return;
  }
  makeArray();
});
document.getElementById("sortBtn").addEventListener("click", startSort);
document.getElementById("stopBtn").addEventListener("click", () => {
  stopRequested = true;
});
sizeInput.addEventListener("input", () => {
  if (!sorting) makeArray();
});
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("quick-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

if (localStorage.getItem("quick-theme") === "dark") document.body.classList.add("dark");
makeArray();
