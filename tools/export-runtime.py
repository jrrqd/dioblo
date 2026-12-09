"""Export a committed web build and its SHA-256 manifest to a fresh directory.

Run in a checkout or with GIT_DIR pointing to a private bare repository.
Only player-facing resources are exported. Film downloads live on GitHub.
"""
import argparse
import hashlib
import json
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
    release = {'release': commit[:12], 'commit': commit, 'files': hashes}
    (target / 'release.json').write_text(json.dumps(release, indent=2) + '\n')
    print(f'{commit}: exported {len(paths)} player files')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--revision', default='HEAD')
    args = parser.parse_args()
    export(args.revision, args.directory)
