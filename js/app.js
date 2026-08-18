// app.js
// Zentrale App-Logik: Zustand, Rendering, Navigation. Kein Framework, reines
// Vanilla JS, damit die App klein bleibt und vollständig offline läuft.

const state = {
  tab: "library",
  movies: [],
  lists: [],
  search: "",
  filters: { genre: null, year: null, minRating: 0, sort: "recent" },
  watchlistSearch: "",
  currentMovieId: null,
  currentListId: null,
  pendingImageBlob: null,
  editingMovieId: null,
};

const root = document.getElementById("app");

async function loadData() {
  const movies = await DB.getAllMovies();
  // Objekt-URLs für Cover erzeugen (für <img src>)
  movies.forEach((m) => {
    if (m.imageBlob) {
      m._posterUrl = URL.createObjectURL(m.imageBlob);
    } else {
      m._posterUrl = null;
    }
  });
  state.movies = movies;
  state.lists = await DB.getAllLists();
}

async function refresh() {
  await loadData();
  render();
}

function switchTab(tab) {
  state.tab = tab;
  state.currentMovieId = null;
  state.currentListId = null;
  render();
}
window.switchTab = switchTab;

// ---------------------------------------------------------------------------
// RENDER ROOT
// ---------------------------------------------------------------------------
function render() {
  let html = "";
  if (state.currentMovieId) {
    html = renderMovieDetail(state.currentMovieId);
  } else if (state.currentListId) {
    html = renderListDetail(state.currentListId);
  } else {
    switch (state.tab) {
      case "library":
        html = renderLibrary();
        break;
      case "watchlist":
        html = renderWatchlist();
        break;
      case "lists":
        html = renderLists();
        break;
      case "stats":
        html = renderStats();
        break;
      case "settings":
        html = renderSettings();
        break;
    }
  }
  root.innerHTML = html + (state.currentMovieId || state.currentListId ? "" : renderTabBar());
  window.scrollTo(0, 0);
}

function renderTabBar() {
  const tabs = [
    ["library", "Bibliothek", "🎬"],
    ["watchlist", "Watchlist", "🔖"],
    ["lists", "Listen", "📋"],
    ["stats", "Statistiken", "📊"],
    ["settings", "Einstellungen", "⚙️"],
  ];
  return `<nav class="tabbar">
    ${tabs
      .map(
        ([id, label, icon]) => `
      <button class="tab-btn ${state.tab === id ? "active" : ""}" onclick="switchTab('${id}')">
        <span class="tab-icon">${icon}</span>
        <span class="tab-label">${label}</span>
      </button>`
      )
      .join("")}
  </nav>`;
}

