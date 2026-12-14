// Lab 36: the Git object model by hand, and a tiny reproducible build.
//
// A Git object is named by the hash of its contents with a small header in front.
// A blob is `blob <size>` and a null byte, then the bytes. A tree is a sorted list
// of mode, name, and the raw hash of each entry. A commit points at a tree and its
// parents. Each object is hashed the same way Git does, with SHA-1, which the
// standard library does not provide, so it is written out here. The reproducible
// build uses SHA-256, also written out, over length-framed, name-sorted file data.
//
// Everything is in memory, and the blobs are pinned to values real Git produces, so
// the exercise is checked against the tool it imitates.

#include <algorithm>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <map>
#include <sstream>
#include <string>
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

// Bit-rotate a 32-bit word left by n.
static std::uint32_t rotl(std::uint32_t x, int n) {
	return (x << n) | (x >> (32 - n));
}

// Bit-rotate a 32-bit word right by n.
static std::uint32_t rotr(std::uint32_t x, int n) {
	return (x >> n) | (x << (32 - n));
}

static std::string to_hex(const std::vector<std::uint32_t>& words) {
	std::ostringstream out;
	out << std::hex << std::setfill('0');
	for (std::uint32_t w : words) out << std::setw(8) << w;
	return out.str();
}

// SHA-1 over raw bytes, returned as a 40-character hex string.
static std::string sha1_hex(const std::string& data) {
	std::uint32_t h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476,
	             h4 = 0xC3D2E1F0;
	std::string msg = data;
	const std::uint64_t bit_len = static_cast<std::uint64_t>(data.size()) * 8;
	msg.push_back(static_cast<char>(0x80));
	while (msg.size() % 64 != 56) msg.push_back(static_cast<char>(0x00));
	for (int i = 7; i >= 0; --i) {
		msg.push_back(static_cast<char>((bit_len >> (i * 8)) & 0xff));
	}
	for (std::size_t off = 0; off < msg.size(); off += 64) {
		std::uint32_t w[80];
		for (int i = 0; i < 16; ++i) {
			const std::size_t p = off + static_cast<std::size_t>(i) * 4;
			w[i] = (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p])) << 24) |
			       (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 1])) << 16) |
			       (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 2])) << 8) |
			       static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 3]));
		}
		for (int i = 16; i < 80; ++i) {
			w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
		}
		std::uint32_t a = h0, b = h1, c = h2, d = h3, e = h4;
		for (int i = 0; i < 80; ++i) {
			std::uint32_t f, k;
			if (i < 20) {
				f = (b & c) | (~b & d);
				k = 0x5A827999u;
			} else if (i < 40) {
				f = b ^ c ^ d;
				k = 0x6ED9EBA1u;
			} else if (i < 60) {
				f = (b & c) | (b & d) | (c & d);
				k = 0x8F1BBCDCu;
			} else {
				f = b ^ c ^ d;
				k = 0xCA62C1D6u;
			}
			const std::uint32_t temp = rotl(a, 5) + f + e + k + w[i];
			e = d;
			d = c;
			c = rotl(b, 30);
			b = a;
			a = temp;
		}
		h0 += a;
		h1 += b;
		h2 += c;
		h3 += d;
		h4 += e;
	}
	return to_hex({h0, h1, h2, h3, h4});
}

// SHA-256 over raw bytes, returned as a 64-character hex string.
static std::string sha256_hex(const std::string& data) {
	static const std::uint32_t K[64] = {
	    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
	    0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
	    0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
	    0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
	    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
	    0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
	    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
	    0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
	    0xc67178f2};
	std::uint32_t h[8] = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
	                      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
	std::string msg = data;
	const std::uint64_t bit_len = static_cast<std::uint64_t>(data.size()) * 8;
	msg.push_back(static_cast<char>(0x80));
	while (msg.size() % 64 != 56) msg.push_back(static_cast<char>(0x00));
	for (int i = 7; i >= 0; --i) {
		msg.push_back(static_cast<char>((bit_len >> (i * 8)) & 0xff));
	}
	for (std::size_t off = 0; off < msg.size(); off += 64) {
		std::uint32_t w[64];
		for (int i = 0; i < 16; ++i) {
			const std::size_t p = off + static_cast<std::size_t>(i) * 4;
			w[i] = (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p])) << 24) |
			       (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 1])) << 16) |
			       (static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 2])) << 8) |
			       static_cast<std::uint32_t>(static_cast<std::uint8_t>(msg[p + 3]));
		}
		for (int i = 16; i < 64; ++i) {
			const std::uint32_t s0 =
			    rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3);
			const std::uint32_t s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10);
			w[i] = w[i - 16] + s0 + w[i - 7] + s1;
		}
		std::uint32_t a = h[0], b = h[1], c = h[2], d = h[3];
		std::uint32_t e = h[4], f = h[5], g = h[6], hh = h[7];
		for (int i = 0; i < 64; ++i) {
			const std::uint32_t S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
			const std::uint32_t ch = (e & f) ^ (~e & g);
			const std::uint32_t temp1 = hh + S1 + ch + K[i] + w[i];
			const std::uint32_t S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
			const std::uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
			const std::uint32_t temp2 = S0 + maj;
			hh = g;
			g = f;
			f = e;
			e = d + temp1;
			d = c;
			c = b;
			b = a;
			a = temp1 + temp2;
		}
		h[0] += a;
		h[1] += b;
		h[2] += c;
		h[3] += d;
		h[4] += e;
		h[5] += f;
		h[6] += g;
		h[7] += hh;
	}
	return to_hex({h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]});
}

