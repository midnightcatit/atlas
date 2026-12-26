"""The hand-built hashes match real Git, and the build is reproducible."""

from gitobjects import build_artifact, hash_blob, hash_commit, hash_tree


def test_blob_matches_git_book_values():
    # From Pro Git, Git Internals: git hash-object of these strings.
    assert hash_blob(b'what is up, doc?') == 'bd9dbf5aae1a3862dd1526723246b20206e5fc37'
    assert hash_blob(b'test content\n') == 'd670460b4b4aece5915caf5c68d12f560a9fe3e4'


def test_empty_blob_has_the_known_hash():
    assert hash_blob(b'') == 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391'


def test_tree_matches_a_computed_value():
    # A tree with one file, test.txt holding "version 1\n". This is the tree
    # `git write-tree` produces for the same content in Pro Git.
    sha = hash_blob(b'version 1\n')
    assert sha == '83baae61804e65cc73a7201a7252750c76066a30'
    assert hash_tree([('100644', 'test.txt', sha)]) == 'd8329fc1cc938780ffdd9f94e0d364e0ea74f579'


def test_commit_is_deterministic_and_sensitive():
    tree = hash_blob(b'root\n')
    assert hash_commit(tree, [], 'first') == hash_commit(tree, [], 'first')
    assert hash_commit(tree, [], 'first') != hash_commit(tree, [], 'second')


def test_build_is_order_independent():
    files = {'b.txt': b'bravo', 'a.txt': b'alpha', 'c.txt': b'charlie'}
    reordered = {'c.txt': b'charlie', 'a.txt': b'alpha', 'b.txt': b'bravo'}
    assert build_artifact(files) == build_artifact(reordered)


def test_build_changes_with_one_byte():
    first = build_artifact({'a.txt': b'alpha'})
    second = build_artifact({'a.txt': b'alphb'})
    assert first != second
