#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)" || { echo '请先提交工作区改动' >&2; exit 1; }
node scripts/check.mjs
npm run build
touch dist/.nojekyll
git push -u origin main
parent=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
if test -n "$parent"; then
  git fetch origin refs/heads/gh-pages
  set -- -p "$parent"
else
  set --
fi
# Stage only the production bundle in a separate temporary index.
gitdir=$(git rev-parse --absolute-git-dir)
idx="$gitdir/pages-index-$$"
trap 'test ! -e "$idx" || unlink "$idx"' EXIT
tree=$(
  cd dist
  export GIT_INDEX_FILE="$idx" GIT_DIR="$gitdir" GIT_WORK_TREE="$PWD"
  git add -f -- .
  git write-tree
)
commit=$(git commit-tree "$tree" "$@" -m "Publish $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