// ---------------------------------------------------------------------------
// LIBRARY
// ---------------------------------------------------------------------------
function getFilteredMovies(sourceMovies, search, filters) {
  let result = sourceMovies.slice();
  if (search) {
    const s = search.toLowerCase();
    result = result.filter((m) => m.title.toLowerCase().includes(s));
  }
  if (filters.genre) result = result.filter((m) => m.genre === filters.genre);
  if (filters.year) result = result.filter((m) => m.releaseYear === filters.year);
  if (filters.minRating > 0) result = result.filter((m) => overallRating(m) >= filters.minRating);

  switch (filters.sort) {
    case "alpha":
      result.sort((a, b) => a.title.localeCompare(b.title, "de"));
      break;
    case "rating":
      result.sort((a, b) => overallRating(b) - overallRating(a));
      break;
    case "year":
      result.sort((a, b) => b.releaseYear - a.releaseYear);
      break;
    default:
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return result;
}

function renderLibrary() {
  const watched = state.movies.filter((m) => m.status === "watched");
  const filtered = getFilteredMovies(watched, state.search, state.filters);
  const genres = [...new Set(watched.map((m) => m.genre))].sort();
  const years = [...new Set(watched.map((m) => m.releaseYear))].sort((a, b) => b - a);

  return `
    <header class="topbar">
      <h1>Bibliothek</h1>
      <div class="topbar-actions">
        <button class="icon-btn" onclick="openFilterSheet(${JSON.stringify(genres)}, ${JSON.stringify(years)})">⚗️</button>
        <button class="icon-btn accent" onclick="openAddMovie('watched')">＋</button>
      </div>
    </header>
    <div class="search-bar">
      <input type="search" placeholder="Filme durchsuchen" value="${escapeAttr(state.search)}"
        oninput="state.search=this.value; render();" />
    </div>
    ${watched.length === 0 ? emptyState("🎬", "Noch keine Filme", "Tippe auf + um deinen ersten Film hinzuzufügen.") : moviesGrid(filtered)}
  `;
}

function moviesGrid(movies) {
  if (movies.length === 0) {
    return emptyState("🔍", "Keine Treffer", "Passe Suche oder Filter an.");
  }
  return `<div class="grid">
    ${movies
      .map(
        (m) => `
      <div class="card" onclick="openMovieDetail('${m.id}')">
        <div class="poster">
          ${posterImg(m)}
          <div class="rating-badge" style="background:${ratingColor(overallRating(m))}">
            ★ ${overallRating(m).toFixed(1)}
          </div>
        </div>
        <div class="card-title">${escapeHtml(m.title)}</div>
        <div class="card-sub">${m.releaseYear}</div>
      </div>`
      )
      .join("")}
  </div>`;
}

function posterImg(movie) {
  if (movie._posterUrl) {
    return `<img src="${movie._posterUrl}" loading="lazy" />`;
  }
  return `<div class="poster-placeholder">🎞️</div>`;
}

function emptyState(icon, title, subtitle) {
  return `<div class="empty-state">
    <div class="empty-icon">${icon}</div>
    <div class="empty-title">${title}</div>
    <div class="empty-sub">${subtitle}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// WATCHLIST
// ---------------------------------------------------------------------------
function renderWatchlist() {
  const watchlist = state.movies.filter((m) => m.status === "watchlist");
  const filtered = getFilteredMovies(watchlist, state.watchlistSearch, {
    genre: null,
    year: null,
    minRating: 0,
    sort: "recent",
  });

  return `
    <header class="topbar">
      <h1>Watchlist</h1>
      <div class="topbar-actions">
        <button class="icon-btn accent" onclick="openAddMovie('watchlist')">＋</button>
      </div>
    </header>
    <div class="search-bar">
      <input type="search" placeholder="Watchlist durchsuchen" value="${escapeAttr(state.watchlistSearch)}"
        oninput="state.watchlistSearch=this.value; render();" />
    </div>
    ${watchlist.length === 0 ? emptyState("🔖", "Watchlist ist leer", "Füge Filme hinzu, die du noch schauen möchtest.") : moviesGrid(filtered)}
  `;
}

// ---------------------------------------------------------------------------
// LISTS
// ---------------------------------------------------------------------------
function renderLists() {
  return `
    <header class="topbar">
      <h1>Listen</h1>
      <div class="topbar-actions">
        <button class="icon-btn accent" onclick="promptNewList()">＋</button>
      </div>
    </header>
    ${
      state.lists.length === 0
        ? emptyState("📋", "Noch keine Listen", 'Erstelle eigene Listen, z.B. "Lieblingsfilme" oder "Horror".')
        : `<div class="list-rows">
      ${state.lists
        .map((l) => {
          const count = state.movies.filter((m) => (m.listIds || []).includes(l.id)).length;
          return `<div class="list-row" onclick="openListDetail('${l.id}')">
            <span class="list-icon">📋</span>
            <div class="list-row-info">
              <div class="list-row-name">${escapeHtml(l.name)}</div>
              <div class="list-row-count">${count} Filme</div>
            </div>
            <span class="chevron">›</span>
          </div>`;
        })
        .join("")}
    </div>`
    }
  `;
}

function renderListDetail(listId) {
  const list = state.lists.find((l) => l.id === listId);
  if (!list) return `<div class="empty-state">Liste nicht gefunden</div>`;
  const movies = state.movies.filter((m) => (m.listIds || []).includes(listId));

  return `
    <header class="topbar">
      <button class="icon-btn" onclick="state.currentListId=null; render();">‹</button>
      <h1>${escapeHtml(list.name)}</h1>
      <div class="topbar-actions">
        <button class="icon-btn" onclick="openListMenu('${listId}')">⋯</button>
      </div>
    </header>
    ${
      movies.length === 0
        ? `<div class="empty-state">
            <div class="empty-icon">🎬</div>
            <div class="empty-title">Diese Liste ist leer</div>
            <button class="btn-primary" onclick="openAddToList('${listId}')">Filme hinzufügen</button>
          </div>`
        : moviesGrid(movies)
    }
  `;
}

function openListDetail(id) {
  state.currentListId = id;
  render();
}
window.openListDetail = openListDetail;

async function promptNewList() {
  const name = prompt("Name der neuen Liste:");
  if (!name || !name.trim()) return;
  await DB.saveList({ id: uuid(), name: name.trim(), createdAt: new Date().toISOString() });
  await refresh();
}
window.promptNewList = promptNewList;

function openListMenu(listId) {
  const list = state.lists.find((l) => l.id === listId);
  showActionSheet([
    { label: "Filme hinzufügen", action: () => openAddToList(listId) },
    {
      label: "Umbenennen",
      action: async () => {
        const name = prompt("Neuer Name:", list.name);
        if (name && name.trim()) {
          list.name = name.trim();
          await DB.saveList(list);
          await refresh();
        }
      },
    },
    {
      label: "Liste löschen",
      destructive: true,
      action: async () => {
        if (confirm(`Liste "${list.name}" wirklich löschen? Die Filme selbst bleiben erhalten.`)) {
          await DB.deleteList(listId);
          state.currentListId = null;
          await refresh();
        }
      },
    },
  ]);
}
window.openListMenu = openListMenu;

function openAddToList(listId) {
  const list = state.lists.find((l) => l.id === listId);
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet">
      <div class="sheet-header">
        <span>Filme zu "${escapeHtml(list.name)}" hinzufügen</span>
        <button class="icon-btn" onclick="this.closest('.sheet-overlay').remove()">✕</button>
      </div>
      <input type="search" placeholder="Filme suchen" class="sheet-search" oninput="filterAddToListRows(this.value)" />
      <div class="sheet-body" id="addToListRows">
        ${state.movies
          .map(
            (m) => `<div class="row-item" data-title="${escapeAttr(m.title.toLowerCase())}" onclick="toggleListMembership('${m.id}', '${listId}', this)">
            <span>${escapeHtml(m.title)}</span>
            <span class="check">${(m.listIds || []).includes(listId) ? "✓" : ""}</span>
          </div>`
          )
          .join("")}
      </div>
    </div>`;
  document.body.appendChild(overlay);
}
window.openAddToList = openAddToList;

function filterAddToListRows(query) {
  const q = query.toLowerCase();
  document.querySelectorAll("#addToListRows .row-item").forEach((el) => {
    el.style.display = el.dataset.title.includes(q) ? "" : "none";
  });
}
window.filterAddToListRows = filterAddToListRows;

async function toggleListMembership(movieId, listId, el) {
  const movie = state.movies.find((m) => m.id === movieId);
  movie.listIds = movie.listIds || [];
  const idx = movie.listIds.indexOf(listId);
  if (idx >= 0) {
    movie.listIds.splice(idx, 1);
    el.querySelector(".check").textContent = "";
  } else {
    movie.listIds.push(listId);
    el.querySelector(".check").textContent = "✓";
  }
  await DB.saveMovie(stripTransient(movie));
  await loadData();
}
window.toggleListMembership = toggleListMembership;

function stripTransient(movie) {
  const { _posterUrl, ...rest } = movie;
  return rest;
}
