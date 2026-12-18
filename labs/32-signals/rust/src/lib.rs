//! Lab 26: a sampler and an amplitude modulation chain.
//!
//! A radio link starts by turning a continuous signal into samples and ends by
//! turning samples back into a signal. This lab does the plainest version: sample a
//! sine, modulate a message onto a carrier by moving its amplitude, and recover the
//! message by mixing the signal back down and smoothing off the carrier. The math is
//! the point, so the tests pin the samples and the recovered envelope, not a print.

use std::f64::consts::PI;

/// The speed of light in metres per second, exact by definition.
pub const SPEED_OF_LIGHT: f64 = 299_792_458.0;

/// Sample a sine of `freq` hertz at `rate` samples per second, for `count` samples.
/// Sample `n` sits at time `n / rate`, which is what makes the sampler testable.
pub fn sample_sine(freq: f64, rate: f64, count: usize) -> Vec<f64> {
	(0..count)
		.map(|n| {
			let t = n as f64 / rate;
			(2.0 * PI * freq * t).sin()
		})
		.collect()
}

/// The wavelength in metres of a wave at `freq` hertz.
pub fn wavelength(freq: f64) -> f64 {
	SPEED_OF_LIGHT / freq
}

/// Amplitude modulate `message` onto a carrier of `carrier` hertz: the carrier's
/// amplitude becomes `1 + depth * message`, so the message rides the envelope.
pub fn am_modulate(message: &[f64], carrier: f64, rate: f64, depth: f64) -> Vec<f64> {
	message
		.iter()
		.enumerate()
		.map(|(n, &m)| {
			let t = n as f64 / rate;
			(1.0 + depth * m) * (2.0 * PI * carrier * t).cos()
		})
		.collect()
}

/// Recover the message from an amplitude-modulated signal by coherent detection:
/// multiply by the carrier, average over one carrier period centered on each sample
/// to drop the doubled term, then undo the `1 + depth * m` scaling. The window is
/// centered so the recovered message lines up in time with the original; the first
/// and last carrier period are still filling their window.
pub fn am_demodulate(signal: &[f64], carrier: f64, rate: f64, depth: f64) -> Vec<f64> {
	assert!(depth != 0.0, "depth must be non-zero to undo the scaling");
	let period = (rate / carrier).round().max(1.0) as usize;
	let half = period / 2;
	let n = signal.len();
	let mut out = vec![0.0; n];
	for i in 0..n {
		let start = i.saturating_sub(half);
		let end = (start + period - 1).min(n - 1);
		let mut acc = 0.0;
		for j in start..=end {
			let t = j as f64 / rate;
			acc += signal[j] * (2.0 * PI * carrier * t).cos();
		}
		let count = (end - start + 1) as f64;
		let mixed = acc / count; // about (1 + depth * m) / 2
		out[i] = (2.0 * mixed - 1.0) / depth;
	}
	out
}

/// How many bits one symbol carries for a constellation of `order` points.
pub fn bits_per_symbol(order: usize) -> u32 {
	assert!(order.is_power_of_two(), "the order must be a power of two");
	order.trailing_zeros()
}
