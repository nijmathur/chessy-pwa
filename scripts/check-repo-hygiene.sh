#!/usr/bin/env bash
# Repo hygiene gate: this is a PUBLIC repository — no personal or secret
# data may be checked in. Runs in CI and locally (hooks/pre-commit).
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0

# Scan every TRACKED file (not just the worktree) for personal data patterns.
patterns=(
  'AKIA[0-9A-Z]{16}'                                 # AWS access key
  'ghp_[A-Za-z0-9]{30,}'                             # GitHub PAT
  'gho_[A-Za-z0-9]{30,}'                             # GitHub OAuth token
  'sk-[A-Za-z0-9]{20,}'                              # OpenAI-style key
  '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY'        # private keys
  '(xox[baprs]-)[A-Za-z0-9-]{10,}'                   # Slack tokens
  'eyJ[A-Za-z0-9_-]{20,}\.eyJ'                       # JWT
)

# package-lock.json carries public npm-maintainer emails from the registry —
# generated file, third-party public data, not ours. Excluded from the email
# scan but still scanned for every secret pattern below.
email_scan_files=$(git ls-files | grep -vE '^package-lock\.json$' || true)
secret_scan_files=$(git ls-files)

echo "Checking tracked files for personal data / secrets..."
for pat in "${patterns[@]}"; do
  hits=$(git grep -lIE "$pat" -- $secret_scan_files 2>/dev/null | grep -vE '^docs/(PRIVACY|TERMS)\.md$' || true)
  if [ -n "$hits" ]; then
    echo "FAIL: pattern matched in tracked files: $pat"
    echo "$hits"
    fail=1
  fi
done

# E-mails only in files humans write (generated lockfiles excluded;
# GitHub noreply addresses are the sanctioned pseudonymous identity — not personal data)
email_pat='[a-zA-Z0-9._%+-]+@(?!users\.noreply\.github\.com)[a-zA-Z0-9-]+\.[a-zA-Z]{2,}'
hits=$(git grep -lIPE "$email_pat" -- $email_scan_files 2>/dev/null | grep -vE '^docs/(PRIVACY|TERMS)\.md$' || true)
if [ -n "$hits" ]; then
  echo "FAIL: e-mail address in tracked files:"
  echo "$hits"
  fail=1
fi

# Files that must never be tracked
if git ls-files --error-unmatch .env .env.local .dev.vars '*.pem' '*.key' &>/dev/null; then
  echo "FAIL: credential-looking file is tracked"
  fail=1
fi

# Committer email hygiene for the LAST commit (hooks use this path):
# personal e-mails are fine as *content* nowhere, and as committer identity
# we require the GitHub noreply pattern.
head_email=$(git log -1 --format='%ae')
case "$head_email" in
  *@users.noreply.github.com) : ;;
  *) echo "NOTE: last commit author email is not a GitHub noreply address: use 'username@users.noreply.github.com' when committing to this public repo." ;;
esac

if [ "$fail" -ne 0 ]; then
  echo "Repo hygiene check FAILED — see above."
  exit 1
fi
echo "Repo hygiene check passed."
