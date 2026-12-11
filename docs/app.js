/* Iris Flower Classifier – website logic (sliders, charts, tables).
 * No server needed: the trained models live in model.js (exported by the
 * notebook) and run in the browser through ml.js.
 */

const SPECIES = ["Setosa", "Versicolor", "Virginica"];
const FEATURE_INFO = {
  SepalLength: { part: "outer part", min: 4, max: 8 },
  SepalWidth: { part: "outer part", min: 2, max: 4.5 },
  PetalLength: { part: "inner part", min: 1, max: 7 },
  PetalWidth: { part: "inner part", min: 0.1, max: 2.6 },
};

const state = {
  summary: null,
  dataset: [],
  values: { SepalLength: 5.8, SepalWidth: 3.0, PetalLength: 4.3, PetalWidth: 1.3 },
  model: "decision_tree",
  inspectModel: "decision_tree",
  lastResult: null,
};

const $ = (sel) => document.querySelector(sel);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const speciesColor = (s) => css(`--${s.toLowerCase()}`);
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const label = (f) => state.summary.feature_labels[f];

/* ------------------------------------------------------------------ theme */
function initTheme() {
  const saved = localStorage.getItem("theme");
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    redrawAll();
  });
}

/* ---------------------------------------------------------------- sliders */
function buildSliders() {
  const box = $("#sliders");
  for (const f of state.summary.features) {
    const info = FEATURE_INFO[f];
    const st = state.summary.stats[f];
    const wrap = document.createElement("div");
    wrap.className = "slider";
    wrap.innerHTML = `
      <div class="slider-top">
        <label for="r-${f}">${label(f)}<span class="part">(${info.part})</span></label>
        <input type="number" id="n-${f}" min="${info.min}" max="${info.max}" step="0.1" aria-label="${label(f)} in cm">
      </div>
      <input type="range" id="r-${f}" min="${info.min}" max="${info.max}" step="0.1">
      <div class="slider-hint"><span>${info.min} cm</span><span>dataset range ${st.min}–${st.max} cm</span><span>${info.max} cm</span></div>`;
    box.appendChild(wrap);

    const range = wrap.querySelector("input[type=range]");
    const num = wrap.querySelector("input[type=number]");
    range.addEventListener("input", () => setValue(f, range.value));
    num.addEventListener("change", () => setValue(f, num.value));
  }
  syncInputs();
}

function setValue(f, raw) {
  const v = parseFloat(raw);
  if (Number.isNaN(v)) return;
  const { min, max } = FEATURE_INFO[f];
  state.values[f] = Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  syncInputs();
  schedulePredict();
}

function syncInputs() {
  for (const [f, v] of Object.entries(state.values)) {
    $(`#r-${f}`).value = v;
    $(`#n-${f}`).value = v.toFixed(1);
  }
  drawFlower();
  updateUserPoint();
}

function applyPreset(name) {
  if (name === "random") {
    const row = state.dataset[Math.floor(Math.random() * state.dataset.length)];
    for (const f of state.summary.features) state.values[f] = row[f];
    toast(`Loaded a real ${row.species} from the dataset — see if the model gets it right!`);
  } else {
    for (const f of state.summary.features) state.values[f] = state.summary.stats[f].by_species[name];
  }
  syncInputs();
  predict();
}

/* --------------------------------------------------------------- predict */
// Predictions run instantly in the browser (see ml.js), so no waiting is needed.
function schedulePredict() {
  predict();
}

function predict() {
  const feats = state.summary.features;
  const x = feats.map((f) => state.values[f]);
  const probs = IrisML.predict(state.model, x);
  const best = probs.indexOf(Math.max(...probs));

  const result = {
    species_short: SPECIES[best],
    probabilities: Object.fromEntries(SPECIES.map((s, i) => [s, probs[i]])),
    nearest: nearestFlowers(x),
  };
  if (state.model === "decision_tree") {
    result.explanation = IrisML.explainTree(x).map((step) =>
      `Is ${label(feats[step.feature]).toLowerCase()} ≤ ${step.threshold.toFixed(2)} cm? ` +
      `It's ${step.value.toFixed(1)} cm, so ${step.yes ? "yes" : "no"}.`
    );
    result.explanation.push(`Reached the end of the tree: ${SPECIES[best]}.`);
  }
  state.lastResult = result;
  renderResult(result);
}

