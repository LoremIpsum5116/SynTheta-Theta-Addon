#!/bin/sh
# Build the Firefox (AMO) upload zip. Output:
#   /tmp/syntheta-firefox/   — scratch copy for linting
#   ../syntheta-<version>.zip — upload zip for addons.mozilla.org
set -e
cd "$(dirname "$0")"
VERSION="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' manifest.json | head -1)"
OUT_ZIP="$(cd .. && pwd)/syntheta-$VERSION.zip"
rm -rf /tmp/syntheta-firefox
mkdir -p /tmp/syntheta-firefox
cp -R manifest.json README.md background.js content.js content-panel.js \
      features lib popup icons /tmp/syntheta-firefox/
rm -f "$OUT_ZIP"
(cd /tmp/syntheta-firefox && zip -qr "$OUT_ZIP" . -x "*.DS_Store")
echo "Built: $OUT_ZIP (version $VERSION)"
