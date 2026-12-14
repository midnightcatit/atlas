// Lab 31: a trilateration solver from pseudo-ranges, in C++.
//
// A satellite gives a distance. Four of them and four unknowns, the three coordinates
// and the receiver clock bias, determine a fix. This lab builds the measurement from
// a known position, then solves the small nonlinear system with Gauss-Newton:
// linearise around the current guess, solve a four-by-four system for the correction,
// and repeat until the correction is small. The clock bias falls out with the
// position.

#include <array>
#include <cmath>
#include <cstddef>
#include <iomanip>
#include <iostream>
#include <stdexcept>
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

using Sat = std::array<double, 3>;
using State = std::array<double, 4>;

// Distance from a state (x, y, z, bias) to a satellite, geometric only.
static double geometric(const State& state, const Sat& sat) {
	const double dx = state[0] - sat[0];
	const double dy = state[1] - sat[1];
	const double dz = state[2] - sat[2];
	return std::sqrt(dx * dx + dy * dy + dz * dz);
}

// Solve a four-by-four linear system by Gaussian elimination with partial pivoting.
static State solve4(std::array<std::array<double, 4>, 4> a, State b) {
	for (int col = 0; col < 4; ++col) {
		int piv = col;
		for (int r = col + 1; r < 4; ++r) {
			if (std::abs(a[r][col]) > std::abs(a[piv][col])) {
				piv = r;
			}
		}
		std::swap(a[col], a[piv]);
		std::swap(b[col], b[piv]);
		const double d = a[col][col];
		for (int r = col + 1; r < 4; ++r) {
			const double f = a[r][col] / d;
			for (int c = col; c < 4; ++c) {
				a[r][c] -= f * a[col][c];
			}
			b[r] -= f * b[col];
		}
	}
	State x{0.0, 0.0, 0.0, 0.0};
	for (int i = 3; i >= 0; --i) {
		double s = b[i];
		for (int j = i + 1; j < 4; ++j) {
			s -= a[i][j] * x[j];
		}
		x[i] = s / a[i][i];
	}
	return x;
}

// Solve for the fix (x, y, z, clock bias in metres). Needs at least four satellites.
static State solve(const std::vector<double>& measured, const std::vector<Sat>& sats,
                   State initial = {0.0, 0.0, 0.0, 0.0}) {
	if (sats.size() < 4) {
		throw std::invalid_argument("need at least four satellites");
	}
	if (measured.size() != sats.size()) {
		throw std::invalid_argument("one measurement per satellite");
	}
	State x = initial;
	for (int iter = 0; iter < 50; ++iter) {
		std::array<std::array<double, 4>, 4> jtj{};
		State jte{};
		for (std::size_t i = 0; i < sats.size(); ++i) {
			const double d = geometric(x, sats[i]);
			const std::array<double, 4> row{(x[0] - sats[i][0]) / d, (x[1] - sats[i][1]) / d,
			                                (x[2] - sats[i][2]) / d, 1.0};
			const double e = measured[i] - (d + x[3]);
			for (int ai = 0; ai < 4; ++ai) {
				for (int bi = 0; bi < 4; ++bi) {
					jtj[ai][bi] += row[ai] * row[bi];
				}
				jte[ai] += row[ai] * e;
			}
		}
		const State dx = solve4(jtj, jte);
		for (int ai = 0; ai < 4; ++ai) {
			x[ai] += dx[ai];
		}
		double norm = 0.0;
		for (double v : dx) {
			norm += v * v;
		}
		if (std::sqrt(norm) < 1e-9) {
			break;
		}
	}
	return x;
}

// Build a noiseless pseudo-range set for a true state and satellite positions.
static std::vector<double> pseudoranges(const State& state, const std::vector<Sat>& sats) {
	std::vector<double> out;
	out.reserve(sats.size());
	for (const Sat& s : sats) {
		out.push_back(geometric(state, s) + state[3]);
	}
	return out;
}

