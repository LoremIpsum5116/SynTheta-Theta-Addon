/*
 * Feature: toasts — small unobtrusive notifications inside the page.
 * Other modules call globalThis.ThetaToast.show(...) and simply do
 * nothing when this module is off (they guard with ThetaToast &&).
 */
(function () {
  "use strict";

  let host = null;

  function ensureHost() {
    if (host && host.isConnected) return host;
    host = document.createElement("div");
    host.className = "theta-toast-host";
    host.style.cssText =
      "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);" +
      "display:flex;flex-direction:column;gap:8px;align-items:center;z-index:99998;" +
      "pointer-events:none;";
    document.documentElement.appendChild(host);
    return host;
  }

  globalThis.ThetaToast = {
    show(msg, ms) {
      const h = ensureHost();
      const t = document.createElement("div");
      t.className = "theta-toast";
      t.textContent = msg;
      t.style.cssText =
        "background:var(--primary,#6e31ff);color:var(--primary-foreground,#fff);" +
        "padding:8px 16px;border-radius:999px;font-size:13px;line-height:1.4;" +
        "box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:70vw;opacity:0;" +
        "transform:translateY(8px);transition:opacity .2s,transform .2s;";
      h.appendChild(t);
      requestAnimationFrame(() => {
        t.style.opacity = "1";
        t.style.transform = "translateY(0)";
      });
      setTimeout(() => {
        t.style.opacity = "0";
        t.style.transform = "translateY(8px)";
        setTimeout(() => t.remove(), 250);
      }, ms || 3500);
    },
  };

  globalThis.ThetaFeatures.register({
    id: "toasts",
    auto: true, // always on — no toggle anywhere
    title: "Små beskeder",
    description: "Korte beskeder i siden, når Companion gør noget (fx gemmer eller henter).",
    prefs: {},
    main() {
      ensureHost();
    },
    clean() {
      if (host) host.remove();
      host = null;
      // Keep ThetaToast callable (no-ops into a detached node are harmless),
      // but make it a silent no-op so nothing flashes after disable.
      globalThis.ThetaToast = { show() {} };
    },
  });
})();
