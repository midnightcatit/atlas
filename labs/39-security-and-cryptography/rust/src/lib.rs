//! Lab 39: a substitution-permutation round, a Merkle-Damgard hash, and a
//! length-extension attack.
//!
//! This is a toy, built to be small enough to read, not to be secure. The block
//! cipher puts a 16-byte state through a nibble substitution, a row shift, a column
//! mix, and a round-key XOR, the shape of one AES round. The hash processes 8-byte
//! blocks and passes a 4-byte chaining value from one block to the next, the
//! Merkle-Damgard shape of SHA-256. That shape is what makes the length-extension
//! attack possible, and HMAC is what closes it.

/// A permutation of the 16 nibble values, applied to each nibble of a byte.
/// Illustrative, not the AES s-box.
pub const SBOX: [u8; 16] =
	[0xC, 5, 6, 0xB, 9, 0, 0xA, 0xD, 3, 0xE, 0xF, 8, 4, 7, 1, 2];

pub const BLOCK: usize = 8;
pub const IV: [u8; 4] = [0x01, 0x23, 0x45, 0x67];

/// Substitute the high and low nibble of a byte.
pub fn sbox_byte(x: u8) -> u8 {
	let hi = SBOX[((x >> 4) & 0x0f) as usize];
	let lo = SBOX[(x & 0x0f) as usize];
	(hi << 4) | lo
}

pub fn sub_bytes(state: [u8; 16]) -> [u8; 16] {
	let mut out = [0u8; 16];
	for i in 0..16 {
		out[i] = sbox_byte(state[i]);
	}
	out
}

/// The state is a 4 by 4 grid, row-major. Rotate row r left by r positions.
pub fn shift_rows(state: [u8; 16]) -> [u8; 16] {
	let mut out = [0u8; 16];
	for r in 0..4 {
		for c in 0..4 {
			out[r * 4 + c] = state[r * 4 + (c + r) % 4];
		}
	}
	out
}

/// Mix each column so a byte depends on the others in its column.
pub fn mix_columns(state: [u8; 16]) -> [u8; 16] {
	let mut out = [0u8; 16];
	for c in 0..4 {
		let b0 = state[c];
		let b1 = state[4 + c];
		let b2 = state[8 + c];
		let b3 = state[12 + c];
		let a = b0 ^ b1;
		let b = b2 ^ b3;
		out[c] = b0 ^ b;
		out[4 + c] = b1 ^ b;
		out[8 + c] = b2 ^ a;
		out[12 + c] = b3 ^ a;
	}
	out
}

/// A simple key schedule: rotate the key left by r bytes for round r.
pub fn round_key(key: [u8; 16], r: usize) -> [u8; 16] {
	let r = r % 16;
	let mut out = [0u8; 16];
	for i in 0..16 {
		out[i] = key[(i + r) % 16];
	}
	out
}

pub fn encrypt_block(block: [u8; 16], key: [u8; 16], rounds: usize) -> [u8; 16] {
	let mut state = block;
	for r in 0..rounds {
		state = sub_bytes(state);
		state = shift_rows(state);
		state = mix_columns(state);
		let rk = round_key(key, r);
		for i in 0..16 {
			state[i] ^= rk[i];
		}
	}
	state
}

/// The number of differing bits between two states.
pub fn bit_diff(a: [u8; 16], b: [u8; 16]) -> u32 {
	let mut n = 0;
	for i in 0..16 {
		n += (a[i] ^ b[i]).count_ones();
	}
	n
}

/// One Merkle-Damgard compression step: fold a block into the chaining value.
pub fn compress(state: [u8; 4], block: &[u8]) -> [u8; 4] {
	let mut s = state;
	for (i, &b) in block.iter().enumerate() {
		let idx = i % 4;
		s[idx] = sbox_byte(s[idx].wrapping_add(b).wrapping_add(i as u8));
	}
	let t = s[0];
	s[0] = s[1] ^ s[2];
	s[1] = s[2].wrapping_add(s[3]);
	s[2] = s[3] ^ t;
	s[3] = t.wrapping_add(s[0]);
	s
}

/// Merkle-Damgard padding: a one bit, zeros, then the length in bits.
pub fn pad(msg: &[u8]) -> Vec<u8> {
	let mut out = msg.to_vec();
	let bit_len = (msg.len() as u64) * 8;
	out.push(0x80);
	while out.len() % BLOCK != 0 {
		out.push(0);
	}
	out.extend_from_slice(&bit_len.to_be_bytes());
	out
}

pub fn digest(msg: &[u8]) -> [u8; 4] {
	let mut state = IV;
	let padded = pad(msg);
	for chunk in padded.chunks(BLOCK) {
		state = compress(state, chunk);
	}
	state
}

/// The number of bytes the padded form of an n-byte message occupies.
pub fn padded_len(n: usize) -> usize {
	let mut length = n + 1;
	while length % BLOCK != 0 {
		length += 1;
	}
	length + 8
}

/// The padding bytes a message of length n gets, without the message.
pub fn padding_tail(n: usize) -> Vec<u8> {
	let p = pad(&vec![0u8; n]);
	p[n..].to_vec()
}

/// Forge a digest for the longer message without knowing the original message. The
/// attacker knows only the digest and the total length of the secret-prefixed
/// message, resumes from the digest as the chaining value, and hashes a padding for
/// the extended length and then the extra bytes.
pub fn extend(digest_value: [u8; 4], original_len: usize, extra: &[u8]) -> ([u8; 4], Vec<u8>) {
	let glen = padded_len(original_len);
	let total = glen + extra.len();
	let mut tail = extra.to_vec();
	tail.push(0x80);
	while tail.len() % BLOCK != 0 {
		tail.push(0);
	}
	tail.extend_from_slice(&((total as u64) * 8).to_be_bytes());
	let mut state = digest_value;
	for chunk in tail.chunks(BLOCK) {
		state = compress(state, chunk);
	}
	(state, tail)
}

/// A toy HMAC in the shape of RFC 2104: hash the key in twice. The inner hash is
/// secret, so an attacker cannot resume the chaining state the plain hash allows.
pub fn hmac(key: &[u8], msg: &[u8]) -> [u8; 4] {
	let mut kpad = [0u8; 16];
	for (i, &b) in key.iter().take(16).enumerate() {
		kpad[i] = b;
	}
	let mut ipad = [0u8; 16];
	let mut opad = [0u8; 16];
	for i in 0..16 {
		ipad[i] = kpad[i] ^ 0x36;
		opad[i] = kpad[i] ^ 0x5c;
	}
	let mut inner_input = ipad.to_vec();
	inner_input.extend_from_slice(msg);
	let inner = digest(&inner_input);
	let mut outer_input = opad.to_vec();
	outer_input.extend_from_slice(&inner);
	digest(&outer_input)
}

pub fn verify_hmac(key: &[u8], msg: &[u8], tag: [u8; 4]) -> bool {
	hmac(key, msg) == tag
}
