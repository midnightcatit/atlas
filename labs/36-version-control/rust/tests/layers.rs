//! The hand-built hashes match real Git, and the build is reproducible.

use gitobjects::*;

#[test]
fn blob_matches_git_book_values() {
    assert_eq!(
        hash_blob(b"what is up, doc?"),
        "bd9dbf5aae1a3862dd1526723246b20206e5fc37"
    );
    assert_eq!(
        hash_blob(b"test content\n"),
        "d670460b4b4aece5915caf5c68d12f560a9fe3e4"
    );
}

#[test]
fn empty_blob_has_the_known_hash() {
    assert_eq!(hash_blob(b""), "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
}

#[test]
fn tree_matches_a_computed_value() {
    let sha = hash_blob(b"version 1\n");
    assert_eq!(sha, "83baae61804e65cc73a7201a7252750c76066a30");
    assert_eq!(
        hash_tree(&[("100644", "test.txt", sha.as_str())]),
        "d8329fc1cc938780ffdd9f94e0d364e0ea74f579"
    );
}

#[test]
fn commit_is_deterministic_and_sensitive() {
    let tree = hash_blob(b"root\n");
    assert_eq!(hash_commit(&tree, &[], "first"), hash_commit(&tree, &[], "first"));
    assert_ne!(hash_commit(&tree, &[], "first"), hash_commit(&tree, &[], "second"));
}

#[test]
fn build_is_order_independent() {
    let files: &[(&str, &[u8])] = &[("b.txt", b"bravo"), ("a.txt", b"alpha"), ("c.txt", b"charlie")];
    let reordered: &[(&str, &[u8])] = &[("c.txt", b"charlie"), ("a.txt", b"alpha"), ("b.txt", b"bravo")];
    assert_eq!(build_artifact(files), build_artifact(reordered));
}

#[test]
fn build_changes_with_one_byte() {
    assert_ne!(
        build_artifact(&[("a.txt", b"alpha")]),
        build_artifact(&[("a.txt", b"alphb")])
    );
}
