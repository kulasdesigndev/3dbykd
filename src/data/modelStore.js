const DATABASE_NAME = "3d-by-kd-models";
const MODEL_STORE_NAME = "models";
const THUMBNAIL_STORE_NAME = "thumbnails";
const DATABASE_VERSION = 2;

function openModelDatabase() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(MODEL_STORE_NAME)) {
        database.createObjectStore(MODEL_STORE_NAME, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(THUMBNAIL_STORE_NAME)) {
        database.createObjectStore(THUMBNAIL_STORE_NAME, { keyPath: "id" });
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
  const transaction = database.transaction(MODEL_STORE_NAME, "readwrite");
  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Could not save the 3D model."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving the 3D model was cancelled."));
  });
  try {
    transaction.objectStore(MODEL_STORE_NAME).put({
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
    const transaction = database.transaction(MODEL_STORE_NAME, "readonly");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not load the 3D model."));
    });
    const request = transaction.objectStore(MODEL_STORE_NAME).get(id);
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
    const transaction = database.transaction(MODEL_STORE_NAME, "readwrite");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not remove the 3D model."));
    });
    transaction.objectStore(MODEL_STORE_NAME).delete(id);
    await completion;
  } finally {
    database.close();
  }
}

export async function saveThumbnailFile(file) {
  const database = await openModelDatabase();
  const id = window.crypto?.randomUUID?.() || `thumbnail-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const transaction = database.transaction(THUMBNAIL_STORE_NAME, "readwrite");
  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Could not save the product thumbnail."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving the product thumbnail was cancelled."));
  });
  try {
    transaction.objectStore(THUMBNAIL_STORE_NAME).put({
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

export async function readThumbnailFile(id) {
  const database = await openModelDatabase();
  try {
    const transaction = database.transaction(THUMBNAIL_STORE_NAME, "readonly");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not load the product thumbnail."));
    });
    const request = transaction.objectStore(THUMBNAIL_STORE_NAME).get(id);
    const result = await Promise.all([
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("Could not read the product thumbnail."));
      }),
      completion,
    ]);
    return result[0]?.file || null;
  } finally {
    database.close();
  }
}

export async function deleteThumbnailFile(id) {
  if (!id) return;
  const database = await openModelDatabase();
  try {
    const transaction = database.transaction(THUMBNAIL_STORE_NAME, "readwrite");
    const completion = new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not remove the product thumbnail."));
    });
    transaction.objectStore(THUMBNAIL_STORE_NAME).delete(id);
    await completion;
  } finally {
    database.close();
  }
}