// The 3 most similar real flowers (straight-line distance over all 4 measurements).
function nearestFlowers(x) {
  const feats = state.summary.features;
  return state.dataset
    .map((d) => ({ ...d, distance: Math.hypot(...feats.map((f, i) => d[f] - x[i])) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map((d) => ({ ...d, distance: d.distance.toFixed(3) }));
}

function renderResult(r) {
  const top = r.probabilities[r.species_short];
  $("#resultName").textContent = `Iris ${r.species_short}`;
  $("#resultName").style.color = "";
  $("#resultConf").textContent =
    top >= 0.9 ? `Very confident (${pct(top)})` :
    top >= 0.6 ? `Fairly confident (${pct(top)})` :
    `Unsure — this flower is between species (${pct(top)})`;

  $("#probBars").innerHTML = SPECIES.map((s) => `
    <div class="prob-row">
      <span><i class="swatch" style="background:${speciesColor(s)}"></i>${s}</span>
      <div class="prob-track"><div class="prob-fill" style="width:${r.probabilities[s] * 100}%;background:${speciesColor(s)}"></div></div>
      <span class="pct">${pct(r.probabilities[s])}</span>
    </div>`).join("");

  const box = $("#explainBox");
  if (r.explanation) {
    box.hidden = false;
    $("#explainSteps").innerHTML = r.explanation.map((s) => `<li>${s}</li>`).join("");
  } else {
    box.hidden = true;
  }

  $("#nearestTable tbody").innerHTML = r.nearest.map((n) => `
    <tr>
      <td><i class="swatch" style="background:${speciesColor(n.species)}"></i>${n.species}</td>
      <td>${n.SepalLength} × ${n.SepalWidth}</td>
      <td>${n.PetalLength} × ${n.PetalWidth}</td>
      <td>${n.distance}</td>
    </tr>`).join("");

  drawFlower();
}

/* ------------------------------------------------- live flower drawing */
function drawFlower() {
  const v = state.values;
  const scale = 11; // px per cm
  const color = state.lastResult ? speciesColor(state.lastResult.species_short) : css("--petal");
  const ell = (L, W, angle, cls) => {
    const ry = (L * scale) / 2;
    const rx = Math.max((W * scale) / 2, 2);
    return `<ellipse rx="${rx}" ry="${ry}" transform="rotate(${angle}) translate(0 ${-ry})" class="${cls}"/>`;
  };
  $("#flowerPreview").innerHTML = `
    <g transform="translate(100 100)">
      ${[180, 60, -60].map((a) => ell(v.SepalLength, v.SepalWidth, a, "sepal-shape")).join("")}
      <g style="fill:${color}">${[0, 120, 240].map((a) => ell(v.PetalLength, v.PetalWidth, a, "")).join("")}</g>
      <circle r="6" class="flower-center"/>
    </g>`;
}

/* -------------------------------------------------------------- charts */
let scatterChart = null;
let importanceChart = null;

function chartDefaults() {
  Chart.defaults.font.family = "Inter, system-ui, sans-serif";
  Chart.defaults.color = css("--text-2");
  Chart.defaults.borderColor = css("--grid");
}

function buildAxisSelectors() {
  for (const [id, def] of [["#xAxis", "PetalLength"], ["#yAxis", "PetalWidth"]]) {
    const sel = $(id);
    sel.innerHTML = state.summary.features.map((f) => `<option value="${f}">${label(f)}</option>`).join("");
    sel.value = def;
    sel.addEventListener("change", drawScatter);
  }
  $("#scatterLegend").innerHTML =
    SPECIES.map((s) => `<span><i class="swatch" style="background:var(--${s.toLowerCase()})"></i>${s}</span>`).join("") +
    `<span>★ Your flower</span>`;
}

function drawScatter() {
  const x = $("#xAxis").value;
  const y = $("#yAxis").value;
  const surface = css("--surface");
  const datasets = SPECIES.map((s) => ({
    label: s,
    data: state.dataset.filter((d) => d.species === s).map((d) => ({ x: d[x], y: d[y] })),
    backgroundColor: speciesColor(s),
    borderColor: surface,
    borderWidth: 1,
    pointRadius: 5,
    pointHoverRadius: 8,
  }));
  datasets.push({
    label: "Your flower",
    data: [{ x: state.values[x], y: state.values[y] }],
    pointStyle: "star",
    pointRadius: 14,
    pointHoverRadius: 16,
    borderWidth: 3,
    borderColor: css("--text"),
    backgroundColor: css("--text"),
  });

  scatterChart?.destroy();
  scatterChart = new Chart($("#scatter"), {
    type: "scatter",
    data: { datasets },
    options: {
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => `${c.dataset.label}: ${label(x)} ${c.parsed.x} cm, ${label(y)} ${c.parsed.y} cm`,
          },
        },
      },
      scales: {
        x: { title: { display: true, text: `${label(x)} (cm)` }, grid: { color: css("--grid") } },
        y: { title: { display: true, text: `${label(y)} (cm)` }, grid: { color: css("--grid") } },
      },
    },
  });
}

