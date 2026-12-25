# SynTheta (unofficial Firefox extension)

A companion for **app.theta.dk** built from reading Theta's open source
(GitHub: osogdata/theta, AGPL). It uses your own logged-in session — it never
sees or stores your password.

## Install (temporary, no signing needed)

1. Firefox → `about:debugging#/runtime/this-firefox`
2. **Load Temporary Add-on…** → pick `manifest.json` in this folder
3. Log in to app.theta.dk in a normal tab (the extension rides that session)

## Chrome / Chromium browsers

The same source builds for Chrome: `./make-chrome.sh` produces
`/tmp/syntheta-chrome/` (load via `chrome://extensions` → Developer mode →
**Load unpacked**) and `../syntheta-chrome.zip` for the Chrome Web Store.
Only the manifest differs — Chrome gets a service worker background
(`background.js` pulls in the lib files itself via `importScripts`) and no
`browser_specific_settings`; `lib/shim.js` aliases `chrome` to the
Firefox-style `browser` namespace the code is written against.
Chrome hides page-set JS state (React fibers) from content scripts, so
`features/fiber-main.js` runs in the page's main world and reports post
ids back over `postMessage` (used by the seen module).

## What it does

**Passive (background)**
- Unread badge on the toolbar icon (same number as the site's bell)
- Desktop notifications for new feed posts, with quiet hours and muted keywords
- Auto dark mode: switches the site's server-side theme on a schedule
- Data-export reminder every 90 days (optional)

**Popup (4 tabs)**
- *Hjem*: latest notifications (unread highlighted)
- *Udseende*: everything visual in one tab — server-side theme, text size,
  bold and high contrast (saved server-side, syncs to all devices) ·
  **18 templates** (Theta Classic, Hav & Skov, Nord,
  Pink Glitter — sparkles + moving rainbow, Midnight OLED, Large Print,
  Catppuccin, Tokyo Night, Rosé Pine, Everforest, Gruvbox, Cyber Neon —
  animated neon grid, Minimal, Boglig, plus four showpieces: **Aurora**
  (drifting northern lights + frosted glass cards), **Brutal**
  (neubrutalism: thick borders, hard shadows, candy-stripe bar), **Glass**
  (pastel gradient + translucent blurred cards) and **Vapor** (vaporwave
  neon with animated gradient headings) — full re-themes via the site's own
  CSS tokens, light + dark variants unless noted) · **8 typefaces** with
  live previews (System, Boglig serif, Redaktionel headings, Kodeskrift
  mono, Blød round, Futur geometric, Skrivemaskine typewriter, Kridt
  handwritten) · **accent-colour picker** (one hex recolours every button,
  link and highlight inside any template) + custom CSS
- *Sessioner*: every device logged in as you, one-click revoke
- *Indstillinger*: notifier, quiet hours, keywords · auto-dark
  schedule · bookmark export (JSON) · order a full data export

**On the site itself**
- Appearance (template + typeface + accent colour + custom CSS) applied live
- `j` / `k` / `o` keyboard navigation in feeds
- "📅 Til kalender" button on event pages → downloads a real `.ics` file
- Draft sync: unfinished posts follow you between browsers (Firefox Sync)
- On old theta.dk links (`/t/<slug>/<id>` Discourse style): resolves them via
  the site's legacy-id API to the new post URL

## Modules (v2.0)

Everything the extension does on the site is now a **toggleable module**,
XKit-Rewritten style. Turn modules on/off live — no reload — from either:

- the **Moduler** tab in the popup (search, per-module settings, backup), or
- the **floating ⚙ button** bottom-right on app.theta.dk (quick toggles).

| Module | What it does |
| --- | --- |
| Tastaturnavigation | `j`/`k`/`o` keyboard navigation (on by default) |
| Til kalender | `.ics` download button on event pages (on by default) |
| Udkast på tværs | draft sync between browsers (on by default) |
| Gamle links | old theta.dk/t/… links → new site (on by default) |
| Feedfilter | hide or dim feed posts matching your word list |
| Set-mærkning | remember scrolled-past posts, dim or hide them next visit |
| Åbn i fane | feed clicks open posts in a (background) tab, feed scroll survives |
| Layoutjusteringer | compact feed, wider column, square avatars |
| Anonym som standard | new posts/comments start anonymous via the site's own toggle, where the group allows it |
| Små beskeder | small in-page toasts when Companion does something (always on) |

**Backup**: the Moduler tab can export all Companion settings (modules,
appearance, notifications, seen-ids) to JSON and import them again —
handy between machines.

## Permissions, honestly

- `cookies` — read the `_t` session cookie to authenticate API calls as you
- `alarms` — the 1-minute poll / schedules
- `notifications` — desktop notifications
- `storage` (+ sync) — your settings and drafts
- Host access to `app.theta.dk` and `theta.dk` — API calls and link rewriting

No data leaves your browser except calls to app.theta.dk itself, made as you.

## Notes

- Firefox MV3 event page (`background.scripts`), no build step, plain JS.
- Templates override the site's own semantic CSS tokens (`--background`,
  `--surface`, `--primary`, …) with light + dark variants each — real
  re-themes, not filters, and they survive site redesigns better than
  targeting hashed class names.
- The layers stack in a fixed order — template → accent → font → custom
  CSS — so an accent colour recolours any template, a typeface rides on
  any combination, and your own CSS always wins.
