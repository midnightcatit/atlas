//! Each piece checked against something it can be compared with directly.

use probability::*;

#[test]
fn rng_is_deterministic_and_bounded() {
    let mut a = make_rng(7);
    let mut b = make_rng(7);
    let seq_a: Vec<f64> = (0..5).map(|_| a()).collect();
    let seq_b: Vec<f64> = (0..5).map(|_| b()).collect();
    assert_eq!(seq_a, seq_b);
    assert!(seq_a.iter().all(|&x| (0.0..1.0).contains(&x)));
    let mut c = make_rng(8);
    let seq_c: Vec<f64> = (0..5).map(|_| c()).collect();
    assert_ne!(seq_a, seq_c);
}

#[test]
fn box_muller_is_standard_normal() {
    let mut rng = make_rng(12345);
    let n = 200_000;
    let mut sum = 0.0;
    let mut draws = Vec::with_capacity(n);
    for _ in 0..n {
        let x = normal(&mut rng);
        sum += x;
        draws.push(x);
    }
    let mean = sum / n as f64;
    let var = draws.iter().map(|x| (x - mean) * (x - mean)).sum::<f64>() / n as f64;
    assert!(mean.abs() < 0.02, "mean {mean}");
    assert!((var - 1.0).abs() < 0.03, "var {var}");
}

#[test]
fn random_walk_spread_grows_like_square_root() {
    let mut rng = make_rng(99);
    let steps = 400usize;
    let walks = 4000usize;
    let mut finals = Vec::with_capacity(walks);
    for _ in 0..walks {
        let w = random_walk(&mut rng, steps);
        finals.push(*w.last().unwrap() as f64);
    }
    let mean = finals.iter().sum::<f64>() / walks as f64;
    let var = finals.iter().map(|x| (x - mean) * (x - mean)).sum::<f64>() / walks as f64;
    assert!(mean.abs() < 3.0, "mean {mean}");
    assert!((var - steps as f64).abs() / steps as f64 < 0.15, "var {var}");
}

#[test]
fn gbm_terminal_mean_matches_expectation() {
    let mut rng = make_rng(2024);
    let (s0, mu, sigma, t) = (100.0, 0.05, 0.2, 1.0);
    let paths = 50_000usize;
    let mut total = 0.0;
    for _ in 0..paths {
        let s = gbm_terminal(&mut rng, s0, mu, sigma, t);
        assert!(s > 0.0);
        total += s;
    }
    let mc_mean = total / paths as f64;
    assert!((mc_mean - s0 * (mu * t).exp()).abs() < 0.6, "mc mean {mc_mean}");
}

#[test]
fn black_scholes_known_value() {
    let value = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0);
    assert!((value - 10.45).abs() < 0.02, "value {value}");
}

#[test]
fn monte_carlo_converges_on_closed_form() {
    let mut rng = make_rng(555);
    let mc = monte_carlo_call(&mut rng, 100.0, 100.0, 0.05, 0.2, 1.0, 100_000);
    let bs = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0);
    assert!((mc - bs).abs() < 0.3, "mc {mc} bs {bs}");
}
