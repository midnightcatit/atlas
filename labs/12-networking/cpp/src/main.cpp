// Lab 12: TCP and UDP echo over loopback, plus a frame builder and parser for the
// encapsulation the module draws.
//
// The echoes show the API and the round trip: a UDP datagram goes out and comes
// back with no setup, and a TCP connection pays a handshake first. The frame code
// lays an Ethernet, IPv4, and UDP header over a payload and reads the fields back,
// so the offsets and the length arithmetic are checked against the protocol and not
// against a comment.
//
// The sockets are the raw POSIX API, which is the same call surface the Rust
// std::net wrapper hides. Each descriptor is closed by hand here, which is the
// cost of not having RAII in the C socket API.

#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

#include <array>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <optional>
#include <string>
#include <thread>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": "       \
			          << #cond << "\n";                                      \
			++failures;                                                      \
		}                                                                    \
	} while (0)

// Header sizes in bytes, straight from the protocol definitions.
constexpr std::size_t ETH_HEADER = 14;
constexpr std::size_t IPV4_HEADER = 20;
constexpr std::size_t UDP_HEADER = 8;

constexpr std::uint16_t ETHERTYPE_IPV4 = 0x0800;
constexpr std::uint8_t IP_PROTO_UDP = 17;

// A parsed frame, with the fields this lab cares about.
struct ParsedFrame {
	std::array<std::uint8_t, 6> dst_mac{};
	std::array<std::uint8_t, 6> src_mac{};
	std::array<std::uint8_t, 4> src_ip{};
	std::array<std::uint8_t, 4> dst_ip{};
	std::uint16_t src_port = 0;
	std::uint16_t dst_port = 0;
	std::vector<std::uint8_t> payload;
};

// Why a frame could not be parsed.
enum class FrameError { TooShort, NotIPv4, NotUdp, BadLength };

const char* name(FrameError e) {
	switch (e) {
		case FrameError::TooShort:
			return "TooShort";
		case FrameError::NotIPv4:
			return "NotIPv4";
		case FrameError::NotUdp:
			return "NotUdp";
		case FrameError::BadLength:
			return "BadLength";
	}
	return "?";
}

static void put_u16_be(std::vector<std::uint8_t>& v, std::uint16_t x) {
	v.push_back(static_cast<std::uint8_t>(x >> 8));
	v.push_back(static_cast<std::uint8_t>(x & 0xff));
}

// Wrap a payload in an Ethernet, IPv4, and UDP header. The checksums are left at
// zero: this is the header layout, not a checksum lab.
std::vector<std::uint8_t> build_udp_frame(const std::array<std::uint8_t, 6>& dst_mac,
                                          const std::array<std::uint8_t, 6>& src_mac,
                                          const std::array<std::uint8_t, 4>& src_ip,
                                          const std::array<std::uint8_t, 4>& dst_ip,
                                          std::uint16_t src_port, std::uint16_t dst_port,
                                          const std::vector<std::uint8_t>& payload) {
	std::vector<std::uint8_t> f;
	f.reserve(ETH_HEADER + IPV4_HEADER + UDP_HEADER + payload.size());

	// Ethernet.
	f.insert(f.end(), dst_mac.begin(), dst_mac.end());
	f.insert(f.end(), src_mac.begin(), src_mac.end());
	put_u16_be(f, ETHERTYPE_IPV4);

	// IPv4.
	const auto ip_total =
	    static_cast<std::uint16_t>(IPV4_HEADER + UDP_HEADER + payload.size());
	f.push_back(0x45); // version 4, header length 5 words
	f.push_back(0);    // DSCP and ECN
	put_u16_be(f, ip_total);
	put_u16_be(f, 0); // identification
	put_u16_be(f, 0); // flags and fragment offset
	f.push_back(64);  // TTL
	f.push_back(IP_PROTO_UDP);
	put_u16_be(f, 0); // header checksum (left zero)
	f.insert(f.end(), src_ip.begin(), src_ip.end());
	f.insert(f.end(), dst_ip.begin(), dst_ip.end());

	// UDP.
	const auto udp_len = static_cast<std::uint16_t>(UDP_HEADER + payload.size());
	put_u16_be(f, src_port);
	put_u16_be(f, dst_port);
	put_u16_be(f, udp_len);
	put_u16_be(f, 0); // checksum (left zero)

	f.insert(f.end(), payload.begin(), payload.end());
	return f;
}

static std::uint16_t read_u16_be(const std::vector<std::uint8_t>& v, std::size_t at) {
	return static_cast<std::uint16_t>((v[at] << 8) | v[at + 1]);
}

