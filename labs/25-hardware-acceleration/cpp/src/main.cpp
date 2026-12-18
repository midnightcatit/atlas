// Lab 19: a batching model for an accelerator and a pipeline stage model.
//
// An accelerator pays a fixed launch cost once per batch and a small per-item
// cost, so the fixed overhead is shared across the batch and the per-item
// overhead falls as the batch grows. A hardware pipeline instead pays a fixed
// per-stage latency for every item, which is what makes its latency
// deterministic.

#include <cassert>
#include <cmath>
#include <cstddef>
#include <iostream>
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

// How many fixed-size batches a stream of `items` needs. Zero items is zero
// batches.
std::size_t batch_count(std::size_t items, std::size_t batch_size) {
	assert(batch_size > 0 && "batch size must be positive");
	return (items + batch_size - 1) / batch_size;
}

// Total time in microseconds for `items` served in batches of `batch_size`, with
// `launch_us` paid once per batch and `per_item_us` per item.
double total_time_us(std::size_t items, std::size_t batch_size, double launch_us,
                     double per_item_us) {
	return static_cast<double>(batch_count(items, batch_size)) * launch_us +
	       static_cast<double>(items) * per_item_us;
}

// Items per microsecond over a total time. Zero when the time is zero.
double throughput(std::size_t items, double total_time_us) {
	if (total_time_us == 0.0) {
		return 0.0;
	}
	return static_cast<double>(items) / total_time_us;
}

// The launch cost each item carries in a batch of this size.
double per_item_overhead_us(std::size_t batch_size, double launch_us) {
	assert(batch_size > 0 && "batch size must be positive");
	return launch_us / static_cast<double>(batch_size);
}

// The fixed latency of a pipeline, the sum of its stage latencies.
double pipeline_latency_us(const std::vector<double>& stages) {
	double total = 0.0;
	for (auto s : stages) {
		total += s;
	}
	return total;
}

static bool close(double a, double b) { return std::fabs(a - b) < 1e-9; }

int main() {
	std::cout << "lab 19: the batching model and the pipeline latency\n";

	// batch count rounds up.
	{
		CHECK(batch_count(0, 8) == 0);
		CHECK(batch_count(1, 8) == 1);
		CHECK(batch_count(8, 8) == 1);
		CHECK(batch_count(9, 8) == 2);
		CHECK(batch_count(64, 8) == 8);
		std::cout << "  batch_count -> 0,1,1,2,8\n";
	}

	// total time is launch per batch plus per item.
	{
		// 20 items in batches of 8 is 3 batches; 3 launches plus 20 item costs.
		const double t = total_time_us(20, 8, 5.0, 0.05);
		CHECK(close(t, 3.0 * 5.0 + 20.0 * 0.05));
		std::cout << "  total_time(20,8) -> " << t << " us\n";
	}

	// the launch is paid once per batch, not per item.
	{
		// One batch of 32 pays one launch; 32 batches of 1 pay 32 launches.
		const double batched = total_time_us(32, 32, 5.0, 0.0);
		const double single = total_time_us(32, 1, 5.0, 0.0);
		CHECK(close(batched, 5.0));
		CHECK(close(single, 160.0));
		std::cout << "  launch -> 5 us batched vs 160 us unbatched\n";
	}

	// per-item overhead falls as the batch grows.
	{
		const double small = per_item_overhead_us(1, 5.0);
		const double large = per_item_overhead_us(64, 5.0);
		CHECK(large < small);
		CHECK(close(large, 5.0 / 64.0));
		std::cout << "  overhead(64) -> " << large << " us/item\n";
	}

	// throughput rises with a larger batch.
	{
		const std::size_t n = 4096;
		const double small = throughput(n, total_time_us(n, 1, 5.0, 0.05));
		const double large = throughput(n, total_time_us(n, 256, 5.0, 0.05));
		CHECK(large > small);
		std::cout << "  throughput -> " << large << " > " << small << " items/us\n";
	}

	// a pipeline latency is the sum of its stages.
	{
		const std::vector<double> stages{0.05, 0.08, 0.12, 0.03};
		CHECK(close(pipeline_latency_us(stages), 0.28));
		std::cout << "  pipeline -> 0.28 us\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
