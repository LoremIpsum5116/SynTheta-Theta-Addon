/*
 * Content script for app.theta.dk (and theta.dk for the legacy rewriter).
 *
 * Two jobs only:
 *  1. apply the chosen appearance (template + typeface + accent + custom CSS)
 *  2. boot and live-sync the feature modules (see lib/feature-kit.js)
 *
 * All actual behaviour lives in features/*.js as toggleable modules.
 */
(function () {
  "use strict";

  const DEFAULT_ENABLED = ["keyboardnav", "draftsync", "legacylinks"];

  async function getSettings() {
    if (globalThis.ThetaSettings) {
      const s = await ThetaSettings.read();
      return s || {};
    }
    try {
      const stored = await browser.storage.sync.get("settings");
      if (stored && stored.settings) return stored.settings;
    } catch {
      /* fall through */
    }
    try {
      const stored = await browser.storage.local.get("settings");
      return (stored && stored.settings) || {};
    } catch {
      return {};
    }
  }

  /* ---------- appearance ---------- */

  function applyLook(s) {
    const root = document.documentElement;
    Array.from(root.classList)
      .filter(
        (c) =>
          c.startsWith("theta-tpl-") || c.startsWith("theta-font-") || c === "theta-accent"
      )
      .forEach((c) => root.classList.remove(c));

    const tplId = s.template || "classic";
    const tpl = globalThis.THETA_TEMPLATES && globalThis.THETA_TEMPLATES[tplId];
    const fontId = s.font || "system";
    const font = globalThis.THETA_FONTS && globalThis.THETA_FONTS[fontId];
    const accent = globalThis.THETA_ACCENT_CSS
      ? globalThis.THETA_ACCENT_CSS(s.accentColor)
      : "";

    // Order matters: template → accent → font → custom CSS, so each later
    // layer can override the one before it.
    let css = (tpl && tpl.css) || "";
    if (accent) css += "\n" + accent;
    if (font && font.css) css += "\n" + font.css;
    if (s.customCss) css += "\n" + s.customCss;
    // Test-tilstand: make filtered/seen cards unmissable (outline + label)
    // instead of hiding/dimming them — gated on :root.theta-debug so it is
    // inert unless the user enables it in the panel.
    css +=
      "\n:root.theta-debug .theta-filtered{display:block !important;opacity:1 !important;" +
      "filter:none !important;outline:3px solid #e0245e;outline-offset:2px;position:relative;}" +
      ":root.theta-debug .theta-filtered::before{content:'FILTRET';position:absolute;top:6px;right:10px;" +
      "background:#e0245e;color:#fff;font:700 10px/1 system-ui,sans-serif;padding:3px 7px;" +
      "border-radius:6px;z-index:60;}" +
      ":root.theta-debug .theta-seen{opacity:1 !important;outline:3px solid #f5a623;" +
      "outline-offset:2px;position:relative;}" +
      ":root.theta-debug .theta-seen::before{content:'SET';position:absolute;top:6px;right:10px;" +
      "background:#f5a623;color:#111;font:700 10px/1 system-ui,sans-serif;padding:3px 7px;" +
      "border-radius:6px;z-index:60;}" +
      ":root.theta-debug .theta-seen-fresh{outline:3px solid #3b82f6;outline-offset:2px;position:relative;}" +
      ":root.theta-debug .theta-seen-fresh::before{content:'NY-SET';position:absolute;top:6px;right:10px;" +
      "background:#3b82f6;color:#fff;font:700 10px/1 system-ui,sans-serif;padding:3px 7px;" +
      "border-radius:6px;z-index:60;}";

    let style = document.getElementById("theta-companion-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "theta-companion-style";
      document.documentElement.appendChild(style);
    }
    style.textContent = css;

    if (tpl && tpl.css) root.classList.add("theta-tpl-" + tplId);
    if (font && font.css) root.classList.add("theta-font-" + fontId);
    if (accent) root.classList.add("theta-accent");
    root.classList.toggle("theta-debug", !!s.debugMode);
  }

  /* ---------- feature modules ---------- */

  function enabledListOf(s) {
    const base = Array.isArray(s.enabledModules) ? s.enabledModules.slice() : DEFAULT_ENABLED.slice();
    // Auto-modules (no toggle, e.g. toasts) always run.
    if (globalThis.ThetaFeatures) {
      for (const id of ThetaFeatures.ids()) {
        const f = ThetaFeatures.get(id);
        if (f && f.auto && !base.includes(id)) base.push(id);
      }
    }
    return base;
  }

  function prefsOf(s, id) {
    return (s.modules && s.modules[id]) || {};
  }

  // JSON signature of each running module's prefs; a changed signature
  // means stop + start (XKit's default restart semantics).
  const prefSigs = new Map();

  async function syncFeatures(s) {
    if (!globalThis.ThetaFeatures) return;
    const enabled = enabledListOf(s);
    await ThetaFeatures.sync(enabled, (id) => prefsOf(s, id));

    for (const id of ThetaFeatures.ids()) {
      const isOn = enabled.includes(id) && ThetaFeatures.isRunning(id);
      const sig = isOn ? JSON.stringify(prefsOf(s, id)) : null;
      const old = prefSigs.get(id);
      if (isOn && old !== undefined && old !== sig) {
        await ThetaFeatures.stop(id);
        await ThetaFeatures.start(id, prefsOf(s, id));
      }
      if (isOn) prefSigs.set(id, sig);
      else prefSigs.delete(id);
    }
  }

  /* ---------- boot ---------- */

  (async () => {
    const s = await getSettings();
    applyLook(s);
    await syncFeatures(s);
    if (globalThis.ThetaFeatures) {
      let ver = "";
      try {
        ver = " v" + browser.runtime.getManifest().version;
      } catch {
        /* ignore */
      }
      console.info(
        "[syntheta]" + ver + " boot — " +
          ThetaFeatures.ids().length +
          " modules registered, running: [" +
          ThetaFeatures.ids().filter((id) => ThetaFeatures.isRunning(id)).join(", ") +
          "]"
        );
    }
    diag(s);
  })();

  // Temporary self-diagnostic: prints the facts that decide whether the
  // seen/feedfilter modules can work, straight to the page console.
  // Two snapshots (4 s and 10 s) so late-rendering feeds are covered.
  function diag(s, label) {
    const snap = async (n) => {
      const roots =
        globalThis.ThetaFeatures && ThetaFeatures.cardRoots
          ? ThetaFeatures.cardRoots().length
          : -1;
      let seenCount = -1;
      try {
        const got = await browser.storage.local.get("thetaSeenIds");
        seenCount = ((got && got.thetaSeenIds) || []).length;
      } catch {
        /* ignore */
      }
      console.info(
        "[syntheta] diag" + n + (label ? " (" + label + ")" : "") +
          " — enabled: " + JSON.stringify(s.enabledModules || null) +
          " | seen: " + JSON.stringify((s.modules && s.modules.seen) || null) +
          " | filter: " + JSON.stringify((s.modules && s.modules.feedfilter) || null) +
          " | seenIds stored: " + seenCount
      );
      console.info(
        "[syntheta] diag" + n + (label ? " (" + label + ")" : "") +
          " — card-links: " + document.querySelectorAll('main a[href*="/opslag/"], main a[href^="/begivenheder/"], main a[href^="/om/nyheder/"]').length +
          " | cardRoots: " + roots +
          " | .theta-seen: " + document.querySelectorAll(".theta-seen").length +
          " | .theta-filtered: " + document.querySelectorAll(".theta-filtered").length +
          " | styles: " + ["theta-seen-style", "theta-feedfilter-style"].map((i) => i + "=" + !!document.getElementById(i)).join(",") +
          " | html: " + document.documentElement.className
      );
    };
    setTimeout(() => snap(1), 4000);
    setTimeout(() => snap(2), 10000);
  }

  browser.storage.onChanged.addListener(async (changes, area) => {
    if (!changes.settings) return;
    const s = changes.settings.newValue || {};
    applyLook(s);
    await syncFeatures(s);
    // Temporary: snapshot right after any settings change (e.g. enabling
    // a module from the panel) so we can see the post-enable state.
    setTimeout(() => diag(s, "post-change"), 1500);
  });
})();

