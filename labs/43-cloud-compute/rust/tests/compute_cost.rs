//! Pin the cost arithmetic and the cold-start model to values worked out by hand,
//! so both are checked and not just printed.

use cloud_compute::{avg_latency_ms, cold_fraction_from_gap, crossover_requests, Shape};

const SERVERLESS: Shape = Shape { name: "serverless", idle_per_month: 0.0, per_request: 3e-7 };
const CONTAINER: Shape = Shape { name: "container", idle_per_month: 20.0, per_request: 1e-7 };
const VM: Shape = Shape { name: "vm", idle_per_month: 35.0, per_request: 0.0 };

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn monthly_cost_is_idle_plus_per_request() {
	assert!(close(SERVERLESS.monthly_cost(100_000_000.0), 30.0));
	assert!(close(CONTAINER.monthly_cost(0.0), 20.0));
}

#[test]
fn crossover_between_container_and_serverless() {
	assert!(close(crossover_requests(&CONTAINER, &SERVERLESS), 100_000_000.0));
}

#[test]
fn crossover_between_vm_and_container() {
	assert!(close(crossover_requests(&VM, &CONTAINER), 150_000_000.0));
}

#[test]
fn average_latency_weights_cold_and_warm() {
	assert!(close(avg_latency_ms(300.0, 1.0, 0.05), 15.95));
}

#[test]
fn cold_fraction_falls_as_traffic_rises() {
	let sparse = cold_fraction_from_gap(1.0, 5.0);
	let busy = cold_fraction_from_gap(60.0, 5.0);
	assert!((sparse - 0.006737947).abs() < 1e-9);
	assert!(busy < sparse);
}
