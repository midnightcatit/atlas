//! Lab 25: backtesting, execution, and risk systems.
//!
//! A backtest is a rehearsal that has to be as hard as the show. This lab builds
//! the loop: a moving-average signal that uses only past data, a backtest that
//! charges a fee and slippage on every trade, a position limit that caps exposure,
//! and the drawdown of the resulting equity curve.

/// Simple moving average. Entry i is None until there are `window` past prices.
pub fn sma(prices: &[f64], window: usize) -> Vec<Option<f64>> {
    let mut out = vec![None; prices.len()];
    if window == 0 {
        return out;
    }
	for i in window - 1..prices.len() {
		// Written as i + 1 - window so the first index never underflows: with i at
		// window - 1 the lower bound is 0. `i - window + 1` in usize is `(i - window) + 1`
		// and (i - window) wraps before the +1 puts it back in range.
		let sum: f64 = prices[i + 1 - window..=i].iter().sum();
        out[i] = Some(sum / window as f64);
    }
    out
}

/// Long (1) when the price is above its moving average, flat (0) otherwise.
///
/// The signal at index i uses only prices up to and including i, so nothing here
/// can see the future. This is the property the no-look-ahead test pins.
pub fn signals(prices: &[f64], window: usize) -> Vec<i32> {
    let ma = sma(prices, window);
    (0..prices.len())
        .map(|i| match ma[i] {
            Some(m) if prices[i] > m => 1,
            _ => 0,
        })
        .collect()
}

#[derive(Clone, Debug, PartialEq)]
pub struct Trade {
    pub t: usize,
    pub delta: i64,
    pub price: f64,
}

#[derive(Clone, Debug)]
pub struct BacktestResult {
    pub curve: Vec<f64>,
    pub trades: Vec<Trade>,
    pub positions: Vec<i64>,
}

/// Replay the signal with costs and a position cap.
///
/// At each step the existing position is marked to market over the last interval,
/// then moved to the target the signal at the previous step set, paying fee plus
/// slippage on the change. The trade at step t uses the signal from t-1, known
/// before t, so there is no look-ahead.
#[allow(clippy::too_many_arguments)]
pub fn backtest(
    prices: &[f64],
    window: usize,
    fee: f64,
    slippage: f64,
    position_limit: i64,
    initial: f64,
) -> BacktestResult {
    let sig = signals(prices, window);
    let mut position: i64 = 0;
    let mut equity = initial;
    let mut curve = vec![equity];
    let mut trades = Vec::new();
    let mut positions = vec![position];
    for t in 1..prices.len() {
        equity += position as f64 * (prices[t] - prices[t - 1]);
        let target = position_limit * sig[t - 1] as i64;
        let delta = target - position;
        if delta != 0 {
            equity -= delta.unsigned_abs() as f64 * (fee + slippage) * prices[t];
            trades.push(Trade {
                t,
                delta,
                price: prices[t],
            });
        }
        position = target;
        curve.push(equity);
        positions.push(position);
    }
    BacktestResult {
        curve,
        trades,
        positions,
    }
}

/// The largest fall from a running peak to a later value, as a fraction of the peak.
pub fn max_drawdown(curve: &[f64]) -> f64 {
    let mut peak = curve[0];
    let mut worst = 0.0f64;
    for &v in curve {
        peak = peak.max(v);
        if peak > 0.0 {
            worst = worst.max((peak - v) / peak);
        }
    }
    worst
}
