//! Pin the field offsets and lengths, the minimum frame size, and the checksum to
//! the residue the standard defines.

use ethernet::{
	build_frame, check_frame, crc32, verify_residue, Frame, FrameError, MAX_PAYLOAD, MIN_FRAME,
	PREAMBLE, SFD,
};

#[test]
fn the_fields_sit_at_the_standard_offsets() {
	let dst = [1, 2, 3, 4, 5, 6];
	let src = [7, 8, 9, 10, 11, 12];
	let frame = build_frame(dst, src, 0x0800, b"quote");

	// Preamble and delimiter.
	assert!(frame[..7].iter().all(|&b| b == PREAMBLE));
	assert_eq!(frame[7], SFD);
	// Addresses and type.
	assert_eq!(&frame[8..14], &dst);
	assert_eq!(&frame[14..20], &src);
	assert_eq!(u16::from_be_bytes([frame[20], frame[21]]), 0x0800);
	// Payload begins right after the type.
	assert_eq!(&frame[22..27], b"quote");
}

#[test]
fn a_short_payload_is_padded_to_the_minimum_frame() {
	let frame = build_frame([0; 6], [0; 6], 0x0800, b"x");
	// Eight bytes of preamble and delimiter plus a 64-byte frame.
	assert_eq!(frame.len(), 8 + MIN_FRAME);
}

#[test]
fn the_checksum_verifies_and_the_residue_holds() {
	let frame = build_frame([0xde, 0xad, 0, 0, 0, 1], [0xde, 0xad, 0, 0, 0, 2], 0x0800, b"px");
	assert!(verify_residue(&frame));
	let parsed = check_frame(&frame).unwrap();
	assert_eq!(parsed.payload[0], b'p');
	assert_eq!(parsed.payload[1], b'x');
}

#[test]
fn a_single_flipped_bit_fails_the_checksum() {
	let mut frame = build_frame([0; 6], [0; 6], 0x0800, b"a payload worth checking");
	frame[30] ^= 0x01;
	assert_eq!(check_frame(&frame), Err(FrameError::BadChecksum));
	assert!(!verify_residue(&frame));
}

#[test]
fn a_bad_preamble_or_a_short_frame_is_rejected() {
	let mut frame = build_frame([0; 6], [0; 6], 0x0800, b"data");
	frame[2] = 0x00;
	assert_eq!(check_frame(&frame), Err(FrameError::BadPreamble));

	let short = build_frame([0; 6], [0; 6], 0x0800, b"data");
	assert_eq!(check_frame(&short[..40]), Err(FrameError::TooShort));
}

#[test]
fn the_frame_reads_back_as_the_same_fields() {
	let dst = [1, 2, 3, 4, 5, 6];
	let src = [10, 11, 12, 13, 14, 15];
	let frame = build_frame(dst, src, 0x86dd, b"hello");
	assert_eq!(
		check_frame(&frame).unwrap(),
		Frame {
			dst,
			src,
			ethertype: 0x86dd,
			payload: {
				let mut p = b"hello".to_vec();
				p.resize(MIN_FRAME - 4 - 14, 0);
				p
			},
		}
	);
}

#[test]
fn the_crc_matches_a_known_vector() {
	// The CRC-32 of "123456789" is the standard check value.
	assert_eq!(crc32(b"123456789"), 0xCBF4_3926);
	assert_eq!(MAX_PAYLOAD, 1500);
}
