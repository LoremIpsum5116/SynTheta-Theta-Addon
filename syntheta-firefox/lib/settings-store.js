/*
 * Settings store — one read/write path for the settings object, mirrored
 * across storage.sync AND storage.local.
 *
 * Why mirror: Firefox can wipe storage.sync for a temporarily installed
 * add-on when it is removed and re-added — every "Load Temporary Add-on"
 * update silently reset the user's module toggles and look choices.
 * storage.local survives re-adds (the seen-id list always has). So every
 * write goes to both areas, and a read falls back to local — restoring
 * local's copy into sync — when sync comes up empty.
 */
(function () {
  "use strict";

  async function readRaw(area) {
    try {
      const got = await browser.storage[area].get("settings");
      return (got && got.settings) || null;
    } catch {
      return null;
    }
  }

  async function read() {
    const sync = await readRaw("sync");
    if (sync) return sync;
    const local = await readRaw("local");
    if (local) {
      // sync lost (re-add wipe): restore local's copy so every context
      // agrees again, then serve it.
      try {
        await browser.storage.sync.set({ settings: local });
      } catch {
        /* ignore */
      }
      return local;
    }
    return null;
  }

  async function write(settings) {
    try {
      await browser.storage.sync.set({ settings });
    } catch {
      /* ignore */
    }
    try {
      await browser.storage.local.set({ settings });
    } catch {
      /* ignore */
    }
  }

  globalThis.ThetaSettings = { read, write };
})();
