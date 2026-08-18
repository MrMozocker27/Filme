// app-detail.js
// Film-Detailseite, Hinzufügen/Bearbeiten-Formular, Filter-Sheet, Action-Sheet.

function openMovieDetail(id) {
  state.currentMovieId = id;
  render();
}
window.openMovieDetail = openMovieDetail;

function renderMovieDetail(id) {
  const m = state.movies.find((mv) => mv.id === id);
  if (!m) return `<div class="empty-state">Film nicht gefunden</div>`;
  const rating = overallRating(m);
  const listNames = (m.listIds || [])
    .map((lid) => state.lists.find((l) => l.id === lid)?.name)
    .filter(Boolean);

  return `
    <header class="topbar">
      <button class="icon-btn" onclick="state.currentMovieId=null; render();">‹</button>
      <h1 class="truncate">${escapeHtml(m.title)}</h1>
      <div class="topbar-actions">
        <button class="icon-btn" onclick="openMovieMenu('${m.id}')">⋯</button>
      </div>
    </header>
    <div class="detail">
      <div class="detail-header">
        <div class="detail-poster">${posterImg(m)}</div>
        <div class="detail-info">
          <div class="detail-title">${escapeHtml(m.title)}</div>
          <div class="detail-genre">${escapeHtml(m.genre)}</div>
          <div class="detail-meta">${m.releaseYear} · ${formatRuntime(m.runtimeMinutes)}</div>
        </div>
      </div>

      <div class="detail-rating-row">
        <div class="rating-badge big" style="background:${ratingColor(rating)}">★ ${rating.toFixed(1)}</div>
        ${m.watchedDate ? `<span class="watched-date">📅 ${formatDate(m.watchedDate)}</span>` : ""}
      </div>

      <h3>Einzelbewertungen</h3>
      <div class="rating-breakdown">
        ${ratingRow("Handlung", m.plotRating)}
        ${ratingRow("Schauspiel", m.actingRating)}
        ${ratingRow("Spannung", m.tensionRating)}
        ${ratingRow("Atmosphäre", m.atmosphereRating)}
        ${ratingRow("Musik / Sound", m.musicRating)}
        ${ratingRow("Kamera / Optik", m.cinematographyRating)}
      </div>

      ${
        m.notes
          ? `<h3>Notiz</h3><p class="notes-text">${escapeHtml(m.notes)}</p>`
          : ""
      }

      <div class="lists-header">
        <h3>Listen</h3>
        <button class="link-btn" onclick="openAddToListFromDetail('${m.id}')">Verwalten</button>
      </div>
      ${
        listNames.length === 0
          ? `<p class="muted">In keiner Liste</p>`
          : `<div class="tags">${listNames.map((n) => `<span class="tag">${escapeHtml(n)}</span>`).join("")}</div>`
      }

      ${
        m.status === "watchlist"
          ? `<button class="btn-primary full" onclick="markAsWatched('${m.id}')">✓ Als gesehen markieren</button>`
          : ""
      }
    </div>
  `;
}

