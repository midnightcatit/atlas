//! Pin the hop sums and the cache saving to values worked out by hand, so both
//! are checked and not just printed.

use cloud_networking::{
	cache_saving_us, faster_path, path_latency_us, slowest_hop, Hop, CROSS_OCEAN_US, CROSS_REGION_US,
	CROSS_ZONE_US, LOAD_BALANCER_US, SAME_ZONE_US,
};

#[test]
fn a_path_is_the_sum_of_its_hops() {
	let path = [
		Hop { name: "same zone", latency_us: SAME_ZONE_US },
		Hop { name: "load balancer", latency_us: LOAD_BALANCER_US },
		Hop { name: "cross zone", latency_us: CROSS_ZONE_US },
	];
	assert_eq!(path_latency_us(&path), 2100.0);
}

#[test]
fn the_slowest_hop_is_the_one_to_attack() {
	let path = [
		Hop { name: "same zone", latency_us: SAME_ZONE_US },
		Hop { name: "cross ocean", latency_us: CROSS_OCEAN_US },
		Hop { name: "load balancer", latency_us: LOAD_BALANCER_US },
	];
	assert_eq!(slowest_hop(&path).name, "cross ocean");
}

#[test]
fn a_cache_hit_saves_the_origin_hops() {
	let full = [
		Hop { name: "edge", latency_us: SAME_ZONE_US },
		Hop { name: "load balancer", latency_us: LOAD_BALANCER_US },
		Hop { name: "cross zone", latency_us: CROSS_ZONE_US },
	];
	assert_eq!(cache_saving_us(&full, SAME_ZONE_US), 1800.0);
}

#[test]
fn placing_service_and_data_together_wins() {
	let together = [Hop { name: "same zone to data", latency_us: SAME_ZONE_US }];
	let apart = [Hop { name: "cross region to data", latency_us: CROSS_REGION_US }];
	assert_eq!(faster_path(&together, &apart), "a");
	assert_eq!(faster_path(&apart, &together), "b");
}

#[test]
fn equal_paths_tie() {
	let a = [Hop { name: "one", latency_us: SAME_ZONE_US }];
	let b = [Hop { name: "two", latency_us: SAME_ZONE_US }];
	assert_eq!(faster_path(&a, &b), "tie");
}
