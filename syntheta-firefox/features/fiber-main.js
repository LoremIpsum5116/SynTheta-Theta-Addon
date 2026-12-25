/*
 * Main-world helper for Chrome/Chromium.
 *
 * Chrome's isolated content-script worlds cannot see expandos that page
 * code sets on DOM nodes — including React's __reactFiber* keys, which
 * postIdOf needs for feed cards that render no link to themselves
 * (Firefox sees them through wrappedJSObject). This file therefore runs
 * in the page's own world (manifest content_scripts entry, world: "MAIN"),
 * reads the fibers there, and answers the content script over
 * window.postMessage. DOM attributes are shared between worlds, so the
 * content script tags cards with data-syntheta-fiber and this side only
 * ever touches attributes and fibers.
 */
(function () {
  "use strict";
  if (window.__synthetaFiberMain) return;
  window.__synthetaFiberMain = true;

  function postIdOfEl(el) {
    try {
      const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
      let fiber = key ? el[key] : null;
      for (let i = 0; fiber && i < 12; i++, fiber = fiber.return) {
        const p = fiber.memoizedProps;
        if (p && p.post && p.post.id !== undefined && p.post.id !== null) {
          return String(p.post.id);
        }
      }
    } catch {
      /* fiber unavailable */
    }
    return null;
  }

  window.addEventListener("syntheta-fiber-query", () => {
    const results = [];
    const els = document.querySelectorAll("[data-syntheta-fiber]");
    for (const el of els) {
      const id = postIdOfEl(el);
      if (id) results.push({ i: el.getAttribute("data-syntheta-fiber"), id: id });
    }
    console.info("[syntheta] fiber-main: query —", els.length, "tagged,", results.length, "resolved");
    window.postMessage({ syntheta: "fiber-result", results: results }, "*");
  });
})();
