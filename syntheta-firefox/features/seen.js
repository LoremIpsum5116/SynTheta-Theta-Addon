/*
 * Feature: seen — remember which posts you have scrolled past and dampen
 * them on your next visit. Personal only (Theta has no view counts).
 * Seen ids live in storage.local under "thetaSeenIds" (capped FIFO) so
 * they survive disabling the module and do not bloat sync storage.
 */
(function () {
  "use strict";

  const SEEN_KEY = "thetaSeenIds";
  const CAP = 500;

  let observer = null;
  let styleEl = null;
  let saveTimer = null;
  let seen = new Set();
  let dirty = false;
  let mo = null;
  let rescanTimer = null;
  const observed = new WeakSet();
  // Cards scrolled past before their fiber id arrived (Chrome: ids come
  // async from the MAIN-world helper). Re-checked when ids resolve.
  const deferred = new Set();

  async function loadSeen() {
    try {
      const stored = await browser.storage.local.get(SEEN_KEY);
      const arr = (stored && stored[SEEN_KEY]) || [];
      seen = new Set(Array.isArray(arr) ? arr : []);
    } catch {
      seen = new Set();
    }
  }

  function scheduleSave() {
    dirty = true;
    if (saveTimer) return;
    saveTimer = setTimeout(async () => {
      saveTimer = null;
      if (!dirty) return;
      dirty = false;
      // FIFO cap: keep the newest CAP ids.
      const arr = Array.from(seen).slice(-CAP);
      seen = new Set(arr);
      try {
        await browser.storage.local.set({ [SEEN_KEY]: arr });
        console.info("[syntheta] seen: saved", arr.length, "ids");
      } catch {
        /* local storage unavailable */
      }
    }, 2000);
  }

  // Ids are namespaced by card type — see ThetaFeatures.postIdOf, which
  // also reads the post id from React's fiber for cards that render no
  // link to themselves (titleless posts with no comment-count link).
  function postIdOf(card) {
    if (globalThis.ThetaFeatures && ThetaFeatures.postIdOf) {
      const id = ThetaFeatures.postIdOf(card);
      if (id) return id;
    }
    return globalThis.ThetaFeatures && ThetaFeatures.fiberIdOf
      ? ThetaFeatures.fiberIdOf(card)
      : null;
  }

  // A card whose id arrived after its intersection callback: mark it now
  // if it is already fully above the viewport, then re-apply seen classes.
  function resolveDeferred() {
    if (!deferred.size) return;
    for (const card of Array.from(deferred)) {
      deferred.delete(card);
      if (!card.isConnected) continue;
      const id = postIdOf(card);
      if (!id || seen.has(id)) continue;
      const rect = card.getBoundingClientRect();
      if (rect.bottom <= 0 && !(rect.top === 0 && rect.bottom === 0)) {
        seen.add(id);
        card.classList.add("theta-seen-fresh");
        card.classList.add("theta-seen");
        console.info("[syntheta] seen: marked post", id, "(late) | total:", seen.size);
        scheduleSave();
      }
    }
    scan();
  }

  function scan() {
    if (!globalThis.ThetaFeatures || !ThetaFeatures.cardRoots) return;
    for (const card of ThetaFeatures.cardRoots()) {
      const id = postIdOf(card);
      if (!id || !seen.has(id)) continue;
      card.classList.add("theta-seen");
    }
  }

  function markPassed(entries) {
    let marked = 0;
    for (const entry of entries) {
      // A post counts as seen only once it has been scrolled PAST —
      // fully above the viewport. Marking on entry made hide mode
      // swallow posts the moment they appeared at the bottom edge.
      if (entry.isIntersecting) continue;
      const rect = entry.boundingClientRect;
      if (rect.bottom > 0) continue; // still visible, or exited downward
      if (rect.top === 0 && rect.bottom === 0) continue; // display:none (e.g. feedfilter)
      const id = postIdOf(entry.target);
      if (!id) {
        // Id still in flight (Chrome fiber round-trip) — re-check later.
        deferred.add(entry.target);
        continue;
      }
      if (!seen.has(id)) {
        seen.add(id);
        marked++;
        console.info("[syntheta] seen: marked post", id, "| total:", seen.size);
        // Fresh marker: extra feedback in Test-tilstand on top of the dim.
        entry.target.classList.add("theta-seen-fresh");
        entry.target.classList.add("theta-seen");
      }
    }
    if (marked) scheduleSave();
  }

  // New cards appear constantly (infinite scroll, late first render).
  // Re-scan and observe them, debounced.
  function rescan() {
    scan();
    if (!observer || !globalThis.ThetaFeatures || !ThetaFeatures.cardRoots) return;
    const cards = ThetaFeatures.cardRoots();
    let added = 0;
    for (const card of cards) {
      if (!observed.has(card)) {
        observed.add(card);
        observer.observe(card);
        added++;
      }
    }
    if (added) console.info("[syntheta] seen: observing", added, "new cards");
    // Ask the MAIN-world helper (Chrome) for ids of link-less cards.
    if (ThetaFeatures.requestFiberIds) ThetaFeatures.requestFiberIds(cards);
  }

  function scheduleRescan() {
    if (rescanTimer) clearTimeout(rescanTimer);
    rescanTimer = setTimeout(() => {
      rescanTimer = null;
      rescan();
    }, 300);
  }

  globalThis.ThetaFeatures.register({
    id: "seen",
    title: "Set-mærkning",
    description: "Husk hvilke opslag du har set, og dæmp dem næste gang du ruller forbi.",
    prefs: {
      clear: {
        type: "button",
        label: "Nulstil sete opslag",
      },
    },
    actions: {
      // The panel's "Nulstil sete opslag": emptying storage alone is not
      // enough — the running module holds the ids in memory (the next
      // save would write them straight back) and marked cards keep their
      // theta-seen class until reload. Clear all three, then re-evaluate.
      async clear() {
        seen = new Set();
        dirty = false;
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        try {
          await browser.storage.local.set({ [SEEN_KEY]: [] });
        } catch {
          /* local storage unavailable */
        }
        for (const card of document.querySelectorAll(".theta-seen, .theta-seen-fresh")) {
          card.classList.remove("theta-seen", "theta-seen-fresh");
        }
        console.info("[syntheta] seen: cleared");
      },
    },
    main() {
      styleEl = document.createElement("style");
      styleEl.id = "theta-seen-style";
      styleEl.textContent =
        "html.theta-mod-seen-dim .theta-seen{opacity:.45;}" +
        "html.theta-mod-seen-dim .theta-seen:hover{opacity:1;}";
      document.documentElement.appendChild(styleEl);
      document.documentElement.classList.add("theta-mod-seen-dim");

      loadSeen().then(() => {
        observer = new IntersectionObserver(
          (entries) => markPassed(entries),
          { threshold: 0 }
        );
        rescan();
        mo = new MutationObserver(scheduleRescan);
        const root = document.querySelector("main") || document.body;
        mo.observe(root, { childList: true, subtree: true });
        if (globalThis.ThetaFeatures) ThetaFeatures.onFiberIds = resolveDeferred;
      });
    },
    clean() {
      if (observer) observer.disconnect();
      observer = null;
      if (mo) mo.disconnect();
      mo = null;
      if (rescanTimer) clearTimeout(rescanTimer);
      rescanTimer = null;
      deferred.clear();
      if (globalThis.ThetaFeatures) ThetaFeatures.onFiberIds = null;
      document.documentElement.classList.remove("theta-mod-seen-dim");
      document.querySelectorAll(".theta-seen, .theta-seen-fresh").forEach((el) => el.classList.remove("theta-seen", "theta-seen-fresh"));
      if (styleEl) styleEl.remove();
      styleEl = null;
      // Flush pending marks before shutting down.
      if (dirty && seen.size) {
        try {
          browser.storage.local.set({ [SEEN_KEY]: Array.from(seen).slice(-CAP) });
        } catch {
          /* ignore */
        }
        dirty = false;
      }
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = null;
    },
  });
})();
