// ============================================================================
// CUSTOM .VRM ANIME AVATAR STORAGE (IndexedDB)
// Lets players import ANY VRoid Studio / BOOTH .vrm anime avatar in 1 click
// and keep it saved locally across page refreshes (no 5MB localStorage limit!).
// ============================================================================

const DB_NAME = "worldmates-custom-vrm-v1";
const STORE_NAME = "avatars";
const objectUrlCache = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not supported in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Unable to open custom avatar database."));
  });
}

export async function listCustomVrms() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result || []).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
        resolve(rows.map(r => ({
          id: r.id,
          name: r.name,
          fileName: r.fileName,
          sizeBytes: r.sizeBytes,
          addedAt: r.addedAt
        })));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomVrm(file, customName) {
  if (!file) throw new Error("Please select a .vrm file.");
  const lower = (file.name || "").toLowerCase();
  if (!lower.endsWith(".vrm")) throw new Error("Only .vrm anime avatar files are supported (export from VRoid Studio or BOOTH).");
  if (file.size > 65 * 1024 * 1024) throw new Error("This .vrm file is over 65 MB — try exporting a lighter avatar.");

  const buffer = await file.arrayBuffer();
  const baseName = String(customName || file.name.replace(/\.vrm$/i, "") || "My VRM Avatar").trim().slice(0, 26);
  const id = `custom-vrm:${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    name: baseName,
    fileName: file.name,
    sizeBytes: file.size,
    addedAt: Date.now(),
    buffer
  };
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Could not save .vrm avatar."));
  });
  const url = URL.createObjectURL(new Blob([buffer], { type: "model/gltf-binary" }));
  objectUrlCache.set(id, url);
  return { id, name: record.name, fileName: record.fileName, sizeBytes: record.sizeBytes, url };
}

export async function getCustomVrmUrl(id) {
  if (objectUrlCache.has(id)) return objectUrlCache.get(id);
  const db = await openDb();
  const record = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  if (!record?.buffer) return null;
  const url = URL.createObjectURL(new Blob([record.buffer], { type: "model/gltf-binary" }));
  objectUrlCache.set(id, url);
  return url;
}

export async function deleteCustomVrm(id) {
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
