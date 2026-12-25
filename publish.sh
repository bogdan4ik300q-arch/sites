#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${1:-vibe-coder-7min}"
VISIBILITY="${2:-public}"
BRANCH="${3:-main}"

if ! command -v git >/dev/null 2>&1; then
  echo "git is not installed." >&2
  exit 1
fi

if ! command -v gh >/dev/null 2>&1; then
  echo "gh CLI is not installed. Install it from https://cli.github.com/ and run: gh auth login" >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI is not authenticated. Run: gh auth login" >&2
  exit 1
fi

git init
git branch -M "$BRANCH"

if ! git diff --cached --quiet || ! git diff --quiet || [ -z "$(git log -1 --oneline 2>/dev/null)" ]; then
  git add .
  git commit -m "Raw documentary package, player, subtitles and demo placeholder"
fi

if git remote get-url origin >/dev/null 2>&1; then
  echo "Remote origin already exists: $(git remote get-url origin)"
else
  gh repo create "$REPO_NAME" --"$VISIBILITY" --source=. --remote=origin --push
fi

git push -u origin "$BRANCH"

OWNER="$(gh api user --jq .login)"
PAGES_PAYLOAD="$(printf '{"build_type":"legacy","source":{"branch":"%s","path":"/"}}' "$BRANCH")"

if gh api "repos/${OWNER}/${REPO_NAME}/pages" >/dev/null 2>&1; then
  gh api "repos/${OWNER}/${REPO_NAME}/pages" --method PUT --input - <<< "$PAGES_PAYLOAD" >/dev/null
  echo "GitHub Pages updated."
else
  gh api "repos/${OWNER}/${REPO_NAME}/pages" --method POST --input - <<< "$PAGES_PAYLOAD" >/dev/null
  echo "GitHub Pages enabled."
fi

echo
echo "Repository: https://github.com/${OWNER}/${REPO_NAME}"
echo "Pages:      https://${OWNER}.github.io/${REPO_NAME}/"
echo
echo "If Pages returns 404, wait 1-3 minutes and check Settings -> Pages."
