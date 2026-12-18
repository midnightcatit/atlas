//! Pin each line, the idle cost, the total, and the ranking to known numbers, so the
//! cost model is checked and not asserted.

use cost::CostModel;

fn model() -> CostModel {
	CostModel {
		storage_gb: 1000.0,
		storage_price: 0.02,
		egress_gb: 5000.0,
		egress_price: 0.09,
		instances: 4,
		hours: 720.0,
		instance_price: 0.20,
		utilization: 0.4,
		requests: 50_000_000,
		request_price: 0.20,
	}
}

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn the_lines() {
	let m = model();
	assert!(close(m.storage(), 20.0));
	assert!(close(m.egress(), 450.0));
	assert!(close(m.compute(), 576.0));
	assert!(close(m.requests_cost(), 10.0));
}

#[test]
fn idle_is_the_unused_share_of_compute() {
	// 40 percent utilized means 60 percent of the compute line bought nothing.
	assert!(close(model().idle(), 345.6));
}

#[test]
fn total_adds_the_lines() {
	assert!(close(model().total(), 1056.0));
}

#[test]
fn ranked_puts_compute_and_egress_on_top() {
	let ranked = model().ranked();
	assert_eq!(ranked[0].name, "compute");
	assert_eq!(ranked[1].name, "egress");
	assert_eq!(ranked[ranked.len() - 1].name, "requests");
}

#[test]
fn waste_finds_egress_and_idle() {
	let waste = model().waste();
	assert_eq!(waste[0].name, "egress");
	assert!(close(waste[0].cost, 450.0));
	assert!(close(waste[1].cost, 345.6));
}

#[test]
fn the_what_if_removes_the_egress_line() {
	assert!(close(model().without_egress(), 606.0));
}
