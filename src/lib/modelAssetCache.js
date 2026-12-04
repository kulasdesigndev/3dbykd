export const MODEL_CACHE_NAME = "3dbykd-models-v1";

const MODEL_CACHE_CONSENT_COOKIE = "3dbykd-model-cache";
const MAX_CACHED_MODEL_BYTES = 75 * 1024 * 1024;

function hasModelCacheConsent() {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === `${MODEL_CACHE_CONSENT_COOKIE}=allow`);
}

export async function fetchModelAsset(url, signal) {
  if (!("caches" in window) || !hasModelCacheConsent()) {
    return fetch(url, { signal });
  }

  let cache;
  try {
    cache = await window.caches.open(MODEL_CACHE_NAME);
    const cachedResponse = await cache.match(url);
    if (cachedResponse) return cachedResponse;
  } catch (cacheError) {
    console.warn("The saved 3D model cache is unavailable; loading the model from the network.", cacheError);
    return fetch(url, { signal });
  }

  const response = await fetch(url, { signal });
  const contentLength = response.headers.get("content-length");
  const size = contentLength ? Number(contentLength) : Number.NaN;
  if (
    !response.ok
    || response.type === "opaque"
    || !Number.isFinite(size)
    || size > MAX_CACHED_MODEL_BYTES
    || !hasModelCacheConsent()
  ) {
    return response;
  }

  try {
    await cache.put(url, response.clone());
  } catch (cacheError) {
    console.warn("The 3D model loaded but could not be saved for repeat viewing.", cacheError);
  }
  return response;
}

export async function clearCachedModelAssets() {
  if (!("caches" in window)) return;
  await window.caches.delete(MODEL_CACHE_NAME);
}
