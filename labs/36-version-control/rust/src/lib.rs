//! Lab 36: the Git object model by hand, and a tiny reproducible build.
//!
//! A Git object is named by the hash of its contents with a small header in front.
//! A blob is `blob <size>` and a null byte, then the bytes. A tree is a sorted
//! list of mode, name, and the raw hash of each entry. A commit points at a tree
//! and its parents. SHA-1 is implemented here so the exercise has no dependencies.

/// SHA-1 of a byte slice, per FIPS 180-1.
pub fn sha1(data: &[u8]) -> [u8; 20] {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let bit_len = (data.len() as u64).wrapping_mul(8);

    let mut msg = data.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks(64) {
        let mut w = [0u32; 80];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([chunk[4 * i], chunk[4 * i + 1], chunk[4 * i + 2], chunk[4 * i + 3]]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let (mut a, mut b, mut c, mut d, mut e) = (h[0], h[1], h[2], h[3], h[4]);
        for (i, word) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | ((!b) & d), 0x5A827999u32),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDC),
                _ => (b ^ c ^ d, 0xCA62C1D6),
            };
            let tmp = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(*word);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = tmp;
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
    }

    let mut out = [0u8; 20];
    for (i, word) in h.iter().enumerate() {
        out[4 * i..4 * i + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

fn hex(bytes: &[u8]) -> String {
    let mut s = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        s.push_str(&format!("{byte:02x}"));
    }
    s
}

fn hash_store(store: &[u8]) -> String {
    hex(&sha1(store))
}

/// Hash content the way `git hash-object` does.
pub fn hash_blob(content: &[u8]) -> String {
    let mut store = Vec::new();
    store.extend_from_slice(format!("blob {}\0", content.len()).as_bytes());
    store.extend_from_slice(content);
    hash_store(&store)
}

/// Hash a tree. Entries are (mode, name, hex sha), sorted by name.
pub fn hash_tree(entries: &[(&str, &str, &str)]) -> String {
    let mut sorted: Vec<(&str, &str, &str)> = entries.to_vec();
    sorted.sort_by(|a, b| a.1.cmp(b.1));
    let mut body = Vec::new();
    for (mode, name, sha) in sorted {
        body.extend_from_slice(mode.as_bytes());
        body.push(b' ');
        body.extend_from_slice(name.as_bytes());
        body.push(0);
        let raw: Vec<u8> = (0..sha.len() / 2)
            .map(|i| u8::from_str_radix(&sha[2 * i..2 * i + 2], 16).unwrap())
            .collect();
        body.extend_from_slice(&raw);
    }
    let mut store = Vec::new();
    store.extend_from_slice(format!("tree {}\0", body.len()).as_bytes());
    store.extend_from_slice(&body);
    hash_store(&store)
}

/// Hash a simplified commit. Real Git also carries the author and time.
pub fn hash_commit(tree: &str, parents: &[&str], message: &str) -> String {
    let mut text = format!("tree {tree}\n");
    for parent in parents {
        text.push_str(&format!("parent {parent}\n"));
    }
    text.push('\n');
    text.push_str(message);
    text.push('\n');
    let mut store = Vec::new();
    store.extend_from_slice(format!("commit {}\0", text.len()).as_bytes());
    store.extend_from_slice(text.as_bytes());
    hash_store(&store)
}

/// A reproducible build: length-framed and name-sorted, so the digest depends only
/// on the content and not on the order the files arrive in.
pub fn build_artifact(files: &[(&str, &[u8])]) -> String {
    let mut sorted: Vec<(&str, &[u8])> = files.to_vec();
    sorted.sort_by(|a, b| a.0.cmp(b.0));
    let mut store = Vec::new();
    for (name, data) in sorted {
        store.extend_from_slice(&(name.len() as u32).to_be_bytes());
        store.extend_from_slice(name.as_bytes());
        store.extend_from_slice(&(data.len() as u64).to_be_bytes());
        store.extend_from_slice(data);
    }
    hash_store(&store)
}
