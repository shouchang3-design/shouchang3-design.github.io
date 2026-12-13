"""Prepare the public website for Cloudflare, without source tools or Git data."""

from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parent
output = root / 'cloudflare-upload'
if output.exists():
    shutil.rmtree(output)
subprocess.run([
    sys.executable, str(root / 'prepare-github-pages.py'), '--output', str(output)
], check=True)
(output / '.nojekyll').unlink(missing_ok=True)

count = 0
total = 0
for asset in output.rglob('*'):
    relative = asset.relative_to(output)
    if not asset.is_file() or any(part.startswith('.') for part in relative.parts):
        continue
    size = asset.stat().st_size
    if size > 25 * 1024**2:
        raise SystemExit(f'Cloudflare asset exceeds 25 MiB: {relative}')
    count += 1
    total += size

if count > 20_000:
    raise SystemExit('Cloudflare Pages free file limit exceeded')
print(f'Cloudflare ready: {output}')
print(f'{count} public files, {total / 1024**2:.1f} MiB; no Git data or source tools')
