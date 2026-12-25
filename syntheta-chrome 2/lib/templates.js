/*
 * Appearance templates for app.theta.dk.
 *
 * Theta's globals.css defines a full semantic token system on :root (light)
 * and .dark (dark): --background, --ground, --surface, --surface-2, --muted,
 * --border, --border-strong, --feed-edge, --quote, --foreground,
 * --muted-foreground, --subtle-foreground, --placeholder-foreground, the
 * --primary-* family and --accent. Tailwind v4 utilities compile to these
 * vars, so overriding them under html.theta-tpl-<id> re-themes the whole
 * site. Most templates define BOTH a light and a dark variant — our
 * selector must out-specify .dark in both directions. Dark-only
 * showpieces (midnight, cyber, aurora, vapor) ship one block and must
 * declare color-scheme: dark themselves.
 *
 * On top of the templates there are two independent layers, inspired by
 * Obsidian's theme ecosystem (community palettes + Style Settings):
 *  - THETA_FONTS: typeface overrides via html.theta-font-<id> classes.
 *  - THETA_ACCENT_CSS(hex): regenerates the whole --primary-* family from
 *    one hex colour, via html.theta-accent (injected after the template so
 *    it wins the source-order tie).
 */
(function () {
  "use strict";

  // Shorthand so each template reads as data, not boilerplate. The var list
  // matches the order of the colour arrays below.
  function theme(light, dark, extra) {
    const vars = [
      "--background", "--ground", "--surface", "--surface-2", "--muted",
      "--border", "--border-strong", "--feed-edge", "--quote",
      "--foreground", "--muted-foreground", "--subtle-foreground", "--placeholder-foreground",
      "--primary", "--primary-hover", "--primary-foreground",
      "--primary-muted", "--primary-muted-foreground",
      "--primary-solid", "--primary-solid-hover", "--primary-solid-foreground",
      "--primary-strong", "--primary-strong-foreground",
      "--accent",
    ];
    const block = (vals) =>
      vars.map((k, i) => (vals[i] ? k + ": " + vals[i] + ";" : "")).join(" ");
    return (
      "html.theta-tpl-TPLID { color-scheme: light; " + block(light) + " }" +
      (dark
        ? " html.dark.theta-tpl-TPLID { color-scheme: dark; " + block(dark) + " }"
        : "") +
      (extra || "")
    );
  }

  const V = {
    classic: {
      name: "Theta Classic",
      blurb: "The site as designed. No changes.",
      css: "",
    },

    hav: {
      name: "Hav & Skov",
      blurb: "Deep sea-green and pine — Theta's havgroen, turned up.",
      css: theme(
        [
          "#f2f7f4", "#e6efe9", "#ffffff", "#f4f9f6", "#e2ede6",
          "#d3e2d8", "#b9cfc2", "#aec6b5", "#d3e2d8",
          "#1f3329", "#3f5a4c", "#54705f", "#54705f",
          "#1f7a4d", "#155c39", "#ffffff",
          "#ddf0e5", "#166341",
          "#1f7a4d", "#155c39", "#ffffff",
          "#1f7a4d", "#ffffff",
          "#2c8f66",
        ],
        [
          "#0b1512", "#0b1512", "#12211b", "#1a2f26", "#1a2f26",
          "#2c463a", "#3d5c4c", "#3d5c4c", "#2c463a",
          "#e2f0e8", "#c2d8cb", "#9db8a6", "#9db8a6",
          "#6fd39c", "#93e2b8", "#0b1512",
          "#0e3d26", "#6fd39c",
          "#6fd39c", "#93e2b8", "#0b1512",
          "#6fd39c", "#0b1512",
          "#7fc8a9",
        ],
        `
        html.theta-tpl-hav article { border-radius: 14px; }
        html.theta-tpl-hav ::selection { background: rgba(31, 122, 77, 0.2); }
        html.theta-tpl-hav article { box-shadow: 0 2px 10px rgba(31, 51, 41, 0.1); }
        html.theta-tpl-hav body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 5px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #1f7a4d, #2c8f66, #3b82a0, #6fd39c, #3b82a0, #2c8f66, #1f7a4d);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-hav body::before { animation: theta-slide 12s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    nord: {
      name: "Nord",
      blurb: "Cool blue-grey calm, from the classic Nord palette.",
      css: theme(
        [
          "#eceff4", "#e5e9f0", "#ffffff", "#f4f6f9", "#e1e6ee",
          "#d2d9e5", "#b8c2d4", "#aeb9cc", "#d2d9e5",
          "#2e3440", "#4c566a", "#5b6779", "#5b6779",
          "#5e81ac", "#4c6a90", "#ffffff",
          "#e3ebf4", "#457097",
          "#5e81ac", "#4c6a90", "#ffffff",
          "#5e81ac", "#ffffff",
          "#81a1c1",
        ],
        [
          "#2e3440", "#2e3440", "#3b4252", "#434c5e", "#434c5e",
          "#4c566a", "#616e88", "#616e88", "#4c566a",
          "#eceff4", "#d8dee9", "#b8c2d4", "#b8c2d4",
          "#88c0d0", "#a3d4e0", "#2e3440",
          "#3b4a5f", "#88c0d0",
          "#88c0d0", "#a3d4e0", "#2e3440",
          "#88c0d0", "#2e3440",
          "#a3be8c",
        ],
        `
        html.theta-tpl-nord article, html.theta-tpl-nord main section { border-radius: 8px; }
        html.theta-tpl-nord article { box-shadow: 0 1px 10px rgba(46, 52, 64, 0.14); }
        /* The five Nord aurora colours, drifting across the top */
        html.theta-tpl-nord body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #bf616a, #d08770, #ebcb8b, #a3be8c, #88c0d0, #b48ead, #bf616a);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-nord body::before { animation: theta-slide 16s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    glitter: {
      name: "Pink Glitter",
      blurb: "Pink everything, twinkling sparkles, and a rainbow that never sits still.",
      css: theme(
        [
          "#fad2e6", "#f5b3d5", "#fff3f8", "#ffe3f0", "#ffd9ea",
          "#f4a3cc", "#ea7fb6", "#ea7fb6", "#fdd5e7",
          "#831843", "#ad4d80", "#c4799f", "#c4799f",
          "#ec4899", "#db2777", "#ffffff",
          "#fce7f3", "#db2777",
          "#ec4899", "#db2777", "#ffffff",
          "#ec4899", "#ffffff",
          "#a855f7",
        ],
        [
          "#1a0b14", "#1a0b14", "#2b1220", "#3a1a2e", "#3a1a2e",
          "#4d2338", "#66304a", "#66304a", "#4d2338",
          "#fce7f3", "#e5b3cd", "#c98fb0", "#c98fb0",
          "#f9a8d4", "#fbcfe8", "#1a0b14",
          "#4c1d3a", "#f9a8d4",
          "#f9a8d4", "#fbcfe8", "#1a0b14",
          "#f9a8d4", "#1a0b14",
          "#e879f9",
        ],
        `
        /* Rainbow card borders — and they slowly drift */
        html.theta-tpl-glitter article {
          border: 2px solid transparent !important;
          border-radius: 16px;
          background:
            linear-gradient(var(--surface), var(--surface)) padding-box,
            linear-gradient(120deg, #ff5e5e, #ffb84d, #ffe14d, #6ee787, #4dd0e1, #7c8cff, #d06ee8, #ff5e5e) border-box;
          background-size: auto, 200% 100%;
        }

        /* Gradient headings */
        html.theta-tpl-glitter main h1, html.theta-tpl-glitter main h2 {
          background: linear-gradient(90deg, #ec4899, #a855f7, #ec4899);
          background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        html.dark.theta-tpl-glitter main h1, html.dark.theta-tpl-glitter main h2 {
          background-image: linear-gradient(90deg, #f9a8d4, #e879f9, #f9a8d4);
        }

        /* Pink glow on primary buttons */
        html.theta-tpl-glitter .bg-primary-solid,
        html.theta-tpl-glitter .bg-primary-strong {
          box-shadow: 0 0 12px rgba(236, 72, 153, 0.45);
        }

        html.theta-tpl-glitter * { scrollbar-color: #ec4899aa transparent; }

        /* Rainbow bar across the very top, with a soft glow */
        html.theta-tpl-glitter body::before {
          content: "";
          position: fixed; top: 0; left: 0; right: 0; height: 5px;
          z-index: 9999; pointer-events: none;
          box-shadow: 0 0 10px rgba(236, 72, 153, 0.6), 0 0 22px rgba(168, 85, 247, 0.4);
          background: linear-gradient(90deg,
            #ff5e5e, #ffb84d, #ffe14d, #6ee787, #4dd0e1, #7c8cff, #d06ee8, #ff5e5e);
          background-size: 200% 100%;
        }

        /* Two sparkle layers, twinkling and drifting out of phase.
           Layers are 200% of the viewport (inset: -50%) so they can
           glide without ever exposing an edge. */
        html.theta-tpl-glitter body::after,
        html.theta-tpl-glitter::after {
          content: "";
          position: fixed; inset: -50%; pointer-events: none; z-index: 9998;
        }
        /* Sparkles: white-hot cores with pink/purple/gold halos in light
           mode, pale stardust in dark — cores stay visible on any bg */
        html.theta-tpl-glitter body::after {
          background-image:
            radial-gradient(4px 4px at 30% 34%, #ffffff 0%, #ec4899 45%, transparent 70%),
            radial-gradient(3px 3px at 46% 66%, #ffffff 0%, #d946ef 45%, transparent 70%),
            radial-gradient(5px 5px at 60% 28%, #ffffff 0%, #a855f7 45%, transparent 70%),
            radial-gradient(3px 3px at 70% 52%, #ffffff 0%, #ec4899 45%, transparent 70%),
            radial-gradient(4px 4px at 28% 70%, #ffffff 0%, #f59e0b 45%, transparent 70%),
            radial-gradient(5px 5px at 72% 74%, #ffffff 0%, #d946ef 45%, transparent 70%),
            radial-gradient(3px 3px at 38% 48%, #ffffff 0%, #a855f7 45%, transparent 70%),
            radial-gradient(4px 4px at 64% 74%, #ffffff 0%, #ec4899 45%, transparent 70%),
            radial-gradient(3px 3px at 52% 56%, #ffffff 0%, #f59e0b 45%, transparent 70%),
            radial-gradient(4px 4px at 26% 52%, #ffffff 0%, #d946ef 45%, transparent 70%);
        }
        html.theta-tpl-glitter::after {
          background-image:
            radial-gradient(5px 5px at 32% 46%, #ffffff 0%, #f472b6 45%, transparent 70%),
            radial-gradient(3px 3px at 52% 40%, #ffffff 0%, #c026d3 45%, transparent 70%),
            radial-gradient(4px 4px at 66% 62%, #ffffff 0%, #a855f7 45%, transparent 70%),
            radial-gradient(5px 5px at 74% 30%, #ffffff 0%, #f59e0b 45%, transparent 70%),
            radial-gradient(3px 3px at 40% 60%, #ffffff 0%, #ec4899 45%, transparent 70%),
            radial-gradient(5px 5px at 74% 58%, #ffffff 0%, #f472b6 45%, transparent 70%),
            radial-gradient(4px 4px at 48% 72%, #ffffff 0%, #c026d3 45%, transparent 70%),
            radial-gradient(3px 3px at 34% 26%, #ffffff 0%, #a855f7 45%, transparent 70%),
            radial-gradient(4px 4px at 68% 42%, #ffffff 0%, #f59e0b 45%, transparent 70%),
            radial-gradient(3px 3px at 44% 74%, #ffffff 0%, #ec4899 45%, transparent 70%);
        }
        html.dark.theta-tpl-glitter body::after {
          background-image:
            radial-gradient(3px 3px at 30% 34%, #ffffff 0%, #f9a8d4 50%, transparent 75%),
            radial-gradient(3px 3px at 46% 66%, #ffffff 0%, #ffd6ec 50%, transparent 75%),
            radial-gradient(4px 4px at 60% 28%, #ffffff 0%, #e879f9 50%, transparent 75%),
            radial-gradient(3px 3px at 70% 52%, #ffffff 0%, #ffd6ec 50%, transparent 75%),
            radial-gradient(3px 3px at 28% 70%, #ffffff 0%, #f9a8d4 50%, transparent 75%),
            radial-gradient(4px 4px at 72% 74%, #ffffff 0%, #ffd6ec 50%, transparent 75%),
            radial-gradient(3px 3px at 38% 48%, #ffffff 0%, #e879f9 50%, transparent 75%),
            radial-gradient(3px 3px at 64% 74%, #ffffff 0%, #f9a8d4 50%, transparent 75%);
        }
        html.dark.theta-tpl-glitter::after {
          background-image:
            radial-gradient(4px 4px at 32% 46%, #ffffff 0%, #f9a8d4 50%, transparent 75%),
            radial-gradient(3px 3px at 52% 40%, #ffffff 0%, #ffffff 50%, transparent 75%),
            radial-gradient(3px 3px at 66% 62%, #ffffff 0%, #e879f9 50%, transparent 75%),
            radial-gradient(4px 4px at 74% 30%, #ffffff 0%, #ffd6ec 50%, transparent 75%),
            radial-gradient(3px 3px at 40% 60%, #ffffff 0%, #f9a8d4 50%, transparent 75%),
            radial-gradient(4px 4px at 74% 58%, #ffffff 0%, #f9a8d4 50%, transparent 75%),
            radial-gradient(3px 3px at 48% 72%, #ffffff 0%, #ffffff 50%, transparent 75%),
            radial-gradient(3px 3px at 34% 26%, #ffffff 0%, #e879f9 50%, transparent 75%);
        }

        /* All motion off for prefers-reduced-motion; gradients stay. */
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-glitter body::before {
            animation: theta-slide 5s linear infinite, theta-hue 20s linear infinite;
          }
          html.theta-tpl-glitter body::after {
            animation: theta-twinkle 2.6s ease-in-out infinite alternate,
              theta-drift-a 13s ease-in-out infinite alternate;
          }
          html.theta-tpl-glitter::after {
            animation: theta-twinkle 3.4s ease-in-out infinite alternate-reverse,
              theta-drift-b 17s ease-in-out infinite alternate;
          }
          html.theta-tpl-glitter main h1, html.theta-tpl-glitter main h2 {
            animation: theta-slide 6s linear infinite;
          }
          html.theta-tpl-glitter article {
            animation: theta-border 5s linear infinite;
          }
        }
        @keyframes theta-slide {
          from { background-position: 0% 0; }
          to { background-position: 200% 0; }
        }
        @keyframes theta-border {
          from { background-position: 0 0, 0% 0; }
          to { background-position: 0 0, 200% 0; }
        }
        @keyframes theta-hue {
          to { filter: hue-rotate(360deg); }
        }
        @keyframes theta-twinkle {
          from { opacity: 0.15; }
          to { opacity: 0.85; }
        }
        @keyframes theta-drift-a {
          from { transform: translate(-2%, -1.5%); }
          to { transform: translate(2%, 2%); }
        }
        @keyframes theta-drift-b {
          from { transform: translate(2%, 1%); }
          to { transform: translate(-2%, -2%); }
        }
      `
      ),
    },

    midnight: {
      name: "Midnight OLED",
      blurb: "True black, violet glow — day or night, whatever the site says.",
      // One block for both site modes: our selector out-specifies :root and
      // .dark alike, so the site goes black whatever its own theme is.
      css: theme(
        [
          "#000000", "#000000", "#0a0a0f", "#14141c", "#14141c",
          "#23232e", "#34343f", "#34343f", "#23232e",
          "#e8e8f0", "#b8b8c4", "#90909e", "#90909e",
          "#a78bfa", "#c4b5fd", "#000000",
          "#2a2140", "#a78bfa",
          "#a78bfa", "#c4b5fd", "#000000",
          "#a78bfa", "#000000",
          "#5eead4",
        ],
        null,
        `
        html.theta-tpl-midnight { background: #000; color-scheme: dark; }
        html.theta-tpl-midnight .bg-primary-solid,
        html.theta-tpl-midnight .bg-primary-strong {
          box-shadow: 0 0 14px rgba(167, 139, 250, 0.33);
        }
        html.theta-tpl-midnight article {
          box-shadow: 0 0 0 1px rgba(167, 139, 250, 0.2),
            0 0 22px rgba(167, 139, 250, 0.08);
        }
        html.theta-tpl-midnight body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #a78bfa, #5eead4, #f0abfc, #a78bfa);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-midnight body::before { animation: theta-slide 11s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    large: {
      name: "Large Print",
      blurb: "Everything ~20% bigger and airier. For reading glasses.",
      css: `
        html.theta-tpl-large { font-size: 118%; }
        html.theta-tpl-large p { line-height: 1.6; }
      `,
    },

    /* ---- Obsidian-inspired community palettes ---- */

    catppuccin: {
      name: "Catppuccin",
      blurb: "Blød pastel — latte om dagen, mocha om natten.",
      css: theme(
        [
          "#eff1f5", "#e6e9ef", "#ffffff", "#f0f2f7", "#e6e9ef",
          "#dce0e8", "#bcc0cc", "#dce0e8", "#e6e9ef",
          "#4c4f69", "#6c6f85", "#8c8fa1", "#9ca0b0",
          "#8839ef", "#7433d1", "#ffffff",
          "#eee2fc", "#7433d1",
          "#8839ef", "#7433d1", "#ffffff",
          "#8839ef", "#ffffff",
          "#ea76cb",
        ],
        [
          "#1e1e2e", "#181825", "#24243a", "#313244", "#313244",
          "#313244", "#45475a", "#313244", "#24243a",
          "#cdd6f4", "#a6adc8", "#9399b2", "#7f849c",
          "#cba6f7", "#b490f2", "#1e1e2e",
          "#3a3350", "#cba6f7",
          "#cba6f7", "#b490f2", "#1e1e2e",
          "#cba6f7", "#1e1e2e",
          "#f5c2e7",
        ],
        `
        html.theta-tpl-catppuccin article,
        html.theta-tpl-catppuccin main section { border-radius: 20px; }
        html.theta-tpl-catppuccin article { box-shadow: 0 2px 14px rgba(76, 79, 103, 0.09); }
        /* The full pastel rainbow, softly drifting */
        html.theta-tpl-catppuccin body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #8839ef, #ea76cb, #04a5e5, #40a02b, #8839ef);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-catppuccin body::before { animation: theta-slide 13s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    tokyo: {
      name: "Tokyo Night",
      blurb: "Neonblå japansk aften — og lys dag til.",
      css: theme(
        [
          "#e1e2e7", "#d5d7de", "#eceef3", "#dcdfe6", "#d5d7de",
          "#c4c8da", "#a9aec2", "#c4c8da", "#d5d7de",
          "#3760bf", "#6172b0", "#8990b3", "#8990b3",
          "#2e7de9", "#2566d1", "#ffffff",
          "#d6e4fb", "#1f5fc0",
          "#2e7de9", "#2566d1", "#ffffff",
          "#2e7de9", "#ffffff",
          "#f52a65",
        ],
        [
          "#1a1b26", "#16161e", "#24283b", "#2f334d", "#292e42",
          "#292e42", "#3b4261", "#292e42", "#24283b",
          "#c0caf5", "#a9b1d6", "#737aa2", "#565f89",
          "#7aa2f7", "#8fb2ff", "#1a1b26",
          "#2c3352", "#7aa2f7",
          "#7aa2f7", "#8fb2ff", "#1a1b26",
          "#7aa2f7", "#1a1b26",
          "#bb9af7",
        ],
        `
        html.theta-tpl-tokyo .bg-primary-solid,
        html.theta-tpl-tokyo .bg-primary-strong {
          box-shadow: 0 0 14px rgba(122, 162, 247, 0.4);
        }
        html.theta-tpl-tokyo article {
          box-shadow: 0 0 0 1px rgba(122, 162, 247, 0.16),
            0 0 20px rgba(122, 162, 247, 0.07);
        }
        html.theta-tpl-tokyo body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #7aa2f7, #bb9af7, #7dcfff, #ff7a93, #7aa2f7);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-tokyo body::before { animation: theta-slide 9s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    rosepine: {
      name: "Rosé Pine",
      blurb: "Dæmpet lilla-rosa skovstemning.",
      css: theme(
        [
          "#faf4ed", "#f2e9e1", "#fffaf3", "#f2e9e1", "#f2e9e1",
          "#dfccc9", "#c4b2a8", "#dfccc9", "#f2e9e1",
          "#575279", "#797593", "#9893a5", "#9893a5",
          "#d7827e", "#c56b67", "#ffffff",
          "#f6e0de", "#b85c58",
          "#d7827e", "#c56b67", "#ffffff",
          "#d7827e", "#ffffff",
          "#286983",
        ],
        [
          "#191724", "#1f1d2e", "#1f1d2e", "#26233a", "#26233a",
          "#26233a", "#403d52", "#26233a", "#1f1d2e",
          "#e0def4", "#908caa", "#6e6a86", "#6e6a86",
          "#eb6f92", "#ef8ba9", "#191724",
          "#332a41", "#eb6f92",
          "#eb6f92", "#ef8ba9", "#191724",
          "#eb6f92", "#191724",
          "#c4a7e7",
        ],
        `
        html.theta-tpl-rosepine h1, html.theta-tpl-rosepine h2,
        html.theta-tpl-rosepine h3 {
          font-family: Georgia, "Iowan Old Style", "Palatino", serif;
          letter-spacing: 0.01em;
        }
        html.theta-tpl-rosepine article { border-radius: 14px; }
        /* Rose, iris, pine and foam — the palette's own four moods */
        html.theta-tpl-rosepine body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #eb6f92, #c4a7e7, #31748e, #f6c177, #9ccfd8, #eb6f92);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-rosepine body::before { animation: theta-slide 15s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    everforest: {
      name: "Everforest",
      blurb: "Blødt skovgrøn, varmet af solen.",
      css: theme(
        [
          "#fdf6e3", "#f4ecdb", "#fffdf6", "#f4ecdb", "#f4ecdb",
          "#e0dcc3", "#c9c5a9", "#e0dcc3", "#f4ecdb",
          "#5c6a72", "#7a8478", "#939b9a", "#939b9a",
          "#8da101", "#7a8f01", "#ffffff",
          "#e8efd4", "#6d7f01",
          "#8da101", "#7a8f01", "#ffffff",
          "#8da101", "#ffffff",
          "#e69875",
        ],
        [
          "#2d353b", "#232a2e", "#343f3c", "#3d484d", "#343f3c",
          "#3d484d", "#4a555b", "#3d484d", "#343f3c",
          "#d3c6aa", "#9da9a0", "#859289", "#859289",
          "#a7c080", "#b3cd8e", "#2d353b",
          "#3b463c", "#a7c080",
          "#a7c080", "#b3cd8e", "#2d353b",
          "#a7c080", "#2d353b",
          "#e69875",
        ],
        `
        html.theta-tpl-everforest article,
        html.theta-tpl-everforest main section { border-radius: 16px; }
        html.theta-tpl-everforest article { box-shadow: 0 2px 10px rgba(35, 42, 46, 0.12); }
        /* Moss, water, sun and bark */
        html.theta-tpl-everforest body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 4px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #a7c080, #7fbbb3, #dbbc7f, #e69875, #a7c080);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-everforest body::before { animation: theta-slide 14s linear infinite; }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },

    gruvbox: {
      name: "Gruvbox",
      blurb: "Retro terminal med varm orange.",
      css: theme(
        [
          "#fbf1c7", "#f2e5bc", "#fffdf2", "#f2e5bc", "#ebdbb2",
          "#d5c4a1", "#bdae93", "#d5c4a1", "#ebdbb2",
          "#3c3836", "#665c54", "#7c6f64", "#928374",
          "#af3a03", "#9d3402", "#fbf1c7",
          "#f5e3c8", "#9d3402",
          "#af3a03", "#9d3402", "#fbf1c7",
          "#af3a03", "#fbf1c7",
          "#98971a",
        ],
        [
          "#282828", "#1d2021", "#32302f", "#3c3836", "#3c3836",
          "#504945", "#665c54", "#504945", "#32302f",
          "#ebdbb2", "#bdae93", "#928374", "#928374",
          "#fe8019", "#ff9438", "#282828",
          "#4a3728", "#fe8019",
          "#fe8019", "#ff9438", "#282828",
          "#fe8019", "#282828",
          "#b8bb26",
        ],
        `
        /* CRT scanlines, very faint, over everything */
        html.theta-tpl-gruvbox body::after {
          content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 9998;
          background: repeating-linear-gradient(
            0deg, rgba(0, 0, 0, 0.05) 0 1px, transparent 1px 3px);
        }
        html.theta-tpl-gruvbox article {
          border: 2px solid var(--border-strong);
          border-radius: 6px;
        }
        html.theta-tpl-gruvbox h1, html.theta-tpl-gruvbox h2,
        html.theta-tpl-gruvbox h3 {
          font-family: ui-monospace, Menlo, Consolas, monospace;
        }
        html.theta-tpl-gruvbox .bg-primary-solid,
        html.theta-tpl-gruvbox .bg-primary-strong {
          box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35);
        }
      `
      ),
    },

    cyber: {
      name: "Cyber Neon",
      blurb: "Mørk terminal med neonglow. Altid nat.",
      // Single block for both site modes (same trick as Midnight OLED).
      css: theme(
        [
          "#0a0e14", "#06090d", "#10161f", "#16202c", "#131c27",
          "#1c2a3a", "#2a3f55", "#1c2a3a", "#10161f",
          "#d8f3ff", "#8ab4cc", "#5f8aa3", "#5f8aa3",
          "#00e5ff", "#5ceeff", "#041018",
          "#0e2a33", "#00e5ff",
          "#00e5ff", "#5ceeff", "#041018",
          "#00e5ff", "#041018",
          "#ff2ec4",
        ],
        null,
        `
        html.theta-tpl-cyber { background: #0a0e14; color-scheme: dark; }
        html.theta-tpl-cyber .bg-primary-solid,
        html.theta-tpl-cyber .bg-primary-strong {
          box-shadow: 0 0 12px rgba(0, 229, 255, 0.45);
        }
        html.theta-tpl-cyber ::selection { background: rgba(255, 46, 196, 0.35); }
        /* Faint blueprint grid over the whole page */
        html.theta-tpl-cyber body {
          background-image:
            linear-gradient(rgba(0, 229, 255, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 229, 255, 0.045) 1px, transparent 1px);
          background-size: 42px 42px;
        }
        /* Neon borders that drift cyan → pink */
        html.theta-tpl-cyber article {
          border: 2px solid transparent !important;
          border-radius: 10px;
          background:
            linear-gradient(var(--surface), var(--surface)) padding-box,
            linear-gradient(90deg, #00e5ff, #ff2ec4, #5ceeff, #00e5ff) border-box;
          background-size: auto, 200% 100%;
          box-shadow: 0 0 18px rgba(0, 229, 255, 0.12);
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-cyber article { animation: theta-neon 7s linear infinite; }
        }
        @keyframes theta-neon {
          from { background-position: 0 0, 0% 0; }
          to { background-position: 0 0, 200% 0; }
        }
      `
      ),
    },

    minimal: {
      name: "Minimal",
      blurb: "Sort på hvidt. Intet andet.",
      css: theme(
        [
          "#ffffff", "#f7f7f7", "#ffffff", "#f7f7f7", "#f2f2f2",
          "#e5e5e5", "#cccccc", "#e5e5e5", "#f7f7f7",
          "#222222", "#555555", "#888888", "#999999",
          "#222222", "#000000", "#ffffff",
          "#f0f0f0", "#222222",
          "#222222", "#000000", "#ffffff",
          "#222222", "#ffffff",
          "#222222",
        ],
        [
          "#1e1e1e", "#161616", "#252525", "#2e2e2e", "#2a2a2a",
          "#383838", "#4d4d4d", "#383838", "#252525",
          "#e6e6e6", "#b0b0b0", "#8a8a8a", "#7a7a7a",
          "#e6e6e6", "#ffffff", "#1e1e1e",
          "#2e2e2e", "#e6e6e6",
          "#e6e6e6", "#ffffff", "#1e1e1e",
          "#e6e6e6", "#1e1e1e",
          "#e6e6e6",
        ],
        `
        /* Borderless flat feed — the grid disappears, only type remains */
        html.theta-tpl-minimal article {
          border: none !important;
          box-shadow: none !important;
          border-radius: 0;
        }
        html.theta-tpl-minimal main section {
          border: none !important;
          box-shadow: none !important;
        }
        html.theta-tpl-minimal h1, html.theta-tpl-minimal h2 {
          letter-spacing: -0.02em;
          font-weight: 700;
        }
        html.theta-tpl-minimal .bg-primary-solid,
        html.theta-tpl-minimal .bg-primary-strong {
          border-radius: 0;
        }
      `
      ),
    },

    boglig: {
      name: "Boglig",
      blurb: "Papir, blæk og seriffede bogstaver.",
      css: theme(
        [
          "#faf6ec", "#f1ead9", "#fffdf6", "#f4eddc", "#efe7d3",
          "#ddd2b8", "#c4b795", "#ddd2b8", "#f1ead9",
          "#33302b", "#5f594d", "#837b6b", "#837b6b",
          "#8a3b3c", "#733031", "#faf6ec",
          "#ecdcd4", "#733031",
          "#8a3b3c", "#733031", "#faf6ec",
          "#8a3b3c", "#faf6ec",
          "#3a5a80",
        ],
        [
          "#201b15", "#191510", "#292219", "#322a1f", "#2b241b",
          "#3d3325", "#554836", "#3d3325", "#292219",
          "#e8ddc8", "#b3a68d", "#8d8168", "#8d8168",
          "#d9a05e", "#e5b276", "#201b15",
          "#3a2f20", "#d9a05e",
          "#d9a05e", "#e5b276", "#201b15",
          "#d9a05e", "#201b15",
          "#8fa8c0",
        ],
        `
        html.theta-tpl-boglig body {
          font-family: "Iowan Old Style", Palatino, Charter, Georgia, serif;
        }
        html.theta-tpl-boglig h1,
        html.theta-tpl-boglig h2,
        html.theta-tpl-boglig h3 {
          font-family: "Iowan Old Style", Palatino, Charter, Georgia, serif;
          font-variant: small-caps;
          letter-spacing: 0.03em;
        }
        html.theta-tpl-boglig main h1 {
          border-bottom: 3px double var(--border-strong);
          padding-bottom: 10px;
        }
        html.theta-tpl-boglig article { border-radius: 4px; }
      `
      ),
    },

    aurora: {
      name: "Aurora",
      blurb: "Mørk nat med drivende nordlys og frosted glas-kort.",
      css: theme(
        [
          "#08131a", "#0c1c26", "#0f2430", "#122a37", "#0e2029",
          "#1d3a4a", "#2a4f63", "#1d3a4a", "#0f2430",
          "#d7f0ea", "#8fb8c4", "#6d9aa8", "#6d9aa8",
          "#5eead4", "#2dd4bf", "#08131a",
          "#12303a", "#5eead4",
          "#5eead4", "#2dd4bf", "#08131a",
          "#5eead4", "#08131a",
          "#a78bfa",
        ],
        null,
        `
        html.theta-tpl-aurora { background: #08131a; color-scheme: dark; }
        html.theta-tpl-aurora body { background: transparent; }
        /* Drifting aurora curtains behind everything */
        html.theta-tpl-aurora body::before {
          content: ""; position: fixed; inset: -20%; z-index: -1;
          pointer-events: none;
          background:
            radial-gradient(38% 42% at 18% 28%, rgba(94, 234, 212, 0.16), transparent 70%),
            radial-gradient(34% 40% at 78% 18%, rgba(167, 139, 250, 0.14), transparent 70%),
            radial-gradient(40% 44% at 62% 78%, rgba(56, 189, 248, 0.12), transparent 70%);
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-aurora body::before {
            animation: theta-aurora 26s ease-in-out infinite alternate;
          }
        }
        @keyframes theta-aurora {
          from { transform: translate3d(-4%, -2%, 0) scale(1); }
          to { transform: translate3d(4%, 3%, 0) scale(1.12); }
        }
        /* Frosted glass cards */
        html.theta-tpl-aurora article {
          background: rgba(15, 31, 40, 0.72) !important;
          backdrop-filter: blur(10px) saturate(1.2);
          border: 1px solid rgba(94, 234, 212, 0.14) !important;
          border-radius: 16px;
        }
        html.theta-tpl-aurora .bg-primary-solid,
        html.theta-tpl-aurora .bg-primary-strong {
          box-shadow: 0 0 16px rgba(94, 234, 212, 0.35);
        }
      `
      ),
    },

    brutal: {
      name: "Brutal",
      blurb: "Neubrutalisme: tykke kanter, hårde skygger, nul blødhed.",
      css: theme(
        [
          "#fffbf0", "#f5ecd7", "#ffffff", "#f5ecd7", "#efe3c8",
          "#e3d5b3", "#c9b98f", "#e3d5b3", "#f5ecd7",
          "#111111", "#3d3d3d", "#5c5c5c", "#5c5c5c",
          "#ffd93d", "#f5c518", "#111111",
          "#ffe98a", "#111111",
          "#ffd93d", "#f5c518", "#111111",
          "#ffd93d", "#111111",
          "#ff6b6b",
        ],
        null,
        `
        html.theta-tpl-brutal article,
        html.theta-tpl-brutal main section {
          border: 3px solid #111 !important;
          border-radius: 0 !important;
          box-shadow: 6px 6px 0 #111 !important;
        }
        html.theta-tpl-brutal .bg-primary-solid,
        html.theta-tpl-brutal .bg-primary-strong {
          border: 3px solid #111 !important;
          border-radius: 0 !important;
          box-shadow: 4px 4px 0 #111 !important;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
        }
        html.theta-tpl-brutal .bg-primary-solid:hover,
        html.theta-tpl-brutal .bg-primary-strong:hover {
          transform: translate(-2px, -2px);
          box-shadow: 6px 6px 0 #111 !important;
        }
        html.theta-tpl-brutal h1, html.theta-tpl-brutal h2,
        html.theta-tpl-brutal h3 {
          text-transform: uppercase;
          font-weight: 900;
          letter-spacing: 0.02em;
        }
        /* Candy-stripe barrier across the top */
        html.theta-tpl-brutal body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 8px;
          z-index: 9999; pointer-events: none;
          background: repeating-linear-gradient(45deg,
            #ffd93d 0 16px, #ff6b6b 16px 32px, #4dabf7 32px 48px, #111 48px 50px);
        }
      `
      ),
    },

    glass: {
      name: "Glass",
      blurb: "Pastel-gradient baggrund med frostede glaskort.",
      css: theme(
        [
          "#d9c6f2", "#cbb8ea", "#f2ecfa", "#e6d9f5", "#dccdf0",
          "#c4b0e0", "#a98fd0", "#c4b0e0", "#e6d9f5",
          "#3a2a55", "#5a4478", "#7a6398", "#7a6398",
          "#a855f7", "#9333ea", "#ffffff",
          "#efe6fa", "#9333ea",
          "#a855f7", "#9333ea", "#ffffff",
          "#a855f7", "#ffffff",
          "#ec4899",
        ],
        null,
        `
        html.theta-tpl-glass {
          background: linear-gradient(160deg, #c7b8f5, #f0c4e8, #fcd9c4, #c4e5f5) fixed;
        }
        html.theta-tpl-glass body { background: transparent; }
        html.theta-tpl-glass article {
          background: rgba(255, 255, 255, 0.5) !important;
          backdrop-filter: blur(14px) saturate(1.3);
          border: 1px solid rgba(255, 255, 255, 0.6) !important;
          border-radius: 18px;
          box-shadow: 0 8px 32px rgba(90, 68, 120, 0.12);
        }
        html.theta-tpl-glass .bg-primary-solid,
        html.theta-tpl-glass .bg-primary-strong {
          box-shadow: 0 4px 18px rgba(168, 85, 247, 0.4);
        }
      `
      ),
    },

    vapor: {
      name: "Vapor",
      blurb: "Vaporwave: neonpink, cyancyan og en sol der aldrig går ned.",
      css: theme(
        [
          "#160e2a", "#1e1438", "#241a44", "#2a1f4e", "#1e1438",
          "#3a2a66", "#4d3a80", "#3a2a66", "#241a44",
          "#f3eaff", "#b8a8d8", "#8f7fb8", "#8f7fb8",
          "#ff71ce", "#e055b5", "#160e2a",
          "#3a2a66", "#ff71ce",
          "#ff71ce", "#e055b5", "#160e2a",
          "#ff71ce", "#160e2a",
          "#01cdfe",
        ],
        null,
        `
        html.theta-tpl-vapor { background: #160e2a; color-scheme: dark; }
        html.theta-tpl-vapor .bg-primary-solid,
        html.theta-tpl-vapor .bg-primary-strong {
          box-shadow: 0 0 16px rgba(255, 113, 206, 0.45);
        }
        html.theta-tpl-vapor main h1, html.theta-tpl-vapor main h2 {
          background: linear-gradient(90deg, #ff71ce, #01cdfe, #b967ff, #ff71ce);
          background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        html.theta-tpl-vapor body::before {
          content: ""; position: fixed; top: 0; left: 0; right: 0; height: 6px;
          z-index: 9999; pointer-events: none;
          background: linear-gradient(90deg, #ff71ce, #01cdfe, #b967ff, #05ffa1, #ff71ce);
          background-size: 200% 100%;
        }
        @media (prefers-reduced-motion: no-preference) {
          html.theta-tpl-vapor body::before { animation: theta-slide 8s linear infinite; }
          html.theta-tpl-vapor main h1, html.theta-tpl-vapor main h2 {
            animation: theta-vapor-shift 6s linear infinite;
          }
        }
        @keyframes theta-slide { from { background-position: 0% 0; } to { background-position: 200% 0; } }
        @keyframes theta-vapor-shift { from { background-position: 0% 0; } to { background-position: 200% 0; } }
      `
      ),
    },
  };

  /* ---------- typefaces (Obsidian-style font picker) ---------- */

  const FONTS = {
    system: {
      name: "System",
      blurb: "Sitets egen skrift. Ingen ændringer.",
      stack: "system-ui, sans-serif",
      css: "",
    },
    serif: {
      name: "Boglig",
      blurb: "Seriffer overalt — som en trykt avis.",
      stack: "'Iowan Old Style', Palatino, Charter, Georgia, serif",
      css:
        "html.theta-font-serif body { font-family: 'Iowan Old Style', " +
        "Palatino, Charter, Georgia, serif; }",
    },
    editorial: {
      name: "Redaktionel",
      blurb: "Elegant serif i overskrifter, almindelig brødtekst.",
      stack: "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif",
      css:
        "html.theta-font-editorial h1, html.theta-font-editorial h2, " +
        "html.theta-font-editorial h3 { font-family: Didot, 'Bodoni 72', " +
        "'Playfair Display', Georgia, serif; letter-spacing: 0.01em; }",
    },
    mono: {
      name: "Kodeskrift",
      blurb: "Monospace — hele sitet som en kodeeditor.",
      stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
      css:
        "html.theta-font-mono body { font-family: ui-monospace, 'SF Mono', " +
        "Menlo, Consolas, 'Liberation Mono', monospace; }",
    },
    round: {
      name: "Blød",
      blurb: "Runde, venlige bogstaver.",
      stack: "'Avenir Next', 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
      css:
        "html.theta-font-round body { font-family: 'Avenir Next', " +
        "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif; }",
    },
    futur: {
      name: "Futur",
      blurb: "Geometrisk og fremtidig — cirkler og kiler.",
      stack: "Futura, 'Century Gothic', 'Avenir Next', sans-serif",
      css:
        "html.theta-font-futur body { font-family: Futura, 'Century Gothic', " +
        "'Avenir Next', sans-serif; }",
    },
    typewriter: {
      name: "Skrivemaskine",
      blurb: "American Typewriter — som et gammelt brev.",
      stack: "'American Typewriter', 'Courier New', monospace",
      css:
        "html.theta-font-typewriter body { font-family: 'American Typewriter', " +
        "'Courier New', monospace; }",
    },
    chalk: {
      name: "Kridt",
      blurb: "Håndskrevet kridt på tavlen.",
      stack: "'Marker Felt', 'Chalkboard SE', 'Comic Sans MS', cursive",
      css:
        "html.theta-font-chalk body { font-family: 'Marker Felt', " +
        "'Chalkboard SE', 'Comic Sans MS', cursive; }",
    },
  };

  /* ---------- accent colour generator (Style-Settings-style) ---------- */

  // One hex in, a whole --primary-* family out. Light mode uses the colour
  // as-is; dark mode gets a brightened variant. Foreground on top of the
  // colour is chosen by luminance so buttons stay readable.
  function accentCss(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return "";
    const n = parseInt(m[1], 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const hp = Math.round(h);
    const sp = Math.round(s * 100);
    const lp = Math.round(l * 100);
    const hsl = (hh, ss, ll) => "hsl(" + hh + ", " + ss + "%, " + ll + "%)";
    const lightFg = lum > 0.55 ? "#1f1f23" : "#ffffff";
    const darkL = Math.min(lp + 26, 82);
    const darkFg = darkL > 55 ? "#101014" : "#ffffff";
    const darkPrimary = hsl(hp, sp, darkL);
    const darkHover = hsl(hp, sp, Math.min(darkL + 8, 90));
    return (
      "html.theta-accent, html.dark.theta-accent { " +
      "--primary: " + hsl(hp, sp, lp) + ";" +
      " --primary-hover: " + hsl(hp, sp, Math.max(lp - 8, 12)) + ";" +
      " --primary-foreground: " + lightFg + ";" +
      " --primary-muted: " + hsl(hp, Math.round(sp * 0.55), Math.min(lp + 34, 92)) + ";" +
      " --primary-muted-foreground: " + hsl(hp, sp, Math.max(lp - 18, 14)) + ";" +
      " --primary-solid: " + hsl(hp, sp, lp) + ";" +
      " --primary-solid-hover: " + hsl(hp, sp, Math.max(lp - 8, 12)) + ";" +
      " --primary-solid-foreground: " + lightFg + ";" +
      " --primary-strong: " + hsl(hp, sp, lp) + ";" +
      " --primary-strong-foreground: " + lightFg + ";" +
      " --accent: " + hsl(hp, sp, lp) + ";" +
      " }" +
      " html.dark.theta-accent { " +
      "--primary: " + darkPrimary + ";" +
      " --primary-hover: " + darkHover + ";" +
      " --primary-foreground: " + darkFg + ";" +
      " --primary-muted: " + hsl(hp, Math.round(sp * 0.45), 22) + ";" +
      " --primary-muted-foreground: " + darkPrimary + ";" +
      " --primary-solid: " + darkPrimary + ";" +
      " --primary-solid-hover: " + darkHover + ";" +
      " --primary-solid-foreground: " + darkFg + ";" +
      " --primary-strong: " + darkPrimary + ";" +
      " --primary-strong-foreground: " + darkFg + ";" +
      " --accent: " + darkPrimary + ";" +
      " }"
    );
  }

  globalThis.THETA_TEMPLATES = {};
  for (const [id, t] of Object.entries(V)) {
    globalThis.THETA_TEMPLATES[id] = {
      name: t.name,
      blurb: t.blurb,
      css: t.css.replace(/TPLID/g, id),
    };
  }
  globalThis.THETA_FONTS = FONTS;
  globalThis.THETA_ACCENT_CSS = accentCss;
})();
