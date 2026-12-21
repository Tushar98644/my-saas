# Sourced by a workflow step that runs several scripts side by side (daily.yml "Files"): GitHub runs a job's steps one
# after another, and these don't wait on each other.
#
# part NAME MINUTES COMMAND: runs one of them, each of its lines marked with its name (GitHub's own ::error:: lines as
# they are), ended after its minutes with everything it started. Notes NAME=success or NAME=failure as the step's
# output, for the run's summary, and returns its status.
part() {
  local name=$1 minutes=$2 started=$SECONDS status outcome=success
  timeout --kill-after=30 "${minutes}m" bash -c "$3" 2>&1 | sed -u "/^::/!s/^/[$name] /"
  status=${PIPESTATUS[0]}
  if [ "$status" = 124 ]; then echo "::error::$name: ended after its $minutes minutes."; fi
  if [ "$status" != 0 ]; then outcome=failure; fi
  echo "$name=$outcome" >> "${GITHUB_OUTPUT:-/dev/null}"
  echo "[$name] $outcome in $((SECONDS - started))s"
  return "$status"
}
