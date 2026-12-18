// Lab 01: boolean algebra and combinational logic, in C++.
//
// A truth table is the complete specification of a combinational circuit. This
// program turns one into gates (a sum of products), into a lookup table wired to
// a mux, and into a minimised sum of products via Quine-McCluskey. Each layer is
// defined on the one below it so the checks can pin them together.

#include <algorithm>
#include <bit>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <set>
#include <vector>

// A tiny assert that always runs, prints the failing expression, and stops.
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "check failed: " #cond << " (line " << __LINE__     \
			          << ")\n";                                              \
			std::exit(1);                                                    \
		}                                                                    \
	} while (0)

namespace {

// A cube of the function: dc marks the free positions, value is the fixed
// pattern with 0 in those spots.
struct Implicant {
	std::uint32_t value;
	std::uint32_t dc;

	bool operator==(const Implicant& o) const {
		return value == o.value && dc == o.dc;
	}
};

// True when the implicant covers the row.
bool covers(Implicant imp, std::uint32_t row) {
	return (row & ~imp.dc) == imp.value;
}

// Evaluate a sum of products at a row.
bool evaluate(const std::vector<Implicant>& terms, std::uint32_t row) {
	for (const Implicant& t : terms) {
		if (covers(t, row)) return true;
	}
	return false;
}

// A one-hot decoder: address addr selects line addr of 2^n.
std::uint32_t decoder(std::uint32_t addr, std::uint32_t n) {
	return 1u << (addr & ((1u << n) - 1));
}

// A 2^n to 1 multiplexer: forwards the input the select lines address.
bool mux(std::uint32_t sel, const std::vector<bool>& inputs) {
	return inputs[sel];
}

// A lookup table is a mux over its own contents: bit input of table.
bool lut(std::uint32_t table, std::uint32_t input) {
	return ((table >> input) & 1) == 1;
}

// The true rows of a truth table, as minterms.
std::vector<std::uint32_t> minterms_of(std::uint32_t table, std::uint32_t n) {
	std::vector<std::uint32_t> out;
	for (std::uint32_t r = 0; r < (1u << n); ++r) {
		if (((table >> r) & 1) == 1) out.push_back(r);
	}
	return out;
}

// Quine-McCluskey prime implicants for the given minterms and don't-cares.
std::vector<Implicant> prime_implicants(const std::vector<std::uint32_t>& minterms,
                                        const std::vector<std::uint32_t>& dont_cares) {
	// A set keeps the starting cubes sorted and free of duplicates, which the
	// pairwise merge below relies on for a deterministic result.
	std::set<std::uint32_t> seeds(minterms.begin(), minterms.end());
	seeds.insert(dont_cares.begin(), dont_cares.end());

	std::vector<Implicant> current;
	for (std::uint32_t m : seeds) current.push_back({m, 0});

	std::vector<Implicant> primes;
	while (!current.empty()) {
		std::vector<Implicant> next;
		std::vector<bool> combined(current.size(), false);
		for (std::size_t i = 0; i < current.size(); ++i) {
			for (std::size_t j = i + 1; j < current.size(); ++j) {
				Implicant a = current[i];
				Implicant b = current[j];
				if (a.dc != b.dc) continue;
				std::uint32_t diff = a.value ^ b.value;
				// A merge needs the two cubes to differ in exactly one fixed bit.
				if (diff == 0 || (diff & (diff - 1)) != 0 || (diff & a.dc) != 0) continue;
				Implicant merged{a.value & ~diff, a.dc | diff};
				if (std::find(next.begin(), next.end(), merged) == next.end()) {
					next.push_back(merged);
				}
				combined[i] = true;
				combined[j] = true;
			}
		}
		for (std::size_t i = 0; i < current.size(); ++i) {
			if (!combined[i] && std::find(primes.begin(), primes.end(), current[i]) == primes.end()) {
				primes.push_back(current[i]);
			}
		}
		current = std::move(next);
	}
	return primes;
}

// A minimised sum of products: prime implicants that cover every true row.
std::vector<Implicant> minimize(const std::vector<std::uint32_t>& minterms,
                                std::uint32_t /*n*/,
                                const std::vector<std::uint32_t>& dont_cares) {
	std::vector<std::uint32_t> wanted = minterms;
	std::sort(wanted.begin(), wanted.end());
	wanted.erase(std::unique(wanted.begin(), wanted.end()), wanted.end());

	std::vector<Implicant> primes = prime_implicants(wanted, dont_cares);

	// Each prime, paired with the true rows it covers.
	std::vector<std::pair<Implicant, std::vector<std::uint32_t>>> rows;
	for (const Implicant& p : primes) {
		std::vector<std::uint32_t> c;
		for (std::uint32_t m : wanted) {
			if (covers(p, m)) c.push_back(m);
		}
		if (!c.empty()) rows.push_back({p, c});
	}

	std::vector<Implicant> chosen;
	std::vector<std::uint32_t> uncovered = wanted;

	// Essential prime implicants: a row this implicant is the only one to cover.
	for (const auto& [imp, c] : rows) {
		bool essential = false;
		for (std::uint32_t m : c) {
			int coverers = 0;
			for (const auto& [_, rc] : rows) {
				if (std::find(rc.begin(), rc.end(), m) != rc.end()) ++coverers;
			}
			if (coverers == 1) {
				essential = true;
				break;
			}
		}
		if (essential) {
			chosen.push_back(imp);
			uncovered.erase(std::remove_if(uncovered.begin(), uncovered.end(),
			                               [&](std::uint32_t m) {
				                               return std::find(c.begin(), c.end(), m) != c.end();
			                               }),
			                uncovered.end());
		}
	}

	// Greedy cover of whatever is left.
	std::vector<std::size_t> remaining;
	for (std::size_t i = 0; i < rows.size(); ++i) {
		if (std::find(chosen.begin(), chosen.end(), rows[i].first) == chosen.end()) {
			remaining.push_back(i);
		}
	}
	while (!uncovered.empty()) {
		std::size_t best = rows.size();
		int best_gain = 0;
		for (std::size_t i : remaining) {
			int gain = 0;
			for (std::uint32_t m : rows[i].second) {
				if (std::find(uncovered.begin(), uncovered.end(), m) != uncovered.end()) ++gain;
			}
			if (gain > best_gain) {
				best_gain = gain;
				best = i;
			}
		}
		if (best == rows.size()) break;
		chosen.push_back(rows[best].first);
		uncovered.erase(std::remove_if(uncovered.begin(), uncovered.end(),
		                               [&](std::uint32_t m) {
			                               return std::find(rows[best].second.begin(),
			                                                rows[best].second.end(),
			                                                m) != rows[best].second.end();
		                               }),
		                uncovered.end());
		remaining.erase(std::remove(remaining.begin(), remaining.end(), best), remaining.end());
	}

	std::sort(chosen.begin(), chosen.end(), [](const Implicant& a, const Implicant& b) {
		return a.value != b.value ? a.value < b.value : a.dc < b.dc;
	});
	chosen.erase(std::unique(chosen.begin(), chosen.end()), chosen.end());
	return chosen;
}

}  // namespace

