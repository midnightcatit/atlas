//! Lab 40: a tiny HTTP server and a REST client.
//!
//! A request is a method, a path, headers, and a body. The server parses that, routes
//! it to an in-memory store of items, and answers with a status code, headers, and a
//! body. The client sends the request through the server and reads the reply. Nothing
//! here opens a socket; the point is the request and response cycle and the meaning of
//! each status code, which are easier to check as ordinary function calls.

/// The reason phrase for a status code.
pub fn reason(status: u16) -> &'static str {
	match status {
		200 => "OK",
		201 => "Created",
		204 => "No Content",
		400 => "Bad Request",
		404 => "Not Found",
		405 => "Method Not Allowed",
		418 => "I'm a teapot",
		_ => "Unknown",
	}
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Request {
	pub method: String,
	pub path: String,
	pub headers: Vec<(String, String)>,
	pub body: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Response {
	pub status: u16,
	pub headers: Vec<(String, String)>,
	pub body: String,
}

impl Response {
	pub fn new(status: u16) -> Self {
		Self { status, headers: Vec::new(), body: String::new() }
	}

	pub fn reason(&self) -> &'static str {
		reason(self.status)
	}

	pub fn header(&self, name: &str) -> Option<&str> {
		self.headers
			.iter()
			.find(|(k, _)| k == name)
			.map(|(_, v)| v.as_str())
	}
}

/// Read the start line and the headers of an HTTP/1.1 request.
pub fn parse_request(raw: &str) -> Option<Request> {
	let (head, body) = match raw.split_once("\r\n\r\n") {
		Some((h, b)) => (h, b),
		None => (raw, ""),
	};
	let mut lines = head.split("\r\n");
	let start = lines.next()?;
	let mut parts = start.split(' ');
	let method = parts.next()?.to_string();
	let path = parts.next()?.to_string();
	let mut headers = Vec::new();
	for line in lines {
		if line.is_empty() {
			continue;
		}
		if let Some((name, value)) = line.split_once(':') {
			headers.push((name.trim().to_string(), value.trim().to_string()));
		}
	}
	Some(Request { method, path, headers, body: body.to_string() })
}

/// Write a response as an HTTP/1.1 message.
pub fn serialize_response(resp: &Response) -> String {
	let mut out = format!("HTTP/1.1 {} {}\r\n", resp.status, resp.reason());
	for (name, value) in &resp.headers {
		out.push_str(&format!("{name}: {value}\r\n"));
	}
	out.push_str("\r\n");
	out.push_str(&resp.body);
	out
}

/// Read the status code back out of a serialized response.
pub fn parse_status(raw: &str) -> Option<u16> {
	raw.split(' ').nth(1)?.parse().ok()
}

fn json_array(items: &[String]) -> String {
	let inner: Vec<String> = items.iter().map(|s| format!("\"{s}\"")).collect();
	format!("[{}]", inner.join(", "))
}

/// A resource router over an in-memory list of items.
#[derive(Clone, Debug, Default)]
pub struct App {
	pub items: Vec<String>,
}

impl App {
	pub fn new() -> Self {
		Self { items: Vec::new() }
	}

	fn json(&self, status: u16, body: &str, extra: Option<(String, String)>) -> Response {
		let mut headers = vec![("Content-Type".to_string(), "application/json".to_string())];
		if let Some(h) = extra {
			headers.push(h);
		}
		Response { status, headers, body: body.to_string() }
	}

	pub fn handle(&mut self, req: &Request) -> Response {
		if req.path == "/teapot" {
			return Response::new(418);
		}

		let parts: Vec<&str> = req.path.split('/').filter(|p| !p.is_empty()).collect();
		if parts.is_empty() || parts[0] != "items" {
			return Response::new(404);
		}

		if parts.len() == 1 {
			match req.method.as_str() {
				"GET" => {
					let body = format!("{{\"items\": {}}}", json_array(&self.items));
					return self.json(200, &body, None);
				}
				"POST" => {
					self.items.push(req.body.clone());
					let idx = self.items.len();
					let body = format!("{{\"id\": {}, \"name\": \"{}\"}}", idx, req.body);
					let extra = ("Location".to_string(), format!("/items/{idx}"));
					return self.json(201, &body, Some(extra));
				}
				_ => return Response::new(405),
			}
		}

		let idx: usize = match parts[1].parse() {
			Ok(v) => v,
			Err(_) => return Response::new(404),
		};
		if idx < 1 || idx > self.items.len() {
			return Response::new(404);
		}

		match req.method.as_str() {
			"GET" => {
				let body = format!("{{\"id\": {}, \"name\": \"{}\"}}", idx, self.items[idx - 1]);
				self.json(200, &body, None)
			}
			"PUT" => {
				self.items[idx - 1] = req.body.clone();
				let body = format!("{{\"id\": {}, \"name\": \"{}\"}}", idx, self.items[idx - 1]);
				self.json(200, &body, None)
			}
			"DELETE" => {
				self.items.remove(idx - 1);
				Response::new(204)
			}
			_ => Response::new(405),
		}
	}
}

/// Send a request through the server and return the reply.
pub fn round_trip(app: &mut App, method: &str, path: &str, body: &str) -> Response {
	let raw = format!(
		"{method} {path} HTTP/1.1\r\nHost: localhost\r\nContent-Length: {}\r\n\r\n{body}",
		body.len()
	);
	let request = parse_request(&raw).expect("a built request parses");
	app.handle(&request)
}
