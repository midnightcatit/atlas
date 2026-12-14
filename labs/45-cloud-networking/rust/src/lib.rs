//! Lab 45: a hop-latency model across a VPC.
//!
//! A request is a sum of hops, and the hops are not equal. Same-zone is the
//! floor, a load balancer and a NAT gateway add processing, and a cross-region or
//! cross-ocean leg is the large term set by distance. A cache hit answers at the
//! edge and skips the origin hops entirely, which is the value of the edge as a
//! difference you can compute.

/// Typical and illustrative hop costs in microseconds. These are
/// order-of-magnitude figures for the shape of a path, not a measurement.
pub const SAME_ZONE_US: f64 = 300.0;
pub const CROSS_ZONE_US: f64 = 800.0;
pub const LOAD_BALANCER_US: f64 = 1000.0;
pub const NAT_GATEWAY_US: f64 = 500.0;
pub const TLS_HANDSHAKE_US: f64 = 30_000.0;
pub const CROSS_REGION_US: f64 = 30_000.0;
pub const CROSS_OCEAN_US: f64 = 110_000.0;

/// One hop on a path, with its cost in microseconds.
#[derive(Clone, Copy, Debug)]
pub struct Hop {
	pub name: &'static str,
	pub latency_us: f64,
}

/// The total latency of a path, the sum of its hops.
pub fn path_latency_us(hops: &[Hop]) -> f64 {
	hops.iter().map(|h| h.latency_us).sum()
}

/// The hop that contributes the most, the one worth attacking first.
pub fn slowest_hop(hops: &[Hop]) -> &Hop {
	assert!(!hops.is_empty(), "a path needs at least one hop");
	hops.iter()
		.max_by(|a, b| a.latency_us.partial_cmp(&b.latency_us).unwrap())
		.unwrap()
}

/// How much a cache hit saves by answering at the edge.
pub fn cache_saving_us(full_path: &[Hop], edge_us: f64) -> f64 {
	path_latency_us(full_path) - edge_us
}

/// Which of two placements is faster, by the sum of its hops.
pub fn faster_path<'a>(a: &'a [Hop], b: &'a [Hop]) -> &'static str {
	let la = path_latency_us(a);
	let lb = path_latency_us(b);
	if la < lb {
		"a"
	} else if lb < la {
		"b"
	} else {
		"tie"
	}
}
