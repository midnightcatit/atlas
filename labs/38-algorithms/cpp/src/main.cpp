// Lab 32: a hash map, a balanced tree, and a graph search, written out.
//
// The hash map uses separate chaining and grows when the load factor is too high.
// The tree is an AVL tree: it rebalances with rotations and keeps its height
// logarithmic even for sorted inserts. The graph search runs breadth-first with a
// queue and depth-first with a stack over one adjacency list.
//
// Everything is standard-library and in memory, so the costs the module talks about
// are counts you can read, not timings you have to trust.

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <map>
#include <memory>
#include <queue>
#include <stdexcept>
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

// FNV-1a over a key's bytes, so bucket placement is reproducible.
static std::uint64_t fnv1a(const std::string& key) {
	std::uint64_t h = 0xCBF29CE484222325ull;
	for (unsigned char b : key) {
		h ^= b;
		h *= 0x100000001B3ull;
	}
	return h;
}

// A hash table with separate chaining and a load-factor bound.
class HashMap {
public:
	explicit HashMap(std::size_t capacity = 8) : buckets_(capacity) {}

	std::size_t size() const { return size_; }
	std::size_t bucket_count() const { return buckets_.size(); }
	double load_factor() const {
		return static_cast<double>(size_) / static_cast<double>(buckets_.size());
	}

	void put(const std::string& key, long value) {
		auto& bucket = buckets_[index(key)];
		for (auto& entry : bucket) {
			if (entry.first == key) {
				entry.second = value;
				return;
			}
		}
		bucket.emplace_back(key, value);
		++size_;
		if (load_factor() > 0.75) {
			resize(buckets_.size() * 2);
		}
	}

	// The value for key, or a throw when it is absent.
	long get(const std::string& key) const {
		for (const auto& entry : buckets_[index(key)]) {
			if (entry.first == key) return entry.second;
		}
		throw std::out_of_range(key);
	}

	// True when the key was present and removed.
	bool remove(const std::string& key) {
		auto& bucket = buckets_[index(key)];
		for (auto it = bucket.begin(); it != bucket.end(); ++it) {
			if (it->first == key) {
				bucket.erase(it);
				--size_;
				return true;
			}
		}
		return false;
	}

private:
	std::size_t index(const std::string& key) const {
		return static_cast<std::size_t>(fnv1a(key) % buckets_.size());
	}

	void resize(std::size_t capacity) {
		std::vector<std::vector<std::pair<std::string, long>>> old = std::move(buckets_);
		buckets_.assign(capacity, {});
		size_ = 0;
		for (auto& bucket : old) {
			for (auto& entry : bucket) {
				put(entry.first, entry.second);
			}
		}
	}

	std::vector<std::vector<std::pair<std::string, long>>> buckets_;
	std::size_t size_ = 0;
};

// An AVL node: key, value, two children, and its subtree height.
struct AvlNode {
	int key;
	int value;
	std::unique_ptr<AvlNode> left;
	std::unique_ptr<AvlNode> right;
	int height = 1;
	AvlNode(int k, int v) : key(k), value(v) {}
};

static int height_of(const AvlNode* node) { return node ? node->height : 0; }

static void reheight(AvlNode* node) {
	node->height = 1 + std::max(height_of(node->left.get()), height_of(node->right.get()));
}

// A self-balancing binary search tree, kept balanced by rotations.
class AvlTree {
public:
	void insert(int key, int value) { root_ = insert(std::move(root_), key, value); }
	int height() const { return height_of(root_.get()); }

	// A pointer to the value for key, or null when absent.
	const int* get(int key) const {
		const AvlNode* node = root_.get();
		while (node) {
			if (key == node->key) return &node->value;
			node = key < node->key ? node->left.get() : node->right.get();
		}
		return nullptr;
	}

	std::vector<int> inorder() const {
		std::vector<int> out;
		inorder(root_.get(), out);
		return out;
	}

private:
	static std::unique_ptr<AvlNode> rotate_right(std::unique_ptr<AvlNode> y) {
		std::unique_ptr<AvlNode> x = std::move(y->left);
		y->left = std::move(x->right);
		x->right = std::move(y);
		reheight(x->right.get());
		reheight(x.get());
		return x;
	}

	static std::unique_ptr<AvlNode> rotate_left(std::unique_ptr<AvlNode> x) {
		std::unique_ptr<AvlNode> y = std::move(x->right);
		x->right = std::move(y->left);
		y->left = std::move(x);
		reheight(y->left.get());
		reheight(y.get());
		return y;
	}

	static std::unique_ptr<AvlNode> rebalance(std::unique_ptr<AvlNode> node) {
		reheight(node.get());
		const int balance = height_of(node->left.get()) - height_of(node->right.get());
		if (balance > 1) {
			if (height_of(node->left->left.get()) < height_of(node->left->right.get())) {
				node->left = rotate_left(std::move(node->left));
			}
			return rotate_right(std::move(node));
		}
		if (balance < -1) {
			if (height_of(node->right->right.get()) < height_of(node->right->left.get())) {
				node->right = rotate_right(std::move(node->right));
			}
			return rotate_left(std::move(node));
		}
		return node;
	}

	static std::unique_ptr<AvlNode> insert(std::unique_ptr<AvlNode> node, int key, int value) {
		if (!node) return std::make_unique<AvlNode>(key, value);
		if (key < node->key) {
			node->left = insert(std::move(node->left), key, value);
		} else if (key > node->key) {
			node->right = insert(std::move(node->right), key, value);
		} else {
			node->value = value;
			return node;
		}
		return rebalance(std::move(node));
	}

