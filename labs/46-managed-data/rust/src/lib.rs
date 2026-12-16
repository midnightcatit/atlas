//! Lab 46: a store-selection decision function.
//!
//! Each store answers some query shapes cheaply and the others not at all, and
//! the shape of the query is a fact about the feature, not a preference. A
//! chooser that knows each store's cost per shape picks the cheapest store that
//! can answer, so the family is a computed answer and a mixed workload shows why
//! one store cannot serve every question.

/// The query shapes, named as a feature would describe them.
pub const BY_KEY: &str = "by_key";
pub const BY_RANGE: &str = "by_range";
pub const JOIN: &str = "join";
pub const SCAN: &str = "scan";
pub const FREE_TEXT: &str = "free_text";

/// A store family and the cost in microseconds it answers each shape for.
///
/// A shape absent from `costs` is one the store cannot answer.
#[derive(Clone, Debug)]
pub struct Store {
	pub name: &'static str,
	pub costs: Vec<(&'static str, f64)>,
}

impl Store {
	/// The cost to answer a shape, or None when the store cannot.
	pub fn cost_for(&self, shape: &str) -> Option<f64> {
		self.costs.iter().find(|(s, _)| *s == shape).map(|(_, c)| *c)
	}
}

/// The cheapest store that can answer the shape.
///
/// Returns None when no store can answer it, which is the case where you need to
/// add a family rather than pick among the ones you have.
pub fn choose_store<'a>(stores: &'a [Store], shape: &str) -> Option<&'a Store> {
	stores
		.iter()
		.filter_map(|s| s.cost_for(shape).map(|c| (c, s)))
		.min_by(|a, b| a.0.partial_cmp(&b.0).unwrap())
		.map(|(_, s)| s)
}

/// Pick a store name for each shape in a mixed workload.
///
/// The shape slices are borrowed from the caller, so the pair carries the caller's
/// lifetime for the shape and the store's own `'static` name.
pub fn choose_workload<'a>(stores: &[Store], shapes: &[&'a str]) -> Vec<(&'a str, &'static str)> {
	shapes
		.iter()
		.map(|shape| {
			let store = choose_store(stores, shape).expect("a store must answer every shape");
			(*shape, store.name)
		})
		.collect()
}
