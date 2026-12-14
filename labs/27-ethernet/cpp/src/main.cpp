// Lab 27: build and check an Ethernet frame on the wire, in C++.
//
// A frame is not just the twelve bytes of addresses and a type. On the wire it is
// preceded by a preamble the receiver locks onto and closed by a CRC that catches
// corruption. This lab lays that out field by field, pads a short payload to the
// minimum frame size, and checks a received frame the way a port does: preamble
// first, length next, then the checksum.

#include <cassert>
#include <cstddef>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <string>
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

static constexpr std::uint8_t PREAMBLE = 0xAA;
static constexpr std::uint8_t SFD = 0xAB;
static constexpr int MIN_FRAME = 64;
static constexpr int MIN_PAYLOAD = 46;
static constexpr int MAX_PAYLOAD = 1500;
static constexpr std::uint32_t FCS_RESIDUE = 0x2144DF1Cu;

class FrameError : public std::runtime_error {
public:
	explicit FrameError(const std::string& what) : std::runtime_error(what) {}
};

// The preamble or the start delimiter is wrong.
class BadPreamble : public FrameError {
public:
	BadPreamble() : FrameError("bad preamble") {}
};

// The frame is below the minimum size.
class TooShort : public FrameError {
public:
	TooShort() : FrameError("too short") {}
};

// The checksum does not match the frame.
class BadChecksum : public FrameError {
public:
	BadChecksum() : FrameError("bad checksum") {}
};

struct Frame {
	std::vector<std::uint8_t> dst;
	std::vector<std::uint8_t> src;
	int ethertype = 0;
	std::vector<std::uint8_t> payload;
};

static bool operator==(const Frame& a, const Frame& b) {
	return a.dst == b.dst && a.src == b.src && a.ethertype == b.ethertype &&
	       a.payload == b.payload;
}

// The reflected CRC-32 Ethernet uses, polynomial 0xEDB88320, with the usual
// inversions.
static std::uint32_t crc32(const std::vector<std::uint8_t>& data) {
	std::uint32_t crc = 0xFFFFFFFFu;
	for (std::uint8_t byte : data) {
		crc ^= byte;
		for (int i = 0; i < 8; ++i) {
			crc = (crc >> 1) ^ ((crc & 1u) ? 0xEDB88320u : 0u);
		}
	}
	return crc ^ 0xFFFFFFFFu;
}

static std::vector<std::uint8_t> bytes(const std::string& s) {
	return std::vector<std::uint8_t>(s.begin(), s.end());
}

// Build a frame: preamble, delimiter, addresses, type, padded payload, checksum.
static std::vector<std::uint8_t> build_frame(const std::vector<std::uint8_t>& dst,
                                             const std::vector<std::uint8_t>& src, int ethertype,
                                             const std::vector<std::uint8_t>& payload) {
	assert(static_cast<int>(payload.size()) <= MAX_PAYLOAD && "payload too large");
	std::vector<std::uint8_t> body;
	body.insert(body.end(), dst.begin(), dst.end());
	body.insert(body.end(), src.begin(), src.end());
	body.push_back(static_cast<std::uint8_t>((ethertype >> 8) & 0xFF));
	body.push_back(static_cast<std::uint8_t>(ethertype & 0xFF));
	body.insert(body.end(), payload.begin(), payload.end());
	if (static_cast<int>(body.size()) < MIN_FRAME - 4) {
		body.resize(MIN_FRAME - 4, 0);
	}
	const std::uint32_t fcs = crc32(body);
	std::vector<std::uint8_t> frame;
	frame.insert(frame.end(), 7, PREAMBLE);
	frame.push_back(SFD);
	frame.insert(frame.end(), body.begin(), body.end());
	frame.push_back(static_cast<std::uint8_t>(fcs & 0xFF));
	frame.push_back(static_cast<std::uint8_t>((fcs >> 8) & 0xFF));
	frame.push_back(static_cast<std::uint8_t>((fcs >> 16) & 0xFF));
	frame.push_back(static_cast<std::uint8_t>((fcs >> 24) & 0xFF));
	return frame;
}

// Check and read a received frame the way a port does.
static Frame check_frame(const std::vector<std::uint8_t>& frame) {
	if (static_cast<int>(frame.size()) < 8 + MIN_FRAME) {
		throw TooShort();
	}
	bool preamble_ok = true;
	for (int i = 0; i < 7; ++i) {
		preamble_ok = preamble_ok && frame[static_cast<std::size_t>(i)] == PREAMBLE;
	}
	if (!preamble_ok || frame[7] != SFD) {
		throw BadPreamble();
	}
	const std::vector<std::uint8_t> body(frame.begin() + 8, frame.end() - 4);
	const std::size_t n = frame.size();
	const std::uint32_t received = static_cast<std::uint32_t>(frame[n - 4]) |
	                               (static_cast<std::uint32_t>(frame[n - 3]) << 8) |
	                               (static_cast<std::uint32_t>(frame[n - 2]) << 16) |
	                               (static_cast<std::uint32_t>(frame[n - 1]) << 24);
	if (crc32(body) != received) {
		throw BadChecksum();
	}
	Frame out;
	out.dst.assign(body.begin(), body.begin() + 6);
	out.src.assign(body.begin() + 6, body.begin() + 12);
	out.ethertype = (body[12] << 8) | body[13];
	out.payload.assign(body.begin() + 14, body.end());
	return out;
}

