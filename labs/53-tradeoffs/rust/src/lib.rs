//! Lab 53: the trade-offs. A CAP choice simulator and the small models behind it.

/// Minutes in a year, the denominator for an availability promise.
pub const MINUTES_PER_YEAR: u32 = 365 * 24 * 60;

/// The property you must give up when you keep the other two. "CA" -> 'P'.
pub fn cap_choice(keep: &str) -> char {
	// Treat the two kept properties as bits, so "give up the third" is one operation.
	let kept = keep.trim().to_uppercase();
	let mut bits = 0u8;
	for ch in kept.chars() {
		match ch {
			'C' => bits |= 1,
			'A' => bits |= 2,
			'P' => bits |= 4,
			_ => panic!("unknown property: {ch}"),
		}
	}
	assert_eq!(bits.count_ones(), 2, "keep exactly two of C, A, P");
	// The union of all three is 7; XOR with the two kept leaves the one given up.
	match 7 ^ bits {
		1 => 'C',
		2 => 'A',
		4 => 'P',
		_ => unreachable!(),
	}
}

/// Combine the two choices into a PACELC label, e.g. "PA" and "EL" -> "PA/EL".
pub fn pacelc(partition_choice: &str, normal_choice: &str) -> String {
	let p = partition_choice.trim().to_uppercase();
	let e = normal_choice.trim().to_uppercase();
	assert!(p == "PA" || p == "PC", "partition choice must be PA or PC");
	assert!(e == "EL" || e == "EC", "normal choice must be EL or EC");
	format!("{p}/{e}")
}

/// Minutes a year down implied by an availability of `nines` nines.
pub fn downtime_minutes(nines: f64) -> f64 {
	MINUTES_PER_YEAR as f64 * 10f64.powf(-nines)
}

/// Expected writes lost in a year at a durability of `nines` nines.
pub fn expected_lost_writes(nines: f64, writes: f64) -> f64 {
	writes * 10f64.powf(-nines)
}

/// Write latency. Strong consistency waits one round trip to replicate; eventual does not.
pub fn write_latency_ms(base_ms: f64, rtt_ms: f64, strong: bool) -> f64 {
	base_ms + if strong { rtt_ms } else { 0.0 }
}
