"use strict";

const themeToggle = document.getElementById("themeToggle");
const regionFilter = document.getElementById("regionFilter");
const statusElement = document.getElementById("status");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const rows = [
  { month: "Jan", region: "North", product: "Software", rep: "Ava", revenue: 82000, orders: 120, leads: 520, won: 96 },
  { month: "Feb", region: "South", product: "Services", rep: "Milo", revenue: 76000, orders: 98, leads: 470, won: 82 },
  { month: "Mar", region: "East", product: "Hardware", rep: "Noor", revenue: 91000, orders: 136, leads: 610, won: 112 },
  { month: "Apr", region: "West", product: "Software", rep: "Iris", revenue: 103000, orders: 141, leads: 650, won: 118 },
  { month: "May", region: "North", product: "Training", rep: "Ava", revenue: 97000, orders: 128, leads: 590, won: 105 },
  { month: "Jun", region: "South", product: "Software", rep: "Milo", revenue: 118000, orders: 164, leads: 720, won: 137 },
  { month: "Jul", region: "East", product: "Services", rep: "Noor", revenue: 122000, orders: 171, leads: 750, won: 144 },
  { month: "Aug", region: "West", product: "Hardware", rep: "Iris", revenue: 134000, orders: 182, leads: 810, won: 153 },
  { month: "Sep", region: "North", product: "Software", rep: "Ava", revenue: 141000, orders: 190, leads: 860, won: 161 },
  { month: "Oct", region: "South", product: "Training", rep: "Milo", revenue: 137000, orders: 177, leads: 835, won: 149 },
  { month: "Nov", region: "East", product: "Software", rep: "Noor", revenue: 152000, orders: 205, leads: 910, won: 174 },
  { month: "Dec", region: "West", product: "Services", rep: "Iris", revenue: 168000, orders: 221, leads: 980, won: 188 },
];

function css(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function grouped(data, key, valueKey) {
  return data.reduce((acc, row) => {
    acc[row[key]] = (acc[row[key]] || 0) + row[valueKey];
    return acc;
  }, {});
}

function setupCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(320, Math.floor(rect.width * ratio));
  canvas.height = Math.max(220, Math.floor(rect.height * ratio));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function drawAxes(ctx, width, height, max) {
  ctx.strokeStyle = css("--line");
  ctx.fillStyle = css("--muted");
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(44, 14);
  ctx.lineTo(44, height - 34);
  ctx.lineTo(width - 12, height - 34);
  ctx.stroke();
  ctx.font = "12px system-ui";
  ctx.fillText(money.format(max), 48, 16);
}

function drawBarChart(canvas, labels, values, colors) {
  const { ctx, width, height } = setupCanvas(canvas);
  const max = Math.max(...values, 1) * 1.12;
  ctx.clearRect(0, 0, width, height);
  drawAxes(ctx, width, height, max);
  const gap = 10;
  const areaWidth = width - 70;
  const barWidth = Math.max(14, (areaWidth - gap * labels.length) / labels.length);
  labels.forEach((label, index) => {
    const x = 54 + index * (barWidth + gap);
    const h = (values[index] / max) * (height - 62);
    ctx.fillStyle = colors[index % colors.length];
    ctx.fillRect(x, height - 34 - h, barWidth, h);
    ctx.fillStyle = css("--muted");
    ctx.fillText(label, x, height - 12);
  });
}

function drawLineChart(canvas, labels, values) {
  const { ctx, width, height } = setupCanvas(canvas);
  const max = Math.max(...values, 1) * 1.12;
  ctx.clearRect(0, 0, width, height);
  drawAxes(ctx, width, height, max);
  const step = (width - 70) / Math.max(1, labels.length - 1);
  ctx.strokeStyle = css("--blue");
  ctx.lineWidth = 3;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = 48 + index * step;
    const y = height - 34 - (value / max) * (height - 62);
    index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
  values.forEach((value, index) => {
    const x = 48 + index * step;
    const y = height - 34 - (value / max) * (height - 62);
    ctx.fillStyle = css("--accent");
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css("--muted");
    ctx.fillText(labels[index], x - 10, height - 12);
  });
}

function drawDonutChart(canvas, labels, values) {
  const { ctx, width, height } = setupCanvas(canvas);
  const colors = [css("--accent"), css("--blue"), css("--gold"), css("--rose")];
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  let start = -Math.PI / 2;
  ctx.clearRect(0, 0, width, height);
  values.forEach((value, index) => {
    const slice = (value / total) * Math.PI * 2;
    ctx.strokeStyle = colors[index % colors.length];
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2 - 8, Math.min(width, height) / 4, start, start + slice);
    ctx.stroke();
    start += slice;
  });
  ctx.font = "13px system-ui";
  labels.forEach((label, index) => {
    ctx.fillStyle = colors[index % colors.length];
    ctx.fillRect(16, 18 + index * 22, 12, 12);
    ctx.fillStyle = css("--text");
    ctx.fillText(label, 36, 29 + index * 22);
  });
}

