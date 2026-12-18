use reasoning_method::*;

#[test]
fn qps_from_daily_users() {
	// A million users doing ten actions a day is about 116 queries a second.
	assert!((qps(1_000_000.0, 10.0) - 115.74).abs() < 0.01);
	// One action each, once a day, is a million a day over 86400 seconds.
	assert!((qps(86_400.0, 1.0) - 1.0).abs() < 1e-9);
}

#[test]
fn a_peak_multiplier_raises_the_rate() {
	assert_eq!(peak_qps(100.0, 3.0), 300.0);
}

#[test]
fn storage_grows_with_the_write_rate_and_the_horizon() {
	// 100M rows a day, 500 bytes each, ten years: about 182.5 TB.
	let bytes = storage_bytes(100e6, 500.0, 10.0);
	assert!((bytes - 1.825e14).abs() < 1e6);
}

#[test]
fn servers_round_up_and_never_hit_zero() {
	assert_eq!(servers_for(10_000.0, 2_000.0), 5);
	assert_eq!(servers_for(10_001.0, 2_000.0), 6);
	assert_eq!(servers_for(0.0, 2_000.0), 1);
}

#[test]
fn read_to_write_ratio() {
	assert_eq!(read_to_write(100.0, 1.0), 100.0);
}