int main() {
	// The decoder is one-hot.
	for (std::uint32_t addr = 0; addr < 8; ++addr) {
		std::uint32_t out = decoder(addr, 3);
		CHECK(std::popcount(out) == 1);
		CHECK(out == (1u << addr));
	}
	std::cout << "decoder: ok\n";

	// The mux selects the addressed input.
	{
		std::vector<bool> inputs = {true, false, true, true};
		for (std::uint32_t sel = 0; sel < 4; ++sel) {
			CHECK(mux(sel, inputs) == inputs[sel]);
		}
	}
	std::cout << "mux: ok\n";

	// A lookup table is a mux over its own contents.
	{
		std::uint32_t table = 0b1011'0110u;
		for (std::uint32_t input = 0; input < 8; ++input) {
			CHECK(lut(table, input) == (((table >> input) & 1) == 1));
		}
	}
	std::cout << "lookup table: ok\n";

	// Gates and a lookup agree on the same function (three-input parity).
	{
		std::uint32_t table = 0b1001'0110u;
		std::vector<Implicant> as_gates;
		for (std::uint32_t m : minterms_of(table, 3)) as_gates.push_back({m, 0});
		for (std::uint32_t row = 0; row < 8; ++row) {
			CHECK(evaluate(as_gates, row) == lut(table, row));
		}
	}
	std::cout << "gates and lookup agree: ok\n";

	// The minimiser matches the truth table for every three-input function.
	for (std::uint32_t table = 0; table < (1u << 8); ++table) {
		std::vector<Implicant> terms = minimize(minterms_of(table, 3), 3, {});
		for (std::uint32_t row = 0; row < 8; ++row) {
			CHECK(evaluate(terms, row) == (((table >> row) & 1) == 1));
		}
	}
	std::cout << "minimiser matches every function: ok\n";

	// A + B collapses to two single-literal products.
	{
		std::vector<Implicant> terms = minimize({1, 2, 3}, 2, {});
		CHECK(terms.size() == 2);
		for (const Implicant& t : terms) CHECK(std::popcount(t.dc) == 1);
	}
	std::cout << "minimiser reduces a sum: ok\n";

	// Don't-cares never cover a row that must stay 0.
	{
		std::vector<Implicant> terms = minimize({3}, 2, {2});
		CHECK(evaluate(terms, 3));
		CHECK(!evaluate(terms, 1));
		CHECK(!evaluate(terms, 0));
		CHECK(terms.size() == 1);
	}
	std::cout << "don't-cares stay off: ok\n";

	std::cout << "all combinational logic checks passed\n";
	return 0;
}