static void print_position(const State& state) {
	std::cout << std::fixed << std::setprecision(1) << "[" << state[0] << ", " << state[1] << ", "
	          << state[2] << "]";
}

int main() {
	std::cout << "lab 31: a GPS fix from pseudo-ranges\n";

	const std::vector<Sat> sat_coords{
	    {20'200'000.0, 0.0, 0.0},           {0.0, 20'200'000.0, 0.0},
	    {0.0, 0.0, 20'200'000.0},           {-20'200'000.0, 0.0, 0.0},
	    {0.0, -20'200'000.0, 0.0},          {14'000'000.0, 14'000'000.0, 5'000'000.0}};
	const State truth{6'378'000.0, 1'200'000.0, 400'000.0, 250.0};

	const std::vector<double> measured = pseudoranges(truth, sat_coords);
	const State fix = solve(measured, sat_coords);

	std::cout << "true position (metres)   ";
	print_position(truth);
	std::cout << "\nsolved position (metres) ";
	print_position(fix);
	std::cout << "\n";
	double error = 0.0;
	for (int i = 0; i < 3; ++i) {
		error += (fix[i] - truth[i]) * (fix[i] - truth[i]);
	}
	error = std::sqrt(error);
	CHECK(error < 1e-3);
	std::cout << std::setprecision(4) << "position error           " << error << " m\n";
	std::cout << std::fixed << std::setprecision(1) << "true clock bias          " << truth[3]
	          << " m  (" << std::setprecision(0) << truth[3] / 299'792'458.0 * 1e9
	          << " ns)\n"
	          << "solved clock bias        " << std::setprecision(1) << fix[3] << " m\n";

	// the fix recovers the true position on the five-satellite subset the tests use.
	{
		const std::vector<Sat> sats(sat_coords.begin(), sat_coords.begin() + 5);
		const State f = solve(pseudoranges(truth, sats), sats);
		bool ok = true;
		for (int i = 0; i < 3; ++i) {
			ok = ok && std::abs(f[i] - truth[i]) < 1e-3;
		}
		CHECK(ok);
		CHECK(std::abs(f[3] - 250.0) < 1e-3);
	}

	// a small range error moves the fix only a little.
	{
		const std::vector<Sat> sats(sat_coords.begin(), sat_coords.begin() + 5);
		const std::vector<double> clean = pseudoranges(truth, sats);
		const std::vector<double> offsets{1.0, -0.6, 0.8, -0.9, 0.4};
		std::vector<double> noisy = clean;
		for (std::size_t i = 0; i < noisy.size(); ++i) {
			noisy[i] += offsets[i];
		}
		const State f = solve(noisy, sats);
		double e = 0.0;
		for (int i = 0; i < 3; ++i) {
			e += (f[i] - truth[i]) * (f[i] - truth[i]);
		}
		e = std::sqrt(e);
		CHECK(e < 10.0);
		std::cout << "\n  range error of about a metre -> fix error " << std::setprecision(3) << e
		          << " m\n";
	}

	// sensitivity: a one nanosecond timing error is about 0.3 m.
	std::cout << "\nsensitivity: a one nanosecond timing error is about 0.3 m\n";
	for (int ns : {1, 10, 100}) {
		std::cout << "  " << std::setw(3) << ns << " ns  ->  " << std::setprecision(2)
		          << std::setw(6) << ns * 1e-9 * 299'792'458.0 << " m\n";
	}

	// fewer than four satellites is underdetermined, so it is rejected.
	std::cout << "\nfewer than four satellites\n";
	{
		const std::vector<Sat> three(sat_coords.begin(), sat_coords.begin() + 3);
		const State truth_near{6'378'000.0, 1'200'000.0, 400'000.0, 10.0};
		bool rejected = false;
		try {
			solve(pseudoranges(truth_near, three), three);
		} catch (const std::invalid_argument& e) {
			rejected = true;
			std::cout << "  rejected: " << e.what() << "\n";
		}
		CHECK(rejected);
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
