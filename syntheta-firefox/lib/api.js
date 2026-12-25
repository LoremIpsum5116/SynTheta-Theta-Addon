/*
 * Theta API client for the companion extension.
 *
 * Auth rides the browser's own `_t` session cookie: its value IS the raw
 * session token, readable via browser.cookies despite HttpOnly, and bearer
 * requests are exempt from Theta's CSRF guard (X-Theta-Client + Origin).
 * Plain script (no modules) so it loads in both the background event page
 * and the popup via <script>.
 */
(function () {
  "use strict";

  const BASE = "https://app.theta.dk/api/v1";
  const CLIENT = "theta-companion/1.0";

  async function token() {
    try {
      const c = await browser.cookies.get({ url: "https://app.theta.dk", name: "_t" });
      if (c && c.value) return c.value;
    } catch {
      /* cookies API unavailable here — Chrome hides it from content scripts */
    }
    // Fall back to the background, which always has the cookies API.
    try {
      const r = await browser.runtime.sendMessage({ type: "get-token" });
      return r && r.token ? r.token : null;
    } catch {
      return null;
    }
  }

  async function request(method, path, opts) {
    const o = opts || {};
    const t = await token();
    const url = new URL(BASE + path);
    if (o.query) {
      for (const [k, v] of Object.entries(o.query)) {
        if (v !== null && v !== undefined) url.searchParams.set(k, String(v));
      }
    }
    const headers = { "X-Theta-Client": CLIENT, Accept: "application/json" };
    if (t) headers["Authorization"] = "Bearer " + t;
    if (o.body !== undefined && o.body !== null) headers["Content-Type"] = "application/json";
    if (o.idempotencyKey) headers["Idempotency-Key"] = o.idempotencyKey;

    let res;
    try {
      res = await fetch(url.toString(), {
        method,
        headers,
        body: o.body !== undefined && o.body !== null ? JSON.stringify(o.body) : undefined,
        credentials: "omit",
      });
    } catch (e) {
      return { ok: false, status: 0, networkError: true, data: null, meta: null, error: { code: "network" } };
    }

    if (res.status === 204) return { ok: true, status: 204, data: null, meta: null, error: null };
    let json = null;
    try {
      json = await res.json();
    } catch {
      /* non-JSON */
    }
    return {
      ok: res.ok,
      status: res.status,
      data: json && json.data !== undefined ? json.data : null,
      meta: json && json.meta !== undefined ? json.meta : null,
      error: json && json.error !== undefined ? json.error : json && json.code ? json : null,
      twoStepRequired:
        res.status === 403 &&
        !!(json && (json.code === "twoStepRequired" || (json.error && json.error.code === "twoStepRequired"))),
    };
  }

  const api = {
    BASE,
    request,
    token,

    me: () => request("GET", "/me"),

    notifications: (limit) => request("GET", "/notifications", { query: { limit: limit || 10 } }),

    sessions: () => request("GET", "/sessions"),
    revokeSession: (id) => request("DELETE", "/sessions/" + encodeURIComponent(id)),

    patchMe: (body) => request("PATCH", "/me", { body }),

    feed: (opts) =>
      request("GET", "/feed", {
        query: { sort: "newest", limit: (opts && opts.limit) || 5, ifChanged: opts && opts.ifChanged },
      }),

    event: (id) => request("GET", "/events/" + encodeURIComponent(id)),

    legacyId: (kind, old) =>
      request("GET", "/legacy-ids/" + encodeURIComponent(kind) + "/" + encodeURIComponent(old)),

    bookmarks: (cursor) => request("GET", "/me/bookmarks", { query: { limit: 50, cursor } }),

    createDataExport: () =>
      request("POST", "/me/data-exports", {
        body: {},
        idempotencyKey: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
      }),
  };

  globalThis.ThetaAPI = api;
})();
