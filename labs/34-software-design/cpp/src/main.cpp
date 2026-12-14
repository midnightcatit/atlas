// Lab 34: a tangled module, its layered replacement, and an order state machine.
//
// The tangled version does parsing, pricing, and formatting in one function, so it
// is hard to change and hard to test in pieces. The layered version splits the same
// work into one job per function. The state machine turns the order lifecycle into
// legal moves, so an illegal move is refused instead of silently accepted.
//
// Where the Python lab raises ValueError, this C++ lab returns std::nullopt, the
// standard way to say "no valid result" without an exception.

#include <optional>
#include <sstream>
#include <string>
#include <vector>

#include <iomanip>
#include <iostream>

static int failures = 0;
#define CHECK(cond)                                                    \
	do {                                                               \
		if (!(cond)) {                                                 \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": " \
			          << #cond << "\n";                                \
			++failures;                                                \
		}                                                              \
	} while (0)

constexpr double FEE_RATE = 0.001;

static std::vector<std::string> split_commas(const std::string& line) {
	std::vector<std::string> parts;
	std::string current;
	std::istringstream in(line);
	while (std::getline(in, current, ',')) parts.push_back(current);
	// getline drops a trailing empty field, so restore it when the line ends in ','.
	if (!line.empty() && line.back() == ',') parts.push_back("");
	return parts;
}

static std::string trim(const std::string& s) {
	const std::size_t begin = s.find_first_not_of(" \t");
	if (begin == std::string::npos) return "";
	const std::size_t end = s.find_last_not_of(" \t");
	return s.substr(begin, end - begin + 1);
}

// Parsing, validation, pricing, and formatting, all in one function.
std::string process_line_tangled(const std::string& line) {
	const std::vector<std::string> parts = split_commas(line);
	if (parts.size() != 3) return "ERROR";
	const std::string& side = parts[0];
	try {
		const int qty = std::stoi(parts[1]);
		const double price = std::stod(parts[2]);
		if (qty <= 0 || price <= 0) return "ERROR";
		const double notional = qty * price;
		const double fee = notional * FEE_RATE;
		std::ostringstream out;
		out << side << " " << qty << "@" << std::fixed << std::setprecision(2) << price
		    << " notional=" << notional << " fee=" << fee;
		return out.str();
	} catch (const std::invalid_argument&) {
		return "ERROR";
	} catch (const std::out_of_range&) {
		return "ERROR";
	}
}

// A validated order.
struct Order {
	std::string side;
	int qty = 0;
	double price = 0.0;
};

// The domain decision for an order.
struct Decision {
	double notional = 0.0;
	double fee = 0.0;
};

// One job: text in, a validated Order out, or nothing on bad input.
std::optional<Order> parse_order(const std::string& line) {
	const std::vector<std::string> parts = split_commas(line);
	if (parts.size() != 3) return std::nullopt;
	try {
		const int qty = std::stoi(parts[1]);
		const double price = std::stod(parts[2]);
		if (qty <= 0 || price <= 0) return std::nullopt;
		return Order{trim(parts[0]), qty, price};
	} catch (const std::invalid_argument&) {
		return std::nullopt;
	} catch (const std::out_of_range&) {
		return std::nullopt;
	}
}

// One job: apply the domain rules to an Order.
Decision decide(const Order& order) {
	const double notional = order.qty * order.price;
	return Decision{notional, notional * FEE_RATE};
}

// One job: turn a decision into the output text.
std::string render(const Order& order, const Decision& decision) {
	std::ostringstream out;
	out << order.side << " " << order.qty << "@" << std::fixed << std::setprecision(2)
	    << order.price << " notional=" << decision.notional << " fee=" << decision.fee;
	return out.str();
}

// The layered pipeline: parse, decide, render.
std::string process_line(const std::string& line) {
	const std::optional<Order> order = parse_order(line);
	if (!order) return "ERROR";
	return render(*order, decide(*order));
}

enum class OrderState { New, Accepted, Partial, Filled, Canceled };

static const char* state_name(OrderState state) {
	switch (state) {
		case OrderState::New: return "new";
		case OrderState::Accepted: return "accepted";
		case OrderState::Partial: return "partial";
		case OrderState::Filled: return "filled";
		case OrderState::Canceled: return "canceled";
	}
	return "unknown";
}

// Move to the next state, or return nothing when the move is not legal.
std::optional<OrderState> transition(OrderState state, const std::string& event) {
	if (state == OrderState::New) {
		if (event == "submit") return OrderState::Accepted;
	} else if (state == OrderState::Accepted) {
		if (event == "partial_fill") return OrderState::Partial;
		if (event == "fill") return OrderState::Filled;
		if (event == "cancel") return OrderState::Canceled;
	} else if (state == OrderState::Partial) {
		if (event == "fill") return OrderState::Filled;
		if (event == "cancel") return OrderState::Canceled;
	}
	return std::nullopt;
}

int main() {
	std::cout << "lab 34: layers over one tangled function, and a state machine\n";

	// The layered pipeline and the tangled one agree.
	CHECK(process_line("BUY,100,12.50") == process_line_tangled("BUY,100,12.50"));

	// Both reject a malformed line.
	CHECK(process_line("BUY,100") == "ERROR");
	CHECK(process_line_tangled("BUY,100") == "ERROR");

	// The layers can be tested alone.
	{
		const std::optional<Order> order = parse_order("SELL,10,3.00");
		CHECK(order.has_value());
		CHECK(order->side == "SELL" && order->qty == 10 && order->price == 3.0);
		const Decision decision = decide(*order);
		CHECK(decision.notional == 30.0);
		CHECK(render(*order, decision) == "SELL 10@3.00 notional=30.00 fee=0.03");
	}

	// A non-positive size is rejected.
	CHECK(!parse_order("BUY,0,10").has_value());

	// The state machine allows the legal path and refuses an illegal move.
	{
		std::optional<OrderState> state = OrderState::New;
		state = transition(*state, "submit");
		state = transition(*state, "partial_fill");
		state = transition(*state, "fill");
		CHECK(state.has_value() && *state == OrderState::Filled);
		CHECK(!transition(OrderState::Filled, "cancel").has_value());
	}

	// The demo, so the pipeline and the lifecycle are something you can watch.
	std::cout << "layered pipeline:\n";
	for (const std::string& line : {"BUY,100,12.50", "SELL,10,3.00", "BAD,0,1"}) {
		std::cout << "  " << line << " -> " << process_line(line) << "\n";
	}

	std::cout << "\norder state machine:\n";
	OrderState state = OrderState::New;
	std::cout << "  new\n";
	for (const std::string& event : {"submit", "partial_fill", "fill"}) {
		state = *transition(state, event);
		std::cout << "  " << event << " -> " << state_name(state) << "\n";
	}
	std::cout << "\n  cancel after fill:\n";
	if (!transition(OrderState::Filled, "cancel").has_value()) {
		std::cout << "  refused: illegal move: cancel from filled\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