function updateUserPoint() {
  if (!scatterChart) return;
  const x = $("#xAxis").value;
  const y = $("#yAxis").value;
  scatterChart.data.datasets[3].data = [{ x: state.values[x], y: state.values[y] }];
  scatterChart.update("none");
}

function drawImportance() {
  const m = state.summary.models.find((m) => m.key === state.inspectModel);
  const feats = state.summary.features;
  importanceChart?.destroy();
  importanceChart = new Chart($("#importance"), {
    type: "bar",
    data: {
      labels: feats.map(label),
      datasets: [{
        data: feats.map((f) => m.feature_importance[f]),
        backgroundColor: css("--accent"),
        borderRadius: 4,
        barThickness: 22,
      }],
    },
    options: {
      indexAxis: "y",
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => `Accuracy drops by ${pct(c.parsed.x)} when shuffled` } },
      },
      scales: {
        x: { beginAtZero: true, ticks: { callback: (v) => `${Math.round(v * 100)}%` }, grid: { color: css("--grid") } },
        y: { grid: { display: false } },
      },
    },
  });
  $("#importanceNote").textContent =
    `If we scramble one measurement, how much does ${m.name}'s accuracy drop? Bigger drop = more important.`;
}

/* ------------------------------------------------------- tables & matrix */
function renderStatsTable() {
  const s = state.summary;
  $("#statsTable").innerHTML = `
    <thead><tr><th>Measurement</th>${SPECIES.map((sp) =>
      `<th class="num"><i class="swatch" style="background:var(--${sp.toLowerCase()})"></i>${sp}</th>`).join("")}
      <th class="num">Range (all)</th></tr></thead>
    <tbody>${s.features.map((f) => `
      <tr><td>${label(f)}</td>
        ${SPECIES.map((sp) => `<td class="num">${s.stats[f].by_species[sp].toFixed(2)}</td>`).join("")}
        <td class="num">${s.stats[f].min} – ${s.stats[f].max}</td></tr>`).join("")}
    </tbody>`;
}

function renderModelTable() {
  const best = Math.max(...state.summary.models.map((m) => m.cv_mean));
  $("#modelTable tbody").innerHTML = state.summary.models.map((m) => `
    <tr data-key="${m.key}" class="${m.key === state.inspectModel ? "selected" : ""}">
      <td><b>${m.name}</b>${m.cv_mean === best ? '<span class="badge">best CV</span>' : ""}</td>
      <td class="muted">${m.description}</td>
      <td class="num">${pct(m.test_accuracy)}</td>
      <td class="num">${pct(m.cv_mean)} <span class="muted">± ${pct(m.cv_std)}</span></td>
    </tr>`).join("");
  document.querySelectorAll("#modelTable tbody tr").forEach((tr) =>
    tr.addEventListener("click", () => {
      state.inspectModel = tr.dataset.key;
      renderModelTable();
      renderConfusion();
      drawImportance();
    })
  );
}