// Read a UDP-over-IPv4-over-Ethernet frame back out, checking every length field.
std::optional<ParsedFrame> parse_udp_frame(const std::vector<std::uint8_t>& frame,
                                           FrameError* err) {
	if (frame.size() < ETH_HEADER + IPV4_HEADER + UDP_HEADER) {
		*err = FrameError::TooShort;
		return std::nullopt;
	}
	if (read_u16_be(frame, 12) != ETHERTYPE_IPV4) {
		*err = FrameError::NotIPv4;
		return std::nullopt;
	}

	const std::size_t ip = ETH_HEADER;
	if ((frame[ip] >> 4) != 4 || (frame[ip] & 0x0f) != 5) {
		*err = FrameError::NotIPv4;
		return std::nullopt;
	}
	if (frame[ip + 9] != IP_PROTO_UDP) {
		*err = FrameError::NotUdp;
		return std::nullopt;
	}
	if (read_u16_be(frame, ip + 2) != frame.size() - ETH_HEADER) {
		*err = FrameError::BadLength;
		return std::nullopt;
	}

	const std::size_t udp = ip + IPV4_HEADER;
	if (read_u16_be(frame, udp + 4) != frame.size() - ETH_HEADER - IPV4_HEADER) {
		*err = FrameError::BadLength;
		return std::nullopt;
	}

	ParsedFrame out;
	std::copy(frame.begin() + 0, frame.begin() + 6, out.dst_mac.begin());
	std::copy(frame.begin() + 6, frame.begin() + 12, out.src_mac.begin());
	std::copy(frame.begin() + ip + 12, frame.begin() + ip + 16, out.src_ip.begin());
	std::copy(frame.begin() + ip + 16, frame.begin() + ip + 20, out.dst_ip.begin());
	out.src_port = read_u16_be(frame, udp);
	out.dst_port = read_u16_be(frame, udp + 2);
	out.payload.assign(frame.begin() + ETH_HEADER + IPV4_HEADER + UDP_HEADER, frame.end());
	return out;
}

// Bind a socket to an ephemeral port on loopback and report the port the kernel
// chose, so the client can reach it without a fixed number.
static bool bind_loopback(int fd, std::uint16_t* port) {
	sockaddr_in addr{};
	addr.sin_family = AF_INET;
	addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
	addr.sin_port = 0;
	if (::bind(fd, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) != 0) {
		return false;
	}
	socklen_t len = sizeof(addr);
	if (::getsockname(fd, reinterpret_cast<sockaddr*>(&addr), &len) != 0) {
		return false;
	}
	*port = ntohs(addr.sin_port);
	return true;
}

static void set_recv_timeout(int fd) {
	timeval tv{};
	tv.tv_sec = 2;
	tv.tv_usec = 0;
	::setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
}

// Send a datagram to a loopback UDP echo and return what came back.
std::vector<std::uint8_t> udp_round_trip(const std::vector<std::uint8_t>& payload) {
	int server = ::socket(AF_INET, SOCK_DGRAM, 0);
	std::uint16_t port = 0;
	if (server < 0 || !bind_loopback(server, &port)) {
		if (server >= 0) {
			::close(server);
		}
		return {};
	}

	std::thread echo([server] {
		std::array<std::uint8_t, 2048> buf{};
		sockaddr_in from{};
		socklen_t from_len = sizeof(from);
		const auto n = ::recvfrom(server, buf.data(), buf.size(), 0,
		                          reinterpret_cast<sockaddr*>(&from), &from_len);
		if (n > 0) {
			::sendto(server, buf.data(), static_cast<std::size_t>(n), 0,
			         reinterpret_cast<sockaddr*>(&from), from_len);
		}
		::close(server);
	});

	int client = ::socket(AF_INET, SOCK_DGRAM, 0);
	set_recv_timeout(client);
	sockaddr_in dest{};
	dest.sin_family = AF_INET;
	dest.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
	dest.sin_port = htons(port);
	::sendto(client, payload.data(), payload.size(), 0,
	         reinterpret_cast<sockaddr*>(&dest), sizeof(dest));

	std::array<std::uint8_t, 2048> buf{};
	const auto n = ::recvfrom(client, buf.data(), buf.size(), 0, nullptr, nullptr);
	echo.join();
	::close(client);
	if (n <= 0) {
		return {};
	}
	return std::vector<std::uint8_t>(buf.begin(), buf.begin() + n);
}

// Connect to a loopback TCP echo, send the payload, and return the reply.
std::vector<std::uint8_t> tcp_round_trip(const std::vector<std::uint8_t>& payload) {
	int listener = ::socket(AF_INET, SOCK_STREAM, 0);
	std::uint16_t port = 0;
	if (listener < 0 || !bind_loopback(listener, &port) || ::listen(listener, 1) != 0) {
		if (listener >= 0) {
			::close(listener);
		}
		return {};
	}

	std::thread echo([listener] {
		const int conn = ::accept(listener, nullptr, nullptr);
		if (conn >= 0) {
			std::array<std::uint8_t, 2048> buf{};
			const auto n = ::recv(conn, buf.data(), buf.size(), 0);
			if (n > 0) {
				::send(conn, buf.data(), static_cast<std::size_t>(n), 0);
			}
			::close(conn);
		}
		::close(listener);
	});

	int client = ::socket(AF_INET, SOCK_STREAM, 0);
	set_recv_timeout(client);
	sockaddr_in dest{};
	dest.sin_family = AF_INET;
	dest.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
	dest.sin_port = htons(port);
	if (::connect(client, reinterpret_cast<sockaddr*>(&dest), sizeof(dest)) != 0) {
		echo.join();
		::close(client);
		return {};
	}
	::send(client, payload.data(), payload.size(), 0);

	std::array<std::uint8_t, 2048> buf{};
	const auto n = ::recv(client, buf.data(), buf.size(), 0);
	echo.join();
	::close(client);
	if (n <= 0) {
		return {};
	}
	return std::vector<std::uint8_t>(buf.begin(), buf.begin() + n);
}

