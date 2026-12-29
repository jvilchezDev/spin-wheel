const $ = (id) => document.getElementById(id);

const COLORS = [
  { fill: "#e4572e", text: "#12171f" },
  { fill: "#f4b63f", text: "#12171f" },
  { fill: "#2a9d8f", text: "#12171f" },
  { fill: "#3b6fd4", text: "#ffffff" },
  { fill: "#f1ede4", text: "#12171f" },
];
const SAMPLE = ["Ana", "Carlos", "Emma", "Liam", "Maria", "Noah", "Sofia", "Tom"];
const STORAGE_KEY = "spin-wheel";
const SPIN_MS = 5000;
const REMOVE_DELAY_MS = 1500;

const canvas = $("wheel");
const ctx = canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let entries = [];
let results = [];
let rotation = 0;
let busy = false;

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      text: $("entries").value,
      results,
      removeWinner: $("removeWinner").checked,
    }));
  } catch {
    // Storage can be blocked; the wheel still works without it.
  }
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function colorFor(index, count) {
  // Keeps the last slice from matching the first one next to it.
  if (index === count - 1 && index > 0 && index % COLORS.length === 0) return COLORS[2];
  return COLORS[index % COLORS.length];
}

function fitText(text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = [...text];
  while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > maxWidth) chars.pop();
  return chars.join("") + "…";
}

function draw() {
  const size = canvas.clientWidth;
  if (!size) return;
  const ratio = window.devicePixelRatio || 1;
  const pixels = Math.round(size * ratio);
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels;

  const radius = size / 2;
  const hub = radius * 0.12;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.translate(radius, radius);

  if (!entries.length) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = "#3d4859";
    ctx.fill();
  }

  const slice = TAU / entries.length;
  const fontSize = Math.min(radius * 0.11, slice * radius * 0.5);

  entries.forEach((name, i) => {
    const color = colorFor(i, entries.length);
    const start = rotation + i * slice;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, start, start + slice);
    ctx.closePath();
    ctx.fillStyle = color.fill;
    ctx.fill();

    if (fontSize < 6) return;
    ctx.save();
    ctx.rotate(start + slice / 2);
    ctx.fillStyle = color.text;
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(fitText(name, radius * 0.7), radius * 0.88, 0);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(0, 0, hub, 0, TAU);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
}

function updateControls() {
  $("spin").disabled = busy || !entries.length;
  $("entries").readOnly = busy;
  $("shuffle").disabled = $("sort").disabled = busy || entries.length < 2;
  $("clearResults").disabled = busy || !results.length;
}

function renderEntries() {
  entries = parseEntries($("entries").value);
  $("entryCount").textContent = entries.length;
  updateControls();
  draw();
}

function setEntries(list) {
  $("entries").value = list.join("\n");
  renderEntries();
  save();
}

function renderResults() {
  $("results").replaceChildren(...results.map((name) => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
  $("resultCount").textContent = results.length;
  $("noResults").hidden = results.length > 0;
  updateControls();
}

function animateTo(target, duration) {
  const from = rotation;
  const start = performance.now();
  return new Promise((resolve) => {
    function frame(now) {
      const progress = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      rotation = from + (target - from) * (1 - (1 - progress) ** 4);
      draw();
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

async function spin() {
  if (busy || !entries.length) return;
  busy = true;
  updateControls();
  $("winner").textContent = "Spinning…";

  const index = randomInt(entries.length);
  const offset = 0.1 + Math.random() * 0.8;
  const target = targetRotation(rotation, index, entries.length, 6, offset);
  await animateTo(target, reducedMotion.matches ? 0 : SPIN_MS);
  rotation %= TAU;

  const winner = entries[index];
  $("winner").textContent = `${winner} wins!`;
  results.push(winner);
  renderResults();
  save();

  if ($("removeWinner").checked) {
    await new Promise((resolve) => setTimeout(resolve, REMOVE_DELAY_MS));
    setEntries(entries.filter((_, i) => i !== index));
  }
  busy = false;
  updateControls();
}

function showView(view) {
  const isEntries = view === "entries";
  $("entriesView").hidden = !isEntries;
  $("resultsView").hidden = isEntries;
  $("tabEntries").setAttribute("aria-pressed", isEntries);
  $("tabResults").setAttribute("aria-pressed", !isEntries);
}

$("spin").addEventListener("click", spin);
$("entries").addEventListener("input", () => { renderEntries(); save(); });
$("shuffle").addEventListener("click", () => setEntries(shuffled(entries)));
$("sort").addEventListener("click", () => setEntries([...entries].sort((a, b) => a.localeCompare(b))));
$("removeWinner").addEventListener("change", save);
$("tabEntries").addEventListener("click", () => showView("entries"));
$("tabResults").addEventListener("click", () => showView("results"));
$("clearResults").addEventListener("click", () => {
  results = [];
  $("winner").textContent = "Ready to spin";
  renderResults();
  save();
});
$("togglePanel").addEventListener("click", () => {
  const hidden = $("app").classList.toggle("panel-hidden");
  $("panel").hidden = hidden;
  $("togglePanel").textContent = hidden ? "Show panel" : "Hide panel";
  $("togglePanel").setAttribute("aria-expanded", !hidden);
});
new ResizeObserver(draw).observe(canvas);

const saved = load();
$("entries").value = typeof saved.text === "string" ? saved.text : SAMPLE.join("\n");
$("removeWinner").checked = saved.removeWinner !== false;
results = Array.isArray(saved.results) ? saved.results : [];
renderEntries();
renderResults();
