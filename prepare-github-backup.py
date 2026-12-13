"""Sync public assets and editable source to the existing GitHub backup checkout."""

from argparse import ArgumentParser
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parent
repo = root if (root / '.git').exists() else root / 'github-pages-upload'
if not (repo / '.git').exists():
    raise SystemExit('GitHub backup checkout is missing; clone the existing repository first')

parser = ArgumentParser()
parser.add_argument('--repo-path', action='store_true')
args = parser.parse_args()
if args.repo_path:
    print(repo)
    raise SystemExit(0)

subprocess.run([
    sys.executable, str(root / 'prepare-github-pages.py'), '--output', str(repo)
], check=True)

root_files = [
    '.gitignore', 'AGENTS.md', 'README.md', 'components.json',
    'media-optimizations.json', 'prepare-github-pages.py', 'prepare-cloudflare.py',
    'prepare-github-backup.py', 'backup-github.sh', 'publish.sh',
    'publish-cloudflare.sh', 'publish-github-pages.sh', 'serve.py',
    'about.js', 'style.css', 'icon.svg', 'asset1.png', 'asset2.png', 'asset3.svg',
]
sources = [root / name for name in root_files]
sources.extend(p for p in (root / 'specular-src').rglob('*')
               if p.is_file() and not any(
                   part.startswith('.') or part == 'node_modules'
                   for part in p.relative_to(root / 'specular-src').parts))
sources.extend(root / 'dev' / name for name in (
    'cloudflare-deployment.md', 'performance-results.json', 'performance.html'))

synced = 0
for source in sources:
    if not source.is_file():
        raise SystemExit(f'Missing source file: {source.relative_to(root)}')
    target = repo / source.relative_to(root)
    if source.resolve() != target.resolve():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    synced += 1
print(f'GitHub backup ready: {repo}; {synced} source and support files checked')
