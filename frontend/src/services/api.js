// Lightweight fetch-based API client with the same call shape the pages
// already use (api.get/post/put/delete -> { data }, errors expose
// error.response.data.message). Dropping axios removes it from the
// initial bundle entirely.
const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_URL =
  import.meta.env.VITE_API_URL ||
  (isLocal ? 'http://localhost:8000/api' : 'https://livestream-tx94.onrender.com/api');

// The production API can take a while to wake from sleep, so allow a
// generous window instead of failing the first request of the day.
const TIMEOUT_MS = 60000;

async function request(method, path, body, config = {}, isRetry = false) {
  const url = new URL(`${API_URL}${path}`);
  if (config.params) {
    for (const [key, value] of Object.entries(config.params)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
  }

  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('fmcs_token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    // One automatic retry for safe GETs: the first attempt often just
    // wakes a sleeping server, and the retry then succeeds quickly.
    if (method === 'GET' && !isRetry) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return request(method, path, body, config, true);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.response = { status: response.status, data };
    throw error;
  }
  return { data, status: response.status };
}

// Short-lived cache + in-flight dedupe for public list endpoints, so
// moving between Scores / Table / Teams (or several components asking
// for the same list at once) does not refetch from a slow backend.
// Any mutation clears it, so data is never stale after a change.
const CACHEABLE = ['/competitions', '/teams', '/fixtures', '/referees'];
const CACHE_TTL_MS = 20000;
const getCache = new Map();
const inFlight = new Map();

function cacheKey(path, config) {
  const params = config?.params ? JSON.stringify(config.params) : '';
  return `${path}?${params}`;
}

function cachedGet(path, config) {
  if (config?.noCache || !CACHEABLE.some((prefix) => path.startsWith(prefix))) {
    return request('GET', path, undefined, config);
  }
  const key = cacheKey(path, config);
  const hit = getCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return Promise.resolve(hit.result);
  }
  if (inFlight.has(key)) return inFlight.get(key);
  const promise = request('GET', path, undefined, config)
    .then((result) => {
      getCache.set(key, { at: Date.now(), result });
      return result;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

function mutate(method, path, body, config) {
  getCache.clear();
  return request(method, path, body, config);
}

const api = {
  get: cachedGet,
  post: (path, body, config) => mutate('POST', path, body ?? {}, config),
  put: (path, body, config) => mutate('PUT', path, body ?? {}, config),
  patch: (path, body, config) => mutate('PATCH', path, body ?? {}, config),
  delete: (path, config) => mutate('DELETE', path, undefined, config),
};

export default api;
export { API_URL };
