// Lab 29: a Bluetooth Low Energy connection interval model, in C++.
//
// A BLE link is a schedule, not a pipe. Both sides agree on a connection interval,
// wake at each connection event, exchange a small packet each way, and sleep in
// between. This lab turns that schedule into the two numbers an application feels:
// the goodput, from how many packets fit in an event, and the latency, from how long
// it waits for the next.

#include <cmath>
#include <iomanip>
#include <iostream>

static int failures = 0;
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": "       \
			          << #cond << "\n";                                      \
			++failures;                                                      \
		}                                                                    \
	} while (0)

static constexpr int MIN_INTERVAL_US = 7'500;
static constexpr int MAX_INTERVAL_US = 4'000'000;
static constexpr int INTERVAL_STEP_US = 1'250;
static constexpr int DEFAULT_PAYLOAD = 20;
static constexpr int DLE_PAYLOAD = 251;
static constexpr int PACKET_OVERHEAD = 10;
static constexpr double EVENT_OVERHEAD_US = 150.0;

static bool close(double a, double b, double tol) { return std::abs(a - b) <= tol; }

// Whether an interval is one the standard allows: in range and on the step.
static bool valid_interval(int us) {
	return us >= MIN_INTERVAL_US && us <= MAX_INTERVAL_US && us % INTERVAL_STEP_US == 0;
}

// Air time of one packet in microseconds, overhead included.
static double packet_time_us(int payload, double phy_mbps) {
	return ((payload + PACKET_OVERHEAD) * 8.0) / phy_mbps;
}

// Packets per connection event, a poll and a reply counting as two packet times.
static int packets_per_event(int payload, int interval_us, double phy_mbps) {
	const double budget = interval_us - EVENT_OVERHEAD_US;
	const int n = static_cast<int>(std::floor(budget / (2.0 * packet_time_us(payload, phy_mbps))));
	return n >= 1 ? n : 1;
}

// Goodput in kilobits per second for a payload, an interval, and a rate.
static double throughput_kbps(int payload, int interval_us, double phy_mbps) {
	const int packets = packets_per_event(payload, interval_us, phy_mbps);
	return (packets * payload * 8.0) / (interval_us / 1'000'000.0) / 1000.0;
}

// The wait for one exchange: interval times (slave latency + 1).
static int latency_us(int interval_us, int slave_latency) {
	return interval_us * (slave_latency + 1);
}

int main() {
	std::cout << "lab 29: the BLE connection interval\n";

	// throughput and latency as the interval changes.
	std::cout << "\nBLE link at data length extension (251 bytes), 1M and 2M\n"
	          << "  " << std::setw(10) << "interval" << "  " << std::setw(8) << "latency" << "  "
	          << std::setw(8) << "pkts 1M" << "  " << std::setw(10) << "kbit/s 1M" << "  "
	          << std::setw(8) << "pkts 2M" << "  " << std::setw(10) << "kbit/s 2M" << "\n";
	for (double ms : {7.5, 15.0, 30.0, 50.0, 100.0, 400.0}) {
		const int us = static_cast<int>(ms * 1000.0);
		const double lat = latency_us(us, 0) / 1000.0;
		const int p1 = packets_per_event(DLE_PAYLOAD, us, 1.0);
		const double t1 = throughput_kbps(DLE_PAYLOAD, us, 1.0);
		const int p2 = packets_per_event(DLE_PAYLOAD, us, 2.0);
		const double t2 = throughput_kbps(DLE_PAYLOAD, us, 2.0);
		std::cout << "  " << std::fixed << std::setprecision(1) << std::setw(7) << ms << " ms  "
		          << std::setw(6) << lat << " ms  " << std::setw(8) << p1 << "  " << std::setw(10)
		          << t1 << "  " << std::setw(8) << p2 << "  " << std::setw(10) << t2 << "\n";
	}

	// slave latency adds that many intervals of delay.
	CHECK(latency_us(30'000, 0) == 30'000);
	CHECK(latency_us(7'500, 4) == 37'500);
	CHECK(latency_us(30'000, 4) == 150'000);
	std::cout << "\nslave latency (interval 30 ms) adds that many intervals of delay\n";
	for (int sl : {0, 1, 3, 7}) {
		std::cout << "  slave latency " << sl << ": " << latency_us(30'000, sl) / 1000.0
		          << " ms\n";
	}

	// packet time counts the overhead.
	CHECK(close(packet_time_us(DEFAULT_PAYLOAD, 1.0), 240.0, 1e-9));
	CHECK(close(packet_time_us(DLE_PAYLOAD, 2.0), 1044.0, 1e-9));

	// a faster physical layer carries more.
	{
		const double slow = throughput_kbps(DLE_PAYLOAD, 7'500, 1.0);
		const double fast = throughput_kbps(DLE_PAYLOAD, 7'500, 2.0);
		CHECK(fast > slow);
		CHECK(fast > 700.0);
		std::cout << std::fixed << std::setprecision(1) << "\n  phy 1M " << slow << " kbit/s, 2M "
		          << fast << " kbit/s\n";
	}

	// more packets fit in a longer event, and a longer interval lowers the overhead
	// fraction.
	{
		const int short_n = packets_per_event(DLE_PAYLOAD, 7'500, 2.0);
		const int long_n = packets_per_event(DLE_PAYLOAD, 30'000, 2.0);
		CHECK(long_n > short_n);
		CHECK(short_n >= 1);
		CHECK(throughput_kbps(DLE_PAYLOAD, 30'000, 1.0) >
		      throughput_kbps(DLE_PAYLOAD, 7'500, 1.0));
		std::cout << "  packets -> " << short_n << " at 7.5 ms, " << long_n << " at 30 ms\n";
	}

	// interval legality.
	std::cout << "\ninterval legality\n";
	for (int us : {7'500, 7'501, 1'000, 4'000'000, 4'100'000}) {
		std::cout << "  " << std::setw(9) << us << " us  valid="
		          << (valid_interval(us) ? "true" : "false") << "\n";
	}
	CHECK(valid_interval(MIN_INTERVAL_US));
	CHECK(valid_interval(MAX_INTERVAL_US));
	CHECK(valid_interval(30'000));
	CHECK(!valid_interval(MIN_INTERVAL_US - INTERVAL_STEP_US));
	CHECK(!valid_interval(MAX_INTERVAL_US + INTERVAL_STEP_US));
	CHECK(!valid_interval(7'501));

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
