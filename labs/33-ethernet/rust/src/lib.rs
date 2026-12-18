//! Lab 27: build and check an Ethernet frame on the wire.
//!
//! A frame is not just the twelve bytes of addresses and a type. On the wire it is
//! preceded by a preamble the receiver locks onto and closed by a CRC that catches
//! corruption. This lab lays that out field by field, pads a short payload to the
//! minimum frame size, and checks a received frame the way a port does: preamble
//! first, length next, then the checksum.

/// The seven-byte preamble: alternating ones and zeros, for clock recovery.
pub const PREAMBLE: u8 = 0xAA;
/// The start frame delimiter, which breaks the preamble pattern.
pub const SFD: u8 = 0xAB;
/// The smallest data-link frame, destination address through checksum, in bytes.
pub const MIN_FRAME: usize = 64;
/// The smallest payload, after which a frame is padded.
pub const MIN_PAYLOAD: usize = 46;
/// The largest standard payload.
pub const MAX_PAYLOAD: usize = 1500;
/// The residue the same CRC leaves over a whole good frame, including the checksum.
pub const FCS_RESIDUE: u32 = 0x2144DF1C;

/// A parsed frame, with the fields this lab cares about.
#[derive(Debug, PartialEq, Eq)]
pub struct Frame {
	pub dst: [u8; 6],
	pub src: [u8; 6],
	pub ethertype: u16,
	pub payload: Vec<u8>,
}

/// Why a frame was rejected.
#[derive(Debug, PartialEq, Eq)]
pub enum FrameError {
	BadPreamble,
	TooShort,
	BadChecksum,
}

/// The reflected CRC-32 that Ethernet uses, polynomial 0xEDB88320, with the usual
/// initial and final inversion.
pub fn crc32(data: &[u8]) -> u32 {
	let mut crc: u32 = 0xFFFF_FFFF;
	for &byte in data {
		crc ^= byte as u32;
		for _ in 0..8 {
			if crc & 1 != 0 {
				crc = (crc >> 1) ^ 0xEDB8_8320;
			} else {
				crc >>= 1;
			}
		}
	}
	crc ^ 0xFFFF_FFFF
}

/// Build a frame: preamble, delimiter, addresses, type, padded payload, checksum.
pub fn build_frame(dst: [u8; 6], src: [u8; 6], ethertype: u16, payload: &[u8]) -> Vec<u8> {
	assert!(payload.len() <= MAX_PAYLOAD, "payload too large");
	let mut body = Vec::new();
	body.extend_from_slice(&dst);
	body.extend_from_slice(&src);
	body.extend_from_slice(&ethertype.to_be_bytes());
	body.extend_from_slice(payload);
	// Pad to a 60-byte body, so the frame with its four checksum bytes is 64.
	while body.len() < MIN_FRAME - 4 {
		body.push(0);
	}
	let fcs = crc32(&body);

	let mut frame = Vec::with_capacity(8 + body.len() + 4);
	frame.extend(std::iter::repeat(PREAMBLE).take(7));
	frame.push(SFD);
	frame.extend_from_slice(&body);
	frame.extend_from_slice(&fcs.to_le_bytes());
	frame
}

/// Check and read a received frame the way a port does.
pub fn check_frame(frame: &[u8]) -> Result<Frame, FrameError> {
	if frame.len() < 8 + MIN_FRAME {
		return Err(FrameError::TooShort);
	}
	if frame[..7].iter().any(|&b| b != PREAMBLE) || frame[7] != SFD {
		return Err(FrameError::BadPreamble);
	}
	let body = &frame[8..frame.len() - 4];
	let received = u32::from_le_bytes([
		frame[frame.len() - 4],
		frame[frame.len() - 3],
		frame[frame.len() - 2],
		frame[frame.len() - 1],
	]);
	if crc32(body) != received {
		return Err(FrameError::BadChecksum);
	}

	let mut dst = [0u8; 6];
	let mut src = [0u8; 6];
	dst.copy_from_slice(&body[0..6]);
	src.copy_from_slice(&body[6..12]);
	Ok(Frame {
		dst,
		src,
		ethertype: u16::from_be_bytes([body[12], body[13]]),
		payload: body[14..].to_vec(),
	})
}

/// Whether the same CRC over the frame proper, checksum included, gives the fixed
/// residue a good frame leaves. The preamble and delimiter are excluded, since they
/// are computed before the checksum and are not covered by it.
pub fn verify_residue(frame: &[u8]) -> bool {
	if frame.len() < 8 + MIN_FRAME {
		return false;
	}
	crc32(&frame[8..]) == FCS_RESIDUE
}
