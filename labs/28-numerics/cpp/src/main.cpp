// Lab 22: numerical methods and floating point, in C++.
//
// Two formulas that are equal on paper are not equal in binary. This lab measures
// machine epsilon and the unit in the last place, shows catastrophic cancellation
// and its fix, shows why a plain sum loses small terms and Kahan summation does not,
// and finds a root by bisection and by Newton so the two convergence rates can be
// compared.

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

// The gap between 1.0 and the next representable double, found by halving.
static double machine_epsilon() {
	double e = 1.0;
	while (1.0 + e / 2.0 != 1.0) {
		e /= 2.0;
	}
	return e;
}

// The unit in the last place: the spacing of doubles near x.
static double ulp(double x) {
	int exp = 0;
	std::frexp(x, &exp);
	return std::ldexp(1.0, exp - 53);
}

// The naive (1 - cos x) / x^2, which cancels for small x.
static double naive_cos_ratio(double x) { return (1.0 - std::cos(x)) / (x * x); }

// The half-angle form 2 sin^2(x/2) / x^2, which has no cancellation.
static double stable_cos_ratio(double x) {
	const double h = std::sin(x / 2.0) / (x / 2.0);
	return 0.5 * h * h;
}

// A compensated sum, whose error does not grow with the number of terms.
static double kahan_sum(const std::vector<double>& values) {
	double total = 0.0;
	double comp = 0.0;
	for (double v : values) {
		const double y = v - comp;
		const double t = total + y;
		comp = (t - total) - y;
		total = t;
	}
	return total;
}

// An uncompensated left-to-right sum, written out to show what an ordinary running
// total does: it drops every term that falls below the spacing of the running total.
static double plain_sum(const std::vector<double>& values) {
	double total = 0.0;
	for (double v : values) {
		total += v;
	}
	return total;
}

// Halve a bracketed sign change until the interval is small. Returns (root, steps).
template <typename F>
static std::pair<double, int> bisection(F f, double a, double b, double tol = 1e-15) {
	double fa = f(a);
	int steps = 0;
	while (b - a > tol) {
		const double mid = 0.5 * (a + b);
		const double fm = f(mid);
		if (fa * fm <= 0.0) {
			b = mid;
		} else {
			a = mid;
			fa = fm;
		}
		++steps;
	}
	return {0.5 * (a + b), steps};
}

// Newton's method. Returns (root, steps). Can fail on a bad start, so it is capped.
template <typename F, typename DF>
static std::pair<double, int> newton(F f, DF df, double x0, double tol = 1e-15,
                                     int max_iters = 100) {
	double x = x0;
	for (int i = 0; i < max_iters; ++i) {
		const double fx = f(x);
		if (std::abs(fx) < tol) {
			return {x, i};
		}
		x = x - fx / df(x);
	}
	return {x, max_iters};
}

int main() {
	std::cout << "lab 22: floating point and its failure modes\n";

	// machine epsilon is 2^-52, and ulp scales with magnitude.
	CHECK(machine_epsilon() == std::pow(2.0, -52));
	CHECK(ulp(1.0) == std::pow(2.0, -52));
	CHECK(ulp(1024.0) == std::pow(2.0, -42));
	std::cout << std::scientific << std::setprecision(3)
	          << "Machine epsilon: " << machine_epsilon() << "\n"
	          << "ulp(1.0):        " << ulp(1.0) << "\n"
	          << "ulp(1024.0):     " << ulp(1024.0) << "\n";

	// the naive ratio collapses under cancellation, the stable form holds.
	CHECK(std::abs(naive_cos_ratio(1e-8) - 0.5) > 0.05);
	CHECK(std::abs(stable_cos_ratio(1e-8) - 0.5) < 1e-12);
	CHECK(naive_cos_ratio(1e-12) == 0.0);
	std::cout << "\n(1 - cos x)/x^2, naive against stable\n"
	          << "     x     |     naive |    stable\n";
	for (int k = 1; k < 10; ++k) {
		const double x = std::pow(10.0, -k);
		std::cout << std::fixed << std::setprecision(6) << "  1e-" << std::left << std::setw(2)
		          << k << std::right << " | " << std::setw(10) << naive_cos_ratio(x) << " | "
		          << std::setw(9) << stable_cos_ratio(x) << "\n";
	}

	// a plain sum drops the tiny terms, Kahan recovers them.
	std::vector<double> values;
	values.push_back(1.0);
	for (int i = 0; i < 1000; ++i) {
		values.push_back(1e-16);
	}
	CHECK(plain_sum(values) == 1.0);
	CHECK(kahan_sum(values) > 1.0);
	CHECK(std::abs(kahan_sum(values) - (1.0 + 1e-13)) < 1e-15);
	std::cout << std::setprecision(20) << "\nSumming 1.0 plus a thousand copies of 1e-16\n"
	          << "  plain sum:  " << plain_sum(values) << "\n"
	          << "  Kahan sum:  " << kahan_sum(values) << "\n"
	          << "  expected:   " << (1.0 + 1e-13) << "\n";

	// bisection and Newton agree on the root, Newton takes far fewer steps.
	auto f = [](double x) { return x * x - 2.0; };
	auto df = [](double x) { return 2.0 * x; };
	const auto root_b = bisection(f, 1.0, 2.0);
	const auto root_n = newton(f, df, 1.0);
	CHECK(std::abs(root_b.first - std::sqrt(2.0)) < 1e-9);
	CHECK(std::abs(root_n.first - std::sqrt(2.0)) < 1e-9);
	CHECK(root_n.second < root_b.second);
	std::cout << std::setprecision(15) << "\nRoot of x^2 - 2 = 0\n"
	          << "  bisection: " << root_b.first << " in " << root_b.second << " steps\n"
	          << "  newton:    " << root_n.first << " in " << root_n.second << " steps\n"
	          << "  sqrt(2):   " << std::sqrt(2.0) << "\n";

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
