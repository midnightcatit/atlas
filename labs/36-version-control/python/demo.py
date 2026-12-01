"""Build Git objects by hand and show that the build digest is reproducible."""

from gitobjects import build_artifact, hash_blob, hash_commit, hash_tree


def main() -> None:
    content = b'what is up, doc?'
    print(f'blob  {content!r}')
    print(f'  header: blob {len(content)}\\0')
    print(f'  sha1:   {hash_blob(content)}')
    print('  real Git gives bd9dbf5aae1a3862dd1526723246b20206e5fc37')

    tree = hash_tree([('100644', 'test.txt', hash_blob(b'version 1\n'))])
    commit = hash_commit(tree, [], 'first commit')
    print(f'\ntree   (1 file): {tree}')
    print(f'commit (no parent): {commit}')

    files = {'b.txt': b'bravo', 'a.txt': b'alpha', 'c.txt': b'charlie'}
    reordered = {'c.txt': b'charlie', 'a.txt': b'alpha', 'b.txt': b'bravo'}
    print(f'\nbuild digest:  {build_artifact(files)}')
    print(f'reordered:     {build_artifact(reordered)}')
    print(f'same digest:   {build_artifact(files) == build_artifact(reordered)}')


if __name__ == '__main__':
    main()
