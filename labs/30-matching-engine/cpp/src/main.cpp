// Lab 24: matching engines and exchange protocols, in C++.
//
// A matching engine applies one incoming order at a time against the book and
// produces the trades that result. This lab builds the price-time priority engine:
// an incoming order crosses the opposite side from the best price, oldest order
// first, and every trade prints at the resting order's price. Whatever does not
// fill rests in the book. Prices are integer ticks.

#include <algorithm>
#include <iostream>
#include <map>
#include <optional>
#include <string>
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

struct Order {
	int id = 0;
	std::string side;  // "buy" or "sell"
	int price = 0;
	int qty = 0;
	int seq = 0;
};

// A fill. price is the resting order's price, qty the matched quantity.
struct Trade {
	int resting_id = 0;
	int incoming_id = 0;
	int price = 0;
	int qty = 0;
};

// A price-time priority limit order book that matches incoming orders.
class MatchingEngine {
public:
	std::optional<int> best_bid() const {
		if (bids_.empty()) {
			return std::nullopt;
		}
		return bids_.rbegin()->first;
	}

	std::optional<int> best_ask() const {
		if (asks_.empty()) {
			return std::nullopt;
		}
		return asks_.begin()->first;
	}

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

	// Submit a limit order. Returns the trades it produced, and rests any remainder.
	std::vector<Trade> limit(int order_id, const std::string& side, int price, int qty) {
		++seq_;
		Order incoming{order_id, side, price, qty, seq_};
		std::vector<Trade> trades = match(incoming);
		if (incoming.qty > 0) {
			std::map<int, std::vector<Order>>& book = (side == "buy") ? bids_ : asks_;
			book[price].push_back(incoming);
		}
		return trades;
	}

private:
	std::vector<Trade> match(Order& incoming) {
		std::vector<Trade> trades;
		if (incoming.side == "buy") {
			while (incoming.qty > 0) {
				const auto best = best_ask();
				if (!best || *best > incoming.price) {
					break;
				}
				std::vector<Trade> t = take(asks_, *best, incoming);
				trades.insert(trades.end(), t.begin(), t.end());
			}
		} else {
			while (incoming.qty > 0) {
				const auto best = best_bid();
				if (!best || *best < incoming.price) {
					break;
				}
				std::vector<Trade> t = take(bids_, *best, incoming);
				trades.insert(trades.end(), t.begin(), t.end());
			}
		}
		return trades;
	}

	// Fill against the level at price, oldest resting order first.
	std::vector<Trade> take(std::map<int, std::vector<Order>>& book, int price, Order& incoming) {
		std::vector<Trade> trades;
		std::vector<Order>& level = book[price];
		while (!level.empty() && incoming.qty > 0) {
			Order& resting = level.front();
			const int fill = std::min(resting.qty, incoming.qty);
			trades.push_back(Trade{resting.id, incoming.id, resting.price, fill});
			resting.qty -= fill;
			incoming.qty -= fill;
			if (resting.qty == 0) {
				level.erase(level.begin());
			}
		}
		if (level.empty()) {
			book.erase(price);
		}
		return trades;
	}

	std::map<int, std::vector<Order>> bids_;
	std::map<int, std::vector<Order>> asks_;
	int seq_ = 0;
};

static std::string show(const std::optional<int>& v) { return v ? std::to_string(*v) : "none"; }

int main() {
	std::cout << "lab 24: the price-time priority matching engine\n";

	MatchingEngine eng;
	eng.limit(1, "sell", 10001, 300);
	eng.limit(2, "sell", 10002, 800);
	eng.limit(3, "sell", 10003, 1200);
	std::cout << "Best ask before: " << show(eng.best_ask()) << "\n";

	std::cout << "\nIncoming buy 1000 at 10002\n";
	for (const Trade& t : eng.limit(4, "buy", 10002, 1000)) {
		std::cout << "  resting " << t.resting_id << " filled " << t.qty << " at " << t.price
		          << "\n";
	}

	std::cout << "\nBest ask after: " << show(eng.best_ask()) << "\n";
	std::cout << "Depth at 10003: " << eng.depth("sell", 10003) << "\n";

	std::cout << "\nIncoming sell 500 at 9999 (crosses the book's bids, if any)\n";
	const std::vector<Trade> trades = eng.limit(5, "sell", 9999, 500);
	if (trades.empty()) {
		std::cout << "  no bids to hit, order rests\n";
	}
	std::cout << "  best ask now: " << show(eng.best_ask()) << "\n";

	// a trade prints at the resting price, not the incoming one.
	{
		MatchingEngine e;
		e.limit(1, "sell", 10001, 300);
		const auto t = e.limit(2, "buy", 10005, 300);
		CHECK(t.size() == 1);
		CHECK(t[0].price == 10001);
		CHECK(t[0].qty == 300);
		CHECK(!e.best_ask().has_value());
		std::cout << "\n  resting price rule -> buyer pays 10001, its 10005 limit\n";
	}

	// time priority within a price.
	{
		MatchingEngine e;
		e.limit(1, "sell", 10001, 100);
		e.limit(2, "sell", 10001, 100);
		const auto t = e.limit(3, "buy", 10001, 100);
		CHECK(t.size() == 1 && t[0].resting_id == 1);
		std::cout << "  time priority -> resting id 1 fills first\n";
	}

	// price priority across levels.
	{
		MatchingEngine e;
		e.limit(1, "sell", 10002, 500);
		e.limit(2, "sell", 10001, 300);
		const auto t = e.limit(3, "buy", 10002, 400);
		CHECK(t.size() == 2);
		CHECK(t[0].price == 10001 && t[0].qty == 300);
		CHECK(t[1].price == 10002 && t[1].qty == 100);
		std::cout << "  price priority -> 10001 fills before 10002\n";
	}

	// a partial fill leaves a remainder resting.
	{
		MatchingEngine e;
		e.limit(1, "sell", 10001, 300);
		e.limit(2, "sell", 10002, 800);
		const auto t = e.limit(3, "buy", 10002, 1200);
		int filled = 0;
		for (const Trade& tr : t) {
			filled += tr.qty;
		}
		CHECK(filled == 1100);
		CHECK(e.depth("buy", 10002) == 100);
		CHECK(e.best_bid() == 10002);
		std::cout << "  partial fill -> 100 rests as a bid at 10002\n";
	}

	// a non-marketable order rests.
	{
		MatchingEngine e;
		e.limit(1, "sell", 10005, 300);
		const auto t = e.limit(2, "buy", 10000, 200);
		CHECK(t.empty());
		CHECK(e.best_bid() == 10000);
		CHECK(e.best_ask() == 10005);
		std::cout << "  non-marketable -> rests, book stays two-sided\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
