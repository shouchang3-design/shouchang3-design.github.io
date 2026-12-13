#!/bin/zsh
set -eu
cd -- "${0:A:h}"
# Compatibility entry point: GitHub now stores backups only.
exec zsh ./backup-github.sh
