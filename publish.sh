#!/bin/zsh
set -eu
cd -- "${0:A:h}"
zsh ./publish-cloudflare.sh
if ! zsh ./backup-github.sh; then
  echo 'Cloudflare 已发布，但 GitHub 代码备份失败；请单独重试 zsh backup-github.sh。' >&2
  exit 1
fi
