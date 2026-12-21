#!/bin/sh
# Runs the given command now and then every 24 hours. A failure is logged, not fatal.
while true; do
  "$@" || echo "FAILED: $*" >&2
  sleep 86400
done
