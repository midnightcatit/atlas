// Lab 23: market microstructure and order books, in C++.
//
// A limit order book is two sorted lists of resting orders with a rule for who
// fills first. This lab builds the book: a price-level map for each side, holding
// orders in arrival order, with add, cancel, and the top-of-book queries a reader
// needs. Prices are integer ticks, so there is no floating-point drift in the book.

#include <iostream>
#include <map>
#include <optional>
#include <string>
#include <unordered_map>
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

// A resting order. seq is its arrival number, which sets time priority.
struct Order {
	int id = 0;
	std::string side;  // "buy" or "sell"
	int price = 0;     // in ticks
	int qty = 0;
	int seq = 0;
};

// A limit order book with price levels and FIFO order at each level.
class OrderBook {
public:
	// Add a resting order. Later orders at the same price queue behind earlier ones.
	Order add(int order_id, const std::string& side, int price, int qty) {
		++seq_;
		Order order{order_id, side, price, qty, seq_};
		std::map<int, std::vector<Order>>& book = (side == "buy") ? bids_ : asks_;
		book[price].push_back(order);
		by_id_[order_id] = order;
		return order;
	}

	// Remove an order. Returns false if it is not in the book.
	bool cancel(int order_id) {
		auto it = by_id_.find(order_id);
		if (it == by_id_.end()) {
			return false;
		}
		const Order order = it->second;
		by_id_.erase(it);
		std::map<int, std::vector<Order>>& book = (order.side == "buy") ? bids_ : asks_;
		auto level_it = book.find(order.price);
		if (level_it != book.end()) {
			std::vector<Order>& level = level_it->second;
			for (auto vit = level.begin(); vit != level.end(); ++vit) {
				if (vit->id == order_id) {
					level.erase(vit);
					break;
				}
			}
			if (level.empty()) {
				book.erase(level_it);
			}
		}
		return true;
	}

	// The highest buy price, or nullopt if there are no bids.
	std::optional<int> best_bid() const {
		if (bids_.empty()) {
			return std::nullopt;
		}
		return bids_.rbegin()->first;
	}

	// The lowest sell price, or nullopt if there are no asks.
	std::optional<int> best_ask() const {
		if (asks_.empty()) {
			return std::nullopt;
		}
		return asks_.begin()->first;
	}

	// The gap between best bid and best ask, or nullopt if a side is empty.
	std::optional<int> spread() const {
		const auto bid = best_bid();
		const auto ask = best_ask();
		if (!bid || !ask) {
			return std::nullopt;
		}
		return *ask - *bid;
	}

	// Halfway between best bid and best ask.
	std::optional<double> midpoint() const {
		const auto bid = best_bid();
		const auto ask = best_ask();
		if (!bid || !ask) {
			return std::nullopt;
		}
		return (*bid + *ask) / 2.0;
	}

	// Total resting quantity at a price on a side.
	int depth(const std::string& side, int price) const {
		const std::map<int, std::vector<Order>>& book = (side == "buy") ? bids_ : asks_;
		auto it = book.find(price);
		if (it == book.end()) {
			return 0;
		}
		int total = 0;
		for (const Order& o : it->second) {
			total += o.qty;
		}
		return total;
	}

	// The orders at a level, in time priority order.
	std::vector<Order> level_orders(const std::string& side, int price) const {
		const std::map<int, std::vector<Order>>& book = (side == "buy") ? bids_ : asks_;
		auto it = book.find(price);
		if (it == book.end()) {
			return {};
		}
		return it->second;
	}

private:
	std::map<int, std::vector<Order>> bids_;
	std::map<int, std::vector<Order>> asks_;
	std::unordered_map<int, Order> by_id_;
	int seq_ = 0;
};

static std::string show(const std::optional<int>& v) { return v ? std::to_string(*v) : "none"; }

int main() {
	std::cout << "lab 23: the limit order book\n";

	OrderBook book;
	book.add(1, "buy", 9999, 500);
	book.add(2, "buy", 9998, 900);
	book.add(3, "buy", 9997, 1500);
	book.add(4, "sell", 10001, 300);
	book.add(5, "sell", 10002, 800);
	book.add(6, "sell", 10003, 1200);

	// best bid and ask track the extremes.
	CHECK(book.best_bid() == 9999);
	CHECK(book.best_ask() == 10001);
	CHECK(book.spread() == 2);
	CHECK(book.midpoint() == 10000.0);
	std::cout << "Top of book\n"
	          << "  best bid " << show(book.best_bid()) << " x "
	          << book.depth("buy", 9999) << "\n"
	          << "  best ask " << show(book.best_ask()) << " x "
	          << book.depth("sell", 10001) << "\n"
	          << "  spread " << show(book.spread()) << "  midpoint " << *book.midpoint() << "\n";

	// cancelling the order that sets the best bid moves the top down.
	std::cout << "\nCancel the order setting the best bid (id 1)\n";
	CHECK(book.cancel(1) == true);
	CHECK(book.best_bid() == 9998);
	std::cout << "  best bid is now " << show(book.best_bid()) << "\n";

	// cancelling something not in the book reports failure and changes nothing.
	std::cout << "\nCancel a bid that is not in the book\n";
	CHECK(book.cancel(99) == false);
	CHECK(book.best_bid() == 9998);
	std::cout << "  cancel(99) -> " << (book.cancel(99) ? "true" : "false") << "\n";

	// depth aggregates quantity at a price, and shrinks on a cancel.
	{
		OrderBook d;
		d.add(1, "sell", 10001, 300);
		d.add(2, "sell", 10001, 200);
		CHECK(d.depth("sell", 10001) == 500);
		d.cancel(1);
		CHECK(d.depth("sell", 10001) == 200);
		std::cout << "\n  depth at 10001 -> 500, then 200 after a cancel\n";
	}

	// time priority is arrival order.
	{
		OrderBook t;
		t.add(1, "buy", 9999, 100);
		t.add(2, "buy", 9999, 100);
		t.add(3, "buy", 9999, 100);
		auto orders = t.level_orders("buy", 9999);
		bool in_order = orders.size() == 3 && orders[0].id == 1 && orders[1].id == 2 &&
		                orders[2].id == 3;
		CHECK(in_order);
		std::cout << "  time priority -> 1, 2, 3\n";
	}

	// an empty side has no spread.
	{
		OrderBook e;
		e.add(1, "buy", 9999, 100);
		CHECK(!e.best_ask().has_value());
		CHECK(!e.spread().has_value());
		CHECK(!e.midpoint().has_value());
		std::cout << "  empty side -> no spread, no midpoint\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
