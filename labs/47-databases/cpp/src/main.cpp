// Lab 37: a tiny query engine over rows, with and without an index.
//
// A table holds rows. A sequential scan reads every row and keeps the ones that
// match, which costs one comparison per row. A sorted index holds the row offsets in
// key order, so an equality lookup binary-searches to the first match and walks the
// equal keys, which costs a handful of comparisons plus the matches. A small planner
// rule chooses between them from an estimate of how many rows will match, which is
// why the plan, not the query text, decides the cost.
//
// The store is an in-memory vector, which is what a table is under the engine, so the
// comparison counts are the real ones and not a model of them.

#include <algorithm>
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

const std::string ID = "id";
const std::string AGE = "age";

const std::string SEQ_SCAN = "seq_scan";
const std::string INDEX_SCAN = "index_scan";

// One record: a key, a name, and a number to filter on.
struct Row {
	int id;
	std::string name;
	int age;
};

// The value of a row in the column the query names.
static int key(const Row& row, const std::string& col) {
	return col == ID ? row.id : row.age;
}

// A table: a list of rows, in insertion order.
class Table {
public:
	explicit Table(std::vector<Row> rows) : rows_(std::move(rows)) {}
	std::size_t size() const { return rows_.size(); }
	const Row& at(std::size_t i) const { return rows_[i]; }

	// Read every row, keep the matches, count one comparison per row.
	std::pair<std::vector<int>, int> scan_eq(const std::string& col, int value) const {
		std::vector<int> hits;
		int comparisons = 0;
		for (std::size_t i = 0; i < rows_.size(); ++i) {
			++comparisons;
			if (key(rows_[i], col) == value) hits.push_back(static_cast<int>(i));
		}
		return {hits, comparisons};
	}

private:
	std::vector<Row> rows_;
};

// A sorted index over one column: the row offsets, ordered by that column's key.
class SortedIndex {
public:
	// Build the index by sorting row offsets by key. The sort is stable, so rows
	// with equal keys stay in table order and a lookup matches a scan.
	static SortedIndex build(const Table& table, const std::string& col) {
		std::vector<int> order(table.size());
		for (std::size_t i = 0; i < table.size(); ++i) order[i] = static_cast<int>(i);
		std::stable_sort(order.begin(), order.end(), [&table, &col](int a, int b) {
			return key(table.at(static_cast<std::size_t>(a)), col) <
			       key(table.at(static_cast<std::size_t>(b)), col);
		});
		return SortedIndex(col, std::move(order));
	}

	const std::string& col() const { return col_; }
	std::vector<int> order_list() const { return order_; }

	// Binary search for the first key not less than value, then walk the equal keys.
	// Every key comparison is counted, including the ones that end it.
	std::pair<std::vector<int>, int> lookup(const Table& table, int value) const {
		std::size_t lo = 0;
		std::size_t hi = order_.size();
		int comparisons = 0;
		while (lo < hi) {
			++comparisons;
			const std::size_t mid = lo + (hi - lo) / 2;
			if (key(table.at(static_cast<std::size_t>(order_[mid])), col_) < value) {
				lo = mid + 1;
			} else {
				hi = mid;
			}
		}
		std::vector<int> hits;
		std::size_t i = lo;
		while (i < order_.size()) {
			++comparisons;
			if (key(table.at(static_cast<std::size_t>(order_[i])), col_) == value) {
				hits.push_back(order_[i]);
				++i;
			} else {
				break;
			}
		}
		return {hits, comparisons};
	}

private:
	SortedIndex(std::string col, std::vector<int> order)
	    : col_(std::move(col)), order_(std::move(order)) {}

	std::string col_;
	std::vector<int> order_;
};

// A crude planner rule: the index wins when the estimate is a small fraction of the
// table. The quarter is illustrative; a real planner compares actual costs.
bool index_helps(int rows, int estimate_match) { return estimate_match * 4 < rows; }

struct Plan {
	std::string name;
	std::vector<int> hits;
	int comparisons;
};

// Choose a plan from the estimate and run it.
Plan execute(const Table& table, const SortedIndex& index, int value, int estimate_match) {
	if (index_helps(static_cast<int>(table.size()), estimate_match)) {
		auto [hits, comparisons] = index.lookup(table, value);
		return {INDEX_SCAN, hits, comparisons};
	}
	auto [hits, comparisons] = table.scan_eq(index.col(), value);
	return {SEQ_SCAN, hits, comparisons};
}

