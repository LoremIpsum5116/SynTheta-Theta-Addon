/*
 * Feature: anonym — anonymous by default. Theta's composers always start
 * named; this flips the site's OWN anonymous toggle as soon as a composer
 * appears, so every new post/comment starts anonymous without an extra
 * click. It only clicks each toggle once (WeakSet), so turning it off
 * yourself is respected until the next composer mounts. Works wherever the
 * group allows anonymity — the site simply doesn't render the toggle
 * elsewhere, and the server would refuse (422) anyway.
 *
 * Selector is language-independent: both toggles (post + comment) carry the
 * same anonymous-person svg path inside a button that is a pressed/switch
 * control. Every other use of that icon on the site is a plain div/span.
 */
(function () {
  "use strict";

  const TOGGLE_PATHS = 'svg path[d^="M17 21v-2a4"]';
  let observer = null;
  let scanTimer = null;
  const seen = new WeakSet();
  let toasted = false;

  function isToggleOff(btn) {
    return (
      btn.getAttribute("aria-pressed") === "false" ||
      (btn.getAttribute("role") === "switch" && btn.getAttribute("aria-checked") === "false")
    );
  }

  function scan() {
    scanTimer = null;
    for (const path of document.querySelectorAll(TOGGLE_PATHS)) {
      const btn = path.closest && path.closest("button");
      if (!btn || seen.has(btn)) continue;
      if (!btn.hasAttribute("aria-pressed") && btn.getAttribute("role") !== "switch") continue;
      seen.add(btn);
      if (isToggleOff(btn)) {
        btn.click();
        if (!toasted && globalThis.ThetaToast) {
          toasted = true;
          ThetaToast.show("Anonym som standard: slået til for denne composer");
        }
      }
    }
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(scan, 250);
  }

  globalThis.ThetaFeatures.register({
    id: "anonym",
    title: "Anonym som standard",
    description:
      "Nye opslag og kommentarer starter anonyme, når gruppen tillader det — modulet trykker selv på sidens eget anonym-klik. Slår du selv fra, bliver det respekteret.",
    prefs: {},
    main() {
      toasted = false;
      scan();
      observer = new MutationObserver(scheduleScan);
      observer.observe(document.body, { childList: true, subtree: true });
    },
    clean() {
      if (observer) observer.disconnect();
      observer = null;
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = null;
    },
  });
})();