function renderConfusion() {
  const m = state.summary.models.find((m) => m.key === state.inspectModel);
  $("#cmModelName").textContent = m.name;
  const max = Math.max(...m.confusion.flat());
  let html = `<div class="h"></div>${SPECIES.map((s) => `<div class="h">${s}</div>`).join("")}`;
  m.confusion.forEach((row, i) => {
    html += `<div class="h" style="text-align:right">${SPECIES[i]}</div>`;
    row.forEach((n, j) => {
      const share = max ? n / max : 0;
      const strong = share > 0.5;
      const bg = n === 0 ? "var(--surface-2)" : `color-mix(in srgb, var(--accent) ${Math.round(15 + share * 85)}%, var(--surface))`;
      const title = i === j ? `${n} ${SPECIES[i]} correctly identified` : `${n} ${SPECIES[i]} mistaken for ${SPECIES[j]}`;
      html += `<div class="cell" title="${title}" style="background:${bg};color:${strong ? "#fff" : "var(--text)"}">${n}</div>`;
    });
  });
  $("#confusion").innerHTML = `<div class="cm">${html}</div>
    <div class="cm-axis"><span>↓ True species</span><span>Predicted species →</span></div>`;
}

/* ----------------------------------------------------------------- misc */
function toast(msg) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    Object.assign(t.style, {
      position: "fixed", bottom: "20px", left: "50%", transform: "translateX(-50%)",
      background: "var(--text)", color: "var(--surface)", padding: "10px 18px",
      borderRadius: "999px", fontSize: ".9rem", zIndex: 20, transition: "opacity .3s",
    });
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.style.opacity = 0), 3200);
}

function redrawAll() {
  chartDefaults();
  drawScatter();
  drawImportance();
  if (state.lastResult) renderResult(state.lastResult);
  drawFlower();
}

/* ------------------------------------------------------------------ init */
const MODEL_DESCRIPTIONS = {
  decision_tree: "Asks a series of yes/no questions about the measurements, like a flowchart.",
  knn: "Finds the 5 most similar flowers in the training data and takes a vote.",
  logistic_regression: "Draws straight boundaries between species and turns distance into probability.",
  random_forest: "Trains 100 different decision trees and lets them vote.",
};

// Everything below comes from docs/model.js, which the notebook exports.
function buildSummary(M) {
  const features = M.features;
  const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const stats = {};
  for (const f of features) {
    const all = M.dataset.map((d) => d[f]);
    stats[f] = {
      min: Math.min(...all),
      max: Math.max(...all),
      by_species: Object.fromEntries(SPECIES.map((s) =>
        [s, +mean(M.dataset.filter((d) => d.species === s).map((d) => d[f])).toFixed(2)])),
    };
  }
  return {
    rows: M.dataset.length,
    train_size: M.train_size,
    test_size: M.test_size,
    features,
    feature_labels: { SepalLength: "Sepal length", SepalWidth: "Sepal width", PetalLength: "Petal length", PetalWidth: "Petal width" },
    stats,
    default_model: "decision_tree",
    models: Object.entries(M.metrics).map(([key, m]) => ({
      key,
      name: m.name,
      description: MODEL_DESCRIPTIONS[key],
      test_accuracy: m.test_accuracy,
      cv_mean: m.cv_mean,
      cv_std: m.cv_std,
      confusion: m.confusion,
      feature_importance: m.importance,
    })),
  };
}

function init() {
  initTheme();
  if (!window.IRIS_MODEL) throw new Error("model.js is missing. Run the notebook's export cell first.");
  const summary = buildSummary(window.IRIS_MODEL);
  state.summary = summary;
  state.dataset = window.IRIS_MODEL.dataset;
  state.model = state.inspectModel = summary.default_model;

  document.querySelectorAll("[data-stat]").forEach((el) => (el.textContent = summary[el.dataset.stat]));

  const sel = $("#modelSelect");
  sel.innerHTML = summary.models.map((m) => `<option value="${m.key}">${m.name}</option>`).join("");
  sel.value = state.model;
  const showDesc = () => ($("#modelDesc").textContent = summary.models.find((m) => m.key === sel.value).description);
  showDesc();
  sel.addEventListener("change", () => { state.model = sel.value; showDesc(); predict(); });

  document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => applyPreset(b.dataset.preset)));

  chartDefaults();
  buildSliders();
  buildAxisSelectors();
  drawScatter();
  renderStatsTable();
  renderModelTable();
  renderConfusion();
  drawImportance();
  predict();
}

try {
  init();
} catch (e) {
  console.error(e);
  document.querySelector("main").insertAdjacentHTML("afterbegin",
    `<p class="error" style="padding:20px">Could not start the app: ${e.message}</p>`);
}
