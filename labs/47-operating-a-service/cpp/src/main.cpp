// Lab 41: an SLO calculator and a model of the golden signals.
//
// An SLO is a target for a service level, and the target is an error budget in
// disguise. This module turns good and total requests into an availability, a budget,
// and a burn rate, computes latency percentiles, and summarizes a stream of requests
// into the four golden signals: traffic, errors, latency, and saturation. The alert
// rule is the last piece: fire on a burn rate over a threshold, stay quiet otherwise.
//
// The requests are a vector in memory, so the percentiles are computed over a sample
// you can see, not read off a dashboard.

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <iostream>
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

static bool near(double a, double b) { return std::fabs(a - b) < 1e-9; }

// The fraction of requests that succeeded.
double availability(int good, int total) {
	return total ? static_cast<double>(good) / total : 1.0;
}

// How many of a window's requests the SLO permits to fail.
double allowed_bad(int total, double slo) { return (1.0 - slo) * total; }

// Budget left after this many bad requests. Negative means overspent.
double budget_remaining(int total, int bad, double slo) {
	return allowed_bad(total, slo) - bad;
}

// How fast the budget is spending: one is steady, ten is ten times the rate.
double burn_rate(int bad, int total, double slo) {
	if (!total) return 0.0;
	return (static_cast<double>(bad) / total) / (1.0 - slo);
}

// Nearest-rank percentile. Empty input gives zero.
double percentile(std::vector<double> values, double p) {
	if (values.empty()) return 0.0;
	std::sort(values.begin(), values.end());
	const double rank = std::ceil((p / 100.0) * static_cast<double>(values.size()));
	int index = static_cast<int>(rank) - 1;
	if (index < 0) index = 0;
	if (index > static_cast<int>(values.size()) - 1) index = static_cast<int>(values.size()) - 1;
	return values[static_cast<std::size_t>(index)];
}

// Fire when the burn rate is at or above the threshold.
bool should_alert(double rate, double threshold = 2.0) { return rate >= threshold; }

struct Signals {
	int requests = 0;
	double traffic_per_s = 0.0;
	int errors = 0;
	double error_rate = 0.0;
	double p50 = 0.0;
	double p99 = 0.0;
	double saturation = 0.0;
};

// Summarize a window into the four golden signals.
Signals summarize(const std::vector<double>& latencies, int errors, double window_s,
                  double queue_depth, double capacity) {
	Signals s;
	s.requests = static_cast<int>(latencies.size());
	s.traffic_per_s = window_s ? static_cast<double>(s.requests) / window_s : 0.0;
	s.errors = errors;
	s.error_rate = s.requests ? static_cast<double>(errors) / s.requests : 0.0;
	s.saturation = capacity ? queue_depth / capacity : 0.0;
	s.p50 = percentile(latencies, 50);
	s.p99 = percentile(latencies, 99);
	return s;
}

static std::vector<double> range_doubles(double first, double last) {
	std::vector<double> out;
	for (double v = first; v <= last; v += 1.0) out.push_back(v);
	return out;
}

int main() {
	std::cout << "lab 41: an SLO and the golden signals\n";

	// Availability.
	CHECK(near(availability(999, 1000), 0.999));
	CHECK(near(availability(0, 0), 1.0));

	// Error budget.
	CHECK(near(allowed_bad(1000, 0.99), 10.0));
	CHECK(near(budget_remaining(1000, 4, 0.99), 6.0));
	CHECK(near(budget_remaining(1000, 12, 0.99), -2.0));

	// Burn rate.
	CHECK(near(burn_rate(4, 1000, 0.99), 0.4));
	CHECK(near(burn_rate(20, 1000, 0.99), 2.0));

	// Percentile.
	{
		const std::vector<double> values = range_doubles(1, 100);
		CHECK(near(percentile(values, 50), 50.0));
		CHECK(near(percentile(values, 99), 99.0));
		CHECK(near(percentile({}, 99), 0.0));
	}

	// Golden signals.
	{
		const std::vector<double> latencies = range_doubles(1, 100);
		const Signals s = summarize(latencies, 1, 10.0, 5.0, 10.0);
		CHECK(s.requests == 100);
		CHECK(near(s.traffic_per_s, 10.0));
		CHECK(near(s.error_rate, 0.01));
		CHECK(near(s.p50, 50.0));
		CHECK(near(s.p99, 99.0));
		CHECK(near(s.saturation, 0.5));
	}

	// The alert fires on a burn rate.
	CHECK(should_alert(2.5));
	CHECK(!should_alert(1.0));
	CHECK(should_alert(2.0));

	// The demo: the SLO arithmetic and the golden signals for one window.
	{
		const int total = 1000;
		const int bad = 4;
		const double slo = 0.99;

		std::cout << "window of " << total << " requests, " << bad << " failed, SLO 99.00%\n";
		std::cout << "  allowed failures:      " << budget_remaining(total, 0, slo) << "\n";
		std::cout << "  remaining budget:      " << budget_remaining(total, bad, slo) << "\n";
		std::cout << "  burn rate:             " << burn_rate(bad, total, slo) << "\n";
		std::cout << "  alert at rate >= 2.0:  "
		          << (should_alert(burn_rate(bad, total, slo)) ? "true" : "false") << "\n";

		const double hot = burn_rate(40, total, slo);
		std::cout << "\na spike to 40 failures: burn rate " << hot << ", alert "
		          << (should_alert(hot) ? "true" : "false") << "\n";

		const std::vector<double> latencies = range_doubles(1, 100);
		const Signals s = summarize(latencies, 1, 10.0, 5.0, 10.0);
		std::cout << "\ngolden signals for one window:\n";
		std::cout << "  traffic:    " << s.traffic_per_s << " req/s\n";
		std::cout << "  errors:     " << s.error_rate * 100 << "%\n";
		std::cout << "  latency:    p50 = " << s.p50 << ", p99 = " << s.p99 << "\n";
		std::cout << "  saturation: " << s.saturation * 100 << "% of the queue\n";
		std::cout << "  p99 over a larger sample: " << percentile(range_doubles(1, 1000), 99)
		          << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
