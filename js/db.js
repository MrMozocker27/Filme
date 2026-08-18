// db.js
// Leichte IndexedDB-Wrapper-Schicht. Keine externen Bibliotheken, damit die App
// zu 100% offline funktioniert. Speichert Filme (inkl. Cover als Blob) und Listen.

const DB_NAME = "MovieLibraryDB";
const DB_VERSION = 1;

let dbInstance = null;

function openDB() {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("movies")) {
        const store = db.createObjectStore("movies", { keyPath: "id" });
        store.createIndex("status", "status", { unique: false });
      }
      if (!db.objectStoreNames.contains("lists")) {
        db.createObjectStore("lists", { keyPath: "id" });
      }
    };
    req.onsuccess = (e) => {
      dbInstance = e.target.result;
      resolve(dbInstance);
    };
    req.onerror = (e) => reject(e.target.error);
  });
}

function tx(storeName, mode) {
  return openDB().then((db) => db.transaction(storeName, mode).objectStore(storeName));
}

const DB = {
  // ---------- Movies ----------
  async getAllMovies() {
    const store = await tx("movies", "readonly");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  async getMovie(id) {
    const store = await tx("movies", "readonly");
    return new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  async saveMovie(movie) {
    const store = await tx("movies", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(movie);
      req.onsuccess = () => resolve(movie);
      req.onerror = () => reject(req.error);
    });
  },

  async deleteMovie(id) {
    const store = await tx("movies", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  // ---------- Lists ----------
  async getAllLists() {
    const store = await tx("lists", "readonly");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  async saveList(list) {
    const store = await tx("lists", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(list);
      req.onsuccess = () => resolve(list);
      req.onerror = () => reject(req.error);
    });
  },

  async deleteList(id) {
    const store = await tx("lists", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
};

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
