const CACHE_PREFIX = "3dbykd-static-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-v1`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-v1`;
const SHELL_URL = new URL("index.html", self.registration.scope).href;
const ASSETS_PATH = new URL("assets/", self.registration.scope).pathname;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.add(SHELL_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, ASSET_CACHE].includes(name))
          .map((name) => caches.delete(name)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetchPageOrCachedShell(request));
    return;
  }

  if (url.pathname.startsWith(ASSETS_PATH)) {
    event.respondWith(fetchAssetOrCached(request));
  }
});

async function fetchPageOrCachedShell(request) {
  let response;
  try {
    response = await fetch(request);
  } catch (networkError) {
    const cachedShell = await caches.match(SHELL_URL, {cacheName: SHELL_CACHE});
    if (cachedShell) return cachedShell;
    throw networkError;
  }

  if (response.ok) {
    try {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put(SHELL_URL, response.clone());
    } catch (cacheError) {
      console.warn("The page loaded but could not be saved for offline use.", cacheError);
    }
  }
  return response;
}

async function fetchAssetOrCached(request) {
  let cachedAsset;
  try {
    cachedAsset = await caches.match(request, {cacheName: ASSET_CACHE});
  } catch (cacheError) {
    console.warn("The static asset cache is unavailable; loading the file from the network.", cacheError);
  }
  if (cachedAsset) return cachedAsset;

  const response = await fetch(request);
  if (response.ok) {
    try {
      const cache = await caches.open(ASSET_CACHE);
      await cache.put(request, response.clone());
    } catch (cacheError) {
      console.warn("The static asset loaded but could not be cached.", cacheError);
    }
  }
  return response;
}
