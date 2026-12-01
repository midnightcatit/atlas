//! Each layer checked against a value it can be compared with directly.

use numerics::*;

#[test]
fn machine_epsilon_is_two_to_the_minus_52() {
    assert_eq!(machine_epsilon(), 2f64.powi(-52));
}

#[test]
fn ulp_scales_with_magnitude() {
    assert_eq!(ulp(1.0), 2f64.powi(-52));
    // 1024 is 2^10, so its spacing is 2^(10-52).
    assert_eq!(ulp(1024.0), 2f64.powi(-42));
}

#[test]
fn naive_cancellation_fails_and_stable_holds() {
    let x = 1e-8;
    assert!((naive_cos_ratio(x) - 0.5).abs() > 0.05);
    assert!((stable_cos_ratio(x) - 0.5).abs() < 1e-12);
    // A form of x so small the naive ratio returns exactly zero.
    assert_eq!(naive_cos_ratio(1e-12), 0.0);
}

#[test]
fn kahan_recovers_what_plain_sum_drops() {
    let mut values = vec![1.0f64];
    values.extend(std::iter::repeat(1e-16).take(1000));
    let plain: f64 = values.iter().sum();
    let comp = kahan_sum(&values);
    assert_eq!(plain_sum(&values), 1.0);
    assert_eq!(plain, 1.0);
    assert!(comp > 1.0);
    assert!((comp - (1.0 + 1e-13)).abs() < 1e-15);
}

#[test]
fn bisection_and_newton_agree_on_a_root() {
    let f = |x: f64| x * x - 2.0;
    let df = |x: f64| 2.0 * x;
    let (root_b, steps_b) = bisection(f, 1.0, 2.0, 1e-15);
    let (root_n, steps_n) = newton(f, df, 1.0, 1e-15, 100);
    assert!((root_b - 2f64.sqrt()).abs() < 1e-9);
    assert!((root_n - 2f64.sqrt()).abs() < 1e-9);
    // Newton converges far faster near a simple root.
    assert!(steps_n < steps_b, "newton {steps_n} vs bisection {steps_b}");
}
