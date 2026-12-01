//! Pin the cache accounting to traces whose hit and miss counts are worked out by
//! hand, so the simulator is checked and not just printed.

use cache::{traces, Cache};

#[test]
fn direct_mapped_conflicts_but_a_wider_cache_absorbs() {
	// Two addresses that share an index and differ in tag, alternating.
	let trace: Vec<u64> = (0..6).map(|i| (i % 2) * 32).collect();

	// One set, one way: they evict each other every time, so every access misses.
	let mut direct = Cache::new(16, 1, 16);
	direct.run(&trace);
	assert_eq!(direct.hits(), 0);
	assert_eq!(direct.misses(), 6);

	// One set, two ways: both tags fit after the first pass, so only 2 miss.
	let mut two_way = Cache::new(32, 2, 16);
	two_way.run(&trace);
	assert_eq!(two_way.hits(), 4);
	assert_eq!(two_way.misses(), 2);
}

#[test]
fn sequential_trace_hits_on_the_second_read_of_a_line() {
	// Four lines, two reads each, forward. Distinct blocks map to distinct sets, so
	// each line misses on its first read and hits on the second.
	let trace = traces::sequential(4, 16, 2);
	assert_eq!(trace, vec![0, 4, 16, 20, 32, 36, 48, 52]);

	let mut cache = Cache::new(64, 1, 16);
	cache.run(&trace);
	assert_eq!(cache.hits(), 4);
	assert_eq!(cache.misses(), 4);
	assert_eq!(cache.num_sets(), 4);
}

#[test]
fn lru_evicts_the_least_recently_used_line() {
	// Two ways, one set. Read 0, then 16, touch 0, then a third tag forces an
	// eviction, and LRU must drop 16 (the oldest) and keep 0.
	let mut cache = Cache::new(32, 2, 16);
	let out = cache.run(&[0, 16, 0, 32, 0]);

	assert_eq!(out.iter().filter(|a| a.hit).count(), 2);
	assert_eq!(cache.hits(), 2);
	assert_eq!(cache.misses(), 3);
	// The last read of 0 is a hit, which only holds if 16 was the one evicted.
	assert!(out[4].hit);
}

#[test]
fn hit_rate_is_hits_over_accesses() {
	let mut cache = Cache::new(64, 1, 16);
	cache.run(&traces::sequential(4, 16, 2));
	assert_eq!(cache.accesses(), 8);
	assert!((cache.hit_rate() - 0.5).abs() < f64::EPSILON);
}

#[test]
fn a_loop_fits_once_the_cache_holds_the_region() {
	let trace = traces::looping(4, 16, 6); // 24 accesses over 4 lines

	// Four sets, one way: the four lines live in four sets, so it fits.
	let mut fits = Cache::new(64, 1, 16);
	fits.run(&trace);
	assert_eq!(fits.misses(), 4); // one per line first time
	assert_eq!(fits.hits(), 20);

	// Two sets, one way: four lines collide, so every pass re-fetches.
	let mut small = Cache::new(32, 1, 16);
	small.run(&trace);
	assert_eq!(small.misses(), 24);
	assert_eq!(small.hits(), 0);
}
