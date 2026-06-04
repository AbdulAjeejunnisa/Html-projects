"use strict";

const map = document.getElementById("worldMap");
const searchInput = document.getElementById("searchInput");
const statusElement = document.getElementById("status");
const chart = document.getElementById("comparisonChart");
const themeToggle = document.getElementById("themeToggle");
const formatPopulation = new Intl.NumberFormat("en-US");
const WORLD_ATLAS_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const countries = [
  { id: "840", name: "United States", region: "North America", population: 341000000, medianAge: 38, urban: 83, label: [-98, 39] },
  { id: "076", name: "Brazil", region: "South America", population: 217000000, medianAge: 34, urban: 87, label: [-53, -10] },
  { id: "826", name: "United Kingdom", region: "Europe", population: 67000000, medianAge: 40, urban: 84, label: [-2, 54] },
  { id: "566", name: "Nigeria", region: "Africa", population: 229000000, medianAge: 18, urban: 54, label: [8, 9] },
  { id: "818", name: "Egypt", region: "Africa", population: 113000000, medianAge: 24, urban: 43, label: [30, 27] },
  { id: "356", name: "India", region: "Asia", population: 1438000000, medianAge: 28, urban: 36, label: [78, 22] },
  { id: "156", name: "China", region: "Asia", population: 1410000000, medianAge: 39, urban: 65, label: [104, 35] },
  { id: "392", name: "Japan", region: "Asia", population: 124000000, medianAge: 49, urban: 92, label: [138, 38] },
  { id: "643", name: "Russia", region: "Europe / Asia", population: 144000000, medianAge: 40, urban: 75, label: [92, 61] },
  { id: "036", name: "Australia", region: "Oceania", population: 27000000, medianAge: 38, urban: 86, label: [134, -25] },
];

const maxPopulation = Math.max(...countries.map((country) => country.population));
const censusById = new Map(countries.map((country) => [country.id, country]));
const censusByName = new Map(countries.map((country) => [country.name.toLowerCase(), country]));
let selectedCountry = null;

function css(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function populationColor(population) {
  const strength = Math.sqrt(population / maxPopulation);
  const hue = 205 - strength * 35;
  const saturation = 70;
  const lightness = 78 - strength * 34;
  return `hsl(${hue} ${saturation}% ${lightness}%)`;
}

function project([longitude, latitude]) {
  const x = ((longitude + 180) / 360) * 1000;
  const y = ((90 - latitude) / 180) * 520;
  return [x, y];
}

function ringToPath(ring) {
  return ring.map((point, index) => {
    const [x, y] = project(point);
    return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ") + " Z";
}

function geometryToPath(geometry) {
  if (!geometry) return "";
  if (geometry.type === "Polygon") return geometry.coordinates.map(ringToPath).join(" ");
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.flatMap((polygon) => polygon.map(ringToPath)).join(" ");
  }
  return "";
}

function drawGraticule() {
  for (let longitude = -150; longitude <= 150; longitude += 30) {
    const [x1, y1] = project([longitude, -80]);
    const [x2, y2] = project([longitude, 84]);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.classList.add("graticule");
    map.appendChild(line);
  }

  for (let latitude = -60; latitude <= 60; latitude += 30) {
    const [x1, y1] = project([-180, latitude]);
    const [x2, y2] = project([180, latitude]);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.classList.add("graticule");
    map.appendChild(line);
  }
}

function createCountry(feature) {
  const id = String(feature.id).padStart(3, "0");
  const censusCountry = censusById.get(id);
  const displayName = censusCountry?.name || feature.properties?.name || "Country";
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", geometryToPath(feature.geometry));
  path.setAttribute("tabindex", "0");
  path.setAttribute("role", "button");
  path.setAttribute("aria-label", censusCountry ? `${displayName}, population ${formatPopulation.format(censusCountry.population)}` : displayName);
  path.classList.add("land");
  path.dataset.name = displayName;
  path.dataset.id = id;

  if (censusCountry) {
    path.classList.add("country");
    path.style.fill = populationColor(censusCountry.population);
  }

  path.addEventListener("click", () => selectCountry(displayName));
  path.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") selectCountry(displayName);
  });
  map.appendChild(path);
}

function createLabel(country) {
  const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
  const [x, y] = project(country.label);
  label.classList.add("label");
  label.setAttribute("x", x);
  label.setAttribute("y", y);
  label.textContent = country.name.split(" ")[0];
  map.appendChild(label);
}

async function renderMap() {
  try {
    if (!window.topojson) throw new Error("Map renderer failed to load.");
    drawGraticule();
    statusElement.textContent = "Loading real world map data...";
    const response = await fetch(WORLD_ATLAS_URL);
    if (!response.ok) throw new Error(`Map data request failed with ${response.status}.`);
    const topology = await response.json();
    const world = window.topojson.feature(topology, topology.objects.countries);
    world.features.forEach(createCountry);
    countries.forEach(createLabel);
    selectCountry("India");
  } catch (error) {
    console.error(error);
    statusElement.textContent = "Unable to load the real world map. Please check your internet connection and refresh.";
  }
}

function drawComparison(country) {
  const ctx = chart.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const rect = chart.getBoundingClientRect();
  chart.width = Math.max(280, Math.floor(rect.width * ratio));
  chart.height = Math.max(180, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const topFive = [...countries].sort((a, b) => b.population - a.population).slice(0, 5);
  if (!topFive.some((item) => item.name === country.name)) topFive.push(country);
  const max = Math.max(...topFive.map((item) => item.population));
  topFive.forEach((item, index) => {
    const y = 18 + index * 32;
    const width = (item.population / max) * (rect.width - 120);
    ctx.fillStyle = item.name === country.name ? css("--accent") : css("--line");
    ctx.fillRect(108, y, width, 18);
    ctx.fillStyle = css("--text");
    ctx.font = "12px system-ui";
    ctx.fillText(item.name, 8, y + 14);
  });
}

function selectCountry(name) {
  try {
    const country = censusByName.get(name.toLowerCase());
    if (!country) {
      statusElement.textContent = `${name} is visible on the real map, but this demo has no census card for it yet.`;
      return;
    }
    selectedCountry = country;
    document.getElementById("countryName").textContent = country.name;
    document.getElementById("populationValue").textContent = formatPopulation.format(country.population);
    document.getElementById("regionValue").textContent = country.region;
    document.getElementById("ageValue").textContent = `${country.medianAge} years`;
    document.getElementById("urbanValue").textContent = `${country.urban}%`;
    document.querySelectorAll(".land").forEach((path) => {
      path.classList.toggle("active", path.dataset.id === country.id);
      path.classList.remove("dim");
    });
    drawComparison(country);
    statusElement.textContent = `${country.name} selected.`;
  } catch (error) {
    console.error(error);
    statusElement.textContent = "Unable to update country details.";
  }
}

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  document.querySelectorAll(".land").forEach((path) => {
    path.classList.toggle("dim", Boolean(query) && !path.dataset.name.toLowerCase().includes(query));
  });
  const match = countries.find((country) => country.name.toLowerCase().includes(query));
  if (query && match) selectCountry(match.name);
});

window.addEventListener("resize", () => {
  if (selectedCountry) drawComparison(selectedCountry);
});
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("map-theme", document.body.classList.contains("dark") ? "dark" : "light");
  if (selectedCountry) drawComparison(selectedCountry);
});

if (localStorage.getItem("map-theme") === "dark") document.body.classList.add("dark");
renderMap();
