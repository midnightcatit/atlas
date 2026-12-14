// Lab 21: probability and stochastic processes, in C++.
//
// A price is a draw from a distribution you never see. This lab builds the pieces a
// simulation needs: a reproducible random source, a way to turn uniform draws into
// normal ones, a random walk, a geometric Brownian motion path, and a Monte Carlo
// estimate of an option payoff that can be checked against a closed-form value.
//
// The generator is a small 32-bit linear congruential generator, the same one the
// Python lab uses, so the same seed gives the same run in both languages.

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <utility>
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

static constexpr double kPi = 3.14159265358979323846;

// A small 32-bit linear congruential generator, seeded, for reproducible runs.
// next() yields the next uniform draw in [0, 1). It is not cryptographic and not
// high quality, which is fine: the point is that the same seed gives the same run
// on every machine.
class Rng {
public:
	explicit Rng(std::uint32_t seed) : state_(seed) {}

	double next() {
		state_ = (1664525u * state_ + 1013904223u) & 0xFFFFFFFFu;
		return static_cast<double>(state_) / 4294967296.0;
	}

private:
	std::uint32_t state_;
};

// Two independent standard normal draws from two uniforms, by Box-Muller.
static std::pair<double, double> normal_pair(Rng& rng) {
	const double u1 = std::max(rng.next(), 1e-12);
	const double u2 = rng.next();
	const double r = std::sqrt(-2.0 * std::log(u1));
	const double theta = 2.0 * kPi * u2;
	return {r * std::cos(theta), r * std::sin(theta)};
}

// One standard normal draw.
static double normal(Rng& rng) { return normal_pair(rng).first; }

// A +1/-1 random walk: the position after each step, starting at zero.
static std::vector<int> random_walk(Rng& rng, int steps) {
	std::vector<int> walk;
	walk.reserve(static_cast<std::size_t>(steps) + 1);
	walk.push_back(0);
	for (int i = 0; i < steps; ++i) {
		const int step = rng.next() < 0.5 ? 1 : -1;
		walk.push_back(walk.back() + step);
	}
	return walk;
}

// One terminal price under geometric Brownian motion. The exact solution is
// S_T = S0 * exp((mu - sigma^2/2) t + sigma sqrt(t) Z), used directly rather than
// stepping the path, so there is no discretization error to confuse the test.
static double gbm_terminal(Rng& rng, double s0, double mu, double sigma, double t) {
	const double z = normal(rng);
	return s0 * std::exp((mu - 0.5 * sigma * sigma) * t + sigma * std::sqrt(t) * z);
}

// Abramowitz and Stegun 7.1.26, accurate to about 1.5e-7, enough for a test.
static double erf_approx(double x) {
	const double sign = x >= 0.0 ? 1.0 : -1.0;
	const double ax = std::abs(x);
	const double t = 1.0 / (1.0 + 0.3275911 * ax);
	const double poly =
	    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
	     0.254829592) *
	    t;
	return sign * (1.0 - poly * std::exp(-ax * ax));
}

// Standard normal cumulative distribution.
static double phi(double x) { return 0.5 * (1.0 + erf_approx(x / std::sqrt(2.0))); }

// The closed-form European call price under geometric Brownian motion.
static double black_scholes_call(double s0, double k, double r, double sigma, double t) {
	const double d1 = (std::log(s0 / k) + (r + 0.5 * sigma * sigma) * t) / (sigma * std::sqrt(t));
	const double d2 = d1 - sigma * std::sqrt(t);
	return s0 * phi(d1) - k * std::exp(-r * t) * phi(d2);
}

// Average discounted call payoff over many simulated terminal prices.
static double monte_carlo_call(Rng& rng, double s0, double k, double r, double sigma, double t,
                               int paths) {
	double total = 0.0;
	for (int i = 0; i < paths; ++i) {
		const double s_t = gbm_terminal(rng, s0, r, sigma, t);
		total += std::max(s_t - k, 0.0);
	}
	return total / paths * std::exp(-r * t);
}

