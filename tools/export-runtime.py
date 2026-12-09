"""Export a committed web build and its SHA-256 manifest to a fresh directory.

Run in a checkout or with GIT_DIR pointing to a private bare repository.
Only player-facing resources are exported. Film downloads live on GitHub.
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path, PurePosixPath


def player_file(name):
    path = PurePosixPath(name)
    if name in {'index.html', 'about.html', 'intro.css', 'interface.css', 'LICENSE',
                'assets/LICENSE.md', 'assets/cinematic/narration/provenance.json'}:
        return True
    if path.parts[0] == 'src':
        return path.suffix in {'.js', '.css'}
    return (path.parts[0] == 'assets' and 'masters' not in path.parts
            and '_review' not in path.parts
            and path.suffix.lower() in {'.webp', '.jpg', '.mp3'})


def publish_module_urls(target, hashes):
    # Each document pins its entire import graph. Keep modules next to their
    # source so relative imports, workers and artwork keep the same base URL.
    entry = target / 'index.html'
    html = entry.read_text(encoding='utf-8')
    marker = '<script type="importmap">'
    start = html.index(marker) + len(marker)
    end = html.index('</script>', start)
    manifest = json.loads(html[start:end])
    imports = manifest['imports']
    for specifier, local_url in list(imports.items()):
        name = specifier.removeprefix('./')
        digest = hashes[name]
        if local_url != specifier + '?v=' + digest[:10]:
            raise ValueError('Stale module hash for ' + name)
        source = PurePosixPath(name)
        versioned = source.with_name(source.stem + '.' + digest + source.suffix)
        shutil.copyfile(target / source, target / versioned)
        hashes[str(versioned)] = digest
        imports[specifier] = './' + str(versioned)

    # These static dependencies are needed on every boot. The browser can
    # discover their own imports while it fetches the main entry point.
    seeds = ('main', 'interface', 'practice', 'scenes/game', 'scenes/hub',
             'temple-renderer', 'entities/player', 'audio', 'online/lobby')
    hints = ''.join('<link rel="modulepreload" href="' + imports['./src/' + key + '.js']
                    + '">\n' for key in seeds)
    rest = html[end + len('</script>'):]
    data = (html[:start] + '\n' + json.dumps(manifest, indent=2)
            + '\n</script>\n' + hints + rest).encode('utf-8')
    entry.write_bytes(data)
    hashes['index.html'] = hashlib.sha256(data).hexdigest()


def export(revision, target):
    commit = subprocess.check_output(['git', 'rev-parse', '--verify', revision + '^{commit}'], text=True).strip()
    tree = subprocess.check_output(['git', 'ls-tree', '-rz', '--name-only', commit]).decode()
    paths = sorted(path for path in tree.split('\0') if path and player_file(path))
    target.mkdir(parents=True, exist_ok=True)
    if any(target.iterdir()):
        raise SystemExit('Choose a fresh, empty export directory.')
    hashes = {}
    with tempfile.TemporaryFile() as packed:
        subprocess.run(['git', 'archive', commit, '--', *paths], stdout=packed, check=True)
        packed.seek(0)
        with tarfile.open(fileobj=packed) as archive:
            for name in paths:
                member = archive.getmember(name)
                if not member.isfile():
                    raise ValueError('Expected a regular file: ' + name)
                data = archive.extractfile(member).read()
                file = target / name
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_bytes(data)
                hashes[name] = hashlib.sha256(data).hexdigest()
    publish_module_urls(target, hashes)
    release = {'release': commit[:12], 'commit': commit, 'files': hashes}
    (target / 'release.json').write_text(json.dumps(release, indent=2) + '\n')
    print(f'{commit}: exported {len(hashes)} player files')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--revision', default='HEAD')
    args = parser.parse_args()
    export(args.revision, args.directory)
