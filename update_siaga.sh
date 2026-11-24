#!/usr/bin/env bash
# update_siaga.sh : apply a Siaga release zip to your local git repo, commit, tag and push.
# Usage:   ./update_siaga.sh            (auto-picks the newest siaga_vN.zip; press Enter to confirm)
#          ./update_siaga.sh -y         (no questions)
#          ./update_siaga.sh --dry-run  (or -n: show what WOULD happen, change nothing)
#          This script only updates git. To run the app locally use ./run.sh
#          ./update_siaga.sh siaga_v5.zip   (a specific zip)
# Config:  default repo = the folder this script is in (if it is a git repo), else ~/siaga-hybrid-ai. Override: REPO_DIR=/path ./update_siaga.sh
# This script ships inside every release zip (and lives in the repo root). Works on macOS and Linux (needs git and unzip).
set -euo pipefail

# Run from a temp copy, so this script can safely replace itself with the version inside the new zip.
if [ -z "${SIAGA_UPDATER_COPY:-}" ]; then
  SELF_DIR="$(cd "$(dirname "$0")" && pwd)"
  TMPSELF="$(mktemp -t siaga_upd.XXXXXX)"; cp "$0" "$TMPSELF"
  SIAGA_UPDATER_COPY=1 SIAGA_SELF_DIR="$SELF_DIR" exec bash "$TMPSELF" "$@"
fi
trap 'rm -f "$0"' EXIT
SELF_DIR="$SIAGA_SELF_DIR"

# Default repo: the folder this script sits in (if it is already your repo), else ~/siaga-hybrid-ai
if [ -z "${REPO_DIR:-}" ]; then
  if [ -d "$SELF_DIR/.git" ]; then REPO_DIR="$SELF_DIR"; else REPO_DIR="$HOME/siaga-hybrid-ai"; fi
fi
BRANCH="${BRANCH:-main}"


# Arguments are optional. No zip given = auto-pick the highest siaga_vN.zip found in
# the current folder, its parent, the script folder, its parent, or ~/Downloads.
ZIP=""; YES=""; DRY=""
for a in "$@"; do case "$a" in -y) YES="-y";; -n|--dry-run) DRY=1;; *.zip) ZIP="$a";; esac; done
if [ -z "$ZIP" ]; then
  BEST=-1
  for d in "$PWD" "$PWD/.." "$SELF_DIR" "$SELF_DIR/.." "$HOME/Downloads"; do
    for f in "$d"/siaga_v*.zip; do
      [ -f "$f" ] || continue
      n="$(basename "$f" | sed -n 's/^siaga_v\([0-9][0-9]*\).*/\1/p')"
      [ -n "$n" ] || continue
      if [ "$n" -gt "$BEST" ] || { [ "$n" -eq "$BEST" ] && [ "$f" -nt "$ZIP" ]; }; then BEST="$n"; ZIP="$f"; fi
    done
  done
  [ -n "$ZIP" ] || { echo "No siaga_vN.zip found (looked in this folder, its parent, the script folder and ~/Downloads)."; exit 1; }
  echo "Latest release found: $ZIP (v$BEST)"
fi
[ -f "$ZIP" ] || { echo "File not found: $ZIP"; exit 1; }
for c in git unzip; do command -v "$c" >/dev/null || { echo "Missing tool: $c"; exit 1; }; done

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
unzip -q "$ZIP" -d "$TMP"
SRC="$(dirname "$(find "$TMP" -maxdepth 3 -name VERSION -not -path '*/node_modules/*' | head -1)")"
[ -f "$SRC/VERSION" ] || { echo "No VERSION file in zip: not a Siaga release"; exit 1; }
NEW="$(tr -d '[:space:]' < "$SRC/VERSION")"

# Safety: never let secrets into a release. Looks for real key/token VALUES (a flag such as "...DEBUG_TOKEN = true" is not a secret).
SECRET_RE="AIza[0-9A-Za-z_-]{20,}|BEGIN (RSA |EC )?PRIVATE KEY|APPCHECK_DEBUG_TOKEN[[:space:]]*[=:][[:space:]]*[\"'][0-9A-Fa-f-]{16,}"
if grep -rIlE --exclude=prepublic-check.sh --exclude=update_siaga.sh "$SECRET_RE" "$SRC" >/dev/null 2>&1; then
  echo "STOP: the zip contains something that looks like a key or token:"
  grep -rIlE --exclude=prepublic-check.sh --exclude=update_siaga.sh "$SECRET_RE" "$SRC"; exit 1
fi

