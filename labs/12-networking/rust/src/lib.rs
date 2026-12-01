//! Lab 12: TCP and UDP echo over loopback, plus a frame builder and parser for the
//! encapsulation the module draws.
//!
//! The echoes show the API and the round trip: a UDP datagram goes out and comes
//! back with no setup, and a TCP connection pays a handshake first. The frame code
//! lays an Ethernet, IPv4, and UDP header over a payload and reads the fields back,
//! so the offsets and the length arithmetic are checked against the protocol and not
//! against a comment.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream, UdpSocket};
use std::thread;
use std::time::Duration;

/// Header sizes in bytes, straight from the protocol definitions.
pub const ETH_HEADER: usize = 14;
pub const IPV4_HEADER: usize = 20;
pub const UDP_HEADER: usize = 8;

const ETHERTYPE_IPV4: u16 = 0x0800;
const IP_PROTO_UDP: u8 = 17;

/// A parsed frame, with the fields this lab cares about.
#[derive(Debug, PartialEq, Eq)]
pub struct ParsedFrame {
	pub dst_mac: [u8; 6],
	pub src_mac: [u8; 6],
	pub src_ip: [u8; 4],
	pub dst_ip: [u8; 4],
	pub src_port: u16,
	pub dst_port: u16,
	pub payload: Vec<u8>,
}

/// Why a frame could not be parsed.
#[derive(Debug, PartialEq, Eq)]
pub enum FrameError {
	TooShort,
	NotIPv4,
	NotUdp,
	BadLength,
}

/// Wrap a payload in an Ethernet, IPv4, and UDP header. The checksums are left at
/// zero: this is the header layout, not a checksum lab.
pub fn build_udp_frame(
	dst_mac: [u8; 6],
	src_mac: [u8; 6],
	src_ip: [u8; 4],
	dst_ip: [u8; 4],
	src_port: u16,
	dst_port: u16,
	payload: &[u8],
) -> Vec<u8> {
	let mut f = Vec::with_capacity(ETH_HEADER + IPV4_HEADER + UDP_HEADER + payload.len());

	// Ethernet.
	f.extend_from_slice(&dst_mac);
	f.extend_from_slice(&src_mac);
	f.extend_from_slice(&ETHERTYPE_IPV4.to_be_bytes());

	// IPv4.
	let ip_total = (IPV4_HEADER + UDP_HEADER + payload.len()) as u16;
	f.push(0x45); // version 4, header length 5 words
	f.push(0); // DSCP and ECN
	f.extend_from_slice(&ip_total.to_be_bytes());
	f.extend_from_slice(&0u16.to_be_bytes()); // identification
	f.extend_from_slice(&0u16.to_be_bytes()); // flags and fragment offset
	f.push(64); // TTL
	f.push(IP_PROTO_UDP);
	f.extend_from_slice(&0u16.to_be_bytes()); // header checksum (left zero)
	f.extend_from_slice(&src_ip);
	f.extend_from_slice(&dst_ip);

	// UDP.
	let udp_len = (UDP_HEADER + payload.len()) as u16;
	f.extend_from_slice(&src_port.to_be_bytes());
	f.extend_from_slice(&dst_port.to_be_bytes());
	f.extend_from_slice(&udp_len.to_be_bytes());
	f.extend_from_slice(&0u16.to_be_bytes()); // checksum (left zero)

	f.extend_from_slice(payload);
	f
}

/// Read a UDP-over-IPv4-over-Ethernet frame back out, checking every length field.
pub fn parse_udp_frame(frame: &[u8]) -> Result<ParsedFrame, FrameError> {
	if frame.len() < ETH_HEADER + IPV4_HEADER + UDP_HEADER {
		return Err(FrameError::TooShort);
	}
	let ethertype = u16::from_be_bytes([frame[12], frame[13]]);
	if ethertype != ETHERTYPE_IPV4 {
		return Err(FrameError::NotIPv4);
	}

	let ip = &frame[ETH_HEADER..];
	if ip[0] >> 4 != 4 || ip[0] & 0x0f != 5 {
		return Err(FrameError::NotIPv4);
	}
	if ip[9] != IP_PROTO_UDP {
		return Err(FrameError::NotUdp);
	}
	let ip_total = u16::from_be_bytes([ip[2], ip[3]]) as usize;
	if ip_total != frame.len() - ETH_HEADER {
		return Err(FrameError::BadLength);
	}

	let udp = &ip[IPV4_HEADER..];
	let udp_len = u16::from_be_bytes([udp[4], udp[5]]) as usize;
	if udp_len != frame.len() - ETH_HEADER - IPV4_HEADER {
		return Err(FrameError::BadLength);
	}

	let mut dst_mac = [0u8; 6];
	let mut src_mac = [0u8; 6];
	dst_mac.copy_from_slice(&frame[0..6]);
	src_mac.copy_from_slice(&frame[6..12]);

	let mut src_ip = [0u8; 4];
	let mut dst_ip = [0u8; 4];
	src_ip.copy_from_slice(&ip[12..16]);
	dst_ip.copy_from_slice(&ip[16..20]);

	Ok(ParsedFrame {
		dst_mac,
		src_mac,
		src_ip,
		dst_ip,
		src_port: u16::from_be_bytes([udp[0], udp[1]]),
		dst_port: u16::from_be_bytes([udp[2], udp[3]]),
		payload: frame[ETH_HEADER + IPV4_HEADER + UDP_HEADER..].to_vec(),
	})
}

/// Send a datagram to a loopback UDP echo and return what came back.
pub fn udp_round_trip(payload: &[u8]) -> std::io::Result<Vec<u8>> {
	let server = UdpSocket::bind("127.0.0.1:0")?;
	let addr = server.local_addr()?;
	let payload = payload.to_vec();

	let handle = thread::spawn(move || {
		let mut buf = [0u8; 2048];
		let (n, from) = server.recv_from(&mut buf).expect("server recv failed");
		server.send_to(&buf[..n], from).expect("server echo failed");
	});

	let client = UdpSocket::bind("127.0.0.1:0")?;
	client.set_read_timeout(Some(Duration::from_secs(2)))?;
	client.send_to(&payload, addr)?;

	let mut buf = [0u8; 2048];
	let (n, _) = client.recv_from(&mut buf)?;
	handle.join().expect("echo thread panicked");
	Ok(buf[..n].to_vec())
}

/// Connect to a loopback TCP echo, send `payload`, and return the reply.
pub fn tcp_round_trip(payload: &[u8]) -> std::io::Result<Vec<u8>> {
	let listener = TcpListener::bind("127.0.0.1:0")?;
	let addr = listener.local_addr()?;

	let handle = thread::spawn(move || {
		let (mut stream, _) = listener.accept().expect("accept failed");
		let mut buf = [0u8; 2048];
		let n = stream.read(&mut buf).expect("server read failed");
		stream.write_all(&buf[..n]).expect("server write failed");
	});

	let mut client = TcpStream::connect(addr)?;
	client.set_read_timeout(Some(Duration::from_secs(2)))?;
	client.write_all(payload)?;

	let mut buf = [0u8; 2048];
	let n = client.read(&mut buf)?;
	handle.join().expect("echo thread panicked");
	Ok(buf[..n].to_vec())
}
