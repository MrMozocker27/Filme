// utils.js
// Hilfsfunktionen: Bildkomprimierung, Base64-Konvertierung, Export/Import.

function fileToCompressedBlob(file, maxDimension = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          resolve(blob);
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    if (!blob) return resolve(null);
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mime = "image/jpeg") {
  if (!base64) return null;
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mime });
}

function formatRuntime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

function overallRating(movie) {
  const sum =
    movie.plotRating +
    movie.actingRating +
    movie.tensionRating +
    movie.atmosphereRating +
    movie.musicRating +
    movie.cinematographyRating;
  return sum / 6;
}

function ratingColor(rating) {
  if (rating >= 8.5) return "#4CAF50";
  if (rating >= 6.5) return "#E0C341";
  if (rating >= 4) return "#E08A34";
  return "#E0503C";
}

async function exportLibrary() {
  const movies = await DB.getAllMovies();
  const lists = await DB.getAllLists();

  const listsById = new Map(lists.map((l) => [l.id, l.name]));

  const movieExports = [];
  for (const m of movies) {
    const imageBase64 = await blobToBase64(m.imageBlob);
    const listNames = (m.listIds || []).map((id) => listsById.get(id)).filter(Boolean);
    const { imageBlob, listIds, ...rest } = m;
    movieExports.push({ ...rest, imageBase64, listNames });
  }

  const payload = {
    exportVersion: 1,
    exportDate: new Date().toISOString(),
    movies: movieExports,
    lists,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const fileName = `FilmBibliothek_Backup_${new Date()
    .toISOString()
    .slice(0, 16)
    .replace(/[:T]/g, "-")}.json`;

  if (navigator.canShare && navigator.canShare({ files: [new File([blob], fileName)] })) {
    try {
      await navigator.share({
        files: [new File([blob], fileName, { type: "application/json" })],
        title: "Film-Bibliothek Backup",
      });
      return { shared: true };
    } catch (e) {
      // Nutzer hat abgebrochen oder Share fehlgeschlagen -> Fallback unten
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { shared: false };
}

async function importLibrary(file) {
  const text = await file.text();
  const payload = JSON.parse(text);

  const existingLists = await DB.getAllLists();
  const listsByName = new Map(existingLists.map((l) => [l.name, l]));

  for (const listExport of payload.lists || []) {
    if (!listsByName.has(listExport.name)) {
      const newList = { id: listExport.id || uuid(), name: listExport.name, createdAt: listExport.createdAt || new Date().toISOString() };
      await DB.saveList(newList);
      listsByName.set(newList.name, newList);
    }
  }

  let count = 0;
  for (const me of payload.movies || []) {
    const imageBlob = me.imageBase64 ? base64ToBlob(me.imageBase64) : undefined;
    const movie = {
      id: me.id || uuid(),
      title: me.title,
      imageBlob: imageBlob || null,
      releaseYear: me.releaseYear,
      genre: me.genre,
      runtimeMinutes: me.runtimeMinutes,
      watchedDate: me.watchedDate || null,
      notes: me.notes || "",
      plotRating: me.plotRating,
      actingRating: me.actingRating,
      tensionRating: me.tensionRating,
      atmosphereRating: me.atmosphereRating,
      musicRating: me.musicRating,
      cinematographyRating: me.cinematographyRating,
      status: me.status || "watched",
      listIds: (me.listNames || []).map((name) => listsByName.get(name)?.id).filter(Boolean),
      createdAt: me.createdAt || new Date().toISOString(),
      updatedAt: me.updatedAt || new Date().toISOString(),
    };
    await DB.saveMovie(movie);
    count++;
  }

  return { movieCount: count, listCount: (payload.lists || []).length };
}