# Dry run: report only. Touches nothing (no repo creation, no copy, no commit, no push).
if [ -n "$DRY" ]; then
  echo "=== DRY RUN (nothing will be changed) ==="
  echo "Release zip : $ZIP"
  echo "Release     : v$NEW"
  echo "Secret scan : clean"
  if [ ! -d "$REPO_DIR/.git" ]; then
    echo "Repo        : $REPO_DIR does not exist yet. A real run would create it and ask for your GitHub URL."
    echo "Files       : $(cd "$SRC" && find . -type f | wc -l | tr -d ' ') files would be added"
  else
    OLD="0"; [ -f "$REPO_DIR/VERSION" ] && OLD="$(tr -d '[:space:]' < "$REPO_DIR/VERSION")"
    echo "Repo        : $REPO_DIR (currently v$OLD)"
    if [ "$OLD" != "0" ] && [ "$NEW" -lt "$OLD" ] 2>/dev/null; then echo "RESULT      : a real run would STOP: v$NEW is older than v$OLD."; exit 0; fi
    LIST="$TMP/dry.txt"; : > "$LIST"
    (cd "$SRC" && find . -type f | sed 's|^\./||') | while IFS= read -r f; do
      if [ ! -e "$REPO_DIR/$f" ]; then echo "A $f" >> "$LIST"; elif ! cmp -s "$SRC/$f" "$REPO_DIR/$f"; then echo "M $f" >> "$LIST"; fi
    done
    if git -C "$REPO_DIR" rev-parse HEAD >/dev/null 2>&1; then
      git -C "$REPO_DIR" ls-files | while IFS= read -r f; do [ -e "$SRC/$f" ] || echo "D $f" >> "$LIST"; done
    fi
    echo "Changes     : $(grep -c '^A ' "$LIST" || true) added, $(grep -c '^M ' "$LIST" || true) modified, $(grep -c '^D ' "$LIST" || true) removed"
    head -40 "$LIST" | sed 's/^/   /'
    [ "$(wc -l < "$LIST" | tr -d ' ')" -gt 40 ] && echo "   ... (more)"
  fi
  echo "Commit msg  : Siaga v$NEW"
  awk '/^## /{n++; next} n==1' "$SRC/CHANGELOG.md" 2>/dev/null | sed '/^$/d' | head -12 | sed 's/^/   /'
  echo "A real run would then tag v$NEW and push to origin/$BRANCH."
  echo "=== DRY RUN done ==="; exit 0
fi

# First run: create the repo and ask for the remote.
if [ ! -d "$REPO_DIR/.git" ]; then
  echo "No repo at $REPO_DIR yet. Creating it."
  mkdir -p "$REPO_DIR"; git -C "$REPO_DIR" init -q -b "$BRANCH"
  read -r -p "Paste your empty PRIVATE GitHub repo URL (https://github.com/you/name.git): " URL
  git -C "$REPO_DIR" remote add origin "$URL"
fi

# Push helper. If the remote already has commits we do not have (e.g. GitHub created the repo with a
# .gitignore/README), merge them first, keeping OUR version of any conflicting file.
push_all() {
  git fetch -q origin "$BRANCH" 2>/dev/null || true
  if git rev-parse "origin/$BRANCH" >/dev/null 2>&1 && ! git merge-base --is-ancestor "origin/$BRANCH" HEAD 2>/dev/null; then
    echo "Remote already has commits that are not here yet. Merging them in (your files win on conflicts)."
    git merge -q --no-edit --allow-unrelated-histories -X ours "origin/$BRANCH" -m "Merge initial remote commit" || { echo "Merge failed. Fix manually, then run again."; exit 1; }
  fi
  git tag -f "v$NEW" >/dev/null
  git push -u origin "$BRANCH"
  git push -f origin "v$NEW" >/dev/null 2>&1 || true
}

OLD="0"; [ -f "$REPO_DIR/VERSION" ] && OLD="$(tr -d '[:space:]' < "$REPO_DIR/VERSION")"
if [ "$OLD" != "0" ] && [ "$NEW" -lt "$OLD" ] 2>/dev/null; then
  echo "STOP: zip is v$NEW but the repo is already at v$OLD. Refusing to go backwards."; exit 1
fi
[ "$OLD" = "$NEW" ] && echo "Repo is already at v$NEW: re-applying it, and committing/pushing anything not yet pushed."

# Sync files: remove tracked files that the release no longer has, then copy the release over.
# Untracked files of yours (.env.local, .firebaserc, node_modules, notes...) are never touched.
if [ -d "$REPO_DIR/.git" ] && git -C "$REPO_DIR" rev-parse HEAD >/dev/null 2>&1; then
  git -C "$REPO_DIR" ls-files | while IFS= read -r f; do
    [ -e "$SRC/$f" ] || rm -f "$REPO_DIR/$f"
  done
fi
cp -R "$SRC"/. "$REPO_DIR"/

cd "$REPO_DIR"
git add -A
if git diff --cached --quiet; then
  if git rev-parse HEAD >/dev/null 2>&1 && { ! git rev-parse "@{u}" >/dev/null 2>&1 || [ "$(git rev-list --count "@{u}..HEAD")" -gt 0 ]; }; then
    echo "No file changes, but commits are not pushed yet. Pushing."
    push_all
    echo "Done: v$NEW pushed to $(git remote get-url origin)"
  else echo "Nothing changed and everything is pushed. Done."; fi
  exit 0
fi

# Commit message from the top CHANGELOG entry.
BODY="$(awk '/^## /{n++; next} n==1' CHANGELOG.md 2>/dev/null | sed '/^$/d' | head -12)"
MSG="Siaga v$NEW"
echo; git status --short | head -30; echo
echo "Commit message:"; echo "  $MSG"; echo "$BODY" | sed 's/^/  /'; echo
if [ "$YES" != "-y" ]; then read -r -p "Commit, tag v$NEW and push? [Y/n] " A; case "$A" in n|N) echo "Cancelled (files are synced but not committed)."; exit 0;; esac; fi

git commit -q -m "$MSG" -m "$BODY"
push_all
echo "Done: v$NEW pushed to $(git remote get-url origin)"
