#!/usr/bin/env bash
# Run before making the repository public / submitting. Exits non-zero on any problem.
set -u; fail=0
chk() { if [ "$2" = "0" ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
[ -f LICENSE ]; chk "LICENSE present" $?
[ -f .env ] || [ -f .env.local ]; [ $? -ne 0 ]; chk "no .env/.env.local in working tree (they must stay untracked)" $?
git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example' >/dev/null; [ $? -ne 0 ]; chk ".env files not tracked by git" $?
git grep -InE "AIza[0-9A-Za-z_-]{20,}|BEGIN (RSA |EC )?PRIVATE KEY|APPCHECK_DEBUG_TOKEN[[:space:]]*[=:][[:space:]]*[\"'][0-9A-Fa-f-]{16,}" -- . ':!scripts/prepublic-check.sh' ':!update_siaga.sh' >/dev/null; [ $? -ne 0 ]; chk "no keys / private keys / App Check debug tokens in tracked files" $?
git log -p --all 2>/dev/null | grep -qE 'AIza[0-9A-Za-z_-]{20,}'; [ $? -ne 0 ]; chk "no API key pattern anywhere in git history" $?
grep -q "PENDING" JUDGES.md; [ $? -ne 0 ]; chk "JUDGES.md has no PENDING placeholders (video + live URL filled in)" $?
grep -qE "REPOSITORY_URL|VIDEO_URL" docs/SUBMISSION_TEXT.md; [ $? -ne 0 ]; chk "docs/SUBMISSION_TEXT.md has no REPOSITORY_URL or VIDEO_URL placeholder" $?
grep -q "REPO_URL" public/llms.txt; [ $? -ne 0 ]; chk "public/llms.txt has no REPO_URL placeholder (use the real repository URL)" $?
grep -q "PENDING" project-manifest.json; [ $? -ne 0 ]; chk "project-manifest.json has no PENDING (video and repository filled in)" $?
grep -qE "\*\*Pending\*\*|^\| .* \| Pending" COMPLIANCE.md; [ $? -ne 0 ]; chk "COMPLIANCE.md has no Pending rows" $?
V=$(tr -d "[:space:]" < VERSION); grep -q "· v$V</footer>" index.html && grep -q ">v$V</small>" public/about.html; chk "version v$V shown in index.html footer and about.html (matches VERSION)" $?
exit $fail
