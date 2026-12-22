#!/bin/sh
# Tests, then puts the committed site/ folder online (branch gh-pages).
set -e; cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
npm test >/dev/null || { echo "Tests failed. Nothing published."; exit 1; }
git push origin main
git push --force origin "$(git subtree split --quiet --prefix site):refs/heads/gh-pages"
