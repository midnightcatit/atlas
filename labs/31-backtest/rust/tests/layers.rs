//! The loop checked against the properties that keep a backtest honest.

use backtest::*;

#[test]
fn sma_is_none_until_the_window_fills() {
    let ma = sma(&[1.0, 2.0, 3.0, 4.0], 3);
    assert_eq!(ma[0], None);
    assert_eq!(ma[1], None);
    assert_eq!(ma[2], Some(2.0));
    assert_eq!(ma[3], Some(3.0));
}

#[test]
fn signal_has_no_look_ahead() {
    let base: Vec<f64> = (0..40).map(|i| 100.0 + 10.0 * (i as f64 / 2.0).sin()).collect();
    let mut changed = base.clone();
    // Change only the last few prices.
    for v in changed.iter_mut().skip(35) {
        *v = 500.0;
    }
    let s_base = signals(&base, 5);
    let s_changed = signals(&changed, 5);
    // Signals up to the first changed index must be identical.
    assert_eq!(s_base[..35], s_changed[..35]);
}

#[test]
fn costs_reduce_the_result() {
    let prices: Vec<f64> = (0..200).map(|i| 100.0 + 10.0 * (i as f64 / 2.0).sin()).collect();
    let free = backtest(&prices, 5, 0.0, 0.0, 1, 1000.0);
    let costly = backtest(&prices, 5, 0.001, 0.001, 1, 1000.0);
    assert!(costly.curve.last().unwrap() < free.curve.last().unwrap());
    assert!(!costly.trades.is_empty());
}

#[test]
fn position_limit_caps_exposure() {
    let prices: Vec<f64> = (0..100).map(|i| 100.0 + i as f64).collect();
    let res = backtest(&prices, 5, 0.001, 0.001, 2, 1000.0);
    assert!(res.positions.iter().all(|p| p.abs() <= 2));
    let small = backtest(&prices, 5, 0.001, 0.001, 1, 1000.0);
    assert!(small.positions.iter().all(|p| p.abs() <= 1));
    // On a rising series, the larger cap earns more.
    assert!(res.curve.last().unwrap() > small.curve.last().unwrap());
}

#[test]
fn max_drawdown_on_a_known_curve() {
    let dd = max_drawdown(&[100.0, 120.0, 90.0, 110.0]);
    assert!((dd - 0.25).abs() < 1e-12, "dd {dd}");
}

#[test]
fn curve_length_matches_prices() {
    let prices: Vec<f64> = (0..50).map(|i| 100.0 + i as f64).collect();
    let res = backtest(&prices, 5, 0.0005, 0.0005, 1, 1000.0);
    assert_eq!(res.curve.len(), prices.len());
    assert_eq!(res.curve[0], 1000.0);
}
