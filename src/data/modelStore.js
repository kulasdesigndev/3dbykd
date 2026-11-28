const DATABASE_NAME = "3d-by-kd-models";
const STORE_NAME = "models";
const DATABASE_VERSION = 1;

function openModelDatabase() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open model storage."));
    request.onblocked = () => reject(new Error("Model storage is blocked by another open tab."));
  });
}

export async function saveModelFile(file) {
  const database = await openModelDatabase();
  const id = window.crypto?.randomUUID?.() || `model-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const transaction = database.transaction(STORE_NAME, "readwrite");
  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Could not save the 3D model."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving the 3D model was cancelled."));
  });
  try {
    transaction.objectStore(STORE_NAME).put({
      id,
      file,
      name: file.name,
      type: file.type,
      lastModified: file.lastModified,
    });
    await completion;
    return id;
  } finally {
    database.close();
  }
}

export async function readModelFile(id) {
  const database = await openModelDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not load the 3D model."));
    });
    const request = transaction.objectStore(STORE_NAME).get(id);
    const result = await Promise.all([
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("Could not read the 3D model."));
      }),
      completion,
    ]);
    return result[0];
  } finally {
    database.close();
  }
}

export async function deleteModelFile(id) {
  if (!id) return;
  const database = await openModelDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not remove the 3D model."));
    });
    transaction.objectStore(STORE_NAME).delete(id);
    await completion;
  } finally {
    database.close();
  }
}
