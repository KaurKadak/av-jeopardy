#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
repo=KaurKadak/av-jeopardy
gh auth status
test "$(gh api user --jq .login)" = KaurKadak
npm run build
if [ ! -d .git ]; then git init -b main; fi
test "$(git branch --show-current)" = main
git add .gitignore README.md index.html package.json package-lock.json vite.config.js src publish.sh
if ! git diff --cached --quiet; then git commit -m "Publish Quizboard"; fi
if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create "$repo" --public --source=. --remote=origin
fi
case "$(git remote get-url origin)" in
  "https://github.com/$repo.git"|"https://github.com/$repo"|"git@github.com:$repo.git") ;;
  *) echo "Unexpected origin"; exit 1 ;;
esac
git push -u origin main
# Keep generated assets out of main and preserve the previous deployment.
index_dir=$(mktemp -d)
trap 'rm -f "$index_dir/index"; rmdir "$index_dir"' EXIT
export GIT_INDEX_FILE="$index_dir/index"
git --work-tree="$PWD/dist" add -f -A -- .
tree=$(git write-tree)
parent=()
if [ -n "$(git ls-remote origin refs/heads/gh-pages)" ]; then
  git fetch origin gh-pages
  parent=(-p FETCH_HEAD)
fi
deploy=$(git commit-tree "$tree" ${parent[@]+"${parent[@]}"} -m "Deploy $(git rev-parse --short HEAD)")
git push origin "$deploy:refs/heads/gh-pages"
if ! gh api "repos/$repo/pages" --silent 2>/dev/null; then
  gh api -X POST "repos/$repo/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' --jq .html_url
fi
