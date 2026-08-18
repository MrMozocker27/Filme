// app-stats.js
// Statistikseite. Diagramme werden als einfache, gestylte DIV-Balken gerendert
// (keine externe Chart-Bibliothek nötig -> bleibt komplett offline-fähig).

function renderStats() {
  const movies = state.movies.filter((m) => m.status === "watched");

  if (movies.length === 0) {
    return `
      <header class="topbar"><h1>Statistiken</h1></header>
      ${emptyState("📊", "Noch keine Statistiken", "Füge Filme hinzu, um Statistiken zu sehen.")}
    `;
  }

  const avg = movies.reduce((s, m) => s + overallRating(m), 0) / movies.length;
  const genreCount = groupCount(movies, (m) => m.genre);
  const genreAvg = groupAvgRating(movies);
  const perYear = groupCount(movies, (m) => m.releaseYear);
  const distribution = ratingDistribution(movies);

  const topRated = movies.slice().sort((a, b) => overallRating(b) - overallRating(a)).slice(0, 5);
  const lowRated = movies.slice().sort((a, b) => overallRating(a) - overallRating(b)).slice(0, 5);

  return `
    <header class="topbar"><h1>Statistiken</h1></header>
    <div class="stats-page">
      <div class="metric-row">
        ${metricCard(movies.length, "Filme")}
        ${metricCard(avg.toFixed(1), "Ø Bewertung")}
        ${metricCard(Object.keys(genreCount).length, "Genres")}
      </div>

      ${chartCard("Bewertungsverteilung", barChart(distribution, "#5AA6FF"))}
      ${chartCard("Meistgenutzte Genres", hBarChart(topEntries(genreCount, 8), "#5AA6FF"))}
      ${chartCard("Ø Bewertung pro Genre", hBarChart(topEntries(genreAvg, 8, true), "#E08A34", 10))}
      ${chartCard("Filme pro Erscheinungsjahr", barChart(sortByKeyNumeric(perYear), "#5AA6FF"))}

      ${rankList("Höchstbewertet", topRated)}
      ${rankList("Niedrigstbewertet", lowRated)}
    </div>
  `;
}

function groupCount(movies, keyFn) {
  const map = {};
  movies.forEach((m) => {
    const k = keyFn(m);
    map[k] = (map[k] || 0) + 1;
  });
  return map;
}

function groupAvgRating(movies) {
  const sums = {};
  const counts = {};
  movies.forEach((m) => {
    const k = m.genre;
    sums[k] = (sums[k] || 0) + overallRating(m);
    counts[k] = (counts[k] || 0) + 1;
  });
  const avg = {};
  Object.keys(sums).forEach((k) => (avg[k] = sums[k] / counts[k]));
  return avg;
}

function ratingDistribution(movies) {
  const buckets = { "1-2": 0, "3-4": 0, "5-6": 0, "7-8": 0, "9-10": 0 };
  movies.forEach((m) => {
    const r = overallRating(m);
    if (r < 3) buckets["1-2"]++;
    else if (r < 5) buckets["3-4"]++;
    else if (r < 7) buckets["5-6"]++;
    else if (r < 9) buckets["7-8"]++;
    else buckets["9-10"]++;
  });
  return buckets;
}

function topEntries(map, limit, isAverage = false) {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});
}

function sortByKeyNumeric(map) {
  return Object.entries(map)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});
}

function metricCard(value, label) {
  return `<div class="metric-card"><div class="metric-value">${value}</div><div class="metric-label">${label}</div></div>`;
}

function chartCard(title, innerHtml) {
  return `<div class="chart-card"><h3>${title}</h3>${innerHtml}</div>`;
}

function barChart(map, color) {
  const entries = Object.entries(map);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return `<div class="bar-chart">
    ${entries
      .map(
        ([label, value]) => `
      <div class="bar-col">
        <div class="bar-track"><div class="bar-fill" style="height:${(value / max) * 100}%; background:${color}"></div></div>
        <div class="bar-label">${escapeHtml(String(label))}</div>
        <div class="bar-value">${typeof value === "number" && !Number.isInteger(value) ? value.toFixed(1) : value}</div>
      </div>`
      )
      .join("")}
  </div>`;
}

function hBarChart(map, color, maxOverride) {
  const entries = Object.entries(map);
  const max = maxOverride || Math.max(1, ...entries.map(([, v]) => v));
  return `<div class="hbar-chart">
    ${entries
      .map(
        ([label, value]) => `
      <div class="hbar-row">
        <div class="hbar-label">${escapeHtml(String(label))}</div>
        <div class="hbar-track"><div class="hbar-fill" style="width:${(value / max) * 100}%; background:${color}"></div></div>
        <div class="hbar-value">${typeof value === "number" && !Number.isInteger(value) ? value.toFixed(1) : value}</div>
      </div>`
      )
      .join("")}
  </div>`;
}

function rankList(title, movies) {
  return `<div class="chart-card">
    <h3>${title}</h3>
    ${movies
      .map(
        (m) => `<div class="rank-row">
        <span>${escapeHtml(m.title)}</span>
        <span class="rating-badge small" style="background:${ratingColor(overallRating(m))}">★ ${overallRating(m).toFixed(1)}</span>
      </div>`
      )
      .join("")}
  </div>`;
}
