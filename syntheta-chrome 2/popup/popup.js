/*
 * Popup: Home (notifications + events near me), Sessions, Settings.
 * Talks to the API directly via lib/api.js (same bearer-cookie auth).
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const DEFAULTS = {
    notifier: true,
    quietFrom: "23:00",
    quietTo: "07:30",
    mutedKeywords: [],
    autoDark: false,
    autoDarkFrom: "22:00",
    autoDarkTo: "07:00",
    exportReminder: false,
    lastExportAt: 0,
    template: "classic",
    customCss: "",
    font: "system",
    accentColor: "",
  };

  let settings = Object.assign({}, DEFAULTS);
  let myId = null;

  async function loadSettings() {
    let stored = null;
    if (globalThis.ThetaSettings) stored = await ThetaSettings.read();
    if (!stored) {
      try {
        const got = await browser.storage.sync.get("settings");
        stored = (got && got.settings) || {};
      } catch {
        /* keep defaults */
      }
    }
    settings = Object.assign({}, DEFAULTS, stored || {});
  }

  async function saveSettings(patch) {
    // Merge into the FRESH stored settings, not our stale copy — the
    // background updates feedState/lastSeenPostId between our reads.
    let stored = {};
    if (globalThis.ThetaSettings) {
      stored = (await ThetaSettings.read()) || {};
    } else {
      try {
        const got = await browser.storage.sync.get("settings");
        stored = (got && got.settings) || {};
      } catch {
        /* fall back to in-memory */
      }
    }
    Object.assign(settings, stored, patch);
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

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 2200);
  }

  function when(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "lige nu";
    if (diff < 3600) return Math.floor(diff / 60) + " min siden";
    if (diff < 86400) return Math.floor(diff / 3600) + " t siden";
    return d.toLocaleDateString("da-DK", { day: "numeric", month: "short" });
  }

  /* ---------- tabs ---------- */

  document.querySelectorAll("nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("nav button").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll("section.tab").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      $("tab-" + btn.dataset.tab).classList.add("active");
      if (btn.dataset.tab === "sessions") loadSessions();
      if (btn.dataset.tab === "moduler") buildModuleList($("module-search").value);
    });
  });

  /* ---------- home: notifications ---------- */

  async function loadNotifications() {
    const ul = $("notif-list");
    ul.innerHTML = "<li class='meta'>Henter…</li>";
    const res = await ThetaAPI.notifications(8);
    if (!res.ok) {
      ul.innerHTML = res.status === 401
        ? "<li class='meta'>Log ind på app.theta.dk først.</li>"
        : "<li class='meta'>Kunne ikke hente notifikationer.</li>";
      return;
    }
    const rows = Array.isArray(res.data) ? res.data : (res.data && res.data.items) || [];
    if (!rows.length) {
      ul.innerHTML = "<li class='meta'>Ingen notifikationer endnu.</li>";
      return;
    }
    ul.innerHTML = "";
    for (const n of rows.slice(0, 8)) {
      const li = document.createElement("li");
      if (!n.isRead) li.classList.add("unread");
      const a = document.createElement("a");
      a.href = "https://app.theta.dk" + (n.href || "");
      a.target = "_blank";
      a.textContent = n.text || n.notificationType || "Notifikation";
      const whenEl = document.createElement("div");
      whenEl.className = "when";
      whenEl.textContent = when(n.createdAt) + (n.unreadCount ? " · " + n.unreadCount + " nye" : "");
      a.appendChild(whenEl);
      li.appendChild(a);
      ul.appendChild(li);
    }
  }


  /* ---------- sessions ---------- */

  async function loadSessions() {
    const ul = $("session-list");
    ul.innerHTML = "<li class='meta'>Henter…</li>";
    const res = await ThetaAPI.sessions();
    if (!res.ok) {
      const why = res.networkError ? "netværk" : "status " + res.status;
      console.info("[syntheta] sessions: hentning fejlede —", why);
      if (res.status === 401) {
        const t = await ThetaAPI.token();
        ul.innerHTML = t
          ? "<li class='meta'>Sessionen ser udløbet ud — log ind på app.theta.dk igen.</li>"
          : "<li class='meta'>Log ind på app.theta.dk først. (intet _t-cookie fundet)</li>";
      } else {
        ul.innerHTML = "<li class='meta'>Kunne ikke hente sessioner. (" + why + ")</li>";
      }
      return;
    }
    const rows = Array.isArray(res.data) ? res.data : [];
    ul.innerHTML = "";
    for (const s of rows) {
      const li = document.createElement("li");
      const label = document.createElement("div");
      label.textContent =
        (s.userAgent ? s.userAgent.split(" ").slice(0, 3).join(" ") : "Ukendt enhed") +
        (s.isCurrent ? " — denne session" : "");
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent =
        "Set " + (s.lastSeenAt ? when(s.lastSeenAt) : "aldrig") +
        (s.ipAddress ? " · " + s.ipAddress : "");
      li.appendChild(label);
      li.appendChild(meta);
      if (s.can && s.can.revoke) {
        const btn = document.createElement("button");
        btn.className = "danger secondary";
        btn.textContent = "Log af";
        btn.style.cssText = "float:right;font-size:11px;padding:3px 10px;";
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          const r = await ThetaAPI.revokeSession(s.id);
          if (r.ok) {
            toast("Session logget af.");
            loadSessions();
            browser.runtime.sendMessage({ type: "refresh-badge" });
          } else {
            toast(r.twoStepRequired ? "Kræver ekstra bekræftelse på sitet." : "Kunne ikke logge sessionen af.");
            btn.disabled = false;
          }
        });
        li.appendChild(btn);
      }
      ul.appendChild(li);
    }
  }

  /* ---------- settings: appearance templates ---------- */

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

  function buildTemplateGrid() {
    const grid = $("template-grid");
    grid.innerHTML = "";
    for (const [id, tpl] of Object.entries(globalThis.THETA_TEMPLATES || {})) {
      const card = document.createElement("div");
      card.className = "tpl-card" + (settings.template === id ? " selected" : "");
      card.dataset.id = id;
      const sw = document.createElement("div");
      sw.className = "tpl-swatch";
      for (const c of TPL_SWATCHES[id] || ["#ccc"]) {
        const i = document.createElement("i");
        i.style.background = c;
        sw.appendChild(i);
      }
      const name = document.createElement("div");
      name.className = "tpl-name";
      name.textContent = tpl.name;
      const blurb = document.createElement("div");
      blurb.className = "tpl-blurb";
      blurb.textContent = tpl.blurb;
      card.appendChild(sw);
      card.appendChild(name);
      card.appendChild(blurb);
      card.addEventListener("click", () => {
        grid.querySelectorAll(".tpl-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        settings.template = id;
        // Save at once: the content script applies it live via storage.onChanged.
        saveSettings({ template: id });
      });
      grid.appendChild(card);
    }
  }

  /* ---------- settings: font + accent colour ---------- */

  const ACCENT_PRESETS = [
    "#5d17e0", "#ec4899", "#e11d48", "#ea580c", "#ca8a04",
    "#16a34a", "#0d9488", "#0ea5e9", "#6366f1", "#a855f7",
  ];

  function buildFontGrid() {
    const grid = $("font-grid");
    grid.innerHTML = "";
    for (const [id, f] of Object.entries(globalThis.THETA_FONTS || {})) {
      const card = document.createElement("div");
      card.className = "tpl-card font-card" + (settings.font === id ? " selected" : "");
      card.dataset.id = id;
      const preview = document.createElement("div");
      preview.className = "font-preview";
      preview.textContent = "Aa Theta";
      preview.style.fontFamily = f.stack || "";
      const name = document.createElement("div");
      name.className = "tpl-name";
      name.textContent = f.name;
      const blurb = document.createElement("div");
      blurb.className = "tpl-blurb";
      blurb.textContent = f.blurb;
      card.appendChild(preview);
      card.appendChild(name);
      card.appendChild(blurb);
      card.addEventListener("click", () => {
        grid.querySelectorAll(".font-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        settings.font = id;
        // Instant, like the templates: the content script applies it live.
        saveSettings({ font: id });
      });
      grid.appendChild(card);
    }
  }

  function buildAccentRow() {
    const row = $("accent-presets");
    row.innerHTML = "";
    const current = (settings.accentColor || "").toLowerCase();
    for (const hex of ACCENT_PRESETS) {
      const b = document.createElement("button");
      b.type = "button";
      b.style.background = hex;
      b.title = hex;
      if (current === hex.toLowerCase()) b.classList.add("selected");
      b.addEventListener("click", () => {
        settings.accentColor = hex;
        $("accent-color").value = hex;
        saveSettings({ accentColor: hex });
        buildAccentRow();
      });
      row.appendChild(b);
    }
  }

  // Debounced like the CSS box — the picker fires input continuously
  // while dragging, and each event would hit storage.sync.
  let accentTimer = null;
  $("accent-color").addEventListener("input", () => {
    clearTimeout(accentTimer);
    accentTimer = setTimeout(() => {
      settings.accentColor = $("accent-color").value;
      saveSettings({ accentColor: settings.accentColor });
      buildAccentRow();
    }, 300);
  });

  $("accent-reset").addEventListener("click", () => {
    settings.accentColor = "";
    saveSettings({ accentColor: "" });
    buildAccentRow();
    toast("Accentfarve nulstillet.");
  });

  function fillSettingsForm() {
    $("notifier").checked = settings.notifier;
    $("quiet-from").value = settings.quietFrom;
    $("quiet-to").value = settings.quietTo;
    $("muted-keywords").value = (settings.mutedKeywords || []).join(", ");
    $("theme").value = settings.theme || "system";
    $("text-size").value = settings.textSize || "normal";
    $("bold-text").checked = !!settings.boldText;
    $("high-contrast").checked = !!settings.highContrast;
    $("auto-dark").checked = settings.autoDark;
    $("autodark-from").value = settings.autoDarkFrom;
    $("autodark-to").value = settings.autoDarkTo;
    $("custom-css").value = settings.customCss || "";
    $("export-reminder").checked = settings.exportReminder;
    buildTemplateGrid();
    buildFontGrid();
    buildAccentRow();
    $("accent-color").value = settings.accentColor || "#5d17e0";
    const last = settings.lastExportAt
      ? "Sidste export bestilt: " + new Date(settings.lastExportAt).toLocaleDateString("da-DK")
      : "Ingen export bestilt endnu.";
    $("export-status").textContent = last;
  }

  $("save-appearance").addEventListener("click", async () => {
    // Everything visual saves together: server-side fields via PATCH /me,
    // browser-side fields (template + custom CSS) via storage.
    await saveSettings({
      template: settings.template,
      customCss: $("custom-css").value,
      font: settings.font,
      accentColor: settings.accentColor,
    });
    const body = {
      theme: $("theme").value,
      textSize: $("text-size").value,
      boldText: $("bold-text").checked,
      highContrast: $("high-contrast").checked,
    };
    const res = await ThetaAPI.patchMe(body);
    if (res.ok) {
      toast("Udseende gemt — gælder på alle dine enheder.");
    } else if (res.twoStepRequired) {
      toast("Kræver ekstra bekræftelse på sitet.");
    } else {
      toast("Kunne ikke gemme på serveren.");
    }
  });

  // Save the CSS as it is typed (debounced) — a popup that closes before
  // blur used to lose the paste entirely.
  let cssSaveTimer = null;
  $("custom-css").addEventListener("input", () => {
    clearTimeout(cssSaveTimer);
    cssSaveTimer = setTimeout(() => saveSettings({ customCss: $("custom-css").value }), 500);
  });

  /* ---------- settings: notifications ---------- */

  $("notifier").addEventListener("change", () => saveSettings({ notifier: $("notifier").checked }));
  $("quiet-from").addEventListener("change", () => saveSettings({ quietFrom: $("quiet-from").value }));
  $("quiet-to").addEventListener("change", () => saveSettings({ quietTo: $("quiet-to").value }));
  $("muted-keywords").addEventListener("change", () =>
    saveSettings({
      mutedKeywords: $("muted-keywords").value.split(",").map((s) => s.trim()).filter(Boolean),
    })
  );

  /* ---------- settings: auto dark ---------- */

  $("auto-dark").addEventListener("change", () => saveSettings({ autoDark: $("auto-dark").checked }));
  $("autodark-from").addEventListener("change", () => saveSettings({ autoDarkFrom: $("autodark-from").value }));
  $("autodark-to").addEventListener("change", () => saveSettings({ autoDarkTo: $("autodark-to").value }));

  /* ---------- settings: data ---------- */

  $("export-reminder").addEventListener("change", () =>
    saveSettings({ exportReminder: $("export-reminder").checked })
  );

  $("export-bookmarks").addEventListener("click", async () => {
    toast("Henter bogmærker…");
    const all = [];
    let cursor = undefined;
    for (let page = 0; page < 10; page++) {
      const res = await ThetaAPI.bookmarks(cursor);
      if (!res.ok) {
        toast(res.status === 401 ? "Log ind først." : "Kunne ikke hente bogmærker.");
        return;
      }
      const rows = Array.isArray(res.data) ? res.data : [];
      all.push(...rows);
      cursor = res.meta && res.meta.nextCursor;
      if (!cursor || !rows.length) break;
    }
    const blob = new Blob([JSON.stringify(all, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "theta-bookmarks-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(all.length + " bogmærker eksporteret.");
  });

  $("order-export").addEventListener("click", async () => {
    const res = await ThetaAPI.createDataExport();
    if (res.ok) {
      await saveSettings({ lastExportAt: Date.now() });
      $("export-status").textContent = "Sidste export bestilt: " + new Date().toLocaleDateString("da-DK");
      toast("Export bestilt — Theta sender et link, når den er klar.");
    } else if (res.status === 409) {
      toast("Der bygges allerede en export. Vent på den.");
    } else {
      toast("Kunne ikke bestille export.");
    }
  });

  /* ---------- moduler: registry-driven cards ---------- */

  const DEFAULT_ENABLED = ["keyboardnav", "draftsync", "legacylinks"];

  function enabledList() {
    return Array.isArray(settings.enabledModules) ? settings.enabledModules : DEFAULT_ENABLED;
  }

  function modulePrefs(id) {
    return (settings.modules && settings.modules[id]) || {};
  }

  // Read fresh, merge the one module's prefs, write — the background and
  // the content script share this settings object.
  async function saveModulePref(id, key, value) {
    let stored = {};
    if (globalThis.ThetaSettings) {
      stored = (await ThetaSettings.read()) || {};
    } else {
      try {
        const got = await browser.storage.sync.get("settings");
        stored = (got && got.settings) || {};
      } catch {
        /* fall back to in-memory */
      }
    }
    const modules = Object.assign({}, stored.modules);
    modules[id] = Object.assign({}, modules[id], { [key]: value });
    Object.assign(settings, stored, { modules });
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

  async function toggleModule(id, on) {
    let stored = {};
    if (globalThis.ThetaSettings) {
      stored = (await ThetaSettings.read()) || {};
    } else {
      try {
        const got = await browser.storage.sync.get("settings");
        stored = (got && got.settings) || {};
      } catch {
        /* fall back to in-memory */
      }
    }
    const cur = Array.isArray(stored.enabledModules) ? stored.enabledModules : DEFAULT_ENABLED;
    const next = on ? Array.from(new Set(cur.concat(id))) : cur.filter((x) => x !== id);
    Object.assign(settings, stored, { enabledModules: next });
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

  function prefInput(id, key, pref, value) {
    if (pref.type === "checkbox") {
      const label = document.createElement("label");
      label.className = "switch";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !!value;
      input.addEventListener("change", () => saveModulePref(id, key, input.checked));
      label.appendChild(input);
      label.appendChild(document.createTextNode(pref.label || key));
      return label;
    }
    if (pref.type === "select") {
      const wrap = document.createElement("label");
      wrap.className = "block";
      wrap.appendChild(document.createTextNode(pref.label || key));
      const sel = document.createElement("select");
      for (const opt of pref.options || []) {
        const o = document.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        sel.appendChild(o);
      }
      sel.value = value != null ? value : pref.default;
      sel.addEventListener("change", () => saveModulePref(id, key, sel.value));
      wrap.appendChild(sel);
      return wrap;
    }
    if (pref.type === "textarea") {
      const wrap = document.createElement("label");
      wrap.className = "block";
      wrap.appendChild(document.createTextNode(pref.label || key));
      const ta = document.createElement("textarea");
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
      const btn = document.createElement("button");
      btn.className = "secondary";
      btn.textContent = pref.label || key;
      btn.addEventListener("click", () => runModuleAction(id, key));
      return btn;
    }
    // text (and anything unknown) falls back to a text input
    const wrap = document.createElement("label");
    wrap.className = "block";
    wrap.appendChild(document.createTextNode(pref.label || key));
    const input = document.createElement("input");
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

  async function runModuleAction(id, key) {
    if (id === "seen" && key === "clear") {
      try {
        await browser.storage.local.set({ thetaSeenIds: [] });
        toast("Sete opslag nulstillet — alt dæmpes ikke længere.");
      } catch {
        toast("Kunne ikke nulstille.");
      }
    }
  }

  function buildModuleList(filter) {
    const list = $("module-list");
    if (!globalThis.ThetaFeatures) {
      list.innerHTML = "<p class='hint'>Moduler kunne ikke indlæses.</p>";
      return;
    }
    const q = (filter || "").trim().toLowerCase();
    const enabled = new Set(enabledList());
    list.innerHTML = "";
    for (const id of ThetaFeatures.ids()) {
      const f = ThetaFeatures.get(id);
      if (f.auto) continue; // always-on modules have no toggle
      const hay = ((f.title || "") + " " + (f.description || "")).toLowerCase();
      if (q && !hay.includes(q)) continue;
      const on = enabled.has(id);

      const card = document.createElement("div");
      card.className = "mod-card" + (on ? " on" : "");

      const head = document.createElement("div");
      head.className = "mod-head";
      const txt = document.createElement("div");
      txt.className = "mod-txt";
      const name = document.createElement("div");
      name.className = "mod-name";
      name.textContent = f.title || id;
      const desc = document.createElement("div");
      desc.className = "mod-desc";
      desc.textContent = f.description || "";
      txt.appendChild(name);
      txt.appendChild(desc);

      const sw = document.createElement("label");
      sw.className = "mod-switch";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = on;
      input.addEventListener("change", () => {
        toggleModule(id, input.checked).then(() => {
          card.classList.toggle("on", input.checked);
        });
      });
      const knob = document.createElement("span");
      knob.className = "mod-knob";
      sw.appendChild(input);
      sw.appendChild(knob);

      head.appendChild(txt);
      head.appendChild(sw);
      card.appendChild(head);

      const prefKeys = Object.keys(f.prefs || {});
      if (prefKeys.length) {
        const det = document.createElement("details");
        const sum = document.createElement("summary");
        sum.textContent = "Indstillinger";
        det.appendChild(sum);
        const body = document.createElement("div");
        body.className = "mod-prefs";
        const cur = modulePrefs(id);
        for (const key of prefKeys) {
          body.appendChild(prefInput(id, key, f.prefs[key], cur[key]));
        }
        det.appendChild(body);
        card.appendChild(det);
      }

      list.appendChild(card);
    }
    if (!list.children.length) {
      const none = document.createElement("p");
      none.className = "hint";
      none.textContent = "Ingen moduler matcher »" + q + "«.";
      list.appendChild(none);
    }
  }

  $("module-search").addEventListener("input", () => buildModuleList($("module-search").value));

  /* ---------- moduler: backup export/import ---------- */

  $("backup-export").addEventListener("click", async () => {
    let syncData = {};
    let localData = {};
    try {
      syncData = await browser.storage.sync.get("settings");
      localData = await browser.storage.local.get("thetaSeenIds");
    } catch {
      /* keep empty */
    }
    const pack = {
      thetaCompanion: 2,
      exportedAt: new Date().toISOString(),
      settings: syncData.settings || {},
      thetaSeenIds: localData.thetaSeenIds || [],
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "syntheta-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast("Indstillinger eksporteret.");
  });

  $("backup-import").addEventListener("click", () => $("backup-file").click());

  $("backup-file").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const pack = JSON.parse(await file.text());
      if (!pack || pack.thetaCompanion !== 2 || typeof pack.settings !== "object") {
        toast("Ugyldig backupfil.");
        return;
      }
      // Merge into what is already stored: imported values win per key,
      // module prefs merge per module, nothing else is touched.
      let stored = {};
      if (globalThis.ThetaSettings) {
        stored = (await ThetaSettings.read()) || {};
      } else {
        try {
          const got = await browser.storage.sync.get("settings");
          stored = (got && got.settings) || {};
        } catch {
          /* start from empty */
        }
      }
      const merged = Object.assign({}, stored, pack.settings);
      merged.modules = Object.assign({}, stored.modules, pack.settings.modules || {});
      if (globalThis.ThetaSettings) {
        await ThetaSettings.write(merged);
      } else {
        await browser.storage.sync.set({ settings: merged });
      }
      if (Array.isArray(pack.thetaSeenIds)) {
        await browser.storage.local.set({ thetaSeenIds: pack.thetaSeenIds });
      }
      settings = Object.assign({}, DEFAULTS, merged);
      fillSettingsForm();
      buildModuleList($("module-search").value);
      toast("Indstillinger importeret.");
    } catch {
      toast("Kunne ikke læse backupfilen.");
    }
    e.target.value = "";
  });

  /* ---------- boot ---------- */

  (async () => {
    await loadSettings();
    fillSettingsForm();
    buildModuleList("");
    const me = await ThetaAPI.me();
    if (me.ok && me.data) {
      myId = me.data.id;
      loadNotifications();
    } else {
      $("signed-out").classList.remove("hidden");
      $("notif-list").innerHTML = "<li class='meta'>Log ind på app.theta.dk først.</li>";
    }
  })();
})();
