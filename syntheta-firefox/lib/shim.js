/*
 * Chrome compatibility shim: Chrome only exposes the `chrome` namespace,
 * Firefox only `browser`. All extension code is written against the
 * Firefox-style promise-based `browser` API, which Chrome MV3 also
 * implements promise-based — so aliasing is enough.
 */
if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
  globalThis.browser = globalThis.chrome;
}
