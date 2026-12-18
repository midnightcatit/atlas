// Lab 40: a tiny HTTP server and a REST client.
//
// A request is a method, a path, headers, and a body. The server parses that, routes
// it to an in-memory store of items, and answers with a status code, headers, and a
// body. The client sends the request through the server and reads the reply. Nothing
// here is a real socket; the point is the request and response cycle and the meaning of
// each status code, which are easier to check when they are plain function calls.

#include <iostream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                    \
	do {                                                               \
		if (!(cond)) {                                                 \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": " \
			          << #cond << "\n";                                \
			++failures;                                                \
		}                                                              \
	} while (0)

static const std::map<int, std::string> REASONS = {
    {200, "OK"},          {201, "Created"},  {204, "No Content"},
    {400, "Bad Request"}, {404, "Not Found"}, {405, "Method Not Allowed"},
    {418, "I'm a teapot"},
};

struct Request {
	std::string method;
	std::string path;
	std::map<std::string, std::string> headers;
	std::string body;
};

struct Response {
	int status = 200;
	std::string reason;
	std::map<std::string, std::string> headers;
	std::string body;
};

static std::string trim(const std::string& s) {
	const std::size_t begin = s.find_first_not_of(" \t\r");
	if (begin == std::string::npos) return "";
	const std::size_t end = s.find_last_not_of(" \t\r");
	return s.substr(begin, end - begin + 1);
}

static std::vector<std::string> split_char(const std::string& s, char delim) {
	std::vector<std::string> out;
	std::string current;
	std::istringstream in(s);
	while (std::getline(in, current, delim)) out.push_back(current);
	return out;
}

// Read the start line and the headers of an HTTP/1.1 request.
Request parse_request(const std::string& raw) {
	std::string head;
	std::string body;
	const std::size_t sep = raw.find("\r\n\r\n");
	if (sep != std::string::npos) {
		head = raw.substr(0, sep);
		body = raw.substr(sep + 4);
	} else {
		head = raw;
	}
	const std::vector<std::string> lines = split_char(head, '\n');
	const std::vector<std::string> start = split_char(lines[0], ' ');
	Request req;
	req.method = start[0];
	req.path = start[1];
	for (std::size_t i = 1; i < lines.size(); ++i) {
		const std::string line = trim(lines[i]);
		if (line.empty()) continue;
		const std::size_t colon = line.find(':');
		req.headers[trim(line.substr(0, colon))] = trim(line.substr(colon + 1));
	}
	req.body = body;
	return req;
}

// Write a response as an HTTP/1.1 message.
std::string serialize_response(const Response& resp) {
	std::string out = "HTTP/1.1 " + std::to_string(resp.status) + " " + resp.reason;
	for (const auto& [name, value] : resp.headers) out += "\r\n" + name + ": " + value;
	return out + "\r\n\r\n" + resp.body;
}

// Read the status code back out of a serialized response.
int parse_status(const std::string& raw) {
	const std::size_t first = raw.find(' ');
	const std::size_t second = raw.find(' ', first + 1);
	return std::stoi(raw.substr(first + 1, second - first - 1));
}

static std::vector<std::string> nonempty_parts(const std::string& path) {
	std::vector<std::string> out;
	for (const std::string& part : split_char(path, '/')) {
		if (!part.empty()) out.push_back(part);
	}
	return out;
}

// A resource router over an in-memory list of items.
class App {
public:
	std::vector<std::string> items;

	Response handle(const Request& req) {
		if (req.path == "/teapot") return Response{418, REASONS.at(418), {}, ""};

		const std::vector<std::string> parts = nonempty_parts(req.path);
		if (parts.empty() || parts[0] != "items") return not_found();

		if (parts.size() == 1) {
			if (req.method == "GET") return json(200, items_json());
			if (req.method == "POST") {
				items.push_back(req.body);
				const int idx = static_cast<int>(items.size());
				Response resp = json(201, item_json(idx, req.body));
				resp.headers["Location"] = "/items/" + std::to_string(idx);
				return resp;
			}
			return method_not_allowed();
		}

		int idx;
		try {
			idx = std::stoi(parts[1]);
		} catch (const std::exception&) {
			return not_found();
		}
		if (idx < 1 || idx > static_cast<int>(items.size())) return not_found();

		if (req.method == "GET") return json(200, item_json(idx, items[idx - 1]));
		if (req.method == "PUT") {
			items[static_cast<std::size_t>(idx - 1)] = req.body;
			return json(200, item_json(idx, items[idx - 1]));
		}
		if (req.method == "DELETE") {
			items.erase(items.begin() + (idx - 1));
			return Response{204, REASONS.at(204), {}, ""};
		}
		return method_not_allowed();
	}

private:
	Response not_found() const { return Response{404, REASONS.at(404), {}, ""}; }
	Response method_not_allowed() const { return Response{405, REASONS.at(405), {}, ""}; }

	static Response json(int status, const std::string& payload) {
		return Response{status, REASONS.at(status), {{"Content-Type", "application/json"}}, payload};
	}

	std::string items_json() const {
		std::string out = "{\"items\": [";
		for (std::size_t i = 0; i < items.size(); ++i) {
			if (i) out += ", ";
			out += "\"" + items[i] + "\"";
		}
		return out + "]}";
	}

