//! Pin the sampler to the math at known phases, the modulator to the envelope it
//! should produce, and the demodulator to recover the message within a tolerance.

use signals::{
	am_demodulate, am_modulate, bits_per_symbol, sample_sine, wavelength, SPEED_OF_LIGHT,
};

fn close(a: f64, b: f64, tol: f64) -> bool {
	(a - b).abs() <= tol
}

#[test]
fn the_sampler_matches_the_sine_at_known_phases() {
	// One hertz at four samples per second lands on 0, 1, 0, -1.
	let s = sample_sine(1.0, 4.0, 4);
	assert!(close(s[0], 0.0, 1e-9));
	assert!(close(s[1], 1.0, 1e-9));
	assert!(close(s[2], 0.0, 1e-9));
	assert!(close(s[3], -1.0, 1e-9));
}

#[test]
fn the_wavelength_matches_the_speed_of_light() {
	// A 2.4 GHz wave has a wavelength near 12.5 centimetres.
	assert!(close(wavelength(2.4e9), SPEED_OF_LIGHT / 2.4e9, 1e-9));
	assert!(close(wavelength(2.4e9), 0.124, 0.001));
}

#[test]
fn a_zero_message_leaves_the_plain_carrier() {
	let message = vec![0.0; 64];
	let rate = 8000.0;
	let carrier = 500.0;
	let signal = am_modulate(&message, carrier, rate, 0.9);
	// Every sample is a plain cosine of unit amplitude.
	for (n, &x) in signal.iter().enumerate() {
		let t = n as f64 / rate;
		let expected = (2.0 * std::f64::consts::PI * carrier * t).cos();
		assert!(close(x, expected, 1e-9));
	}
}

#[test]
fn a_constant_message_shows_up_in_the_envelope() {
	let message = vec![0.5; 800];
	let rate = 8000.0;
	let carrier = 500.0;
	let depth = 0.8;
	let signal = am_modulate(&message, carrier, rate, depth);
	let recovered = am_demodulate(&signal, carrier, rate, depth);
	// Skip the first and last carrier period, which are still filling their window.
	for &m in &recovered[16..recovered.len() - 16] {
		assert!(close(m, 0.5, 0.02), "recovered {m}");
	}
}

#[test]
fn a_sine_message_is_recovered_within_tolerance() {
	let rate = 8000.0;
	let carrier = 500.0;
	let depth = 0.9;
	let count = 800;
	let message: Vec<f64> = (0..count)
		.map(|n| (2.0 * std::f64::consts::PI * 100.0 * (n as f64) / rate).sin())
		.collect();
	let signal = am_modulate(&message, carrier, rate, depth);
	let recovered = am_demodulate(&signal, carrier, rate, depth);
	let mut worst: f64 = 0.0;
	for n in 16..count - 16 {
		worst = worst.max((recovered[n] - message[n]).abs());
	}
	assert!(worst < 0.2, "worst error {worst}");
}

#[test]
fn the_symbol_count_sets_the_bits_per_symbol() {
	assert_eq!(bits_per_symbol(2), 1);
	assert_eq!(bits_per_symbol(4), 2);
	assert_eq!(bits_per_symbol(16), 4);
	assert_eq!(bits_per_symbol(256), 8);
}
