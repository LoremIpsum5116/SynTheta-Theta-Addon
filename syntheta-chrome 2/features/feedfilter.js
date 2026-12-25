/*
 * Feature: feedfilter — hide or dim feed posts containing chosen words.
 * The notification side of this already exists in the background script
 * (muted keywords); this is the same idea for the feed itself.
 * Runs a MutationObserver over <main>, throttled, and only touches
 * top-level feed articles (never comments, which are also <article>).
 */
(function () {
  "use strict";

  let observer = null;
  let styleEl = null;
  let scanTimer = null;
  let hiddenCount = 0;
  let lastToastAt = 0;

  function words(prefs) {
    return String(prefs.words || "")
      .split(/[,\n]/)
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
  }

  // Whole-word match, Unicode-aware so Danish letters (æøå) count as word
  // characters: "is" must hit "is" and "isen" but never "islands" or
  // "især". Substring includes() was letter-sensitive and over-matched.
  const regexCache = new Map();
  function wordRegex(word) {
    let re = regexCache.get(word);
    if (!re) {
      const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      re = new RegExp("(?<![\\p{L}\\p{N}])" + esc + "(?![\\p{L}\\p{N}])", "iu");
      regexCache.set(word, re);
    }
    return re;
  }

  function scan(prefs) {
    const list = words(prefs);
    if (!globalThis.ThetaFeatures || !ThetaFeatures.cardRoots) return;
    const cards = ThetaFeatures.cardRoots();
    let hits = 0;
    for (const card of cards) {
      const text = card.textContent || "";
      const hit = list.some((w) => wordRegex(w).test(text));
      card.classList.toggle("theta-filtered", hit);
      if (hit) hits++;
    }
    console.info(
      "[syntheta] feedfilter: words=" + JSON.stringify(list) +
        " | matches=" + hits + "/" + cards.length
    );
    if (hits > hiddenCount && Date.now() - lastToastAt > 10000 && globalThis.ThetaToast) {
      ThetaToast.show(hits + " opslag skjult af din filterliste");
      lastToastAt = Date.now();
    }
    hiddenCount = hits;
  }

  globalThis.ThetaFeatures.register({
    id: "feedfilter",
    title: "Feedfilter",
    description: "Skjul eller dæmp opslag i feedet, der indeholder bestemte ord.",
    prefs: {
      mode: {
        type: "select",
        label: "Hvad skal der ske med matchende opslag?",
        options: [
          { value: "hide", label: "Skjul dem helt" },
          { value: "dim", label: "Dæmp dem" },
        ],
        default: "hide",
      },
      words: {
        type: "textarea",
        label: "Ord eller udtryk (ét pr. linje eller adskilt af komma)",
        default: "",
        placeholder: "fx: crypto, afstemning",
      },
    },
    main(prefs) {
      styleEl = document.createElement("style");
      styleEl.id = "theta-feedfilter-style";
      styleEl.textContent =
        "html.theta-mod-feedfilter-hide .theta-filtered{display:none !important;}" +
        "html.theta-mod-feedfilter-dim .theta-filtered{opacity:.25;filter:grayscale(.8);}" +
        "html.theta-mod-feedfilter-dim .theta-filtered:hover{opacity:.7;filter:none;}";
      document.documentElement.appendChild(styleEl);
      document.documentElement.classList.add("theta-mod-feedfilter-" + (prefs.mode || "hide"));

      scan(prefs);
      let pending = false;
      observer = new MutationObserver(() => {
        if (pending) return;
        pending = true;
        scanTimer = setTimeout(() => {
          pending = false;
          scan(prefs);
        }, 400);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    },
    clean() {
      if (observer) observer.disconnect();
      observer = null;
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = null;
      document.documentElement.classList.remove("theta-mod-feedfilter-hide", "theta-mod-feedfilter-dim");
      document.querySelectorAll(".theta-filtered").forEach((el) => el.classList.remove("theta-filtered"));
      if (styleEl) styleEl.remove();
      styleEl = null;
      hiddenCount = 0;
    },
  });
})();