function drawFunnel(canvas, labels, values) {
  const { ctx, width, height } = setupCanvas(canvas);
  const max = Math.max(...values, 1);
  ctx.clearRect(0, 0, width, height);
  labels.forEach((label, index) => {
    const y = 24 + index * 58;
    const w = (values[index] / max) * (width - 80);
    const x = (width - w) / 2;
    ctx.fillStyle = [css("--blue"), css("--accent"), css("--gold"), css("--rose")][index];
    ctx.fillRect(x, y, w, 34);
    ctx.fillStyle = css("--text");
    ctx.font = "13px system-ui";
    ctx.fillText(`${label}: ${values[index]}`, 16, y + 23);
  });
}

function render() {
  try {
    const data = regionFilter.value === "all" ? rows : rows.filter((row) => row.region === regionFilter.value);
    const revenue = data.reduce((sum, row) => sum + row.revenue, 0);
    const orders = data.reduce((sum, row) => sum + row.orders, 0);
    const leads = data.reduce((sum, row) => sum + row.leads, 0);
    const won = data.reduce((sum, row) => sum + row.won, 0);
    document.getElementById("revenueKpi").textContent = money.format(revenue);
    document.getElementById("ordersKpi").textContent = String(orders);
    document.getElementById("dealKpi").textContent = money.format(orders ? revenue / orders : 0);
    document.getElementById("conversionKpi").textContent = `${Math.round((won / Math.max(1, leads)) * 100)}%`;
    const monthRevenue = months.map((month) => data.filter((row) => row.month === month).reduce((sum, row) => sum + row.revenue, 0));
    const byRegion = grouped(data, "region", "revenue");
    const byProduct = grouped(data, "product", "revenue");
    const byRep = grouped(data, "rep", "revenue");
    drawLineChart(document.getElementById("revenueChart"), months, monthRevenue);
    drawBarChart(document.getElementById("regionChart"), Object.keys(byRegion), Object.values(byRegion), [css("--accent"), css("--blue"), css("--gold"), css("--rose")]);
    drawDonutChart(document.getElementById("productChart"), Object.keys(byProduct), Object.values(byProduct));
    drawFunnel(document.getElementById("funnelChart"), ["Leads", "Qualified", "Proposals", "Won"], [leads, Math.round(leads * 0.62), Math.round(leads * 0.38), won]);
    drawBarChart(document.getElementById("repChart"), Object.keys(byRep), Object.values(byRep), [css("--blue"), css("--accent"), css("--gold"), css("--rose")]);
    statusElement.textContent = `${data.length} records loaded.`;
  } catch (error) {
    console.error(error);
    statusElement.textContent = "Dashboard failed to render. Check the browser console for details.";
  }
}

regionFilter.addEventListener("change", render);
window.addEventListener("resize", render);
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("sales-theme", document.body.classList.contains("dark") ? "dark" : "light");
  render();
});
if (localStorage.getItem("sales-theme") === "dark") document.body.classList.add("dark");
render();
