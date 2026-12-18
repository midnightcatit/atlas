// Lab 26: a sampler and an amplitude modulation chain, in C++.
//
// A radio link starts by turning a continuous signal into samples and ends by
// turning samples back into a signal. This lab does the plainest version: sample a
// sine, modulate a message onto a carrier by moving its amplitude, and recover the
// message by mixing the signal back down and smoothing off the carrier. The math is
// the point, so the checks pin the samples and the recovered envelope, not a print.

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstddef>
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

static constexpr double SPEED_OF_LIGHT = 299792458.0;
static constexpr double kPi = 3.14159265358979323846;

static bool close(double a, double b, double tol) { return std::abs(a - b) <= tol; }

// Sample a sine of freq hertz at rate samples per second for count samples.
static std::vector<double> sample_sine(double freq, double rate, int count) {
	std::vector<double> out;
	out.reserve(static_cast<std::size_t>(count));
	for (int n = 0; n < count; ++n) {
		out.push_back(std::sin(2.0 * kPi * freq * (n / rate)));
	}
	return out;
}

// The wavelength in metres of a wave at freq hertz.
static double wavelength(double freq) { return SPEED_OF_LIGHT / freq; }

// Amplitude modulate a message onto a carrier: amplitude becomes 1 + depth * m.
static std::vector<double> am_modulate(const std::vector<double>& message, double carrier,
                                       double rate, double depth) {
	std::vector<double> out;
	out.reserve(message.size());
	for (std::size_t n = 0; n < message.size(); ++n) {
		out.push_back((1.0 + depth * message[n]) *
		              std::cos(2.0 * kPi * carrier * (static_cast<double>(n) / rate)));
	}
	return out;
}

// Recover a message by coherent detection: mix down, average a centered carrier
// period to drop the doubled term, then undo the 1 + depth * m scaling.
static std::vector<double> am_demodulate(const std::vector<double>& signal, double carrier,
                                         double rate, double depth) {
	assert(depth != 0.0 && "depth must be non-zero to undo the scaling");
	const int period = std::max(1, static_cast<int>(std::lround(rate / carrier)));
	const int half = period / 2;
	const int n = static_cast<int>(signal.size());
	std::vector<double> out;
	out.reserve(static_cast<std::size_t>(n));
	for (int i = 0; i < n; ++i) {
		const int start = std::max(0, i - half);
		const int end = std::min(n - 1, start + period - 1);
		double acc = 0.0;
		for (int j = start; j <= end; ++j) {
			acc += signal[j] * std::cos(2.0 * kPi * carrier * (j / rate));
		}
		const int count = end - start + 1;
		const double mixed = acc / count;  // about (1 + depth * m) / 2
		out.push_back((2.0 * mixed - 1.0) / depth);
	}
	return out;
}

// How many bits one symbol carries for a constellation of order points.
static int bits_per_symbol(int order) {
	assert(order > 0 && (order & (order - 1)) == 0 && "the order must be a power of two");
	int bits = 0;
	while ((1 << bits) < order) {
		++bits;
	}
	return bits;
}

int main() {
	std::cout << "lab 26: a sampler and an AM chain\n";

	// the sampler matches the sine at known phases.
	{
		const auto s = sample_sine(1.0, 4.0, 4);
		CHECK(close(s[0], 0.0, 1e-9));
		CHECK(close(s[1], 1.0, 1e-9));
		CHECK(close(s[2], 0.0, 1e-9));
		CHECK(close(s[3], -1.0, 1e-9));
		std::cout << "\nsampler (one cycle at four samples)\n  [";
		for (std::size_t i = 0; i < s.size(); ++i) {
			std::cout << std::fixed << std::setprecision(3) << (std::abs(s[i]) < 1e-9 ? 0.0 : s[i])
			          << (i + 1 < s.size() ? ", " : "");
		}
		std::cout << "]\n";
	}

	// the wavelength follows the speed of light.
	CHECK(close(wavelength(2.4e9), SPEED_OF_LIGHT / 2.4e9, 1e-9));
	CHECK(close(wavelength(2.4e9), 0.124, 0.001));
	std::cout << "\nwavelength\n";
	for (const auto& [label, f] : std::vector<std::pair<std::string, double>>{
	         {"FM broadcast", 100e6}, {"WiFi 2.4 GHz", 2.4e9}, {"WiFi 5 GHz", 5.18e9}}) {
		std::cout << "  " << std::left << std::setw(14) << label << std::right << std::fixed
		          << std::setprecision(1) << std::setw(8) << f / 1e6 << " MHz  ->  "
		          << std::setprecision(2) << std::setw(6) << wavelength(f) * 100.0 << " cm\n";
	}

	// a zero message leaves the plain carrier.
	{
		const double rate = 8000.0, carrier = 500.0, depth = 0.9;
		const auto signal = am_modulate(std::vector<double>(64, 0.0), carrier, rate, depth);
		bool ok = true;
		for (int n = 0; n < 64; ++n) {
			const double expected = std::cos(2.0 * kPi * carrier * (n / rate));
			ok = ok && close(signal[n], expected, 1e-9);
		}
		CHECK(ok);
		std::cout << "\n  zero message -> plain carrier\n";
	}

	// a constant message shows up in the envelope at the depth it was set.
	{
		const double rate = 8000.0, carrier = 500.0, depth = 0.8;
		const auto signal = am_modulate(std::vector<double>(800, 0.5), carrier, rate, depth);
		const auto recovered = am_demodulate(signal, carrier, rate, depth);
		bool ok = true;
		for (std::size_t i = 16; i < recovered.size() - 16; ++i) {
			ok = ok && close(recovered[i], 0.5, 0.02);
		}
		CHECK(ok);
		std::cout << "  constant 0.5 -> recovered at 0.5\n";
	}

	// a sine message is recovered within tolerance.
	{
		const double rate = 8000.0, carrier = 500.0, depth = 0.9;
		const int count = 800;
		std::vector<double> message;
		for (int n = 0; n < count; ++n) {
			message.push_back(std::sin(2.0 * kPi * 100.0 * (n / rate)));
		}
		const auto signal = am_modulate(message, carrier, rate, depth);
		const auto recovered = am_demodulate(signal, carrier, rate, depth);
		double worst = 0.0;
		for (int n = 16; n < count - 16; ++n) {
			worst = std::max(worst, std::abs(recovered[n] - message[n]));
		}
		CHECK(worst < 0.2);
		std::cout << std::fixed << std::setprecision(4)
		          << "  sine message -> worst recovered error " << worst << "\n";
	}

	// the symbol count sets the bits per symbol.
	CHECK(bits_per_symbol(2) == 1);
	CHECK(bits_per_symbol(4) == 2);
	CHECK(bits_per_symbol(16) == 4);
	CHECK(bits_per_symbol(256) == 8);
	std::cout << "\nbits per symbol\n";
	for (int order : {2, 4, 16, 64, 256}) {
		std::cout << "  " << std::setw(3) << order << "-QAM -> " << bits_per_symbol(order)
		          << " bits/symbol\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
