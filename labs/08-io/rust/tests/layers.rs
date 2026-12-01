//! Pin the model to numbers you can defend: a device dominates the path, the
//! known request queue costs a known total under each policy, and DMA beats a
//! hand copy once the transfer is real.

use io::*;

#[test]
fn a_device_crossing_dominates_the_total() {
	let path = read_path();
	// The device is the overwhelming majority of the path.
	assert!(stage_share(&path, "device (SSD)") > 0.9);
	// And the total is just the sum of the stages.
	assert_eq!(total_ns(&path), SSD_NS + 300 + 1_000 + 1_000 + 1_000);
}

#[test]
fn known_queue_costs_a_known_total_under_each_policy() {
	// The classic example: eight requests, head parked at cylinder 53.
	let q = [98, 183, 37, 122, 14, 124, 65, 67];
	assert_eq!(fcfs(&q, 53), 640);
	assert_eq!(sstf(&q, 53), 236);
	// SCAN moving up first, over a 0..199 disk.
	assert_eq!(scan(&q, 53, 199, true), 331);
}

#[test]
fn scan_serves_downward_when_it_starts_downward() {
	let q = [98, 183, 37, 122, 14, 124, 65, 67];
	// Down first: reach 14, drop to 0, then sweep up through the rest.
	let expected = (53 - 37) + (37 - 14) + (14 - 0) + 65 + (67 - 65) + (98 - 67) + (122 - 98)
		+ (124 - 122) + (183 - 124);
	assert_eq!(scan(&q, 53, 199, false), expected);
}

#[test]
fn dma_beats_programmed_io_for_a_real_transfer() {
	let mib = 1 << 20;
	// Programmed I/O costs two operations per 8-byte word.
	assert_eq!(programmed_io_cpu_ops(mib, 8), 262_144);
	assert!(dma_is_cheaper(mib, 8));
	// For a single word, the fixed setup is not worth it.
	assert!(!dma_is_cheaper(8, 8));
}
