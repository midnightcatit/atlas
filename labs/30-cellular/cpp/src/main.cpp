// Lab 30: a cellular handover and round trip model, in C++.
//
// A cellular round trip is mostly machinery, not distance. This lab builds the
// budget term by term: propagation from the speed of light, then the device, the
// scheduler, the radio processing, the transport, and the core. It also models the
// gap a session survives when the phone moves to another base station.

#include <cmath>
#include <iomanip>
#include <iostream>
#include <string>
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

static constexpr double LIGHT_US_PER_KM = 3.3356;

static bool close(double a, double b, double tol) { return std::abs(a - b) <= tol; }

// A one-way propagation delay in microseconds for a distance in kilometres.
static double propagation_us(double distance_km) { return distance_km * LIGHT_US_PER_KM; }

struct Budget {
	double device_us = 0.0;
	double scheduling_us = 0.0;
	double radio_us = 0.0;
	double transport_us = 0.0;
	double core_us = 0.0;
};

// An LTE-like budget with a one millisecond scheduling period.
static Budget lte_budget() {
	return Budget{1500.0, 2000.0, 8000.0, 5000.0, 6000.0};
}

// A 5G-like budget with a shorter scheduling period.
static Budget nr_budget() {
	return Budget{1000.0, 500.0, 4000.0, 2500.0, 3000.0};
}

// The round trip an application sees: propagation both ways plus every term.
static double round_trip_us(const Budget& budget, double distance_km) {
	return 2.0 * propagation_us(distance_km) + budget.device_us + budget.scheduling_us +
	       budget.radio_us + budget.transport_us + budget.core_us;
}

struct Handover {
	int measure_us = 0;
	int signalling_us = 0;
	int reconfig_us = 0;
	int rach_us = 0;
};

// How long the phone is off the air during a handover.
static int interruption_us(const Handover& handover) {
	return handover.measure_us + handover.signalling_us + handover.reconfig_us + handover.rach_us;
}

int main() {
	std::cout << "lab 30: what a cellular round trip is made of\n";

	// propagation is the speed of light.
	CHECK(close(propagation_us(1.0), 3.3356, 1e-6));
	CHECK(close(propagation_us(0.0), 0.0, 1e-9));
	CHECK(close(propagation_us(300.0), 1000.68, 1e-3));

	// the round trip is the sum of its terms.
	{
		const double expected = 2.0 * 3.3356 + 1500.0 + 2000.0 + 8000.0 + 5000.0 + 6000.0;
		CHECK(close(round_trip_us(lte_budget(), 1.0), expected, 1e-6));
	}

	// an LTE round trip lands in a plausible range, and 5G is shorter.
	{
		const double lte_ms = round_trip_us(lte_budget(), 1.0) / 1000.0;
		CHECK(lte_ms > 20.0 && lte_ms < 40.0);
		CHECK(round_trip_us(nr_budget(), 1.0) < round_trip_us(lte_budget(), 1.0));
	}

	// distance barely moves the round trip over a cell.
	{
		const double near_d = round_trip_us(lte_budget(), 0.1);
		const double far_d = round_trip_us(lte_budget(), 10.0);
		CHECK(far_d - near_d < 100.0);
	}

	// round trip by distance.
	std::cout << "\nround trip by distance (milliseconds)\n"
	          << "  " << std::setw(10) << "distance" << "  " << std::setw(8) << "LTE" << "  "
	          << std::setw(8) << "5G NR" << "  " << std::setw(14) << "prop one-way" << "\n";
	for (double km : {0.1, 1.0, 5.0, 20.0, 100.0}) {
		const double lte = round_trip_us(lte_budget(), km) / 1000.0;
		const double nr = round_trip_us(nr_budget(), km) / 1000.0;
		const double prop = propagation_us(km) / 1000.0;
		std::cout << "  " << std::fixed << std::setprecision(1) << std::setw(7) << km << " km  "
		          << std::setw(6) << lte << " ms  " << std::setw(6) << nr << " ms  "
		          << std::setprecision(3) << std::setw(11) << prop << " ms\n";
	}

	// the LTE budget, term by term, at one kilometre.
	std::cout << "\nLTE budget by term (one kilometre)\n";
	const Budget b = lte_budget();
	for (const auto& [name, value] :
	     std::vector<std::pair<std::string, double>>{{"propagation", 2 * propagation_us(1.0)},
	                                                 {"device", b.device_us},
	                                                 {"scheduling", b.scheduling_us},
	                                                 {"radio", b.radio_us},
	                                                 {"transport", b.transport_us},
	                                                 {"core", b.core_us}}) {
		std::cout << "  " << std::left << std::setw(12) << name << std::right << std::fixed
		          << std::setprecision(2) << std::setw(6) << value / 1000.0 << " ms\n";
	}

	// the handover interruption is the sum of its stages and lands in range.
	{
		const Handover h{10'000, 15'000, 5'000, 10'000};
		const int us = interruption_us(h);
		CHECK(us == 40'000);
		CHECK(us >= 20'000 && us <= 60'000);
		std::cout << "\nhandover interruption\n"
		          << "  measure " << h.measure_us / 1000.0 << " ms, signalling "
		          << h.signalling_us / 1000.0 << " ms, reconfig " << h.reconfig_us / 1000.0
		          << " ms, random access " << h.rach_us / 1000.0 << " ms\n"
		          << "  total gap " << us / 1000.0 << " ms\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
