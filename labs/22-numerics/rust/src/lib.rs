//! Lab 22: numerical methods and floating point.
//!
//! Two formulas that are equal on paper are not equal in binary. This lab measures
//! machine epsilon and the unit in the last place, shows catastrophic cancellation
//! and its fix, shows why a plain sum loses small terms and Kahan summation does
//! not, and finds a root by bisection and by Newton.

/// The gap between 1.0 and the next representable double, found by halving.
pub fn machine_epsilon() -> f64 {
    let mut e = 1.0f64;
    while 1.0 + e / 2.0 != 1.0 {
        e /= 2.0;
    }
    e
}

/// The unit in the last place: the spacing of doubles near x.
pub fn ulp(x: f64) -> f64 {
    let exp = ((x.to_bits() >> 52) & 0x7ff) as i32;
    2f64.powi(exp - 1023 - 52)
}

/// The naive (1 - cos x) / x^2, which cancels for small x.
pub fn naive_cos_ratio(x: f64) -> f64 {
    (1.0 - x.cos()) / (x * x)
}

/// The half-angle form 2 sin^2(x/2) / x^2, which has no cancellation.
pub fn stable_cos_ratio(x: f64) -> f64 {
    let h = (x / 2.0).sin() / (x / 2.0);
    0.5 * h * h
}

/// A compensated sum, whose error does not grow with the number of terms.
pub fn kahan_sum(values: &[f64]) -> f64 {
    let mut total = 0.0f64;
    let mut comp = 0.0f64;
    for &v in values {
        let y = v - comp;
        let t = total + y;
        comp = (t - total) - y;
        total = t;
    }
    total
}

/// An uncompensated left-to-right sum, the ordinary running total that drops any
/// term below the spacing of the total so far.
pub fn plain_sum(values: &[f64]) -> f64 {
    let mut total = 0.0f64;
    for &v in values {
        total += v;
    }
    total
}

/// Halve a bracketed sign change until the interval is small. Returns (root, steps).
pub fn bisection<F: Fn(f64) -> f64>(f: F, a: f64, b: f64, tol: f64) -> (f64, usize) {
    let (mut a, mut b) = (a, b);
    let mut fa = f(a);
    let mut steps = 0usize;
    while b - a > tol {
        let mid = 0.5 * (a + b);
        let fm = f(mid);
        if fa * fm <= 0.0 {
            b = mid;
        } else {
            a = mid;
            fa = fm;
        }
        steps += 1;
    }
    (0.5 * (a + b), steps)
}

/// Newton's method. Returns (root, steps). Capped, because a bad start can diverge.
pub fn newton<F: Fn(f64) -> f64, D: Fn(f64) -> f64>(
    f: F,
    df: D,
    x0: f64,
    tol: f64,
    max_iters: usize,
) -> (f64, usize) {
    let mut x = x0;
    for i in 0..max_iters {
        let fx = f(x);
        if fx.abs() < tol {
            return (x, i);
        }
        x -= fx / df(x);
    }
    (x, max_iters)
}
