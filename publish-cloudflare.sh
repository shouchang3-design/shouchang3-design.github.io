#!/bin/zsh
set -eu
cd -- "${0:A:h}"

npm run build --prefix specular-src
python3 prepare-cloudflare.py
export CLOUDFLARE_SEND_METRICS=false
npm exec --yes --legacy-peer-deps --package wrangler@4.173.1 -- \
  wrangler pages deploy cloudflare-upload \
  --project-name huaichi-portfolio --branch main
