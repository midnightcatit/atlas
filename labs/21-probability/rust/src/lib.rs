//! Lab 21: probability and stochastic processes.
//!
//! A price is a draw from a distribution you never see. This lab builds a
//! reproducible random source, a Box-Muller normal, a random walk, a geometric
//! Brownian motion path, and a Monte Carlo price that can be checked against the
//! closed-form Black-Scholes value.

/// A small 32-bit linear congruential generator, seeded for reproducible runs.
pub fn make_rng(seed: u32) -> impl FnMut() -> f64 {
    let mut state = seed;
    move || {
        state = state.wrapping_mul(1664525).wrapping_add(1013904223);
        state as f64 / 4294967296.0
    }
}

/// Two independent standard normal draws from two uniforms, by Box-Muller.
pub fn normal_pair<F: FnMut() -> f64>(rng: &mut F) -> (f64, f64) {
    let u1 = rng().max(1e-12);
    let u2 = rng();
    let r = (-2.0 * u1.ln()).sqrt();
    let theta = 2.0 * std::f64::consts::PI * u2;
    (r * theta.cos(), r * theta.sin())
}

/// One standard normal draw.
pub fn normal<F: FnMut() -> f64>(rng: &mut F) -> f64 {
    normal_pair(rng).0
}

/// A +1/-1 random walk: the position after each step, starting at zero.
pub fn random_walk<F: FnMut() -> f64>(rng: &mut F, steps: usize) -> Vec<i32> {
    let mut walk = Vec::with_capacity(steps + 1);
    let mut pos = 0i32;
    walk.push(pos);
    for _ in 0..steps {
        pos += if rng() < 0.5 { -1 } else { 1 };
        walk.push(pos);
    }
    walk
}

/// One terminal price under geometric Brownian motion.
///
/// The exact solution is used directly, so there is no discretization error to
/// confuse a test: `S_T = S0 * exp((mu - sigma^2/2) t + sigma sqrt(t) Z)`.
pub fn gbm_terminal<F: FnMut() -> f64>(rng: &mut F, s0: f64, mu: f64, sigma: f64, t: f64) -> f64 {
    let z = normal(rng);
    s0 * ((mu - 0.5 * sigma * sigma) * t + sigma * t.sqrt() * z).exp()
}

/// Abramowitz and Stegun 7.1.26, accurate to about 1.5e-7, enough for a test.
fn erf(x: f64) -> f64 {
    let sign = if x >= 0.0 { 1.0 } else { -1.0 };
    let ax = x.abs();
    let t = 1.0 / (1.0 + 0.3275911 * ax);
    let y = 1.0
        - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t
            + 0.254829592)
            * t
            * (-ax * ax).exp();
    sign * y
}

/// Standard normal cumulative distribution.
fn phi(x: f64) -> f64 {
    0.5 * (1.0 + erf(x / std::f64::consts::SQRT_2))
}

/// The closed-form European call price under geometric Brownian motion.
pub fn black_scholes_call(s0: f64, k: f64, r: f64, sigma: f64, t: f64) -> f64 {
    let d1 = ((s0 / k).ln() + (r + 0.5 * sigma * sigma) * t) / (sigma * t.sqrt());
    let d2 = d1 - sigma * t.sqrt();
    s0 * phi(d1) - k * (-r * t).exp() * phi(d2)
}

/// Average discounted call payoff over many simulated terminal prices.
pub fn monte_carlo_call<F: FnMut() -> f64>(
    rng: &mut F,
    s0: f64,
    k: f64,
    r: f64,
    sigma: f64,
    t: f64,
    paths: usize,
) -> f64 {
    let mut total = 0.0;
    for _ in 0..paths {
        let s_t = gbm_terminal(rng, s0, r, sigma, t);
        total += (s_t - k).max(0.0);
    }
    total / paths as f64 * (-r * t).exp()
}