static Table sample() {
	return Table({
	    {1, "ada", 30},
	    {2, "bob", 25},
	    {3, "cy", 30},
	    {4, "dee", 41},
	    {5, "eve", 30},
	});
}

static Table large() {
	std::vector<Row> rows;
	for (int i = 0; i < 1000; ++i) rows.push_back({i, "x", i % 50});
	return Table(std::move(rows));
}

int main() {
	std::cout << "lab 37: a scan and an index over the same table\n";

	// A scan returns the matching rows, counted by hand.
	{
		Table t = sample();
		CHECK(t.scan_eq(AGE, 30).first == std::vector<int>({0, 2, 4}));
		CHECK(t.scan_eq(AGE, 30).second == 5);
		CHECK(t.scan_eq(ID, 3).first == std::vector<int>({2}));
		CHECK(t.scan_eq(AGE, 99).first == std::vector<int>({}));
	}

	// The index orders rows by key and agrees with the scan.
	{
		Table t = sample();
		SortedIndex idx = SortedIndex::build(t, AGE);
		CHECK(idx.order_list() == std::vector<int>({1, 0, 2, 4, 3}));
		bool agree = true;
		for (int value : {25, 30, 41, 99}) {
			agree = agree && idx.lookup(t, value).first == t.scan_eq(AGE, value).first;
		}
		CHECK(agree);
	}

	// The index touches fewer rows on a large table.
	{
		Table t = large();
		SortedIndex idx = SortedIndex::build(t, AGE);
		auto [scan_hits, scan_cmp] = t.scan_eq(AGE, 7);
		auto [idx_hits, idx_cmp] = idx.lookup(t, 7);
		CHECK(idx_hits == scan_hits);
		CHECK(scan_cmp == 1000);
		CHECK(idx_cmp < scan_cmp);
	}

	// The planner uses the index only when it is selective.
	{
		CHECK(index_helps(1000, 20));
		CHECK(!index_helps(5, 3));

		Table t = sample();
		SortedIndex idx = SortedIndex::build(t, AGE);
		Plan not_selective = execute(t, idx, 30, 3);
		CHECK(not_selective.name == SEQ_SCAN);
		CHECK(not_selective.hits == std::vector<int>({0, 2, 4}));

		Table big = large();
		SortedIndex bidx = SortedIndex::build(big, AGE);
		Plan selective = execute(big, bidx, 7, 20);
		CHECK(selective.name == INDEX_SCAN);
		CHECK(selective.comparisons < 1000);
	}

	// The demo: counts and the plan choice for a small and a large table.
	{
		Table t = sample();
		SortedIndex idx = SortedIndex::build(t, AGE);
		std::cout << "small table, five rows, query age == 30\n";
		std::cout << "  index order (row offsets by age):";
		for (int i : idx.order_list()) std::cout << " " << i;
		std::cout << "\n";
		auto [scan_hits, scan_cmp] = t.scan_eq(AGE, 30);
		auto [idx_hits, idx_cmp] = idx.lookup(t, 30);
		std::cout << "  scan  -> rows " << scan_hits.size() << ", " << scan_cmp
		          << " comparisons\n";
		std::cout << "  index -> rows " << idx_hits.size() << ", " << idx_cmp
		          << " comparisons\n";
		std::cout << "  planner (estimate 3 of 5): " << execute(t, idx, 30, 3).name << "\n";

		Table big = large();
		SortedIndex bidx = SortedIndex::build(big, AGE);
		std::cout << "\nlarge table, 1000 rows, query age == 7\n";
		auto [bscan_hits, bscan_cmp] = big.scan_eq(AGE, 7);
		auto [bidx_hits, bidx_cmp] = bidx.lookup(big, 7);
		std::cout << "  scan  -> " << bscan_hits.size() << " rows, " << bscan_cmp
		          << " comparisons\n";
		std::cout << "  index -> " << bidx_hits.size() << " rows, " << bidx_cmp
		          << " comparisons\n";
		std::cout << "  index_helps(1000, 20): " << (index_helps(1000, 20) ? "true" : "false")
		          << "\n";
		std::cout << "  planner (estimate 20 of 1000): " << execute(big, bidx, 7, 20).name
		          << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
