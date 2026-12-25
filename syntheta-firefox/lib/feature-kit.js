/*
 * Feature kit — the XKit-Rewritten idea, sized for SynTheta.
 *
 * Every piece of site behaviour lives in a self-contained feature module
 * with main() (run when enabled) and clean() (remove everything it added).
 * The registry is plain script files (no dynamic imports), so both the
 * content script and the popup can load the same files: the popup only
 * ever reads metadata (title, description, prefs) — main/clean stay
 * untouched there because nothing calls them.
 *
 * Toggling is live: content.js diffs the enabled list on every storage
 * change and starts/stops features without a reload. A feature whose
 * preferences changed is stopped and restarted (XKit's default semantics).
 */
(function () {
  "use strict";

  const registry = new Map();
  const running = new Set();

  // Chrome cannot read React's fiber expandos from the isolated content
  // world (Firefox can, via wrappedJSObject). Cards are tagged with a
  // data attribute — attributes ARE shared between worlds — and the
  // MAIN-world helper (features/fiber-main.js) reads the fibers there and
  // answers over postMessage. Results land in a WeakMap that fiberIdOf
  // serves synchronously; onFiberIds lets modules re-check cards whose
  // intersection callback fired before the id arrived.
  const fiberIds = new WeakMap();
  let fiberIdx = 0;
  const fiberPending = new Map();
  let fiberListenerInstalled = false;

  function installFiberListener() {
    if (fiberListenerInstalled) return;
    if (typeof window === "undefined" || !window.addEventListener) return;
    fiberListenerInstalled = true;
    window.addEventListener("message", (e) => {
      if (e.source !== window || !e.data || e.data.syntheta !== "fiber-result") return;
      let applied = 0;
      for (const r of e.data.results || []) {
        const card = fiberPending.get(String(r.i));
        fiberPending.delete(String(r.i));
        if (card && r.id != null) { fiberIds.set(card, String(r.id)); applied++; }
      }
      if (fiberPending.size || applied) {
        console.info("[syntheta] fiber ids resolved:", applied, "| still pending:", fiberPending.size);
      }
      if (typeof ThetaFeatures.onFiberIds === "function") {
        try {
          ThetaFeatures.onFiberIds();
        } catch {
          /* module hook */
        }
      }
    });
  }
  installFiberListener();

  globalThis.ThetaFeatures = {
    onFiberIds: null,
    register(def) {
      if (!def || !def.id || typeof def.main !== "function") {
        console.error("[syntheta] bad feature registration", def);
        return;
      }
      registry.set(def.id, def);
    },

    ids() {
      return Array.from(registry.keys());
    },

    get(id) {
      return registry.get(id);
    },

    // Feed cards are the DIRECT CHILDREN of the feed lists (div.space-y-4
    // in FeedClient, GroupFeedClient, EventDiscussion) — whatever their
    // type: PostCard, EventFeedCard, ThetaNewsFeedCard, welcome cards, or
    // types added since. Structural detection takes those children; lists
    // inside a card (comment threads) or a sidebar (aside) don't count,
    // and a list only qualifies if it actually holds card-like children
    // (a rounded-card frame or any link — rules out settings-page stacks).
    // The link-based walk stays as a union fallback for cards outside a
    // recognised list (pinned rows, embedded views).
    cardRoots() {
      const main = document.querySelector("main") || document.body;
      const roots = new Set();
      const badAncestor = (node) => {
        for (let p = node.parentElement; p && main.contains(p); p = p.parentElement) {
          if (p.classList &&
              (p.classList.contains("rounded-card") || p.tagName === "ASIDE")) return true;
        }
        return false;
      };
      const hasLink = (node) => {
        if (node.tagName === "A") return true;
        for (const c of node.children || []) if (hasLink(c)) return true;
        return false;
      };
      for (const list of main.querySelectorAll(".space-y-4")) {
        if (badAncestor(list)) continue;
        // A sticky list is a floating side column (FeedAside's Tips,
        // feedback and groups widgets), not a feed — its cards would
        // otherwise count as posts.
        if (/\bsticky\b/.test(list.className)) continue;
        // Only the innermost list wins: an outer space-y-4 that contains
        // another (non-excluded) list is a page frame (GroupFrame wraps the
        // whole group page incl. the feed), not a feed list — its children
        // would be header/tabs/the feed itself, and one word match would
        // outline the entire page.
        const nested = Array.from(main.querySelectorAll(".space-y-4")).some(
          (other) =>
            other !== list && !badAncestor(other) && list.contains(other)
        );
        if (nested) continue;
        let cardy = false;
        for (const child of list.children) {
          if ((child.classList && child.classList.contains("rounded-card")) ||
              hasLink(child)) { cardy = true; break; }
        }
        if (!cardy) continue;
        for (const child of list.children) roots.add(child);
      }
      const LINK_SEL = 'a[href*="/opslag/"], a[href^="/begivenheder/"], a[href^="/om/nyheder/"]';
      for (const link of main.querySelectorAll(LINK_SEL)) {
        let listChild = null;
        let el = link.parentElement;
        while (el && main.contains(el)) {
          if (el.parentElement && el.parentElement.classList.contains("space-y-4")) {
            listChild = el;
            break;
          }
          el = el.parentElement;
        }
        if (listChild) {
          roots.add(listChild);
          continue;
        }
        let frame = null;
        let px = null;
        el = link.parentElement;
        while (el && main.contains(el)) {
          if (el.classList && el.classList.contains("rounded-card")) frame = el;
          if (el.classList && el.classList.contains("px-gutter")) px = el;
          el = el.parentElement;
        }
        if (frame) roots.add(frame);
        else if (px) roots.add(px);
      }
      return Array.from(roots);
    },

    // Id for a feed card, used by seen (and diagnostics). Namespaced by
    // card type so numeric ids can never collide: posts keep their raw id
    // (matches ids stored before v2.0.6), events "event:{id}", news
    // "news:{id}".
    //
    // Most feed posts render NO link to themselves (PostCard only links
    // postUrl from the title and the comments count — a titleless post
    // with no comment link has neither; a tap opens it via router.push).
    // For those, the id is read from React's fiber: the card root's owner
    // component receives the post as a prop. If neither works the card is
    // untrackable and postIdOf returns null.
    postIdOf(card) {
      const a = card.querySelector(
        'a[href*="/opslag/"], a[href^="/begivenheder/"], a[href^="/om/nyheder/"]'
      );
      if (a) {
        const href = a.getAttribute("href") || "";
        let m = href.match(/\/opslag\/([^/?#]+)/);
        if (m) return m[1];
        m = href.match(/^\/begivenheder\/([^/?#]+)/);
        if (m) return "event:" + m[1];
        m = href.match(/^\/om\/nyheder\/([^/?#]+)/);
        if (m) return "news:" + m[1];
      }
      try {
        // Firefox content scripts see the page's DOM through Xray vision,
        // which hides expandos set by page code — React's fiber keys
        // included. Unwrap with wrappedJSObject (Firefox-only; elsewhere
        // the element itself already carries the keys).
        const raw = card.wrappedJSObject || card;
        const key = Object.keys(raw).find((k) => k.startsWith("__reactFiber"));
        let fiber = key ? raw[key] : null;
        for (let i = 0; fiber && i < 12; i++, fiber = fiber.return) {
          const p = fiber.memoizedProps;
          if (p && p.post && p.post.id !== undefined && p.post.id !== null) {
            return String(p.post.id);
          }
        }
      } catch {
        /* fiber unavailable — card stays untracked */
      }
      return null;
    },

    isRunning(id) {
      return running.has(id);
    },

    // Synchronous read of ids resolved by the MAIN-world helper (Chrome).
    fiberIdOf(card) {
      return fiberIds.get(card) || null;
    },

    // Tag unresolved cards and ask the MAIN-world helper for their ids.
    // Fire-and-forget: results arrive async via onFiberIds.
    requestFiberIds(cards) {
      let need = 0;
      for (const card of cards) {
        if (fiberIds.has(card)) continue;
        if (typeof card.getAttribute !== "function" ||
            typeof card.setAttribute !== "function") continue;
        let i = card.getAttribute("data-syntheta-fiber");
        if (!i) {
          i = String(++fiberIdx);
          card.setAttribute("data-syntheta-fiber", i);
          need++;
        }
        fiberPending.set(i, card);
      }
      if (need &&
          typeof window !== "undefined" &&
          typeof window.dispatchEvent === "function" &&
          typeof CustomEvent === "function") {
        console.info("[syntheta] fiber: requesting ids for", need, "cards");
        window.dispatchEvent(new CustomEvent("syntheta-fiber-query"));
      }
    },

    // Run a module's named action (e.g. seen's "clear" button). Returns
    // true when a handler ran, false when the module has no such action —
    // the panel only shows feedback when it was actually handled.
    async action(id, key) {
      const def = registry.get(id);
      const fn = def && def.actions && def.actions[key];
      if (typeof fn !== "function") return false;
      try {
        await fn();
        return true;
      } catch (err) {
        console.error("[syntheta] action " + id + "/" + key + " failed:", err);
        return false;
      }
    },

    async start(id, prefs) {
      if (running.has(id)) return;
      const def = registry.get(id);
      if (!def) return;
      running.add(id);
      try {
        await def.main(prefs || {});
        console.info("[syntheta] module started: " + id);
      } catch (err) {
        console.error("[syntheta] feature " + id + " failed:", err);
        running.delete(id);
      }
    },

    async stop(id) {
      if (!running.has(id)) return;
      const def = registry.get(id);
      running.delete(id);
      try {
        if (def && typeof def.clean === "function") await def.clean();
      } catch (err) {
        console.error("[syntheta] feature " + id + " clean failed:", err);
      }
    },

    // Start newly enabled, stop newly disabled. Prefs come from the caller
    // (content.js reads them out of settings.modules).
    async sync(enabledIds, getPrefs) {
      const want = new Set(enabledIds || []);
      for (const id of registry.keys()) {
        if (want.has(id) && !running.has(id)) {
          await this.start(id, getPrefs ? getPrefs(id) : {});
        } else if (!want.has(id) && running.has(id)) {
          await this.stop(id);
        }
      }
    },
  };
})();
