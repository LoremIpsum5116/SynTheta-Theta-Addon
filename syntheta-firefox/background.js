/*
 * Background event page (Firefox MV3: scripts, not service_worker).
 * In Chrome MV3 this same file runs as a service worker: importScripts
 * pulls in the lib files the Firefox manifest lists as background scripts,
 * and the shim below aliases `chrome` to `browser`.
 *
 * Owns: unread badge, feed polling with quiet hours + muted keywords,
 * auto-dark schedule, data-export reminder. The popup talks to the API
 * directly; the background only does the time-based work.
 */
if (typeof importScripts === "function") {
  importScripts("lib/api.js", "lib/settings-store.js");
}
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}

(function () {
  "use strict";

  const DEFAULTS = {
    notifier: true,
    quietFrom: "23:00",
    quietTo: "07:30",
    mutedKeywords: [],
    autoDark: false,
    autoDarkFrom: "22:00",
    autoDarkTo: "07:00",
    exportReminder: false,
    lastExportAt: 0,
    lastExportRemindedAt: 0,
    feedState: null,
    lastSeenPostId: 0,
    template: "classic",
    customCss: "",
    font: "system",
    accentColor: "",
    enabledModules: ["keyboardnav", "draftsync", "legacylinks"],
    modules: {},
  };

  async function getSettings() {
    const stored = globalThis.ThetaSettings ? await ThetaSettings.read() : null;
    return Object.assign({}, DEFAULTS, stored || {});
  }

  async function saveSettings(patch) {
    const s = await getSettings();
    const next = Object.assign({}, s, patch);
    if (globalThis.ThetaSettings) {
      await ThetaSettings.write(next);
    } else {
      try {
        await browser.storage.sync.set({ settings: next });
      } catch {
        await browser.storage.local.set({ settings: next });
      }
    }
    return next;
  }

  function inQuietHours(s, now) {
    const d = now || new Date();
    const mins = d.getHours() * 60 + d.getMinutes();
    const [fh, fm] = s.quietFrom.split(":").map(Number);
    const [th, tm] = s.quietTo.split(":").map(Number);
    const from = fh * 60 + fm;
    const to = th * 60 + tm;
    return from <= to ? mins >= from && mins < to : mins >= from || mins < to;
  }

  function setBadge(count) {
    const act = browser.action || browser.browserAction;
    if (!act) return;
    if (count > 0) {
      act.setBadgeText({ text: count > 99 ? "99+" : String(count) });
      act.setBadgeBackgroundColor({ color: "#6e31ff" });
    } else {
      act.setBadgeText({ text: "" });
    }
  }

  function postMatchesMuted(post, keywords) {
    if (!keywords.length) return false;
    const hay = [post.title, post.excerpt, post.body]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return keywords.some((k) => hay.includes(k.toLowerCase()));
  }

  function extractPost(entry) {
    if (!entry) return null;
    return entry.post || entry;
  }

  async function poll() {
    const s = await getSettings();

    const me = await ThetaAPI.me();
    if (me.ok && me.data && me.data.badges) {
      setBadge(me.data.badges.unreadNotificationCount || 0);
    } else if (me.status === 401) {
      setBadge(0);
      return;
    }

    if (!s.notifier || inQuietHours(s)) return;

    const feed = await ThetaAPI.feed({ limit: 5, ifChanged: s.feedState || undefined });
    if (!feed.ok || !Array.isArray(feed.data) || feed.data.length === 0) return;

    const newState = feed.meta && feed.meta.state ? feed.meta.state : s.feedState;
    const posts = feed.data.map(extractPost).filter((p) => p && p.id != null);
    const newestId = posts.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0);

    if (s.lastSeenPostId > 0) {
      const fresh = posts
        .filter((p) => Number(p.id) > s.lastSeenPostId)
        .filter((p) => !postMatchesMuted(p, s.mutedKeywords))
        .slice(0, 3);
      for (const p of fresh) {
        browser.notifications.create({
          type: "basic",
          iconUrl: browser.runtime.getURL("icons/icon96.png"),
          title: p.title || "Nyt opslag på Theta",
          message: p.excerpt || (p.body ? String(p.body).slice(0, 140) : ""),
        });
      }
    }

    await saveSettings({
      feedState: newState,
      lastSeenPostId: Math.max(s.lastSeenPostId, newestId),
    });
  }

  async function autoDark() {
    const s = await getSettings();
    if (!s.autoDark) return;
    const d = new Date();
    const mins = d.getHours() * 60 + d.getMinutes();
    const [fh, fm] = s.autoDarkFrom.split(":").map(Number);
    const [th, tm] = s.autoDarkTo.split(":").map(Number);
    const from = fh * 60 + fm;
    const to = th * 60 + tm;
    const dark = from <= to ? mins >= from && mins < to : mins >= from || mins < to;

    const me = await ThetaAPI.me();
    const current = me.ok && me.data ? me.data.theme : null;
    const want = dark ? "dark" : "light";
    if (current && current !== want) {
      await ThetaAPI.patchMe({ theme: want });
    }
  }

  async function exportReminder() {
    const s = await getSettings();
    if (!s.exportReminder) return;
    const ninetyDays = 90 * 24 * 3600 * 1000;
    const now = Date.now();
    if (now - s.lastExportAt < ninetyDays && now - s.lastExportRemindedAt < ninetyDays) return;
    if (now - s.lastExportRemindedAt < 3 * 24 * 3600 * 1000) return;
    browser.notifications.create({
      type: "basic",
      iconUrl: browser.runtime.getURL("icons/icon96.png"),
      title: "Theta: tid for et dataexport?",
      message: "Det er over 90 dage siden dit sidste. Du kan bestille ét fra SynTheta.",
    });
    await saveSettings({ lastExportRemindedAt: now });
  }

  browser.alarms.create("theta-poll", { periodInMinutes: 1 });
  browser.alarms.create("theta-autodark", { periodInMinutes: 15 });
  browser.alarms.create("theta-export", { periodInMinutes: 720 });

  browser.alarms.onAlarm.addListener((a) => {
    if (a.name === "theta-poll") poll().catch(() => {});
    else if (a.name === "theta-autodark") autoDark().catch(() => {});
    else if (a.name === "theta-export") exportReminder().catch(() => {});
  });

  browser.runtime.onInstalled.addListener(() => {
    poll().catch(() => {});
  });
  browser.runtime.onStartup.addListener(() => {
    poll().catch(() => {});
  });

  browser.notifications.onClicked.addListener((id) => {
    browser.tabs.create({ url: "https://app.theta.dk/" });
  });

  // Popup asks the background to refresh the badge after e.g. revoking sessions.
  // The opentabs feature asks for a new tab (feed click → background tab).
  // Content scripts may also ask for the session token: Chrome does not expose
  // the cookies API to content scripts (Firefox does), so the panel's API
  // calls route their token read through here.
  browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === "refresh-badge") return poll().catch(() => {});
    if (msg && msg.type === "get-token") {
      ThetaAPI.token().then((t) => sendResponse({ token: t || null }));
      return true; // async sendResponse
    }
    if (msg && msg.type === "open-tab" && typeof msg.url === "string") {
      const url = new URL(msg.url, "https://app.theta.dk/");
      if (url.hostname === "app.theta.dk" || url.hostname === "theta.dk") {
        browser.tabs.create({ url: url.href, active: msg.active === false ? false : true });
      }
      return undefined;
    }
    return undefined;
  });
})();
