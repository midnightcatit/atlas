// Lab 25: backtesting, execution, and risk systems, in C++.
//
// A backtest is a rehearsal that has to be as hard as the show. This lab builds the
// loop: a moving-average signal that uses only past data, a backtest that charges a
// fee and slippage on every trade, a position limit that caps exposure, and the
// drawdown of the resulting equity curve.

#include <cmath>
#include <cstddef>
#include <iomanip>
#include <iostream>
#include <optional>
#include <tuple>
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

// Simple moving average. Entry i is nullopt until there are window past prices.
static std::vector<std::optional<double>> sma(const std::vector<double>& prices, int window) {
	std::vector<std::optional<double>> out(prices.size());
	for (std::size_t i = static_cast<std::size_t>(window) - 1; i < prices.size(); ++i) {
		double sum = 0.0;
		for (std::size_t j = i - static_cast<std::size_t>(window) + 1; j <= i; ++j) {
			sum += prices[j];
		}
		out[i] = sum / window;
	}
	return out;
}

// Long (1) when the price is above its moving average, flat (0) otherwise. The
// signal at index i uses only prices up to and including i, so nothing here can see
// the future. This is the property the no-look-ahead check pins.
static std::vector<int> signals(const std::vector<double>& prices, int window) {
	const auto ma = sma(prices, window);
	std::vector<int> out(prices.size(), 0);
	for (std::size_t i = 0; i < prices.size(); ++i) {
		if (ma[i].has_value() && prices[i] > *ma[i]) {
			out[i] = 1;
		}
	}
	return out;
}

struct BacktestResult {
	std::vector<double> curve;
	std::vector<std::tuple<int, int, double>> trades;
	std::vector<int> positions;
};

// Replay the signal with costs and a position cap. At each step the existing
// position is marked to market over the last interval, then moved to the target the
// signal at the previous step set, paying fee plus slippage on the change. The trade
// at step t uses the signal from t-1, which was known before t, so there is no
// look-ahead.
static BacktestResult backtest(const std::vector<double>& prices, int window = 5, double fee = 0.0005,
                               double slippage = 0.0005, int position_limit = 1,
                               double initial = 1000.0) {
	const auto sig = signals(prices, window);
	int position = 0;
	double equity = initial;
	BacktestResult res;
	res.curve.push_back(equity);
	res.positions.push_back(position);
	for (std::size_t t = 1; t < prices.size(); ++t) {
		equity += position * (prices[t] - prices[t - 1]);
		const int target = position_limit * sig[t - 1];
		const int delta = target - position;
		if (delta != 0) {
			equity -= std::abs(delta) * (fee + slippage) * prices[t];
			res.trades.push_back({static_cast<int>(t), delta, prices[t]});
		}
		position = target;
		res.curve.push_back(equity);
		res.positions.push_back(position);
	}
	return res;
}

// The largest fall from a running peak to a later value, as a fraction of the peak.
static double max_drawdown(const std::vector<double>& curve) {
	double peak = curve.front();
	double worst = 0.0;
	for (double v : curve) {
		peak = std::max(peak, v);
		if (peak > 0.0) {
			worst = std::max(worst, (peak - v) / peak);
		}
	}
	return worst;
}

int main() {
	std::cout << "lab 25: making the rehearsal as hard as the show\n";

	std::vector<double> prices;
	for (int i = 0; i < 240; ++i) {
		prices.push_back(100.0 + 10.0 * std::sin(i / 2.0));
	}

	const BacktestResult free_run = backtest(prices, 5, 0.0, 0.0);
	const BacktestResult costly = backtest(prices, 5, 0.001, 0.001);

	// costs reduce the result, and the loop trades at all.
	CHECK(costly.curve.back() < free_run.curve.back());
	CHECK(!costly.trades.empty());
	std::cout << std::fixed << std::setprecision(2) << "Moving-average backtest, 240 steps\n"
	          << "  trades:            " << costly.trades.size() << "\n"
	          << "  final, no costs:   " << free_run.curve.back() << "\n"
	          << "  final, with costs: " << costly.curve.back() << "\n"
	          << "  cost drag:         " << free_run.curve.back() - costly.curve.back() << "\n";

	std::cout << "\nRisk\n"
	          << "  max drawdown, no costs:   " << max_drawdown(free_run.curve) * 100.0 << "%\n"
	          << "  max drawdown, with costs: " << max_drawdown(costly.curve) * 100.0 << "%\n";

	// a position limit caps exposure, and on a rising series a larger cap earns more.
	std::cout << "\nA position limit caps exposure\n";
	for (int limit : {1, 2, 4}) {
		const BacktestResult res = backtest(prices, 5, 0.001, 0.001, limit);
		int peak = 0;
		for (int p : res.positions) {
			peak = std::max(peak, std::abs(p));
		}
		CHECK(peak <= limit);
		std::cout << "  limit " << limit << ": max position " << peak << ", final "
		          << res.curve.back() << "\n";
	}

	// the moving average is undefined until the window fills.
	{
		const auto ma = sma({1.0, 2.0, 3.0, 4.0}, 3);
		CHECK(!ma[0].has_value());
		CHECK(!ma[1].has_value());
		CHECK(ma[2] == 2.0);
		CHECK(ma[3] == 3.0);
		std::cout << "\n  sma window 3 -> none, none, 2, 3\n";
	}

	// the signal has no look-ahead: changing late prices cannot change early signals.
	{
		std::vector<double> base;
		for (int i = 0; i < 40; ++i) {
			base.push_back(100.0 + 10.0 * std::sin(i / 2.0));
		}
		std::vector<double> changed = base;
		for (int i = 35; i < 40; ++i) {
			changed[i] = 500.0;
		}
		const auto s_base = signals(base, 5);
		const auto s_changed = signals(changed, 5);
		bool same = true;
		for (int i = 0; i < 35; ++i) {
			same = same && s_base[i] == s_changed[i];
		}
		CHECK(same);
		std::cout << "  no look-ahead -> first 35 signals unchanged\n";
	}

	// max drawdown on a known curve.
	CHECK(std::abs(max_drawdown({100.0, 120.0, 90.0, 110.0}) - 0.25) < 1e-12);

	// the curve length matches the prices, and starts at the initial equity.
	{
		const BacktestResult res = backtest(prices);
		CHECK(res.curve.size() == prices.size());
		CHECK(res.curve.front() == 1000.0);
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
