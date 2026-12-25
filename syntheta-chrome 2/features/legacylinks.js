/*
 * Feature: legacylinks — on old theta.dk (Discourse) pages, rewrite
 * /t/<slug>/<id> links to the new app.theta.dk/opslag/<id> via the
 * legacy-id API. Ported from the v1 monolith.
 */
(function () {
  "use strict";

  let clickHandler = null;

  globalThis.ThetaFeatures.register({
    id: "legacylinks",
    title: "Gamle links",
    description: "Omdirigerer gamle theta.dk/t/…-links til det nye site.",
    prefs: {},
    main() {
      if (location.hostname === "app.theta.dk") return;
      clickHandler = async (e) => {
        const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
        if (!a) return;
        const m = a.href.match(/^https?:\/\/(?:www\.)?theta\.dk\/t\/(?:[^/]+\/)?(\d+)/);
        if (!m) return;
        e.preventDefault();
        e.stopPropagation();
        const res = await ThetaAPI.legacyId("post", m[1]);
        const newId = res.ok && res.data && res.data.id;
        location.href = newId
          ? "https://app.theta.dk/opslag/" + newId
          : "https://app.theta.dk/";
      };
      document.addEventListener("click", clickHandler, true);
    },
    clean() {
      if (clickHandler) document.removeEventListener("click", clickHandler, true);
      clickHandler = null;
    },
  });
})();
