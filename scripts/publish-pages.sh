#!/bin/sh
# Builds the plugin and publishes dist/ to the gh-pages branch, which GitHub Pages serves at
# https://collectiveleap.github.io/plugin-cross-space/. Composer loads it from that address's manifest.json.
set -e
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
npx vite build
pages="$(mktemp -d)"
trap 'git worktree remove --force "$pages" >/dev/null 2>&1 || true' EXIT
if git ls-remote --exit-code --heads origin gh-pages >/dev/null; then
  git fetch -q origin gh-pages
  git worktree add -q "$pages" origin/gh-pages --detach
else
  git worktree add -q --detach "$pages"
  (cd "$pages" && git checkout -q --orphan gh-pages-new && git rm -rq --cached . && git clean -fdq)
fi
find "$pages" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$pages/"
touch "$pages/.nojekyll"
cd "$pages"
git add -A
git commit -q -m "Publish $(node -p "require('$root/package.json').version") from $(git -C "$root" rev-parse --short HEAD)" || echo "Nothing changed."
git push -q origin HEAD:gh-pages
