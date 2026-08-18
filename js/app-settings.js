// app-settings.js
// Einstellungen: Übersicht, Datenexport/-import.

function renderSettings() {
  const watchedCount = state.movies.filter((m) => m.status === "watched").length;
  const watchlistCount = state.movies.filter((m) => m.status === "watchlist").length;

  return `
    <header class="topbar"><h1>Einstellungen</h1></header>
    <div class="settings-page">
      <div class="settings-section">
        <button class="settings-row" onclick="handleExport()">
          <span>⬆️ Daten exportieren</span><span class="chevron">›</span>
        </button>
        <button class="settings-row" onclick="document.getElementById('importInput').click()">
          <span>⬇️ Daten importieren</span><span class="chevron">›</span>
        </button>
        <input type="file" id="importInput" accept="application/json" style="display:none" onchange="handleImport(event)" />
      </div>

      <div class="settings-section">
        <div class="settings-row static"><span>Filme in Bibliothek</span><span class="muted">${watchedCount}</span></div>
        <div class="settings-row static"><span>Filme in Watchlist</span><span class="muted">${watchlistCount}</span></div>
        <div class="settings-row static"><span>Eigene Listen</span><span class="muted">${state.lists.length}</span></div>
      </div>

      <p class="settings-note">
        Alle Daten – inklusive Filmcover – werden ausschließlich lokal in diesem
        Browser auf deinem iPhone gespeichert. Es gibt keine Cloud-Synchronisation
        und keinen Account. Nutze "Daten exportieren", um regelmäßig ein Backup zu
        erstellen (z.B. in die Dateien-App oder per AirDrop). Wichtig: Lösche die
        App/den Browser-Cache nicht, ohne vorher ein Backup zu erstellen – sonst
        gehen deine Filme verloren.
      </p>
    </div>
  `;
}

async function handleExport() {
  const btn = event.currentTarget;
  const originalText = btn.innerHTML;
  btn.innerHTML = "<span>⏳ Exportiere...</span>";
  try {
    const result = await exportLibrary();
    if (!result.shared) {
      showToast("Backup wurde heruntergeladen.");
    }
  } catch (e) {
    alert("Export fehlgeschlagen: " + e.message);
  } finally {
    btn.innerHTML = originalText;
  }
}
window.handleExport = handleExport;

async function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const result = await importLibrary(file);
    await refresh();
    alert(`${result.movieCount} Filme und ${result.listCount} Listen wurden erfolgreich importiert.`);
  } catch (e) {
    alert("Import fehlgeschlagen: " + e.message);
  }
  event.target.value = "";
}
window.handleImport = handleImport;

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}
