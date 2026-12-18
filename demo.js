"use strict";

const colors = { "29Si": "#53ead1", "43Ca": "#ffb65c", "88Sr": "#a6a1ff" };
const isotopes = Object.keys(colors);
const header = "run_id,isotope,net_cps";
const time = document.querySelector("#time");
const plot = document.querySelector("#plot");
const file = document.querySelector("#file");
const results = document.querySelector("#results");
const statusLine = document.querySelector("#status");
const example = document.querySelector("#example");

// Fixed seed and integer cps keep the downloadable case independent of the clock.
let seed = 12345;
function noise() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296 - 0.5;
}

const samples = Array.from({ length: 301 }, (_, i) => {
  const t = i / 5;
  const onset = Math.max(0, t - 10);
  const pulse = (1 - Math.exp(-onset * 2.1)) * Math.exp(-Math.max(0, t - 46) * 0.94);
  const peak = (center, width) => Math.exp(-(((t - center) / width) ** 2));
  const signal = pulse * (1 + 0.45 * peak(11.6, 1.4) + 0.15 * peak(29, 2.8) + noise() * 0.09);
  const cps = (base, level) => Math.round(base + 400 * noise() + signal * level * (1 + noise() * 0.12));
  return {
    "29Si": cps(2200, 68000 - 470 * onset + 9000 * peak(37, 3)),
    "43Ca": cps(1300, 38000 - 280 * onset + 11000 * peak(20, 2)),
    "88Sr": cps(750, 13000 + 130 * onset + 9500 * peak(32, 1.5))
  };
});

function download(id, lines) {
  const blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  document.getElementById(id).href = URL.createObjectURL(blob);
}

download("raw", [
  "run_id,time_s,29Si_cps,43Ca_cps,88Sr_cps",
  ...samples.map((row, i) => `TRA-001,${(i / 5).toFixed(1)},${isotopes.map(key => row[key]).join(",")}`)
]);

const x = i => 42 + i * 1.54;
const y = cps => 210 - cps / 600;
function drawPlot() {
  let grid = "";
  for (let i = 0; i <= 6; i++) {
    const px = x(i * 50);
    const py = y(i * 20000);
    grid += `<path d="M42 ${py}H504 M${px} 10V210" stroke="#284358" stroke-width="1"/>
      <text x="32" y="${py + 5}" text-anchor="end">${i * 20}</text>
      <text x="${px}" y="234" text-anchor="middle">${i * 10}</text>`;
  }
  const lines = isotopes.map(key => {
    const points = samples.map((row, i) => `${x(i)},${y(row[key])}`).join(" ");
    return `<polygon points="42,210 ${points} 504,210" fill="${colors[key]}" fill-opacity=".07" stroke="none"/>
      <polyline points="${points}" stroke="${colors[key]}" stroke-width="2"/>`;
  });
  plot.innerHTML = `${grid}${lines.join("")}<g id="cursor"></g>`;
}

function showTime() {
  const i = Math.round(time.valueAsNumber * 5);
  const row = samples[i];
  document.querySelector("#cursor").innerHTML =
    `<path d="M${x(i)} 10V210" stroke="#fff" stroke-width="1" stroke-dasharray="4 4"/>` +
    isotopes.map(key => `<circle cx="${x(i)}" cy="${y(row[key])}" r="4" fill="${colors[key]}" stroke="#fff"/>`).join("");
  document.querySelector("#readout").innerHTML = `${(i / 5).toFixed(1)} s` +
    isotopes.map(key => `<span style="color:${colors[key]}">${key} <b>${(row[key] / 1000).toFixed(2)}</b></span>`).join("");
}

drawPlot();
showTime();
time.addEventListener("input", showTime);
function inspect(event) {
  const bounds = plot.getBoundingClientRect();
  const px = (event.clientX - bounds.left) * 520 / bounds.width;
  time.value = (px - x(0)) * 60 / (x(300) - x(0));
  showTime();
}
plot.addEventListener("pointermove", inspect);
plot.addEventListener("pointerdown", inspect);

function mean(key, start, end) {
  const rows = samples.slice(start * 5, end * 5);
  return rows.reduce((total, row) => total + row[key], 0) / rows.length;
}
// Freeze the Golden File independently of the example implementation below.
const reference = { "29Si": 61893.96, "43Ca": 34673.82666666667, "88Sr": 16861.306666666667 };
const calculated = Object.fromEntries(isotopes.map(key => [key, mean(key, 15, 45) - mean(key, 0, 10)]));
download("golden", [header, ...isotopes.map(key => `TRA-001,${key},${reference[key]}`)]);

let showingCalculation = false;
function compare(values, label) {
  let matches = 0;
  results.replaceChildren();
  for (const key of isotopes) {
    const value = values[key];
    // Account for binary rounding at the inclusive decimal boundary.
    const equal = Math.abs(value - reference[key]) <= 0.001 + Number.EPSILON * reference[key];
    if (equal) matches++;
    const row = results.insertRow();
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = key;
    row.append(name);
    row.insertCell().textContent = reference[key].toFixed(4);
    row.insertCell().textContent = Math.abs(value) >= 1e6 ? value.toExponential(3) : value.toFixed(4);
    const verdict = row.insertCell();
    verdict.textContent = equal ? "一致" : "差あり";
    verdict.classList.toggle("different", !equal);
  }
  statusLine.textContent = `${label}：${matches} / 3 一致`;
  statusLine.classList.toggle("different", matches !== 3);
  showingCalculation = values === calculated;
  example.textContent = showingCalculation ? "差のある例を見る" : "計算例に戻す";
}

compare(calculated, "照合例");
example.addEventListener("click", () => {
  if (showingCalculation) {
    compare({ ...calculated, "43Ca": calculated["43Ca"] + 10 }, "43Ca に 10 cps 加えた例");
  } else {
    compare(calculated, "照合例");
  }
});

function parseCsv(text) {
  const [first, ...rows] = text.trimEnd().split(/\r?\n/);
  if (first !== header) throw new Error(`先頭行を ${header} にしてください。`);
  if (rows.length !== 3) throw new Error("3 つの同位体を各 1 行で記録してください。");
  const values = {};
  for (const line of rows) {
    const fields = line.split(",");
    const [run, key, raw] = fields;
    if (fields.length !== 3 || run !== "TRA-001") throw new Error("測定 ID が TRA-001 の 3 列の CSV を選んでください。");
    if (!isotopes.includes(key) || key in values) throw new Error("29Si・43Ca・88Sr を各 1 行で記録してください。");
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(Number(raw))) {
      throw new Error(`${key} の net_cps を数値で記録してください。`);
    }
    values[key] = Number(raw);
  }
  return values;
}

const choose = document.querySelector("#choose");
choose.addEventListener("click", () => file.click());
file.addEventListener("change", async () => {
  const selected = file.files[0];
  if (!selected) return;
  file.value = "";
  results.replaceChildren();
  example.disabled = true;
  choose.disabled = true;
  statusLine.textContent = "読み込み中…";
  try {
    if (selected.size > 16384) throw new Error("16 KB 以下の中間 CSV を選んでください。");
    compare(parseCsv(await selected.text()), selected.name);
  } catch (error) {
    statusLine.textContent = `照合できません：${error.message}`;
    statusLine.classList.add("different");
    showingCalculation = false;
    example.textContent = "計算例に戻す";
  } finally {
    example.disabled = false;
    choose.disabled = false;
  }
});