int main() {
	std::cout << "lab 21: probability and a Monte Carlo price\n";

	// the generator is deterministic, bounded, and seed-dependent.
	{
		Rng a(7), b(7), c(8);
		std::vector<double> seq_a, seq_b, seq_c;
		for (int i = 0; i < 5; ++i) {
			seq_a.push_back(a.next());
			seq_b.push_back(b.next());
			seq_c.push_back(c.next());
		}
		CHECK(seq_a == seq_b);
		CHECK(seq_a != seq_c);
		bool bounded = true;
		for (double x : seq_a) {
			bounded = bounded && x >= 0.0 && x < 1.0;
		}
		CHECK(bounded);
		std::cout << "  rng -> same seed same run, values in [0, 1)\n";
	}

	// Box-Muller draws are standard normal.
	{
		Rng rng(12345);
		const int n = 200000;
		std::vector<double> draws;
		draws.reserve(static_cast<std::size_t>(n));
		double sum = 0.0;
		for (int i = 0; i < n; ++i) {
			const double x = normal(rng);
			draws.push_back(x);
			sum += x;
		}
		const double mean = sum / n;
		double var = 0.0;
		for (double x : draws) {
			var += (x - mean) * (x - mean);
		}
		var /= n;
		CHECK(std::abs(mean) < 0.02);
		CHECK(std::abs(var - 1.0) < 0.03);
		std::cout << std::fixed << std::setprecision(4) << "  box-muller -> mean " << mean
		          << ", variance " << var << "\n";
	}

	Rng rng(20261201u);

	// a walk, printed step by step.
	std::cout << "\nrandom walk, 12 steps\n  ";
	for (int p : random_walk(rng, 12)) {
		std::cout << std::showpos << p << std::noshowpos << " ";
	}
	std::cout << "\n";

	// the spread grows like the square root of the step count.
	std::cout << "\nsteps |    std | sqrt(steps)\n";
	for (int steps : {25, 100, 400, 1600}) {
		const int walks = 4000;
		std::vector<int> finals;
		finals.reserve(static_cast<std::size_t>(walks));
		double sum = 0.0;
		for (int i = 0; i < walks; ++i) {
			const int last = random_walk(rng, steps).back();
			finals.push_back(last);
			sum += last;
		}
		const double mean = sum / walks;
		double var = 0.0;
		for (int x : finals) {
			var += (x - mean) * (x - mean);
		}
		var /= walks;
		std::cout << std::setw(5) << steps << " | " << std::setw(6) << std::fixed
		          << std::setprecision(1) << std::sqrt(var) << " | " << std::setw(11)
		          << std::sqrt(static_cast<double>(steps)) << "\n";
	}
	// the terminal price has the expected mean: E[S_T] = S0 * exp(mu t).
	{
		Rng mean_rng(2024);
		const double s0 = 100.0, mu = 0.05, sigma = 0.2, t = 1.0;
		const int paths = 50000;
		double total = 0.0;
		bool positive = true;
		for (int i = 0; i < paths; ++i) {
			const double s = gbm_terminal(mean_rng, s0, mu, sigma, t);
			positive = positive && s > 0.0;
			total += s;
		}
		CHECK(positive);
		CHECK(std::abs(total / paths - s0 * std::exp(mu * t)) < 0.6);
		std::cout << "\ngbm mean -> " << std::fixed << std::setprecision(2) << total / paths
		          << " (expected " << s0 * std::exp(mu * t) << ")\n";
	}

	// Black-Scholes against Monte Carlo.
	const double bs = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0);
	CHECK(std::abs(bs - 10.45) < 0.02);
	{
		Rng mc_rng(555);
		const double mc = monte_carlo_call(mc_rng, 100.0, 100.0, 0.05, 0.2, 1.0, 100000);
		CHECK(std::abs(mc - bs) < 0.3);
	}
	std::cout << "\nEuropean call, spot 100, strike 100, rate 5%, vol 20%, one year\n";
	std::cout << std::fixed << std::setprecision(3) << "  Black-Scholes value: " << bs << "\n";
	for (int paths : {1000, 10000, 100000}) {
		Rng mc_rng(20261201u + paths);
		std::cout << "  Monte Carlo " << std::setw(6) << paths << " paths: "
		          << monte_carlo_call(mc_rng, 100.0, 100.0, 0.05, 0.2, 1.0, paths) << "\n";
	}

	// a few terminal prices.
	std::cout << "\na few terminal prices\n";
	for (int i = 0; i < 4; ++i) {
		std::cout << std::fixed << std::setprecision(2) << "  "
		          << gbm_terminal(rng, 100.0, 0.05, 0.2, 1.0) << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
