from pathlib import Path
from argparse import ArgumentParser
import shutil
import json

root = Path(__file__).resolve().parent
parser = ArgumentParser(description='Prepare the public website assets')
parser.add_argument('--output', type=Path, default=root / 'github-pages-upload')
output = parser.parse_args().output.resolve()
output.mkdir(exist_ok=True)
files = [
    'index.html', 'motion.js', 'specular-bundle.js', 'specular-bundle.css',
    'about.css', 'look.css', 'contact.css', 'projects.css', 'header.css',
    'project-documents.json', 'loading.css', 'loading.js',
]
for name in files:
    if (root / name).resolve() != (output / name).resolve():
        shutil.copy2(root / name, output / name)
for name in ['media', 'about-assets', 'contact-assets', 'project-assets', 'project-documents']:
    for source in (root / name).rglob('*'):
        if not source.is_file() or source.name.startswith('.') or source.suffix.lower() == '.pdf':
            continue
        destination = output / source.relative_to(root)
        destination.parent.mkdir(parents=True, exist_ok=True)
        if source.resolve() != destination.resolve():
            shutil.copy2(source, destination)

# Originals stay in the local project; ship only the optimized copies in use.
runtime = '\n'.join((output / name).read_text() for name in files)
replaced = ['media/opening.mp4', 'media/look-graded.mp4', 'media/transition-graded.mp4']
# These crops already contain the Figma masks, so their full-size sources and
# separate mask requests are no longer needed by the published page.
replaced += [
    'about-assets/portrait-web.webp', 'about-assets/strap-web.webp',
    'about-assets/portrait-mask.svg', 'about-assets/strap-mask.svg',
    'contact-assets/wechat-avatar-figma.png', 'contact-assets/wechat-avatar-mask.svg',
]
inventory = root / 'media-optimizations.json'
if inventory.exists():
    replaced += [item['source'] for item in json.loads(inventory.read_text())]
omitted = 0
for name in replaced:
    if name in runtime:
        continue
    if name.startswith('project-documents/ys/cover-assets/') and Path(name).name in runtime:
        continue
    path = output / name
    if path.exists():
        path.unlink()
        omitted += 1
(output / '.nojekyll').touch()
published = [p for p in output.rglob('*') if p.is_file() and '.git' not in p.relative_to(output).parts]
oversize = [str(p.relative_to(output)) for p in published if p.stat().st_size > 25 * 1024**2]
if oversize:
    raise SystemExit(f'Files exceed GitHub browser upload limit: {oversize}')
print(f'Prepared: {output}')
print(f'{len(published)} files, {sum(p.stat().st_size for p in published) / 1024**2:.1f} MB')
print(f'Excluded {omitted} superseded source assets from the release')
for directory in output.iterdir():
    if directory.is_dir() and not directory.name.startswith('.'):
        print(f'{directory.name}: {sum(1 for p in directory.rglob("*") if p.is_file())} files')
