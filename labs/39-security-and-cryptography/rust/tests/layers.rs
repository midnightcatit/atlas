//! Pin the round output, the hash of a known input, and the attack, so the claim
//! that a Merkle-Damgard hash over a secret prefix is forgeable is checked and not
//! asserted. The expected values are the output of this exact toy, frozen here.

use cipher::{bit_diff, digest, encrypt_block, extend, hmac, padding_tail, verify_hmac};

fn key() -> [u8; 16] {
	let mut k = [0u8; 16];
	for i in 0..16 {
		k[i] = i as u8;
	}
	k
}

#[test]
fn one_round_outputs_known_bytes() {
	assert_eq!(
		encrypt_block([0u8; 16], key(), 1),
		[204, 205, 206, 207, 200, 201, 202, 203, 196, 197, 198, 199, 192, 193, 194, 195]
	);
}

#[test]
fn a_few_rounds_spread_one_flipped_bit() {
	let mut flipped = [0u8; 16];
	flipped[0] = 1;
	let a = encrypt_block([0u8; 16], key(), 6);
	let b = encrypt_block(flipped, key(), 6);
	let diff = bit_diff(a, b);
	assert!(diff >= 28, "only {diff} of 128 bits differ");
}

#[test]
fn the_hash_of_known_inputs() {
	assert_eq!(digest(b"abc"), [0x8c, 0x4e, 0x5c, 0x0b]);
	assert_eq!(digest(b""), [0xfe, 0x4e, 0x59, 0x59]);
}

#[test]
fn length_extension_forges_the_naive_mac() {
	let secret = b"k3y";
	let message = b"amount=10";

	let mut input = secret.to_vec();
	input.extend_from_slice(message);
	let naive = digest(&input);

	// The attacker knows only the digest and the secret-plus-message length.
	let (forged, _tail) = extend(naive, secret.len() + message.len(), b"&to=me");
	let mut forged_message = message.to_vec();
	forged_message.extend_from_slice(&padding_tail(secret.len() + message.len()));
	forged_message.extend_from_slice(b"&to=me");

	// The naive verifier computes hash(secret || message) and compares. It accepts.
	let mut verify_input = secret.to_vec();
	verify_input.extend_from_slice(&forged_message);
	assert_eq!(digest(&verify_input), forged);
	assert_ne!(forged, naive);
}

#[test]
fn hmac_verifies_a_correct_tag_and_rejects_the_forgery() {
	let secret = b"k3y";
	let message = b"amount=10";
	let tag = hmac(secret, message);
	assert!(verify_hmac(secret, message, tag));

	let mut input = secret.to_vec();
	input.extend_from_slice(message);
	let naive = digest(&input);
	let (forged, _tail) = extend(naive, secret.len() + message.len(), b"&to=me");
	let mut forged_message = message.to_vec();
	forged_message.extend_from_slice(&padding_tail(secret.len() + message.len()));
	forged_message.extend_from_slice(b"&to=me");
	assert!(!verify_hmac(secret, &forged_message, forged));
}
