/*
 * Floating gear button + in-page settings panel (always present, not a
 * feature module itself). Full settings parity with the popup:
 *   Udseende — templates, fonts, accent colour, custom CSS
 *   Moduler  — registry-driven cards with per-module preferences
 *   Øvrigt   — notifications, auto-dark, data reminder
 * Every change is written straight to storage.sync (local fallback);
 * content.js applies it live via storage.onChanged. Built with DOM
 * APIs only — no innerHTML.
 */
(function () {
  "use strict";

  const DEFAULT_ENABLED = ["keyboardnav", "draftsync", "legacylinks"];

  const MISC_DEFAULTS = {
    notifier: true,
    quietFrom: "23:00",
    quietTo: "07:30",
    mutedKeywords: [],
    autoDark: false,
    autoDarkFrom: "22:00",
    autoDarkTo: "07:00",
    exportReminder: false,
  };

  // Same swatch colours as the popup (static data, kept in sync by hand).
  const TPL_SWATCHES = {
    classic: ["#ffffff", "#5d17e0", "#111827"],
    hav: ["#f2f7f4", "#1f7a4d", "#1f3329"],
    nord: ["#eceff4", "#5e81ac", "#2e3440"],
    glitter: ["#fdf2f8", "#ec4899", "#a855f7"],
    midnight: ["#000000", "#a78bfa", "#e8e8f0"],
    large: ["#ffffff", "#5d17e0", "#111827"],
    catppuccin: ["#eff1f5", "#8839ef", "#ea76cb"],
    tokyo: ["#1a1b26", "#7aa2f7", "#bb9af7"],
    rosepine: ["#191724", "#eb6f92", "#c4a7e7"],
    everforest: ["#2d353b", "#a7c080", "#e69875"],
    gruvbox: ["#282828", "#fe8019", "#b8bb26"],
    cyber: ["#0a0e14", "#00e5ff", "#ff2ec4"],
    minimal: ["#ffffff", "#222222", "#222222"],
    boglig: ["#faf6ec", "#8a3b3c", "#3a5a80"],
    aurora: ["#08131a", "#5eead4", "#a78bfa"],
    brutal: ["#fffbf0", "#ffd93d", "#ff6b6b"],
    glass: ["#d9c6f2", "#a855f7", "#ec4899"],
    vapor: ["#160e2a", "#ff71ce", "#01cdfe"],
  };

  const ACCENT_PRESETS = [
    "#5d17e0", "#ec4899", "#e11d48", "#ea580c", "#ca8a04",
    "#16a34a", "#0d9488", "#0ea5e9", "#6366f1", "#a855f7",
  ];

  let btn = null;
  let panel = null;
  let body = null;
  let foot = null;
  let activeTab = "moduler";
  let settings = {};

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  async function readSettings() {
    if (globalThis.ThetaSettings) {
      const s = await ThetaSettings.read();
      return s || {};
    }
    try {
      const stored = await browser.storage.sync.get("settings");
      if (stored && stored.settings) return stored.settings;
    } catch {
      /* fall through */
    }
    try {
      const stored = await browser.storage.local.get("settings");
      return (stored && stored.settings) || {};
    } catch {
      return {};
    }
  }

  // Read fresh, merge the patch, write — never clobber other keys (the
  // background keeps feedState/lastSeenPostId in the same object).
  async function writeSettings(patch) {
    const stored = await readSettings();
    settings = Object.assign({}, MISC_DEFAULTS, stored, patch);
    if (globalThis.ThetaSettings) {
      await ThetaSettings.write(settings);
      return;
    }
    try {
      await browser.storage.sync.set({ settings });
    } catch {
      await browser.storage.local.set({ settings });
    }
  }

  /* ---------- tabs ---------- */

  function renderTabs() {
    const tabs = el("div", "theta-tabs");
    const defs = [
      ["udseende", "Udseende"],
      ["moduler", "Moduler"],
      ["ovrigt", "Øvrigt"],
    ];
    for (const [id, label] of defs) {
      const b = el("button", "theta-tab" + (activeTab === id ? " active" : ""), label);
      b.addEventListener("click", () => {
        activeTab = id;
        const fresh = renderTabs();
        panel.replaceChild(fresh, panel.querySelector(".theta-tabs"));
        renderBody();
      });
      tabs.appendChild(b);
    }
    return tabs;
  }

  async function renderBody() {
    if (!body) return;
    settings = await readSettings();
    clear(body);
    if (activeTab === "udseende") renderLook(body);
    else if (activeTab === "moduler") renderModules(body);
    else renderMisc(body);
  }

  /* ---------- udseende ---------- */

  function renderLook(root) {
    root.appendChild(el("div", "theta-sec-label", "Skabelon"));
    const grid = el("div", "theta-tpl-grid");
    for (const [id, tpl] of Object.entries(globalThis.THETA_TEMPLATES || {})) {
      const card = el(
        "div",
        "theta-tpl-card" + ((settings.template || "classic") === id ? " selected" : "")
      );
      const sw = el("div", "theta-swatch");
      for (const c of TPL_SWATCHES[id] || ["#cccccc"]) {
        const i = el("i");
        i.style.background = c;
        sw.appendChild(i);
      }
      card.appendChild(sw);
      card.appendChild(el("div", "theta-tpl-name", tpl.name));
      card.appendChild(el("div", "theta-tpl-blurb", tpl.blurb));
      card.addEventListener("click", async () => {
        await writeSettings({ template: id });
        renderBody();
      });
      grid.appendChild(card);
    }
    root.appendChild(grid);

    root.appendChild(el("div", "theta-sec-label", "Skrifttype"));
    const fgrid = el("div", "theta-tpl-grid");
    for (const [id, f] of Object.entries(globalThis.THETA_FONTS || {})) {
      const card = el(
        "div",
        "theta-tpl-card" + ((settings.font || "system") === id ? " selected" : "")
      );
      const prev = el("div", "theta-font-preview", "Aa");
      prev.style.fontFamily = f.stack || "";
      card.appendChild(prev);
      card.appendChild(el("div", "theta-tpl-name", f.name));
      card.appendChild(el("div", "theta-tpl-blurb", f.blurb));
      card.addEventListener("click", async () => {
        await writeSettings({ font: id });
        renderBody();
      });
      fgrid.appendChild(card);
    }
    root.appendChild(fgrid);

    root.appendChild(el("div", "theta-sec-label", "Accentfarve"));
    const arow = el("div", "theta-accent-row");
    const current = (settings.accentColor || "").toLowerCase();
    for (const hex of ACCENT_PRESETS) {
      const b = el("button", "theta-accent-dot" + (current === hex.toLowerCase() ? " selected" : ""));
      b.type = "button";
      b.style.background = hex;
      b.title = hex;
      b.addEventListener("click", async () => {
        await writeSettings({ accentColor: hex });
        renderBody();
      });
      arow.appendChild(b);
    }
    const picker = el("input");
    picker.type = "color";
    picker.value = settings.accentColor || "#5d17e0";
    picker.title = "Vælg vilkårlig farve";
    let accentTimer = null;
    picker.addEventListener("input", () => {
      clearTimeout(accentTimer);
      accentTimer = setTimeout(() => writeSettings({ accentColor: picker.value }), 300);
    });
    arow.appendChild(picker);
    const reset = el("button", "theta-mini-btn", "Nulstil");
    reset.type = "button";
    reset.addEventListener("click", async () => {
      await writeSettings({ accentColor: "" });
      renderBody();
    });
    arow.appendChild(reset);
    root.appendChild(arow);

    root.appendChild(el("div", "theta-sec-label", "Egen CSS"));
    const ta = el("textarea", "theta-css-ta");
    ta.value = settings.customCss || "";
    ta.placeholder = "fx: main { font-size: 17px; }";
    ta.rows = 4;
    let cssTimer = null;
    ta.addEventListener("input", () => {
      clearTimeout(cssTimer);
      cssTimer = setTimeout(() => writeSettings({ customCss: ta.value }), 500);
    });
    root.appendChild(ta);
  }

  /* ---------- moduler ---------- */

  async function saveModulePref(id, key, value) {
    const stored = await readSettings();
    const modules = Object.assign({}, stored.modules);
    modules[id] = Object.assign({}, modules[id], { [key]: value });
    await writeSettings({ modules: modules });
  }

  async function runModuleAction(id, key, btnEl) {
    // Actions live in the module itself (feature-kit dispatches) — the
    // panel must not know each module's internals.
    let handled = false;
    try {
      if (globalThis.ThetaFeatures && ThetaFeatures.action) {
        handled = await ThetaFeatures.action(id, key);
      }
    } catch {
      /* ignore */
    }
    if (handled && btnEl) {
      const old = btnEl.textContent;
      btnEl.textContent = "✓";
      setTimeout(() => {
        btnEl.textContent = old;
      }, 2000);
    }
  }

  function prefInput(id, key, pref, value) {
    if (pref.type === "checkbox") {
      const label = el("label", "theta-set-row");
      const input = el("input");
      input.type = "checkbox";
      input.checked = !!value;
      input.addEventListener("change", () => saveModulePref(id, key, input.checked));
      label.appendChild(input);
      label.appendChild(el("span", null, pref.label || key));
      return label;
    }
    if (pref.type === "select") {
      const wrap = el("label", "theta-set-col");
      wrap.appendChild(el("span", null, pref.label || key));
      const sel = el("select");
      for (const opt of pref.options || []) {
        const o = el("option", null, opt.label);
        o.value = opt.value;
        sel.appendChild(o);
      }
      sel.value = value != null ? value : pref.default;
      sel.addEventListener("change", () => saveModulePref(id, key, sel.value));
      wrap.appendChild(sel);
      return wrap;
    }
    if (pref.type === "textarea") {
      const wrap = el("label", "theta-set-col");
      wrap.appendChild(el("span", null, pref.label || key));
      const ta = el("textarea");
      ta.rows = 3;
      ta.value = value != null ? value : pref.default || "";
      if (pref.placeholder) ta.placeholder = pref.placeholder;
      let timer = null;
      ta.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(() => saveModulePref(id, key, ta.value), 400);
      });
      wrap.appendChild(ta);
      return wrap;
    }
    if (pref.type === "button") {
      const b = el("button", "theta-mini-btn", pref.label || key);
      b.type = "button";
      b.addEventListener("click", () => runModuleAction(id, key, b));
      return b;
    }
    const wrap = el("label", "theta-set-col");
    wrap.appendChild(el("span", null, pref.label || key));
    const input = el("input");
    input.type = "text";
    input.value = value != null ? value : pref.default || "";
    if (pref.placeholder) input.placeholder = pref.placeholder;
    let timer = null;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => saveModulePref(id, key, input.value), 400);
    });
    wrap.appendChild(input);
    return wrap;
  }

  function moduleCard(id, f, on) {
    const card = el("div", "theta-mod-card" + (on ? " on" : ""));
    const head = el("div", "theta-mod-head");
    const txt = el("div", "theta-mod-txt");
    txt.appendChild(el("div", "theta-mod-name", f.title || id));
    txt.appendChild(el("div", "theta-mod-desc", f.description || ""));
    const sw = el("label", "theta-mod-switch");
    const input = el("input");
    input.type = "checkbox";
    input.checked = on;
    input.addEventListener("change", async () => {
      const stored = await readSettings();
      const cur = Array.isArray(stored.enabledModules)
        ? stored.enabledModules
        : DEFAULT_ENABLED;
      const next = input.checked
        ? Array.from(new Set(cur.concat(id)))
        : cur.filter((x) => x !== id);
      await writeSettings({ enabledModules: next });
      card.classList.toggle("on", input.checked);
    });
    sw.appendChild(input);
    sw.appendChild(el("span", "theta-mod-knob"));
    head.appendChild(txt);
    head.appendChild(sw);
    card.appendChild(head);

    const keys = Object.keys(f.prefs || {});
    if (keys.length) {
      const det = el("details");
      det.appendChild(el("summary", null, "Indstillinger"));
      const prefBody = el("div", "theta-mod-prefs");
      const cur = (settings.modules && settings.modules[id]) || {};
      for (const key of keys) {
        prefBody.appendChild(prefInput(id, key, f.prefs[key], cur[key]));
      }
      det.appendChild(prefBody);
      card.appendChild(det);
    }
    return card;
  }

  function renderModules(root) {
    const search = el("input", "theta-search");
    search.type = "search";
    search.placeholder = "Søg i moduler…";
    const list = el("div", "theta-mod-list");
    root.appendChild(search);
    root.appendChild(list);
    const build = () => fillModuleList(list, search.value);
    search.addEventListener("input", build);
    build();
  }

  function fillModuleList(list, q) {
    clear(list);
    if (!globalThis.ThetaFeatures) {
      list.appendChild(el("p", "theta-hint", "Moduler kunne ikke indlæses."));
      return;
    }
    const query = (q || "").trim().toLowerCase();
    const enabled = new Set(
      Array.isArray(settings.enabledModules) ? settings.enabledModules : DEFAULT_ENABLED
    );
    for (const id of ThetaFeatures.ids()) {
      const f = ThetaFeatures.get(id);
      if (f.auto) continue; // always-on modules have no toggle
      const hay = ((f.title || "") + " " + (f.description || "")).toLowerCase();
      if (query && !hay.includes(query)) continue;
      list.appendChild(moduleCard(id, f, enabled.has(id)));
    }
    if (!list.children.length) {
      list.appendChild(el("p", "theta-hint", "Ingen moduler matcher »" + query + "«."));
    }
  }

  /* ---------- øvrigt: sessioner + dataexport ---------- */

  function whenLabel(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "lige nu";
    if (diff < 3600) return Math.floor(diff / 60) + " min siden";
    if (diff < 86400) return Math.floor(diff / 3600) + " t siden";
    return d.toLocaleDateString("da-DK", { day: "numeric", month: "short" });
  }

  function loadSessionsInto(box) {
    if (!globalThis.ThetaAPI) {
      clear(box);
      box.appendChild(el("p", "theta-hint", "Kunne ikke hente sessioner."));
      return;
    }
    ThetaAPI.sessions().then(async (res) => {
      clear(box);
      if (!res.ok) {
        if (res.status === 401) {
          const t = await ThetaAPI.token();
          box.appendChild(el("p", "theta-hint", t
            ? "Sessionen ser udløbet ud — log ind på app.theta.dk igen."
            : "Log ind på app.theta.dk først. (intet _t-cookie fundet)"));
        } else {
          box.appendChild(el("p", "theta-hint",
            "Kunne ikke hente sessioner. (" + (res.networkError ? "netværk" : "status " + res.status) + ")"));
        }
        return;
      }
      const rows = Array.isArray(res.data) ? res.data : [];
      if (!rows.length) {
        box.appendChild(el("p", "theta-hint", "Ingen aktive sessioner."));
        return;
      }
      for (const s of rows) {
        const row = el("div", "theta-sess-row");
        const txt = el("div", "theta-sess-txt");
        txt.appendChild(el("div", "theta-sess-name",
          (s.userAgent ? s.userAgent.split(" ").slice(0, 3).join(" ") : "Ukendt enhed") +
          (s.isCurrent ? " — denne session" : "")));
        txt.appendChild(el("div", "theta-sess-meta",
          "Set " + (s.lastSeenAt ? whenLabel(s.lastSeenAt) : "aldrig") +
          (s.ipAddress ? " · " + s.ipAddress : "")));
        row.appendChild(txt);
        if (s.can && s.can.revoke) {
          const btn = el("button", "theta-mini-btn", "Log af");
          btn.addEventListener("click", async () => {
            btn.disabled = true;
            const r = await ThetaAPI.revokeSession(s.id);
            if (r.ok) {
              if (globalThis.ThetaToast) ThetaToast.show("Session logget af.");
              loadSessionsInto(box);
            } else {
              if (globalThis.ThetaToast) {
                ThetaToast.show(r.twoStepRequired
                  ? "Kræver ekstra bekræftelse på sitet."
                  : "Kunne ikke logge sessionen af.");
              }
              btn.disabled = false;
            }
          });
          row.appendChild(btn);
        }
        box.appendChild(row);
      }
    });
  }

  function renderMisc(root) {
    root.appendChild(el("div", "theta-sec-label", "Aktive sessioner"));
    const sessList = el("div", "theta-sess-list");
    sessList.appendChild(el("p", "theta-hint", "Henter sessioner…"));
    root.appendChild(sessList);
    loadSessionsInto(sessList);

    root.appendChild(el("div", "theta-sec-label", "Dine data"));
    const exportBtn = el("button", "theta-mini-btn", "📦 Bestil fuldt dataexport hos Theta");
    exportBtn.addEventListener("click", async () => {
      if (!globalThis.ThetaAPI) {
        if (globalThis.ThetaToast) ThetaToast.show("Kunne ikke bestille export.");
        return;
      }
      exportBtn.disabled = true;
      const res = await ThetaAPI.createDataExport();
      exportBtn.disabled = false;
      if (res.ok) {
        if (globalThis.ThetaToast) {
          ThetaToast.show("Export bestilt — Theta sender et link, når den er klar.");
        }
      } else if (res.status === 409) {
        if (globalThis.ThetaToast) ThetaToast.show("Der bygges allerede en export. Vent på den.");
      } else {
        if (globalThis.ThetaToast) ThetaToast.show("Kunne ikke bestille export.");
      }
    });
    root.appendChild(exportBtn);
    root.appendChild(el("p", "theta-hint",
      "Theta pakker dine data og sender et link, når den er klar."));
  }

  function liveStatus() {
    try {
      const cards =
        globalThis.ThetaFeatures && ThetaFeatures.cardRoots
          ? ThetaFeatures.cardRoots().length
          : 0;
      const filtered = document.querySelectorAll(".theta-filtered").length;
      const seen = document.querySelectorAll(".theta-seen").length;
      return (
        "Lige nu: " + cards + " opslag fundet · " + filtered + " filtreret · " +
        seen + " markeret som sete"
      );
    } catch {
      return "";
    }
  }

  // Per-card diagnostic: what the matcher actually sees. Shows every
  // detected card root with its filter/seen state and the first ~70
  // characters of its textContent — if a word "should" match but the
  // card is not FILTRET, the snippet reveals why (text outside the
  // card root, lazy-loaded content, different wording, …).
  // Parked: the Øvrigt tab was emptied in v2.3.0; kept for quick
  // restoration when diagnostics return.
  function cardList() {
    try {
      if (!globalThis.ThetaFeatures || !ThetaFeatures.cardRoots) return "";
      const main = document.querySelector("main") || document.body;
      const nOpslag = main.querySelectorAll('a[href*="/opslag/"]').length;
      const nEvents = main.querySelectorAll('a[href^="/begivenheder/"]').length;
      const nNews = main.querySelectorAll('a[href^="/om/nyheder/"]').length;
      const ff = (settings.modules && settings.modules.feedfilter) || {};
      const sn = (settings.modules && settings.modules.seen) || {};
      // The module's on/off lives in enabledModules, not in its prefs —
      // prefs only hold mode/clear.
      const seenOn = Array.isArray(settings.enabledModules) &&
        settings.enabledModules.indexOf("seen") !== -1;
      const wordInfo =
        " | Ord: " + JSON.stringify(String(ff.words || "").split(/[,\n]/).map((w) => w.trim()).filter(Boolean)) +
        " | Set: " + (seenOn ? (sn.mode || "dim") : "off") +
        " | Side: " + (location.pathname || "/");
      const head =
        "Links: " + nOpslag + " opslag · " + nEvents + " begivenheder · " +
        nNews + " nyheder" + wordInfo + "\n";
      const roots = ThetaFeatures.cardRoots();
      if (!roots.length) return head + "Ingen kort fundet i feedet.";
      return head + roots
        .map((c, i) => {
          const tags = [
            c.classList.contains("theta-filtered") ? "FILTRET" : null,
            c.classList.contains("theta-seen") ? "SET" : null,
            c.classList.contains("theta-seen-fresh") ? "NY-SET" : null,
          ]
            .filter(Boolean)
            .join("+");
          // Seen tracks cards through ThetaFeatures.postIdOf — links when
          // they exist, React fiber otherwise. Show the result per card.
          const a = c.querySelector("a[href]");
          const href = a ? (a.getAttribute("href") || "").slice(0, 44) : "ingen-link";
          let id = "id:-";
          try {
            id = "id:" + (ThetaFeatures.postIdOf(c) || "-");
          } catch {
            /* ignore */
          }
          const text = (c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 70);
          return (i + 1) + ". [" + tags + "] " + id + " " + href + " | " + text;
        })
        .join("\n");
    } catch {
      return "";
    }
  }

  /* ---------- panel shell ---------- */

  function openPanel() {
    if (!panel) return;
    renderBody();
    updateFoot();
    panel.classList.add("theta-panel-open");
  }

  function closePanel() {
    if (panel) panel.classList.remove("theta-panel-open");
  }

  function togglePanel() {
    if (!panel) return;
    if (panel.classList.contains("theta-panel-open")) closePanel();
    else openPanel();
  }

  function onOutsideClick(e) {
    if (!panel || !btn) return;
    if (panel.contains(e.target) || btn.contains(e.target)) return;
    closePanel();
  }

  function onKeydown(e) {
    if (e.key === "Escape") closePanel();
  }

  function boot() {
    btn = document.createElement("button");
    btn.id = "theta-gear-btn";
    btn.title = "SynTheta";
    btn.setAttribute("aria-label", "SynTheta");
    btn.textContent = "⚙";
    document.documentElement.appendChild(btn);
    btn.addEventListener("click", togglePanel);

    panel = el("div");
    panel.id = "theta-panel";

    const head = el("div", "theta-panel-head");
    head.appendChild(el("span", null, "SynTheta"));
    const close = el("button", "theta-panel-close", "×");
    close.title = "Luk";
    close.addEventListener("click", closePanel);
    head.appendChild(close);
    panel.appendChild(head);
    panel.appendChild(renderTabs());

    body = el("div", "theta-panel-body");
    panel.appendChild(body);

    panel.appendChild(
      (foot = el(
        "div",
        "theta-panel-foot",
        "Ændringer gemmes og gælder med det samme."
      ))
    );
    document.documentElement.appendChild(panel);

    document.addEventListener("click", onOutsideClick, true);
    document.addEventListener("keydown", onKeydown);
  }

  // Live ground truth in the panel foot: extension version + what the
  // detector sees right now, so "does it work?" never needs the console.
  function updateFoot() {
    if (!foot) return;
    let v = "";
    try {
      v = "v" + browser.runtime.getManifest().version + " · ";
    } catch {}
    foot.textContent = v + liveStatus() + " — Ændringer gemmes og gælder med det samme.";
  }

  const style = document.createElement("style");
  style.textContent =
    "#theta-gear-btn{position:fixed;bottom:18px;right:18px;width:40px;height:40px;" +
    "border-radius:50%;border:1px solid var(--border,#e5e5e5);" +
    "background:var(--primary,#6e31ff);color:var(--primary-foreground,#fff);" +
    "font-size:20px;line-height:1;cursor:pointer;z-index:99999;" +
    "box-shadow:0 2px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;}" +
    "#theta-gear-btn:hover{filter:brightness(1.1);}" +
    "#theta-panel{position:fixed;bottom:66px;right:18px;width:340px;max-height:75vh;" +
    "overflow-y:auto;background:var(--surface,#fff);color:var(--foreground,#111);" +
    "border:1px solid var(--border,#e5e5e5);border-radius:12px;" +
    "box-shadow:0 8px 30px rgba(0,0,0,.25);z-index:99999;display:none;" +
    "font-family:inherit;font-size:13px;}" +
    "#theta-panel.theta-panel-open{display:block;}" +
    ".theta-panel-head{display:flex;align-items:center;justify-content:space-between;" +
    "padding:10px 14px;font-weight:700;border-bottom:1px solid var(--border,#e5e5e5);}" +
    ".theta-panel-close{background:none;border:none;font-size:16px;cursor:pointer;" +
    "color:inherit;opacity:.6;padding:0 2px;}" +
    ".theta-panel-close:hover{opacity:1;}" +
    ".theta-tabs{display:flex;border-bottom:1px solid var(--border,#e5e5e5);}" +
    ".theta-tab{flex:1;background:none;border:none;border-bottom:2px solid transparent;" +
    "padding:8px 0;font:inherit;font-size:12px;cursor:pointer;color:inherit;opacity:.65;}" +
    ".theta-tab.active{opacity:1;font-weight:700;border-bottom-color:var(--primary,#6e31ff);}" +
    ".theta-panel-body{padding:10px 14px;}" +
    ".theta-sec-label{font-size:11px;text-transform:uppercase;letter-spacing:.06em;" +
    "opacity:.6;margin:10px 0 6px;}" +
    ".theta-sec-label:first-child{margin-top:0;}" +
    ".theta-tpl-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}" +
    ".theta-tpl-card{border:1px solid var(--border,#e5e5e5);border-radius:8px;" +
    "padding:7px;cursor:pointer;}" +
    ".theta-tpl-card:hover{background:var(--muted,rgba(0,0,0,.04));}" +
    ".theta-tpl-card.selected{border-color:var(--primary,#6e31ff);" +
    "box-shadow:0 0 0 1px var(--primary,#6e31ff);}" +
    ".theta-swatch{display:flex;gap:3px;margin-bottom:5px;}" +
    ".theta-swatch i{width:14px;height:14px;border-radius:4px;display:block;" +
    "border:1px solid rgba(0,0,0,.12);}" +
    ".theta-font-preview{font-size:17px;line-height:1.2;margin-bottom:3px;}" +
    ".theta-tpl-name{font-weight:600;font-size:12px;}" +
    ".theta-tpl-blurb{font-size:10px;opacity:.6;line-height:1.3;}" +
    ".theta-accent-row{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}" +
    ".theta-accent-dot{width:20px;height:20px;border-radius:50%;border:2px solid transparent;" +
    "cursor:pointer;padding:0;}" +
    ".theta-accent-dot.selected{border-color:var(--foreground,#111);}" +
    ".theta-accent-row input[type=color]{width:26px;height:20px;padding:0;border:none;" +
    "background:none;cursor:pointer;}" +
    ".theta-mini-btn{font:inherit;font-size:11px;padding:3px 9px;border-radius:7px;" +
    "border:1px solid var(--border,#e5e5e5);background:var(--surface,#fff);color:inherit;" +
    "cursor:pointer;}" +
    ".theta-mini-btn:hover{background:var(--muted,rgba(0,0,0,.05));}" +
    ".theta-css-ta,.theta-set-col textarea,.theta-set-col input," +
    ".theta-search,.theta-inline-input{width:100%;box-sizing:border-box;font:inherit;" +
    "font-size:12px;padding:6px 8px;border-radius:8px;border:1px solid var(--border,#e5e5e5);" +
    "background:var(--background,#fff);color:inherit;}" +
    ".theta-css-ta{font-family:ui-monospace,Menlo,monospace;font-size:11px;resize:vertical;}" +
    ".theta-search{margin-bottom:8px;}" +
    ".theta-set-row{display:flex;align-items:center;gap:8px;padding:5px 0;cursor:pointer;}" +
    ".theta-set-row span{flex:1;}" +
    ".theta-inline-input{width:90px !important;flex:none;}" +
    ".theta-set-col{display:block;padding:5px 0;}" +
    ".theta-set-col span{display:block;font-size:11px;opacity:.7;margin-bottom:3px;}" +
    ".theta-mod-list{display:flex;flex-direction:column;gap:7px;}" +
    ".theta-mod-card{border:1px solid var(--border,#e5e5e5);border-radius:9px;padding:8px 10px;}" +
    ".theta-mod-card.on{border-color:var(--primary,#6e31ff);}" +
    ".theta-mod-head{display:flex;align-items:center;gap:10px;}" +
    ".theta-mod-txt{flex:1;min-width:0;}" +
    ".theta-mod-name{font-weight:600;font-size:12.5px;}" +
    ".theta-mod-desc{font-size:11px;opacity:.65;line-height:1.35;}" +
    ".theta-mod-switch{position:relative;width:34px;height:20px;border-radius:999px;" +
    "background:var(--muted,#ccc);transition:background .15s;flex-shrink:0;cursor:pointer;}" +
    ".theta-mod-switch input{position:absolute;opacity:0;pointer-events:none;}" +
    ".theta-mod-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;" +
    "border-radius:50%;background:var(--background,#fff);transition:left .15s;" +
    "box-shadow:0 1px 3px rgba(0,0,0,.3);display:block;}" +
    ".theta-mod-switch input:checked ~ .theta-mod-knob{left:16px;}" +
    ".theta-mod-card.on .theta-mod-switch{background:var(--primary,#6e31ff);}" +
    ".theta-mod-card details{margin-top:6px;}" +
    ".theta-mod-card summary{font-size:11px;cursor:pointer;opacity:.7;}" +
    ".theta-mod-card summary:hover{opacity:1;}" +
    ".theta-mod-prefs{padding-top:4px;}" +
    ".theta-hint{font-size:11px;opacity:.6;margin:6px 0;}" +
    ".theta-sess-list{display:flex;flex-direction:column;gap:6px;}" +
    ".theta-sess-row{border:1px solid var(--border,#e5e5e5);border-radius:9px;" +
    "padding:7px 9px;display:flex;align-items:center;gap:8px;}" +
    ".theta-sess-txt{flex:1;min-width:0;}" +
    ".theta-sess-name{font-size:12px;font-weight:600;overflow:hidden;" +
    "text-overflow:ellipsis;white-space:nowrap;}" +
    ".theta-sess-meta{font-size:10.5px;opacity:.65;overflow:hidden;" +
    "text-overflow:ellipsis;white-space:nowrap;}" +
    ".theta-sess-row .theta-mini-btn{flex:none;}" +
    ".theta-card-list{font-family:ui-monospace,Menlo,monospace;font-size:10px;line-height:1.5;" +
    "white-space:pre-line;background:var(--muted,rgba(0,0,0,.04));border-radius:8px;" +
    "padding:7px 9px;max-height:180px;overflow-y:auto;word-break:break-word;}" +
    ".theta-panel-foot{padding:8px 14px;font-size:11px;opacity:.6;" +
    "border-top:1px solid var(--border,#e5e5e5);}";
  document.documentElement.appendChild(style);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
