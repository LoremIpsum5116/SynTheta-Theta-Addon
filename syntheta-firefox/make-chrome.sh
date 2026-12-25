#!/bin/sh
# Build the Chrome Web Store zip from the Firefox source.
# The JS is identical; only the manifest differs (service_worker instead of
# background scripts, no browser_specific_settings). Output:
#   ../syntheta-chrome-test/     — unpacked, for chrome://extensions "Load unpacked"
#   /tmp/syntheta-chrome/        — same build, scratch copy
#   ../syntheta-chrome.zip       — upload zip for the Chrome Web Store
set -e
cd "$(dirname "$0")"
OUT_ZIP="$(cd .. && pwd)/syntheta-chrome.zip"
TEST_DIR="$(cd .. && pwd)/syntheta-chrome-test"
build() {
  DEST="$1"
  rm -rf "$DEST"
  mkdir -p "$DEST"
  cp -R manifest.chrome.json README.md background.js content.js content-panel.js \
        features lib popup icons "$DEST/"
  mv "$DEST/manifest.chrome.json" "$DEST/manifest.json"
}
build /tmp/syntheta-chrome
build "$TEST_DIR"
rm -f "$OUT_ZIP"
(cd /tmp/syntheta-chrome && zip -qr "$OUT_ZIP" . -x "*.DS_Store")
echo "Built: $OUT_ZIP"
echo "Test unpacked: $TEST_DIR"
