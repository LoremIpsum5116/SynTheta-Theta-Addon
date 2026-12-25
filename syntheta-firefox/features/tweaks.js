/*
 * Feature: tweaks — small pure-CSS adjustments to the site layout.
 * Everything is a style element driven by checkboxes/selects; no DOM
 * changes, so nothing to clean beyond the style itself.
 */
(function () {
  "use strict";

  let styleEl = null;

  function buildCss(prefs) {
    const parts = [];
    if (prefs.compact) {
      // Feed cards live in a `space-y-4` list; the card root carries the
      // vertical padding (pt-4 pb-3) and the list sets sibling margins.
      parts.push(
        "main .space-y-4 > *{padding-top:.5rem !important;padding-bottom:.5rem !important;}" +
          "main .space-y-4 > * + *{margin-top:.25rem !important;}"
      );
    }
    if (prefs.wide) {
      // Page wrapper is max-w-[1400px], reading column max-w-2xl.
      parts.push(
        "main .max-w-\\[1400px\\]{max-width:none !important;}" +
          "main .max-w-2xl{max-width:none !important;}"
      );
    }
    if (prefs.squareAvatars) {
      parts.push(
        "main .space-y-4 img.rounded-full{border-radius:2px !important;}" +
          "main .space-y-4 div.rounded-full.bg-surface-2{border-radius:2px !important;}"
      );
    }
    return parts.join("\n");
  }

  globalThis.ThetaFeatures.register({
    id: "tweaks",
    title: "Layoutjusteringer",
    description: "Små justeringer: tættere feed, bredere kolonne, firkantede avatarer.",
    prefs: {
      compact: {
        type: "checkbox",
        label: "Tættere feed (mindre luft mellem opslag)",
        default: false,
      },
      wide: {
        type: "checkbox",
        label: "Bredere hovedkolonne",
        default: false,
      },
      squareAvatars: {
        type: "checkbox",
        label: "Firkantede avatarer",
        default: false,
      },
    },
    main(prefs) {
      styleEl = document.createElement("style");
      styleEl.id = "theta-tweaks-style";
      styleEl.textContent = buildCss(prefs);
      document.documentElement.appendChild(styleEl);
    },
    clean() {
      if (styleEl) styleEl.remove();
      styleEl = null;
    },
  });
})();
