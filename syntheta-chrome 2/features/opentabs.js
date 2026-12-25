/*
 * Feature: opentabs — plain left-clicks on feed post links open the post
 * in a new tab instead of navigating away, so your feed scroll survives.
 * Modifier clicks (ctrl/cmd/shift/alt) and middle clicks are left alone.
 * The actual tab is opened by the background script (tabs permission).
 */
(function () {
  "use strict";

  let clickHandler = null;

  globalThis.ThetaFeatures.register({
    id: "opentabs",
    title: "Åbn i fane",
    description: "Klik på et opslag i feedet åbner det i en ny fane, så du beholder dit sted.",
    prefs: {
      background: {
        type: "checkbox",
        label: "Åbn fanen i baggrunden (du bliver i feedet)",
        default: true,
      },
    },
    main(prefs) {
      clickHandler = (e) => {
        if (e.defaultPrevented || e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target && e.target.closest ? e.target.closest('a[href*="/opslag/"]') : null;
        if (!a) return;
        const main = document.querySelector("main");
        if (!main || !main.contains(a)) return; // only feed cards, not comments
        e.preventDefault();
        e.stopPropagation();
        browser.runtime.sendMessage({
          type: "open-tab",
          url: a.href,
          active: !prefs.background,
        });
      };
      document.addEventListener("click", clickHandler, true);
    },
    clean() {
      if (clickHandler) document.removeEventListener("click", clickHandler, true);
      clickHandler = null;
    },
  });
})();
