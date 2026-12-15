const PLATFORMS = [
  { key: "meta", label: "Meta" },
  { key: "google", label: "Google" },
];

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 });

const money = (v) => (v == null ? "—" : number.format(v));
const ratio = (v) => (v == null ? "—" : `${decimal.format(v)}×`);
const pct = (v) => (v == null ? "—" : percent.format(v));

const ISSUES = {
  spend_spike: ["Spend spike", "spend", money],
  zero_spend: ["No spend", "spend", money],
  conversion_drop: ["Conversion drop", "cvr", pct],
  ctr_drop: ["CTR drop", "ctr", pct],
  roas_decline: ["ROAS decline", "roas", ratio],
};

const charts = {};

function css(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

async function load(path, days) {
  const res = await fetch(`${path}?days=${days}`);
  if (!res.ok) throw new Error(`${path} failed with ${res.status}`);
  return res.json();
}

function renderTiles(s) {
  const tiles = [
    ["Ad spend", money(s.spend)],
    ["Ad revenue", money(s.ad_revenue)],
    ["ROAS", ratio(s.roas)],
    ["CPA", money(s.cpa)],
    ["Shopify revenue", money(s.revenue)],
    ["Shopify orders", number.format(s.orders)],
    ["MER", ratio(s.mer)],
  ];
  document.getElementById("tiles").innerHTML = tiles
    .map(
      ([label, value]) => `<div class="tile"><span>${label}</span><strong>${value}</strong></div>`,
    )
    .join("");
}

function baseOptions(format) {
  return {
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: {
          color: css("--text"),
          boxWidth: 10,
          boxHeight: 10,
          useBorderRadius: true,
          borderRadius: 2,
        },
      },
      tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${format(c.parsed.y)}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: css("--muted"), maxTicksLimit: 8 } },
      y: {
        beginAtZero: true,
        grid: { color: css("--grid") },
        border: { display: false },
        ticks: { color: css("--muted"), callback: format },
      },
    },
  };
}

function stacked(options) {
  options.scales.x.stacked = true;
  options.scales.y.stacked = true;
  return options;
}

function draw(id, config) {
  charts[id]?.destroy();
  charts[id] = new Chart(document.getElementById(id), config);
}

function renderCharts(daily) {
  const labels = daily.map((d) => d.date.slice(5));

  draw("spend", {
    type: "bar",
    data: {
      labels,
      datasets: PLATFORMS.map((p) => ({
        label: p.label,
        data: daily.map((d) => d[`${p.key}_spend`]),
        backgroundColor: css(`--${p.key}`),
        borderColor: css("--surface"),
        borderWidth: { top: 2 },
        borderRadius: 4,
        borderSkipped: false,
        maxBarThickness: 24,
      })),
    },
    options: stacked(baseOptions(money)),
  });

  draw("roas", {
    type: "line",
    data: {
      labels,
      datasets: PLATFORMS.map((p) => ({
        label: p.label,
        data: daily.map((d) => d[`${p.key}_roas`]),
        borderColor: css(`--${p.key}`),
        backgroundColor: css(`--${p.key}`),
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
        spanGaps: false,
        tension: 0.25,
      })),
    },
    options: baseOptions(ratio),
  });
}

const platformCell = (platform) =>
  `<td><span class="dot" style="background: var(--${platform})"></span>${platform === "meta" ? "Meta" : "Google"}</td>`;

const escapeHtml = (text) => text.replace(/</g, "&lt;");

function renderAnomalies(rows) {
  if (!rows.length) {
    document.getElementById("anomalies").innerHTML =
      '<tr><td colspan="6">No anomalies in this period</td></tr>';
    return;
  }
  document.getElementById("anomalies").innerHTML = rows
    .map((a) => {
      const [label, key, format] = ISSUES[a.kind];
      const dates = a.dates.map((d) => d.slice(5));
      return `<tr>
        ${platformCell(a.platform)}
        <td>${escapeHtml(a.name)}</td>
        <td>${label}</td>
        <td>${dates.length > 1 ? `${dates[0]} – ${dates.at(-1)}` : dates[0]}</td>
        <td>${format(a.actual[key])}</td>
        <td>${format(a.baseline[key])}</td>
      </tr>`;
    })
    .join("");
}

function renderCampaigns(rows) {
  document.getElementById("campaigns").innerHTML = rows
    .map(
      (r) => `<tr>
        ${platformCell(r.platform)}
        <td>${escapeHtml(r.name)}</td>
        <td>${money(r.spend)}</td>
        <td>${number.format(r.conversions)}</td>
        <td>${money(r.revenue)}</td>
        <td>${ratio(r.roas)}</td>
        <td>${pct(r.ctr)}</td>
        <td>${money(r.cpa)}</td>
      </tr>`,
    )
    .join("");
}

async function render(days) {
  const [summary, daily, campaigns, anomalies] = await Promise.all([
    load("/api/summary", days),
    load("/api/daily", days),
    load("/api/campaigns", days),
    load("/api/anomalies", days),
  ]);

  document.getElementById("empty").hidden = summary.spend > 0 || summary.orders > 0;
  renderTiles(summary);
  renderCharts(daily);
  renderAnomalies(anomalies);
  renderCampaigns(campaigns);
}

document.querySelectorAll("[data-days]").forEach((button) => {
  button.addEventListener("click", () => {
    document
      .querySelectorAll("[data-days]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    render(Number(button.dataset.days));
  });
});

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  render(Number(document.querySelector('[aria-pressed="true"]').dataset.days));
});

render(28);
