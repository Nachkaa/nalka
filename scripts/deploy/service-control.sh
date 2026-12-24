#!/bin/bash
# Install root-owned. Keep the sudo grant limited to this Nalka operation.
set -euo pipefail
if [[ $# == 1 && "$1" == restart ]]; then
  # A failed candidate must not consume the start budget needed by rollback.
  /usr/bin/systemctl reset-failed nalka.service
  exec /usr/bin/systemctl restart nalka.service
fi
echo "Unsupported Nalka service operation." >&2
exit 2