function ratingRow(label, value) {
  return `<div class="rating-row"><span>${label}</span><span class="rating-value">${value}/10</span></div>`;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

async function markAsWatched(id) {
  const m = state.movies.find((mv) => mv.id === id);
  m.status = "watched";
  if (!m.watchedDate) m.watchedDate = new Date().toISOString();
  m.updatedAt = new Date().toISOString();
  await DB.saveMovie(stripTransient(m));
  await refresh();
  openMovieDetail(id);
}
window.markAsWatched = markAsWatched;

function openMovieMenu(id) {
  const m = state.movies.find((mv) => mv.id === id);
  showActionSheet([
    { label: "Bearbeiten", action: () => openEditMovie(id) },
    {
      label: "Löschen",
      destructive: true,
      action: async () => {
        if (confirm(`"${m.title}" wirklich löschen?`)) {
          await DB.deleteMovie(id);
          state.currentMovieId = null;
          await refresh();
        }
      },
    },
  ]);
}
window.openMovieMenu = openMovieMenu;

function openAddToListFromDetail(movieId) {
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet">
      <div class="sheet-header">
        <span>Zu Listen hinzufügen</span>
        <button class="icon-btn" onclick="this.closest('.sheet-overlay').remove(); render();">✕</button>
      </div>
      <div class="sheet-body">
        ${
          state.lists.length === 0
            ? `<p class="muted">Noch keine Listen vorhanden. Erstelle zuerst eine Liste im Tab "Listen".</p>`
            : state.lists
                .map((l) => {
                  const m = state.movies.find((mv) => mv.id === movieId);
                  const checked = (m.listIds || []).includes(l.id);
                  return `<div class="row-item" onclick="toggleListMembership('${movieId}', '${l.id}', this)">
                <span>${escapeHtml(l.name)}</span>
                <span class="check">${checked ? "✓" : ""}</span>
              </div>`;
                })
                .join("")
        }
      </div>
    </div>`;
  document.body.appendChild(overlay);
}
window.openAddToListFromDetail = openAddToListFromDetail;

// ---------------------------------------------------------------------------
// ADD / EDIT MOVIE FORM
// ---------------------------------------------------------------------------
function openAddMovie(status) {
  state.editingMovieId = null;
  state.pendingImageBlob = null;
  showMovieForm(null, status);
}
window.openAddMovie = openAddMovie;

function openEditMovie(id) {
  state.editingMovieId = id;
  state.pendingImageBlob = null;
  const m = state.movies.find((mv) => mv.id === id);
  showMovieForm(m, m.status);
}
window.openEditMovie = openEditMovie;

const RATING_FIELDS = [
  ["plotRating", "Handlung", "📖"],
  ["actingRating", "Schauspiel", "🎭"],
  ["tensionRating", "Spannung", "⚡"],
  ["atmosphereRating", "Atmosphäre", "🌙"],
  ["musicRating", "Musik / Sound", "🎵"],
  ["cinematographyRating", "Kamera / Optik", "🎥"],
];

function showMovieForm(movie, status) {
  const isEdit = !!movie;
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay full";
  overlay.id = "movieFormOverlay";

  const currentYear = new Date().getFullYear();
  const runtimeH = movie ? Math.floor(movie.runtimeMinutes / 60) : 1;
  const runtimeM = movie ? movie.runtimeMinutes % 60 : 30;

  overlay.innerHTML = `
    <div class="sheet full">
      <div class="sheet-header">
        <button class="link-btn" onclick="closeMovieForm()">Abbrechen</button>
        <span>${isEdit ? "Film bearbeiten" : "Film hinzufügen"}</span>
        <button class="link-btn accent" id="saveMovieBtn">Speichern</button>
      </div>
      <div class="sheet-body form-body">
        <div class="cover-picker" onclick="document.getElementById('coverInput').click()">
          <div id="coverPreview">${movie && movie._posterUrl ? `<img src="${movie._posterUrl}" />` : `<div class="poster-placeholder">📷<br><span>Cover wählen</span></div>`}</div>
          <input type="file" id="coverInput" accept="image/*" style="display:none" onchange="handleCoverPick(event)" />
        </div>

        <label>Filmtitel</label>
        <input type="text" id="f_title" value="${escapeAttr(movie?.title || "")}" placeholder="z.B. Interstellar" />

        <label>Erscheinungsjahr</label>
        <input type="number" id="f_year" value="${movie?.releaseYear ?? currentYear}" min="1900" max="2100" />

        <label>Genre</label>
        <input type="text" id="f_genre" value="${escapeAttr(movie?.genre || "")}" placeholder="z.B. Horror, Komödie" list="genreList" />
        <datalist id="genreList">
          ${[...new Set(state.movies.map((m) => m.genre))].map((g) => `<option value="${escapeAttr(g)}">`).join("")}
        </datalist>

        <label>Länge</label>
        <div class="runtime-row">
          <input type="number" id="f_hours" value="${runtimeH}" min="0" max="10" /> h
          <input type="number" id="f_minutes" value="${runtimeM}" min="0" max="59" step="5" /> min
        </div>

        <label class="checkbox-row">
          <input type="checkbox" id="f_hasDate" ${movie?.watchedDate || !isEdit ? "checked" : ""} />
          Gesehen am angeben
        </label>
        <input type="date" id="f_watchedDate" value="${movie?.watchedDate ? movie.watchedDate.slice(0, 10) : new Date().toISOString().slice(0, 10)}" />

        <h3>Bewertung</h3>
        <div id="ratingEditor">
          ${RATING_FIELDS.map(
            ([key, label, icon]) => `
            <div class="rating-input-row">
              <div class="rating-input-label"><span>${icon} ${label}</span><span id="val_${key}">${movie ? movie[key] : 5}/10</span></div>
              <input type="range" min="1" max="10" step="1" value="${movie ? movie[key] : 5}" id="f_${key}"
                oninput="document.getElementById('val_${key}').textContent=this.value+'/10'; updateOverallPreview();" />
            </div>`
          ).join("")}
        </div>
        <div class="overall-preview">
          <span>Gesamtbewertung</span>
          <span class="rating-badge" id="overallPreview" style="background:${ratingColor(5)}">★ 5.0</span>
        </div>

        <label>Notiz</label>
        <textarea id="f_notes" rows="4" placeholder="Deine persönlichen Gedanken...">${escapeHtml(movie?.notes || "")}</textarea>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.getElementById("saveMovieBtn").onclick = () => saveMovieForm(movie, status);
  updateOverallPreview();
}

function updateOverallPreview() {
  const sum = RATING_FIELDS.reduce((acc, [key]) => acc + Number(document.getElementById(`f_${key}`).value), 0);
  const avg = sum / RATING_FIELDS.length;
  const badge = document.getElementById("overallPreview");
  badge.textContent = `★ ${avg.toFixed(1)}`;
  badge.style.background = ratingColor(avg);
}
window.updateOverallPreview = updateOverallPreview;

async function handleCoverPick(event) {
  const file = event.target.files[0];
  if (!file) return;
  const blob = await fileToCompressedBlob(file);
  state.pendingImageBlob = blob;
  const url = URL.createObjectURL(blob);
  document.getElementById("coverPreview").innerHTML = `<img src="${url}" />`;
}
window.handleCoverPick = handleCoverPick;

function closeMovieForm() {
  const overlay = document.getElementById("movieFormOverlay");
  if (overlay) overlay.remove();
  state.pendingImageBlob = null;
}
window.closeMovieForm = closeMovieForm;

async function saveMovieForm(existingMovie, status) {
  const title = document.getElementById("f_title").value.trim();
  if (!title) {
    alert("Bitte gib einen Filmtitel ein.");
    return;
  }
  const releaseYear = Number(document.getElementById("f_year").value);
  const genre = document.getElementById("f_genre").value.trim();
  const hours = Number(document.getElementById("f_hours").value);
  const minutes = Number(document.getElementById("f_minutes").value);
  const hasDate = document.getElementById("f_hasDate").checked;
  const watchedDate = hasDate ? new Date(document.getElementById("f_watchedDate").value).toISOString() : null;
  const notes = document.getElementById("f_notes").value;

  const ratings = {};
  RATING_FIELDS.forEach(([key]) => {
    ratings[key] = Number(document.getElementById(`f_${key}`).value);
  });

  const now = new Date().toISOString();

  let movie;
  if (existingMovie) {
    movie = state.movies.find((m) => m.id === existingMovie.id);
  } else {
    movie = {
      id: uuid(),
      status,
      listIds: [],
      createdAt: now,
      imageBlob: null,
    };
  }

  Object.assign(movie, {
    title,
    releaseYear,
    genre,
    runtimeMinutes: hours * 60 + minutes,
    watchedDate,
    notes,
    ...ratings,
    updatedAt: now,
  });

  if (state.pendingImageBlob) {
    movie.imageBlob = state.pendingImageBlob;
  }

  await DB.saveMovie(stripTransient(movie));
  closeMovieForm();
  await refresh();
  if (existingMovie) openMovieDetail(existingMovie.id);
}

// ---------------------------------------------------------------------------
// FILTER SHEET
// ---------------------------------------------------------------------------
function openFilterSheet(genres, years) {
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.innerHTML = `
    <div class="sheet">
      <div class="sheet-header">
        <span>Filter & Sortierung</span>
        <button class="icon-btn" onclick="this.closest('.sheet-overlay').remove()">✕</button>
      </div>
      <div class="sheet-body filter-body">
        <label>Sortieren nach</label>
        <select id="filt_sort">
          <option value="recent" ${state.filters.sort === "recent" ? "selected" : ""}>Zuletzt hinzugefügt</option>
          <option value="alpha" ${state.filters.sort === "alpha" ? "selected" : ""}>Alphabetisch</option>
          <option value="rating" ${state.filters.sort === "rating" ? "selected" : ""}>Bewertung (hoch → niedrig)</option>
          <option value="year" ${state.filters.sort === "year" ? "selected" : ""}>Erscheinungsjahr (neu → alt)</option>
        </select>

        <label>Genre</label>
        <select id="filt_genre">
          <option value="">Alle</option>
          ${genres.map((g) => `<option value="${escapeAttr(g)}" ${state.filters.genre === g ? "selected" : ""}>${escapeHtml(g)}</option>`).join("")}
        </select>

        <label>Erscheinungsjahr</label>
        <select id="filt_year">
          <option value="">Alle</option>
          ${years.map((y) => `<option value="${y}" ${state.filters.year === y ? "selected" : ""}>${y}</option>`).join("")}
        </select>

        <label>Mindestbewertung: <span id="minRatingLabel">${state.filters.minRating}</span></label>
        <input type="range" min="0" max="10" step="0.5" value="${state.filters.minRating}" id="filt_minRating"
          oninput="document.getElementById('minRatingLabel').textContent=this.value" />

        <button class="btn-secondary full" onclick="resetFilters()">Filter zurücksetzen</button>
        <button class="btn-primary full" onclick="applyFilters()">Anwenden</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
}
window.openFilterSheet = openFilterSheet;

function applyFilters() {
  state.filters.sort = document.getElementById("filt_sort").value;
  state.filters.genre = document.getElementById("filt_genre").value || null;
  const y = document.getElementById("filt_year").value;
  state.filters.year = y ? Number(y) : null;
  state.filters.minRating = Number(document.getElementById("filt_minRating").value);
  document.querySelector(".sheet-overlay").remove();
  render();
}
window.applyFilters = applyFilters;

function resetFilters() {
  state.filters = { genre: null, year: null, minRating: 0, sort: "recent" };
  document.querySelector(".sheet-overlay").remove();
  render();
}
window.resetFilters = resetFilters;

// ---------------------------------------------------------------------------
// ACTION SHEET (generic small menu)
// ---------------------------------------------------------------------------
function showActionSheet(actions) {
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay action";
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };
  overlay.innerHTML = `
    <div class="action-sheet">
      ${actions
        .map(
          (a, i) => `<button class="action-item ${a.destructive ? "destructive" : ""}" data-i="${i}">${a.label}</button>`
        )
        .join("")}
      <button class="action-item cancel" id="actionCancel">Abbrechen</button>
    </div>`;
  document.body.appendChild(overlay);
  actions.forEach((a, i) => {
    overlay.querySelector(`[data-i="${i}"]`).onclick = () => {
      overlay.remove();
      a.action();
    };
  });
  document.getElementById("actionCancel").onclick = () => overlay.remove();
}

// ---------------------------------------------------------------------------
// HTML ESCAPING HELPERS
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;");
}