	static std::string item_json(int idx, const std::string& name) {
		return "{\"id\": " + std::to_string(idx) + ", \"name\": \"" + name + "\"}";
	}
};

// Send a request through the server and return the reply.
Response round_trip(App& app, const std::string& method, const std::string& path,
                    const std::string& body = "") {
	const std::string raw = method + " " + path + " HTTP/1.1\r\nHost: localhost\r\n" +
	                        "Content-Length: " + std::to_string(body.size()) + "\r\n\r\n" + body;
	return app.handle(parse_request(raw));
}

int main() {
	std::cout << "lab 40: a REST cycle and the status codes\n";

	// A collection starts empty.
	{
		App app;
		const Response resp = round_trip(app, "GET", "/items");
		CHECK(resp.status == 200);
		CHECK(resp.body == "{\"items\": []}");
	}

	// Create returns 201 with a Location.
	{
		App app;
		const Response resp = round_trip(app, "POST", "/items", "milk");
		CHECK(resp.status == 201);
		CHECK(resp.headers.at("Location") == "/items/1");
		const Response follow = round_trip(app, "GET", "/items/1");
		CHECK(follow.status == 200);
		CHECK(follow.body == "{\"id\": 1, \"name\": \"milk\"}");
	}

	// Missing resources are 404.
	{
		App app;
		CHECK(round_trip(app, "GET", "/items/9").status == 404);
		CHECK(round_trip(app, "GET", "/nope").status == 404);
		CHECK(round_trip(app, "GET", "/items/abc").status == 404);
	}

	// The wrong method is 405.
	{
		App app;
		round_trip(app, "POST", "/items", "milk");
		CHECK(round_trip(app, "POST", "/items/1").status == 405);
		CHECK(round_trip(app, "DELETE", "/items").status == 405);
	}

	// PUT is idempotent, POST is not.
	{
		App app;
		round_trip(app, "POST", "/items", "milk");
		const Response first = round_trip(app, "PUT", "/items/1", "oat milk");
		const Response second = round_trip(app, "PUT", "/items/1", "oat milk");
		CHECK(first.status == 200 && second.status == 200);
		CHECK(app.items.size() == 1);
		CHECK(app.items[0] == "oat milk");
	}
	{
		App app;
		round_trip(app, "POST", "/items", "milk");
		round_trip(app, "POST", "/items", "milk");
		CHECK(app.items.size() == 2);
	}

	// Delete then get is 404.
	{
		App app;
		round_trip(app, "POST", "/items", "milk");
		CHECK(round_trip(app, "DELETE", "/items/1").status == 204);
		CHECK(round_trip(app, "GET", "/items/1").status == 404);
	}

	// The teapot route.
	{
		App app;
		CHECK(round_trip(app, "GET", "/teapot").status == 418);
	}

	// Parsing reads the start line and the headers.
	{
		const std::string raw =
		    "GET /items/2 HTTP/1.1\r\nHost: localhost\r\nAccept: application/json\r\n\r\n";
		const Request req = parse_request(raw);
		CHECK(req.method == "GET");
		CHECK(req.path == "/items/2");
		CHECK(req.headers.at("Accept") == "application/json");
	}

	// A response serializes and parses back.
	{
		App app;
		const Response resp = round_trip(app, "GET", "/items");
		const std::string raw = serialize_response(resp);
		CHECK(raw.rfind("HTTP/1.1 200 OK", 0) == 0);
		CHECK(parse_status(raw) == 200);
	}

	// The demo: a full REST cycle.
	{
		App app;
		auto show = [&](const std::string& label, const Response& resp) {
			std::cout << label << " -> " << resp.status << " " << resp.reason << "\n";
		};

		std::cout << "a REST cycle against the tiny server\n";
		show("GET /items (empty)           ", round_trip(app, "GET", "/items"));

		const Response created = round_trip(app, "POST", "/items", "milk");
		show("POST /items                  ", created);
		std::cout << "   Location: " << created.headers.at("Location") << "\n";

		show("GET /items/1                 ", round_trip(app, "GET", "/items/1"));
		show("GET /items/9 (missing)       ", round_trip(app, "GET", "/items/9"));
		show("POST /items/1 (wrong method) ", round_trip(app, "POST", "/items/1"));

		std::cout << "\nPUT twice, then POST twice\n";
		round_trip(app, "PUT", "/items/1", "oat milk");
		round_trip(app, "PUT", "/items/1", "oat milk");
		std::cout << "   items after two PUTs: [" << app.items[0] << "] (idempotent, still one)\n";
		round_trip(app, "POST", "/items", "bread");
		round_trip(app, "POST", "/items", "bread");
		std::cout << "   items after two POSTs: " << app.items.size()
		          << " (not idempotent)\n";

		show("GET /items (now)             ", round_trip(app, "GET", "/items"));
		const int last = static_cast<int>(app.items.size());
		show("DELETE /items/1              ", round_trip(app, "DELETE", "/items/" + std::to_string(last)));
		show("GET /items/1 (gone)          ", round_trip(app, "GET", "/items/" + std::to_string(last)));

		std::cout << "\na serialized response looks like this:\n";
		std::cout << serialize_response(round_trip(app, "GET", "/items/1")) << "\n";
		std::cout << "   parsed status: "
		          << parse_status(serialize_response(round_trip(app, "GET", "/items"))) << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
