"""Lab 36: the Git object model by hand, and a tiny reproducible build.

A Git object is named by the hash of its contents with a small header in front.
A blob is `blob <size>` and a null byte, then the bytes. A tree is a sorted list
of mode, name, and the raw hash of each entry. A commit points at a tree and its
parents. Build each one and hash it the same way Git does.
"""

from __future__ import annotations

import hashlib


def _hash(store: bytes) -> str:
    return hashlib.sha1(store).hexdigest()


def hash_blob(content: bytes) -> str:
    """Hash content the way `git hash-object` does."""
    store = b'blob ' + str(len(content)).encode() + b'\x00' + content
    return _hash(store)


def hash_tree(entries: list[tuple[str, str, str]]) -> str:
    """Hash a tree. Entries are (mode, name, hex sha), sorted by name."""
    body = b''
    for mode, name, sha in sorted(entries, key=lambda entry: entry[1]):
        body += mode.encode() + b' ' + name.encode() + b'\x00' + bytes.fromhex(sha)
    store = b'tree ' + str(len(body)).encode() + b'\x00' + body
    return _hash(store)


def hash_commit(tree: str, parents: list[str], message: str) -> str:
    """Hash a simplified commit. Real Git also carries the author and time."""
    lines = [f'tree {tree}']
    lines.extend(f'parent {parent}' for parent in parents)
    body = ('\n'.join(lines) + '\n\n' + message + '\n').encode()
    store = b'commit ' + str(len(body)).encode() + b'\x00' + body
    return _hash(store)


def build_artifact(files: dict[str, bytes]) -> str:
    """A reproducible build: length-framed, name-sorted, so the digest depends
    only on the content and not on the order the files arrive in."""
    h = hashlib.sha256()
    for name in sorted(files):
        data = files[name]
        name_bytes = name.encode()
        h.update(len(name_bytes).to_bytes(4, 'big'))
        h.update(name_bytes)
        h.update(len(data).to_bytes(8, 'big'))
        h.update(data)
    return h.hexdigest()
