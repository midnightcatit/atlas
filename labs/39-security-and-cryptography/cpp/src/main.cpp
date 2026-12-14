// Lab 39: a substitution-permutation round, a Merkle-Damgard hash, and a
// length-extension attack.
//
// This is a toy, built to be small enough to read, not to be secure. The block cipher
// is a 16-byte state put through a nibble substitution, a row shift, a column mix, and
// a round-key XOR, which is the shape of one AES round. The hash processes 8-byte
// blocks and passes a 4-byte chaining value from one block to the next, which is the
// Merkle-Damgard shape of SHA-256. That shape is what makes the length-extension attack
// in the last function possible, and HMAC is what closes it.
//
// Byte sequences are held in std::string, one byte per char, so messages and digests
// are the raw bytes the toy works on.

#include <cstddef>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                    \
	do {                                                               \
		if (!(cond)) {                                                 \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": " \
			          << #cond << "\n";                                \
			++failures;                                                \
		}                                                              \
	} while (0)

// A permutation of the 16 nibble values, applied to the high and low nibble of each
// byte. Illustrative, not the AES s-box.
static const int SBOX[16] = {0xC, 5, 6, 0xB, 9, 0, 0xA, 0xD, 3, 0xE, 0xF, 8, 4, 7, 1, 2};

constexpr std::size_t BLOCK = 8;
static const std::vector<int> IV = {0x01, 0x23, 0x45, 0x67};

// Substitute the high and low nibble of a byte.
static int sbox_byte(int x) { return (SBOX[(x >> 4) & 0xF] << 4) | SBOX[x & 0xF]; }

static std::vector<int> sub_bytes(const std::vector<int>& state) {
	std::vector<int> out(16);
	for (int i = 0; i < 16; ++i) out[i] = sbox_byte(state[i]);
	return out;
}

// The state is a 4 by 4 grid, row-major. Rotate row r left by r positions.
static std::vector<int> shift_rows(const std::vector<int>& state) {
	std::vector<int> out(16);
	for (int r = 0; r < 4; ++r) {
		for (int c = 0; c < 4; ++c) out[r * 4 + c] = state[r * 4 + (c + r) % 4];
	}
	return out;
}

// Mix each column so a byte depends on the others in its column.
static std::vector<int> mix_columns(const std::vector<int>& state) {
	std::vector<int> out(16);
	for (int c = 0; c < 4; ++c) {
		const int b0 = state[0 * 4 + c], b1 = state[1 * 4 + c];
		const int b2 = state[2 * 4 + c], b3 = state[3 * 4 + c];
		const int a = b0 ^ b1;
		const int b = b2 ^ b3;
		out[0 * 4 + c] = b0 ^ b;
		out[1 * 4 + c] = b1 ^ b;
		out[2 * 4 + c] = b2 ^ a;
		out[3 * 4 + c] = b3 ^ a;
	}
	return out;
}

// A simple key schedule: rotate the key left by r bytes for round r.
static std::vector<int> round_key(const std::vector<int>& key, int r) {
	r %= 16;
	std::vector<int> out(16);
	for (int i = 0; i < 16; ++i) out[i] = key[(r + i) % 16];
	return out;
}

static std::vector<int> encrypt_block(const std::vector<int>& block, const std::vector<int>& key,
                                      int rounds = 4) {
	std::vector<int> state = block;
	for (int r = 0; r < rounds; ++r) {
		state = sub_bytes(state);
		state = shift_rows(state);
		state = mix_columns(state);
		const std::vector<int> rk = round_key(key, r);
		for (int i = 0; i < 16; ++i) state[i] ^= rk[i];
	}
	return state;
}

// The number of differing bits between two byte lists.
static int bit_diff(const std::vector<int>& a, const std::vector<int>& b) {
	int diff = 0;
	for (std::size_t i = 0; i < a.size(); ++i) {
		int x = a[i] ^ b[i];
		while (x) {
			diff += x & 1;
			x >>= 1;
		}
	}
	return diff;
}

// One Merkle-Damgard compression step: fold a block into the chaining value.
static std::vector<int> compress(const std::vector<int>& state, const std::string& block) {
	std::vector<int> s = state;
	for (std::size_t i = 0; i < block.size(); ++i) {
		const int idx = static_cast<int>(i % 4);
		s[idx] = sbox_byte((s[idx] + static_cast<unsigned char>(block[i]) + static_cast<int>(i)) & 0xFF);
	}
	const int t = s[0];
	s[0] = s[1] ^ s[2];
	s[1] = (s[2] + s[3]) & 0xFF;
	s[2] = s[3] ^ t;
	s[3] = (t + s[0]) & 0xFF;
	return s;
}

// Merkle-Damgard padding: a one bit, zeros, then the length in bits.
static std::string pad(const std::string& msg) {
	std::string out = msg;
	const std::uint64_t bit_len = static_cast<std::uint64_t>(msg.size()) * 8;
	out.push_back(static_cast<char>(0x80));
	while (out.size() % BLOCK != 0) out.push_back(static_cast<char>(0x00));
	for (int i = 7; i >= 0; --i) {
		out.push_back(static_cast<char>((bit_len >> (i * 8)) & 0xFF));
	}
	return out;
}

static std::string digest(const std::string& msg) {
	std::vector<int> state = IV;
	const std::string padded = pad(msg);
	for (std::size_t i = 0; i < padded.size(); i += BLOCK) {
		state = compress(state, padded.substr(i, BLOCK));
	}
	std::string out;
	for (int v : state) out.push_back(static_cast<char>(v));
	return out;
}

