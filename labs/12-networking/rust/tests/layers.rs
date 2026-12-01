//! Pin the echo to return exactly what was sent, and the frame headers to the
//! protocol offsets and length arithmetic.

use netlab::{
	build_udp_frame, parse_udp_frame, tcp_round_trip, udp_round_trip, FrameError, ParsedFrame,
	ETH_HEADER, IPV4_HEADER, UDP_HEADER,
};

#[test]
fn udp_echo_returns_the_same_bytes() {
	let payload = b"hello over udp";
	assert_eq!(udp_round_trip(payload).unwrap(), payload.to_vec());
}

#[test]
fn tcp_echo_returns_the_same_bytes() {
	let payload = b"hello over tcp";
	assert_eq!(tcp_round_trip(payload).unwrap(), payload.to_vec());
}

#[test]
fn a_frame_is_headers_plus_payload() {
	let frame = build_udp_frame(
		[0xde, 0xad, 0xbe, 0xef, 0x00, 0x01],
		[0xde, 0xad, 0xbe, 0xef, 0x00, 0x02],
		[10, 0, 0, 1],
		[10, 0, 0, 2],
		40000,
		40001,
		b"quote",
	);
	assert_eq!(frame.len(), ETH_HEADER + IPV4_HEADER + UDP_HEADER + 5);
}

#[test]
fn the_round_trip_parses_back_to_the_same_fields() {
	let frame = build_udp_frame(
		[1, 2, 3, 4, 5, 6],
		[7, 8, 9, 10, 11, 12],
		[192, 168, 0, 1],
		[192, 168, 0, 2],
		1234,
		5678,
		b"px",
	);
	let parsed = parse_udp_frame(&frame).unwrap();
	assert_eq!(
		parsed,
		ParsedFrame {
			dst_mac: [1, 2, 3, 4, 5, 6],
			src_mac: [7, 8, 9, 10, 11, 12],
			src_ip: [192, 168, 0, 1],
			dst_ip: [192, 168, 0, 2],
			src_port: 1234,
			dst_port: 5678,
			payload: b"px".to_vec(),
		}
	);
}

#[test]
fn the_ip_total_length_covers_header_and_udp() {
	let frame = build_udp_frame([0; 6], [0; 6], [0; 4], [0; 4], 1, 2, &[0u8; 8]);
	// The IP total length field sits at bytes 16 and 17 of the whole frame.
	let ip_total = u16::from_be_bytes([frame[16], frame[17]]);
	assert_eq!(ip_total as usize, IPV4_HEADER + UDP_HEADER + 8);
}

#[test]
fn a_truncated_or_mistyped_frame_is_rejected() {
	let frame = build_udp_frame([0; 6], [0; 6], [0; 4], [0; 4], 1, 2, b"data");

	// Too short to hold all three headers.
	assert_eq!(parse_udp_frame(&frame[..20]), Err(FrameError::TooShort));

	// Wrong EtherType.
	let mut wrong_type = frame.clone();
	wrong_type[12] = 0x08;
	wrong_type[13] = 0x06; // ARP
	assert_eq!(parse_udp_frame(&wrong_type), Err(FrameError::NotIPv4));

	// Wrong IP protocol.
	let mut wrong_proto = frame.clone();
	wrong_proto[ETH_HEADER + 9] = 6; // TCP
	assert_eq!(parse_udp_frame(&wrong_proto), Err(FrameError::NotUdp));

	// IP total length that does not match the frame.
	let mut bad_len = frame.clone();
	bad_len[16] = 0xff;
	bad_len[17] = 0xff;
	assert_eq!(parse_udp_frame(&bad_len), Err(FrameError::BadLength));
}