static std::vector<std::uint8_t> bytes(const std::string& s) {
	return std::vector<std::uint8_t>(s.begin(), s.end());
}

int main() {
	std::cout << "lab 12: UDP and TCP echo over loopback, and the frame layout\n";

	// udp echo returns the same bytes.
	{
		auto payload = bytes("hello over udp");
		auto got = udp_round_trip(payload);
		CHECK(got == payload);
		std::cout << "  udp echo -> " << got.size() << " bytes back\n";
	}

	// tcp echo returns the same bytes.
	{
		auto payload = bytes("hello over tcp");
		auto got = tcp_round_trip(payload);
		CHECK(got == payload);
		std::cout << "  tcp echo -> " << got.size() << " bytes back\n";
	}

	// a frame is headers plus payload.
	{
		auto frame = build_udp_frame({0xde, 0xad, 0xbe, 0xef, 0x00, 0x01},
		                             {0xde, 0xad, 0xbe, 0xef, 0x00, 0x02}, {10, 0, 0, 1},
		                             {10, 0, 0, 2}, 40000, 40001, bytes("quote"));
		CHECK(frame.size() == ETH_HEADER + IPV4_HEADER + UDP_HEADER + 5);
		std::cout << "  frame -> " << frame.size() << " bytes\n";
	}

	// the round trip parses back to the same fields.
	{
		auto frame = build_udp_frame({1, 2, 3, 4, 5, 6}, {7, 8, 9, 10, 11, 12},
		                             {192, 168, 0, 1}, {192, 168, 0, 2}, 1234, 5678,
		                             bytes("px"));
		FrameError err = FrameError::TooShort;
		auto parsed = parse_udp_frame(frame, &err);
		CHECK(parsed.has_value());
		if (parsed) {
			CHECK((parsed->dst_mac == std::array<std::uint8_t, 6>{1, 2, 3, 4, 5, 6}));
			CHECK((parsed->src_mac == std::array<std::uint8_t, 6>{7, 8, 9, 10, 11, 12}));
			CHECK((parsed->src_ip == std::array<std::uint8_t, 4>{192, 168, 0, 1}));
			CHECK((parsed->dst_ip == std::array<std::uint8_t, 4>{192, 168, 0, 2}));
			CHECK(parsed->src_port == 1234);
			CHECK(parsed->dst_port == 5678);
			CHECK(parsed->payload == bytes("px"));
		}
		std::cout << "  parse -> fields match\n";
	}

	// the IP total length covers header and UDP.
	{
		auto frame = build_udp_frame({0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0}, {0, 0, 0, 0},
		                             {0, 0, 0, 0}, 1, 2, std::vector<std::uint8_t>(8, 0));
		CHECK(read_u16_be(frame, 16) == IPV4_HEADER + UDP_HEADER + 8);
		std::cout << "  ip total length -> " << read_u16_be(frame, 16) << "\n";
	}

	// a truncated or mistyped frame is rejected.
	{
		auto frame = build_udp_frame({0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0}, {0, 0, 0, 0},
		                             {0, 0, 0, 0}, 1, 2, bytes("data"));
		FrameError err = FrameError::BadLength;

		auto short_frame = std::vector<std::uint8_t>(frame.begin(), frame.begin() + 20);
		CHECK(!parse_udp_frame(short_frame, &err).has_value());
		CHECK(err == FrameError::TooShort);

		auto wrong_type = frame;
		wrong_type[12] = 0x08;
		wrong_type[13] = 0x06; // ARP
		CHECK(!parse_udp_frame(wrong_type, &err).has_value());
		CHECK(err == FrameError::NotIPv4);

		auto wrong_proto = frame;
		wrong_proto[ETH_HEADER + 9] = 6; // TCP
		CHECK(!parse_udp_frame(wrong_proto, &err).has_value());
		CHECK(err == FrameError::NotUdp);

		auto bad_len = frame;
		bad_len[16] = 0xff;
		bad_len[17] = 0xff;
		CHECK(!parse_udp_frame(bad_len, &err).has_value());
		CHECK(err == FrameError::BadLength);
		std::cout << "  bad frames -> all rejected\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