// Whether the same CRC over the frame proper, checksum included, is the fixed
// residue. The preamble and delimiter are excluded, since the checksum covers only
// the frame.
static bool verify_residue(const std::vector<std::uint8_t>& frame) {
	if (static_cast<int>(frame.size()) < 8 + MIN_FRAME) {
		return false;
	}
	const std::vector<std::uint8_t> proper(frame.begin() + 8, frame.end());
	return crc32(proper) == FCS_RESIDUE;
}

static void print_hex(const std::vector<std::uint8_t>& v, char sep) {
	std::cout << std::hex << std::setfill('0');
	for (std::size_t i = 0; i < v.size(); ++i) {
		if (i != 0 && sep != '\0') {
			std::cout << sep;
		}
		std::cout << std::setw(2) << static_cast<int>(v[i]);
	}
	std::cout << std::dec << std::setfill(' ');
}

int main() {
	std::cout << "lab 27: the Ethernet frame on the wire\n";

	const std::vector<std::uint8_t> dst{0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x01};
	const std::vector<std::uint8_t> src{0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x02};
	const std::vector<std::uint8_t> frame = build_frame(dst, src, 0x0800, bytes("quote"));

	// the fields sit at the standard offsets.
	CHECK(std::vector<std::uint8_t>(frame.begin(), frame.begin() + 7) ==
	      std::vector<std::uint8_t>(7, PREAMBLE));
	CHECK(frame[7] == SFD);
	CHECK(std::vector<std::uint8_t>(frame.begin() + 8, frame.begin() + 14) == dst);
	CHECK(std::vector<std::uint8_t>(frame.begin() + 14, frame.begin() + 20) == src);
	CHECK(((frame[20] << 8) | frame[21]) == 0x0800);
	CHECK(std::vector<std::uint8_t>(frame.begin() + 22, frame.begin() + 27) == bytes("quote"));

	std::cout << "frame on the wire\n"
	          << "  total " << frame.size() << " bytes  (7 preamble + 1 sfd + " << MIN_FRAME
	          << " frame)\n"
	          << "  preamble 0x" << std::hex << static_cast<int>(frame[0]) << ", sfd 0x"
	          << static_cast<int>(frame[7]) << std::dec << "\n"
	          << "  dst "; print_hex(std::vector<std::uint8_t>(frame.begin() + 8, frame.begin() + 14), ':');
	std::cout << "\n  src "; print_hex(std::vector<std::uint8_t>(frame.begin() + 14, frame.begin() + 20), ':');
	std::cout << "\n  type "; print_hex(std::vector<std::uint8_t>(frame.begin() + 20, frame.begin() + 22), ':');
	std::cout << "\n  checksum "; print_hex(std::vector<std::uint8_t>(frame.end() - 4, frame.end()), ':');
	std::cout << "\n";

	const Frame parsed = check_frame(frame);
	bool residue = verify_residue(frame);
	CHECK(residue);
	std::cout << "  parsed payload \"quote\"\n"
	          << "  checksum residue check: " << (residue ? "true" : "false") << "\n";

	// a single flipped bit fails the checksum.
	{
		std::vector<std::uint8_t> damaged = frame;
		damaged[30] ^= 0x01;
		bool rejected = false;
		try {
			check_frame(damaged);
		} catch (const BadChecksum&) {
			rejected = true;
		}
		CHECK(rejected);
		CHECK(!verify_residue(damaged));
		std::cout << "  corrupted frame rejected: BadChecksum\n";
	}

	// a short payload is padded to the minimum frame.
	{
		const auto short_frame = build_frame(std::vector<std::uint8_t>(6, 0),
		                                     std::vector<std::uint8_t>(6, 0), 0x0800, bytes("x"));
		CHECK(static_cast<int>(short_frame.size()) == 8 + MIN_FRAME);
		std::cout << "\n  short payload -> padded to " << short_frame.size() << " bytes\n";
	}

	// a bad preamble or a too-short frame is rejected.
	{
		std::vector<std::uint8_t> frame2 = build_frame(std::vector<std::uint8_t>(6, 0),
		                                               std::vector<std::uint8_t>(6, 0), 0x0800,
		                                               bytes("data"));
		frame2[2] = 0x00;
		bool bad_preamble = false;
		try {
			check_frame(frame2);
		} catch (const BadPreamble&) {
			bad_preamble = true;
		}
		CHECK(bad_preamble);
		const auto good = build_frame(std::vector<std::uint8_t>(6, 0),
		                              std::vector<std::uint8_t>(6, 0), 0x0800, bytes("data"));
		bool too_short = false;
		try {
			check_frame(std::vector<std::uint8_t>(good.begin(), good.begin() + 40));
		} catch (const TooShort&) {
			too_short = true;
		}
		CHECK(too_short);
		std::cout << "  bad preamble and short frame rejected\n";
	}

	// a frame reads back as the same fields.
	{
		const std::vector<std::uint8_t> d{1, 2, 3, 4, 5, 6};
		const std::vector<std::uint8_t> s{10, 11, 12, 13, 14, 15};
		const auto f = build_frame(d, s, 0x86DD, bytes("hello"));
		std::vector<std::uint8_t> expected_payload = bytes("hello");
		expected_payload.resize(MIN_FRAME - 4 - 14, 0);
		const Frame expected{d, s, 0x86DD, expected_payload};
		CHECK(check_frame(f) == expected);
	}

	// the CRC matches a known vector.
	CHECK(crc32(bytes("123456789")) == 0xCBF43926u);
	CHECK(MAX_PAYLOAD == 1500);
	CHECK(MIN_PAYLOAD == 46);

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
