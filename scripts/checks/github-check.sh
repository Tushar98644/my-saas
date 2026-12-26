#!/usr/bin/env bash
# Runs the full gate on GitHub for the current commit: moves the tag `check` to it, starts CI there and waits for the result.
set -euo pipefail
cd "$(dirname "$0")/../.."

# The line to GitHub can drop: a call gets 40 seconds and six tries before it counts as failed.
try() {
  for _ in 1 2 3 4 5 6; do
    perl -e 'alarm 40; exec @ARGV' "$@" && return
    sleep 5
  done
  echo "GitHub can't be reached: $*" >&2
  return 1
}

sha=$(git rev-parse HEAD)
git diff --quiet HEAD || { echo "uncommitted changes: commit first, the gate checks the commit" >&2; exit 1; }
try git push --force origin "$sha:refs/tags/check"
try gh workflow run ci.yml --ref check

# The new run takes a few seconds to show up; it is found by its commit, never by "the newest one".
run=""
for _ in 1 2 3 4 5 6 7 8; do
  sleep 6
  run=$(try gh run list --workflow=ci.yml --event=workflow_dispatch -L 5 --json databaseId,headSha,status \
    -q "map(select(.headSha == \"$sha\" and .status != \"completed\"))[0].databaseId // empty")
  [ -n "$run" ] && break
done
[ -n "$run" ] || { echo "the CI run for $sha did not start" >&2; exit 1; }

state=""
until [[ $state == completed* ]]; do
  sleep 30
  state=$(try gh run view "$run" --json status,conclusion -q '.status + " " + .conclusion')
done
try gh run view "$run" --json jobs -q '.jobs[] | .name + ": " + .conclusion'
[ "$state" = "completed success" ]
