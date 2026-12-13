#!/bin/zsh
set -eu
cd -- "${0:A:h}"

python3 prepare-github-backup.py
backup_repo="$(python3 prepare-github-backup.py --repo-path)"

git -C "$backup_repo" add --all
if ! git -C "$backup_repo" diff --cached --quiet; then
  git -C "$backup_repo" commit -m 'Back up Huaichi portfolio source and deployment scripts'
fi

if [[ -x .tools/gh ]]; then
  git -C "$backup_repo" -c credential.helper= \
    -c 'credential.helper=!"'"$PWD"'/.tools/gh" auth git-credential' push origin main
else
  git -C "$backup_repo" push origin main
fi
echo '代码已备份到 GitHub；网站地址：https://huaichi-portfolio.pages.dev/'