// The number of bytes the padded form of an n-byte message occupies.
static std::size_t padded_len(std::size_t n) {
	std::size_t length = n + 1;
	while (length % BLOCK != 0) ++length;
	return length + 8;
}

// The padding bytes a message of length n gets, without the message.
static std::string padding_tail(std::size_t n) {
	const std::string p = pad(std::string(n, '\0'));
	return p.substr(n);
}

// Forge a digest for the longer message without knowing the original message.
//
// The attacker knows only the digest and the total length of the secret-prefixed
// message. They resume from the digest as the chaining value, hashing a padding for
// the extended length and then the extra bytes.
static std::pair<std::string, std::string> extend(const std::string& digest_value,
                                                  std::size_t original_len,
                                                  const std::string& extra) {
	const std::size_t glen = padded_len(original_len);
	const std::uint64_t total = static_cast<std::uint64_t>(glen) + extra.size();
	std::string tail = extra;
	tail.push_back(static_cast<char>(0x80));
	while (tail.size() % BLOCK != 0) tail.push_back(static_cast<char>(0x00));
	for (int i = 7; i >= 0; --i) {
		tail.push_back(static_cast<char>(((total * 8) >> (i * 8)) & 0xFF));
	}
	std::vector<int> state;
	for (char c : digest_value) state.push_back(static_cast<unsigned char>(c));
	for (std::size_t i = 0; i < tail.size(); i += BLOCK) {
		state = compress(state, tail.substr(i, BLOCK));
	}
	std::string forged;
	for (int v : state) forged.push_back(static_cast<char>(v));
	return {forged, tail};
}

// A toy HMAC in the shape of RFC 2104: hash the key in twice. The inner hash is
// secret, so an attacker cannot resume the chaining state the way the plain hash
// allows.
static std::string hmac(const std::string& key, const std::string& msg) {
	std::string kpad(16, '\0');
	for (std::size_t i = 0; i < key.size() && i < 16; ++i) kpad[i] = key[i];
	std::string ipad;
	std::string opad;
	for (char c : kpad) {
		ipad.push_back(static_cast<char>(static_cast<unsigned char>(c) ^ 0x36));
		opad.push_back(static_cast<char>(static_cast<unsigned char>(c) ^ 0x5C));
	}
	return digest(opad + digest(ipad + msg));
}

static bool verify_hmac(const std::string& key, const std::string& msg, const std::string& tag) {
	return hmac(key, msg) == tag;
}

static std::string hex_of(const std::string& bytes) {
	std::ostringstream out;
	out << std::hex << std::setfill('0');
	for (char c : bytes) out << std::setw(2) << static_cast<int>(static_cast<unsigned char>(c));
	return out.str();
}

static std::string list_of(const std::vector<int>& values) {
	std::ostringstream out;
	out << "[";
	for (std::size_t i = 0; i < values.size(); ++i) {
		if (i) out << ", ";
		out << values[i];
	}
	out << "]";
	return out.str();
}

int main() {
	std::cout << "lab 39: one cipher round, a hash, and the framing attack\n";

	const std::vector<int> key = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15};
	const std::vector<int> zero(16, 0);

	// One round of the cipher on a zero block is a known value.
	{
		const std::vector<int> expected = {204, 205, 206, 207, 200, 201, 202,
		                                   203, 196, 197, 198, 199, 192, 193,
		                                   194, 195};
		CHECK(encrypt_block(zero, key, 1) == expected);
		std::cout << "one round of the cipher on a zero block:\n  "
		          << list_of(encrypt_block(zero, key, 1)) << "\n";
	}

	// A single flipped input bit spreads across the output after several rounds.
	{
		std::vector<int> flipped(16, 0);
		flipped[0] = 1;
		const int diff = bit_diff(encrypt_block(zero, key, 6), encrypt_block(flipped, key, 6));
		CHECK(diff >= 28);
		std::cout << "\na single flipped input bit, after six rounds:\n   " << diff
		          << " of 128 output bits differ\n";
	}

	// The hash of known inputs.
	{
		CHECK(hex_of(digest("abc")) == "8c4e5c0b");
		CHECK(hex_of(digest("")) == "fe4e5959");
		std::cout << "\nhash of \"abc\": " << hex_of(digest("abc")) << "\n";
		std::cout << "hash of empty: " << hex_of(digest("")) << "\n";
	}

	// Length extension forges the naive MAC.
	{
		const std::string secret = "k3y";
		const std::string message = "amount=10";
		const std::string naive = digest(secret + message);
		std::cout << "\nthe naive MAC is hash(secret || message) = " << hex_of(naive) << "\n";

		auto [forged, tail] = extend(naive, secret.size() + message.size(), "&to=me");
		const std::string forged_message =
		    message + padding_tail(secret.size() + message.size()) + "&to=me";
		CHECK(digest(secret + forged_message) == forged);
		CHECK(forged != naive);
		std::cout << "the attacker forges hash(secret || message || padding || extra) = "
		          << hex_of(forged) << "\n";
		std::cout << "  the naive verifier accepts: "
		          << (digest(secret + forged_message) == forged ? "true" : "false") << "\n";
		(void)tail;

		// HMAC verifies the original and rejects the forgery.
		const std::string tag = hmac(secret, message);
		std::cout << "\nHMAC of the original message: " << hex_of(tag) << "\n";
		CHECK(verify_hmac(secret, message, tag));
		CHECK(!verify_hmac(secret, forged_message, forged));
		std::cout << "  HMAC verifies the original: true\n";
		std::cout << "  HMAC rejects the forgery:   true\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
