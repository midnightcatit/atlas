// Lab 33: count the operations, then confirm the growth the theory predicts.
//
// Every routine returns the number of comparisons it made, so the measurement is
// deterministic. Doubling the input and comparing the counts is how the checks test
// the claimed complexity without ever looking at the clock.
//
// Counting operations instead of nanoseconds makes the result exact and not flaky.

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <string>
#include <utility>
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

// Return (index, comparisons). Cost grows with n.
std::pair<int, std::uint64_t> linear_search(const std::vector<int>& items, int target) {
	std::uint64_t comparisons = 0;
	for (std::size_t i = 0; i < items.size(); ++i) {
		++comparisons;
		if (items[i] == target) return {static_cast<int>(i), comparisons};
	}
	return {-1, comparisons};
}

// Return (index, comparisons) over a sorted vector. Cost grows with log n.
std::pair<int, std::uint64_t> binary_search(const std::vector<int>& items, int target) {
	int lo = 0;
	int hi = static_cast<int>(items.size()) - 1;
	std::uint64_t comparisons = 0;
	while (lo <= hi) {
		const int mid = lo + (hi - lo) / 2;
		++comparisons;
		if (items[mid] == target) return {mid, comparisons};
		if (items[mid] < target) {
			lo = mid + 1;
		} else {
			hi = mid - 1;
		}
	}
	return {-1, comparisons};
}

// Return (sorted vector, comparisons). Worst-case cost grows with n squared.
std::pair<std::vector<int>, std::uint64_t> insertion_sort(std::vector<int> a) {
	std::uint64_t comparisons = 0;
	for (std::size_t i = 1; i < a.size(); ++i) {
		const int key = a[i];
		std::size_t j = i;
		while (j > 0) {
			++comparisons;
			if (a[j - 1] > key) {
				a[j] = a[j - 1];
				--j;
			} else {
				break;
			}
		}
		a[j] = key;
	}
	return {a, comparisons};
}

// Merge two sorted runs, counting every comparison.
static std::vector<int> merge_runs(const std::vector<int>& left, const std::vector<int>& right,
                                   std::uint64_t& count) {
	std::vector<int> out;
	out.reserve(left.size() + right.size());
	std::size_t i = 0;
	std::size_t j = 0;
	while (i < left.size() && j < right.size()) {
		++count;
		if (left[i] <= right[j]) {
			out.push_back(left[i++]);
		} else {
			out.push_back(right[j++]);
		}
	}
	out.insert(out.end(), left.begin() + static_cast<std::ptrdiff_t>(i), left.end());
	out.insert(out.end(), right.begin() + static_cast<std::ptrdiff_t>(j), right.end());
	return out;
}

static std::vector<int> merge_sort_rec(const std::vector<int>& a, std::uint64_t& count) {
	if (a.size() <= 1) return a;
	const std::size_t mid = a.size() / 2;
	const std::vector<int> left(a.begin(), a.begin() + static_cast<std::ptrdiff_t>(mid));
	const std::vector<int> right(a.begin() + static_cast<std::ptrdiff_t>(mid), a.end());
	return merge_runs(merge_sort_rec(left, count), merge_sort_rec(right, count), count);
}

// Return (sorted vector, comparisons). Cost grows with n log n.
std::pair<std::vector<int>, std::uint64_t> merge_sort(const std::vector<int>& items) {
	std::uint64_t count = 0;
	return {merge_sort_rec(items, count), count};
}

// One row of the growth report: routine name, counts at n and 2n, and the ratio.
struct Row {
	std::string name;
	std::uint64_t at_n;
	std::uint64_t at_2n;
	double ratio;
};

static std::vector<int> ascending(int n) {
	std::vector<int> v;
	for (int i = 0; i < n; ++i) v.push_back(i);
	return v;
}

static std::vector<int> descending(int n) {
	std::vector<int> v;
	for (int i = n; i > 0; --i) v.push_back(i);
	return v;
}

// Run each routine at n and 2n and report the ratio of comparisons.
std::vector<Row> growth_report(int n) {
	std::vector<Row> rows;
	auto add = [&rows](const std::string& name, std::uint64_t c1, std::uint64_t c2) {
		rows.push_back({name, c1, c2, static_cast<double>(c2) / static_cast<double>(c1)});
	};
	add("linear search", linear_search(ascending(n), -1).second,
	    linear_search(ascending(2 * n), -1).second);
	add("binary search", binary_search(ascending(n), -1).second,
	    binary_search(ascending(2 * n), -1).second);
	add("insertion sort", insertion_sort(descending(n)).second,
	    insertion_sort(descending(2 * n)).second);
	add("merge sort", merge_sort(descending(n)).second, merge_sort(descending(2 * n)).second);
	return rows;
}

int main() {
	std::cout << "lab 33: count the operations, then confirm the growth\n";

	// The demo: the measured growth, so the predicted classes are visible.
	{
		std::cout << "comparisons at n and 2n, and the ratio:\n";
		std::cout << "  " << std::setw(16) << std::left << "routine" << std::setw(10)
		          << std::right << "n" << std::setw(10) << "2n" << std::setw(8) << "ratio"
		          << "\n";
		for (const Row& r : growth_report(512)) {
			std::cout << "  " << std::setw(16) << std::left << r.name << std::setw(10)
			          << std::right << r.at_n << std::setw(10) << r.at_2n << std::setw(8)
			          << std::fixed << std::setprecision(2) << r.ratio << "\n";
		}
		std::cout << "\nlinear ~2, binary ~+1, quadratic ~4, n log n ~2 plus a little\n";
	}

	// Linear search is linear.
	{
		const std::uint64_t c1 = linear_search(ascending(2000), -1).second;
		const std::uint64_t c2 = linear_search(ascending(4000), -1).second;
		const double ratio = static_cast<double>(c2) / static_cast<double>(c1);
		CHECK(ratio >= 1.8 && ratio <= 2.2);
	}

	// Binary search is logarithmic: one extra halving per doubling.
	{
		const std::uint64_t c1 = binary_search(ascending(1024), -1).second;
		const std::uint64_t c2 = binary_search(ascending(2048), -1).second;
		CHECK(c2 - c1 >= 1 && c2 - c1 <= 2);
	}

	// Insertion sort is quadratic.
	{
		const std::uint64_t c1 = insertion_sort(descending(400)).second;
		const std::uint64_t c2 = insertion_sort(descending(800)).second;
		const double ratio = static_cast<double>(c2) / static_cast<double>(c1);
		CHECK(ratio >= 3.5 && ratio <= 4.5);
	}

	// Merge sort is n log n, and it sorts.
	{
		auto [sa, c1] = merge_sort(descending(1024));
		auto [sb, c2] = merge_sort(descending(2048));
		bool a_sorted = sa.size() == 1024;
		bool b_sorted = sb.size() == 2048;
		for (int i = 0; i < 1024 && a_sorted; ++i) a_sorted = sa[i] == i + 1;
		for (int i = 0; i < 2048 && b_sorted; ++i) b_sorted = sb[i] == i + 1;
		CHECK(a_sorted);
		CHECK(b_sorted);
		const double ratio = static_cast<double>(c2) / static_cast<double>(c1);
		CHECK(ratio >= 2.0 && ratio <= 2.6);
	}
	std::cout << "ratios: linear ~2, binary +1, insertion ~4, merge ~2 plus a little\n";

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
