//! Lab 54: the abstraction stack. A layered cost model.

/// Each layer: a name, the illustrative nanoseconds to cross into it, and what
/// it hides. The costs are order of magnitude, not a datasheet, and they rise
/// from the gates at the bottom to a distributed system at the top.
pub const LAYERS: &[(&str, u64, &str)] = &[
	("gates", 1, "the physics"),
	("instruction set", 3, "the gates"),
	("caches and memory", 100, "where the data lives"),
	("operating system", 300, "the hardware"),
	("library and runtime", 1_000, "the operating system calls"),
	("network stack", 5_000, "the wire"),
	("service and API", 500_000, "the network"),
	("distributed system", 2_000_000, "many machines"),
];

/// The cost in nanoseconds of one operation that crosses into `name`.
pub fn cost_of(name: &str) -> u64 {
	LAYERS
		.iter()
		.find(|(n, _, _)| *n == name)
		.map(|(_, c, _)| *c)
		.unwrap_or_else(|| panic!("unknown layer: {name}"))
}

/// What the layer at `name` hides.
pub fn hides_at(name: &str) -> &'static str {
	LAYERS
		.iter()
		.find(|(n, _, _)| *n == name)
		.map(|(_, _, h)| *h)
		.unwrap_or_else(|| panic!("unknown layer: {name}"))
}

/// Sum the cost of a path given as layer names.
pub fn path_cost(steps: &[&str]) -> u64 {
	steps.iter().map(|s| cost_of(s)).sum()
}

/// The step in a path that costs the most: the leak the abstraction was meant to hide.
pub fn dominant_leak<'a>(steps: &[&'a str]) -> &'a str {
	steps
		.iter()
		.copied()
		.max_by_key(|s| cost_of(s))
		.expect("empty path")
}

/// Whether each layer costs at least as much to cross as the one below it.
pub fn is_ordered() -> bool {
	LAYERS.windows(2).all(|w| w[0].1 <= w[1].1)
}
