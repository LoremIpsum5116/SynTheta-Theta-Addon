/*
 * Feature: keyboardnav — j/k to move between posts, o to open, Esc to clear.
 * Ported from the v1 monolith; behaviour unchanged.
 */
(function () {
  "use strict";

  let keyHandler = null;
  let styleEl = null;

  globalThis.ThetaFeatures.register({
    id: "keyboardnav",
    title: "Tastaturnavigation",
    description: "j/k hopper mellem opslag, o åbner det markerede, Esc rydder.",
    prefs: {},
    main() {
      let index = -1;
      let cards = [];

      const collect = () => {
        const main = document.querySelector("main") || document.body;
        const roots = new Set();
        // Feed cards (PostCard divs) plus any real <article> elements
        // (event pages etc.).
        if (ThetaFeatures.cardRoots) for (const c of ThetaFeatures.cardRoots()) roots.add(c);
        for (const a of main.querySelectorAll("article")) roots.add(a);
        cards = Array.from(roots).filter(
          (a) => a.offsetHeight > 20 && a.querySelector("a")
        );
      };

      const highlight = () => {
        cards.forEach((c) => c.classList.remove("theta-kb-active"));
        if (index >= 0 && cards[index]) {
          const c = cards[index];
          c.classList.add("theta-kb-active");
          c.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      };

      keyHandler = (e) => {
        const t = e.target;
        if (
          t &&
          (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable || t.tagName === "SELECT")
        ) {
          return;
        }
        if (e.key === "j" || e.key === "k") {
          collect();
          if (!cards.length) return;
          e.preventDefault();
          index = e.key === "j" ? Math.min(index + 1, cards.length - 1) : Math.max(index - 1, 0);
          highlight();
        } else if (e.key === "o" && index >= 0 && cards[index]) {
          // Open the post itself, not the first link (which may be the
          // group chip or the author). Event and news cards have their
          // own link shapes, so use the same selector as cardRoots().
          const a =
            cards[index].querySelector('a[href*="/opslag/"], a[href^="/begivenheder/"], a[href^="/om/nyheder/"]') ||
            cards[index].querySelector("a[href]");
          if (a) {
            e.preventDefault();
            a.click();
          }
        } else if (e.key === "Escape") {
          index = -1;
          highlight();
        }
      };

      document.addEventListener("keydown", keyHandler);
      styleEl = document.createElement("style");
      styleEl.textContent =
        ".theta-kb-active{outline:3px solid #6e31ff !important;outline-offset:2px;border-radius:12px;}";
      document.documentElement.appendChild(styleEl);
    },
    clean() {
      if (keyHandler) document.removeEventListener("keydown", keyHandler);
      keyHandler = null;
      document.querySelectorAll(".theta-kb-active").forEach((el) => el.classList.remove("theta-kb-active"));
      if (styleEl) styleEl.remove();
      styleEl = null;
    },
  });
})();
