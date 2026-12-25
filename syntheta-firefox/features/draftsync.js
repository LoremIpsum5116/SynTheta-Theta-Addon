/*
 * Feature: draftsync — unfinished posts follow you between browsers via
 * Firefox Sync (the app keeps drafts in localStorage only). Ported from
 * the v1 monolith; now toasts when a draft is restored.
 */
(function () {
  "use strict";

  const DRAFT_PREFIX = "theta:draft:";
  const SYNC_KEY = "thetaDrafts";

  let pushTimer = null;
  let lastPushed = "";

  function readLocalDrafts() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(DRAFT_PREFIX)) {
          out[k] = { v: localStorage.getItem(k), at: Date.now() };
        }
      }
    } catch {
      /* storage blocked */
    }
    return out;
  }

  globalThis.ThetaFeatures.register({
    id: "draftsync",
    title: "Udkast på tværs",
    description: "Synkroniserer uferdige opslag mellem dine browsere.",
    prefs: {},
    main() {
      // Push local drafts to sync when they change.
      pushTimer = setInterval(async () => {
        const local = readLocalDrafts();
        const sig = JSON.stringify(local);
        if (sig === lastPushed) return;
        lastPushed = sig;
        try {
          await browser.storage.sync.set({ [SYNC_KEY]: { drafts: local, at: Date.now() } });
        } catch {
          /* sync unavailable */
        }
      }, 5000);

      // On load: pull anything from sync that we do not have locally.
      (async () => {
        try {
          const stored = await browser.storage.sync.get(SYNC_KEY);
          const pack = stored && stored[SYNC_KEY];
          if (!pack || !pack.drafts) return;
          let restored = 0;
          for (const [k, entry] of Object.entries(pack.drafts)) {
            if (!k.startsWith(DRAFT_PREFIX) || !entry || typeof entry.v !== "string") continue;
            if (localStorage.getItem(k) === null && entry.v !== null) {
              localStorage.setItem(k, entry.v);
              restored++;
            }
          }
          if (restored > 0 && globalThis.ThetaToast) {
            ThetaToast.show(
              restored + " udkast" + (restored === 1 ? "" : "er") + " hentet fra dine andre browsere"
            );
          }
        } catch {
          /* sync unavailable */
        }
      })();
    },
    clean() {
      if (pushTimer) clearInterval(pushTimer);
      pushTimer = null;
    },
  });
})();
