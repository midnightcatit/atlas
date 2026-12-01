//! Pin the status codes and the store to known outcomes, so the claim that PUT is
//! idempotent while POST is not, and that a missing resource is a 404, are checked.

use http_lab::{parse_request, parse_status, round_trip, serialize_response, App};

#[test]
fn get_collection_starts_empty() {
	let mut app = App::new();
	let resp = round_trip(&mut app, "GET", "/items", "");
	assert_eq!(resp.status, 200);
	assert_eq!(resp.body, "{\"items\": []}");
}

#[test]
fn create_returns_201_with_a_location() {
	let mut app = App::new();
	let resp = round_trip(&mut app, "POST", "/items", "milk");
	assert_eq!(resp.status, 201);
	assert_eq!(resp.header("Location"), Some("/items/1"));
	let follow = round_trip(&mut app, "GET", "/items/1", "");
	assert_eq!(follow.status, 200);
	assert_eq!(follow.body, "{\"id\": 1, \"name\": \"milk\"}");
}

#[test]
fn missing_resources_are_404() {
	let mut app = App::new();
	assert_eq!(round_trip(&mut app, "GET", "/items/9", "").status, 404);
	assert_eq!(round_trip(&mut app, "GET", "/nope", "").status, 404);
	assert_eq!(round_trip(&mut app, "GET", "/items/abc", "").status, 404);
}

#[test]
fn wrong_method_is_405() {
	let mut app = App::new();
	round_trip(&mut app, "POST", "/items", "milk");
	assert_eq!(round_trip(&mut app, "POST", "/items/1", "").status, 405);
	assert_eq!(round_trip(&mut app, "DELETE", "/items", "").status, 405);
}

#[test]
fn put_is_idempotent() {
	let mut app = App::new();
	round_trip(&mut app, "POST", "/items", "milk");
	let first = round_trip(&mut app, "PUT", "/items/1", "oat milk");
	let second = round_trip(&mut app, "PUT", "/items/1", "oat milk");
	assert_eq!(first.status, 200);
	assert_eq!(second.status, 200);
	assert_eq!(app.items.len(), 1);
	assert_eq!(app.items, vec!["oat milk".to_string()]);
}

#[test]
fn post_is_not_idempotent() {
	let mut app = App::new();
	round_trip(&mut app, "POST", "/items", "milk");
	round_trip(&mut app, "POST", "/items", "milk");
	assert_eq!(app.items.len(), 2);
}

#[test]
fn delete_then_get_is_404() {
	let mut app = App::new();
	round_trip(&mut app, "POST", "/items", "milk");
	assert_eq!(round_trip(&mut app, "DELETE", "/items/1", "").status, 204);
	assert_eq!(round_trip(&mut app, "GET", "/items/1", "").status, 404);
}

#[test]
fn the_teapot_route() {
	let mut app = App::new();
	assert_eq!(round_trip(&mut app, "GET", "/teapot", "").status, 418);
}

#[test]
fn request_parsing_reads_the_start_line_and_headers() {
	let raw = "GET /items/2 HTTP/1.1\r\nHost: localhost\r\nAccept: application/json\r\n\r\n";
	let req = parse_request(raw).expect("parses");
	assert_eq!(req.method, "GET");
	assert_eq!(req.path, "/items/2");
	assert!(req
		.headers
		.iter()
		.any(|(k, v)| k == "Accept" && v == "application/json"));
}

#[test]
fn a_response_serializes_and_parses_back() {
	let mut app = App::new();
	let resp = round_trip(&mut app, "GET", "/items", "");
	let raw = serialize_response(&resp);
	assert!(raw.starts_with("HTTP/1.1 200 OK"));
	assert_eq!(parse_status(&raw), Some(200));
}