	static void inorder(const AvlNode* node, std::vector<int>& out) {
		if (!node) return;
		inorder(node->left.get(), out);
		out.push_back(node->key);
		inorder(node->right.get(), out);
	}

	std::unique_ptr<AvlNode> root_;
};

using Graph = std::map<std::string, std::vector<std::string>>;

// Breadth-first visit order from start, over an adjacency list.
std::vector<std::string> bfs(const Graph& adj, const std::string& start) {
	std::vector<std::string> order;
	std::map<std::string, bool> seen;
	std::queue<std::string> q;
	seen[start] = true;
	q.push(start);
	while (!q.empty()) {
		const std::string v = q.front();
		q.pop();
		order.push_back(v);
		auto it = adj.find(v);
		if (it == adj.end()) continue;
		for (const std::string& w : it->second) {
			if (!seen.count(w)) {
				seen[w] = true;
				q.push(w);
			}
		}
	}
	return order;
}

// Depth-first visit order from start, over an adjacency list.
std::vector<std::string> dfs(const Graph& adj, const std::string& start) {
	std::vector<std::string> order;
	std::map<std::string, bool> seen;
	std::vector<std::string> stack{start};
	while (!stack.empty()) {
		const std::string v = stack.back();
		stack.pop_back();
		if (seen.count(v)) continue;
		seen[v] = true;
		order.push_back(v);
		auto it = adj.find(v);
		if (it == adj.end()) continue;
		for (auto rit = it->second.rbegin(); rit != it->second.rend(); ++rit) {
			if (!seen.count(*rit)) stack.push_back(*rit);
		}
	}
	return order;
}

static Graph sample_graph() {
	return {
	    {"A", {"B", "C"}}, {"B", {"D", "E"}}, {"C", {"F"}},
	    {"D", {}},         {"E", {"G"}},       {"F", {}},
	    {"G", {}},
	};
}

int main() {
	std::cout << "lab 32: a hash map, a balanced tree, and a graph search\n";

	// The demo: a map that grows, a tree kept short, and two traversals.
	{
		HashMap m(4);
		for (int i = 0; i < 20; ++i) {
			m.put("key-" + std::to_string(i), static_cast<long>(i) * i);
		}
		std::cout << "hash map: " << m.size() << " keys in " << m.bucket_count()
		          << " buckets, load " << m.load_factor() << "\n";
		std::cout << "  key-7 -> " << m.get("key-7") << "\n";
		CHECK(m.size() == 20);
		CHECK(m.get("key-7") == 49);
		CHECK(m.load_factor() <= 0.75);
	}

	// Round-trip and overwrite.
	{
		HashMap m;
		m.put("cat", 1);
		m.put("dog", 2);
		CHECK(m.get("cat") == 1);
		m.put("cat", 9);
		CHECK(m.get("cat") == 9);
		CHECK(m.size() == 2);
	}

	// Growth survives the resize, and remove then get raises.
	{
		HashMap m(4);
		for (int i = 0; i < 100; ++i) {
			m.put(std::to_string(i), static_cast<long>(i) * i);
		}
		CHECK(m.size() == 100);
		CHECK(m.load_factor() <= 0.75);
		bool all_ok = true;
		for (int i = 0; i < 100; ++i) {
			all_ok = all_ok && m.get(std::to_string(i)) == static_cast<long>(i) * i;
		}
		CHECK(all_ok);

		m.put("a", 1);
		CHECK(m.remove("a"));
		CHECK(m.size() == 100);
		bool raised = false;
		try {
			(void)m.get("a");
		} catch (const std::out_of_range&) {
			raised = true;
		}
		CHECK(raised);
		std::cout << "hash map stress -> 100 keys, load " << m.load_factor() << "\n";
	}

	// Sorted inserts stay sorted and short.
	{
		AvlTree t;
		const int n = 1000;
		for (int i = 0; i < n; ++i) t.insert(i, i);
		std::vector<int> expected;
		for (int i = 0; i < n; ++i) expected.push_back(i);
		CHECK(t.inorder() == expected);
		// A plain binary search tree with sorted inserts would have height n.
		const int bound = static_cast<int>(std::ceil(1.44 * std::log2(n + 2.0) - 0.33)) + 1;
		CHECK(t.height() <= bound);
		std::cout << "avl tree: inserted 0..999 in order, height " << t.height()
		          << " (was 1000 without balancing)\n";
	}

	// Get and balance after middle inserts.
	{
		AvlTree t;
		for (int k : {5, 3, 8, 1, 4, 7, 9, 2, 6}) t.insert(k, k);
		const int* v = t.get(6);
		CHECK(v != nullptr && *v == 6);
		std::vector<int> expected{1, 2, 3, 4, 5, 6, 7, 8, 9};
		CHECK(t.inorder() == expected);
		CHECK(t.height() <= 4);
		std::cout << "  in-order:";
		for (int k : t.inorder()) std::cout << " " << k;
		std::cout << "\n";
	}

	// Two traversals of one graph, in a fixed order.
	{
		Graph g = sample_graph();
		std::vector<std::string> expect_bfs{"A", "B", "C", "D", "E", "F", "G"};
		std::vector<std::string> expect_dfs{"A", "B", "D", "E", "G", "C", "F"};
		CHECK(bfs(g, "A") == expect_bfs);
		CHECK(dfs(g, "A") == expect_dfs);
		std::cout << "bfs from A:";
		for (const auto& v : bfs(g, "A")) std::cout << " " << v;
		std::cout << "\ndfs from A:";
		for (const auto& v : dfs(g, "A")) std::cout << " " << v;
		std::cout << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