static std::string from_hex(const std::string& hex) {
	std::string out;
	for (std::size_t i = 0; i + 1 < hex.size(); i += 2) {
		out.push_back(static_cast<char>(std::stoi(hex.substr(i, 2), nullptr, 16)));
	}
	return out;
}

// Hash content the way `git hash-object` does.
std::string hash_blob(const std::string& content) {
	std::string store = "blob " + std::to_string(content.size());
	store.push_back('\0');
	store += content;
	return sha1_hex(store);
}

// One tree entry: mode, name, and the hex SHA of the thing it names.
struct TreeEntry {
	std::string mode;
	std::string name;
	std::string sha;
};

// Hash a tree. Entries are sorted by name.
std::string hash_tree(std::vector<TreeEntry> entries) {
	std::sort(entries.begin(), entries.end(),
	          [](const TreeEntry& a, const TreeEntry& b) { return a.name < b.name; });
	std::string inner;
	for (const TreeEntry& e : entries) {
		inner += e.mode;
		inner += ' ';
		inner += e.name;
		inner.push_back('\0');
		inner += from_hex(e.sha);
	}
	std::string store = "tree " + std::to_string(inner.size());
	store.push_back('\0');
	store += inner;
	return sha1_hex(store);
}

// Hash a simplified commit. Real Git also carries the author and time.
std::string hash_commit(const std::string& tree, const std::vector<std::string>& parents,
                        const std::string& message) {
	std::string lines = "tree " + tree;
	for (const std::string& parent : parents) lines += "\nparent " + parent;
	const std::string body = lines + "\n\n" + message + "\n";
	std::string store = "commit " + std::to_string(body.size());
	store.push_back('\0');
	store += body;
	return sha1_hex(store);
}

// A reproducible build: length-framed and name-sorted, so the digest depends only
// on the content and not on the order the files arrive in.
std::string build_artifact(const std::map<std::string, std::string>& files) {
	std::string framed;
	for (const auto& [name, data] : files) {
		const std::uint32_t name_len = static_cast<std::uint32_t>(name.size());
		const std::uint64_t data_len = static_cast<std::uint64_t>(data.size());
		for (int i = 3; i >= 0; --i) framed.push_back(static_cast<char>((name_len >> (i * 8)) & 0xff));
		framed += name;
		for (int i = 7; i >= 0; --i) framed.push_back(static_cast<char>((data_len >> (i * 8)) & 0xff));
		framed += data;
	}
	return sha256_hex(framed);
}

int main() {
	std::cout << "lab 36: the Git object model, and a reproducible build\n";

	// Blob hashes match the values from the Git book.
	{
		const std::string content = "what is up, doc?";
		std::cout << "blob  " << "what is up, doc?" << "\n";
		std::cout << "  header: blob " << content.size() << "\\0\n";
		std::cout << "  sha1:   " << hash_blob(content) << "\n";
		std::cout << "  real Git gives bd9dbf5aae1a3862dd1526723246b20206e5fc37\n";
		CHECK(hash_blob(content) == "bd9dbf5aae1a3862dd1526723246b20206e5fc37");
		CHECK(hash_blob("test content\n") == "d670460b4b4aece5915caf5c68d12f560a9fe3e4");
		CHECK(hash_blob("") == "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
	}

	// A tree and a commit, hashed the way Git does.
	{
		const std::string blob = hash_blob("version 1\n");
		CHECK(blob == "83baae61804e65cc73a7201a7252750c76066a30");
		const std::string tree = hash_tree({{"100644", "test.txt", blob}});
		const std::string commit = hash_commit(tree, {}, "first commit");
		std::cout << "\ntree   (1 file): " << tree << "\n";
		std::cout << "commit (no parent): " << commit << "\n";
		CHECK(tree == "d8329fc1cc938780ffdd9f94e0d364e0ea74f579");
		CHECK(hash_commit(tree, {}, "first") == hash_commit(tree, {}, "first"));
		CHECK(hash_commit(tree, {}, "first") != hash_commit(tree, {}, "second"));
	}

	// The build is order-independent and sensitive to a single byte.
	{
		const std::map<std::string, std::string> files{
		    {"b.txt", "bravo"}, {"a.txt", "alpha"}, {"c.txt", "charlie"}};
		const std::map<std::string, std::string> reordered{
		    {"c.txt", "charlie"}, {"a.txt", "alpha"}, {"b.txt", "bravo"}};
		std::cout << "\nbuild digest:  " << build_artifact(files) << "\n";
		std::cout << "reordered:     " << build_artifact(reordered) << "\n";
		std::cout << "same digest:   "
		          << (build_artifact(files) == build_artifact(reordered) ? "true" : "false")
		          << "\n";
		CHECK(build_artifact(files) == build_artifact(reordered));
		CHECK(build_artifact({{"a.txt", "alpha"}}) != build_artifact({{"a.txt", "alphb"}}));
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
