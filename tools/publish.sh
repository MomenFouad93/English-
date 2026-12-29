#!/bin/bash
# builds and publishes dist/ to the gh-pages branch
set -e
cd "$(dirname "$0")/.."; python3 tools/build.py
rm -rf /tmp/pub; git worktree prune; git fetch -q origin gh-pages; git worktree add -q -B gh-pages /tmp/pub origin/gh-pages
find /tmp/pub -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -a dist/. /tmp/pub/; cd /tmp/pub; git add -A; git commit -qm "${1:-Publish}" || true; git push -q origin gh-pages
