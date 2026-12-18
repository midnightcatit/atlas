// Lab 35: a small expression parser, a printer, and the generators a property
// test and a fuzzer need.
//
// The grammar:
//     expr   := term (('+' | '-') term)*
//     term   := factor ('*' factor)*
//     factor := INT | '(' expr ')'
//
// The parser throws ParseError with a position on anything it cannot read, which is
// what lets the fuzzer check that it fails cleanly on input it never expected.
// Numbers are parsed as long long, so a long run of digits cannot overflow the way a
// 32-bit int would, and the round-trip property holds on every generated tree.

#include <cctype>
#include <cstdint>
#include <iostream>
#include <memory>
#include <random>
#include <stdexcept>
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

// A parse failure, carrying the position in the input where it was found.
struct ParseError : std::runtime_error {
	int position;
	ParseError(const std::string& message, int pos)
	    : std::runtime_error(message + " at " + std::to_string(pos)), position(pos) {}
};

// A parse tree node. kind is 'n' for a number, or '+', '-', '*' for an operator.
struct Node {
	char kind = 'n';
	long long value = 0;
	std::unique_ptr<Node> lhs;
	std::unique_ptr<Node> rhs;
};

static Node num_node(long long value) {
	Node n;
	n.kind = 'n';
	n.value = value;
	return n;
}

static Node op_node(char op, Node lhs, Node rhs) {
	Node n;
	n.kind = op;
	n.lhs = std::make_unique<Node>(std::move(lhs));
	n.rhs = std::make_unique<Node>(std::move(rhs));
	return n;
}

// Deep structural equality, so the round-trip property can compare trees.
static bool equal(const Node& a, const Node& b) {
	if (a.kind != b.kind) return false;
	if (a.kind == 'n') return a.value == b.value;
	return equal(*a.lhs, *b.lhs) && equal(*a.rhs, *b.rhs);
}

static std::string to_string(const Node& n) {
	if (n.kind == 'n') return std::to_string(n.value);
	return "(" + to_string(*n.lhs) + " " + n.kind + " " + to_string(*n.rhs) + ")";
}

struct Token {
	char kind;  // 'i' int, '+', '-', '*', '(', ')', or 'e' eof
	long long value = 0;
	int pos = 0;
};

static std::vector<Token> tokenize(const std::string& s) {
	std::vector<Token> tokens;
	std::size_t i = 0;
	while (i < s.size()) {
		const char c = s[i];
		if (std::isspace(static_cast<unsigned char>(c))) {
			++i;
		} else if (std::isdigit(static_cast<unsigned char>(c))) {
			std::size_t j = i;
			while (j < s.size() && std::isdigit(static_cast<unsigned char>(s[j]))) ++j;
			tokens.push_back({'i', std::stoll(s.substr(i, j - i)), static_cast<int>(i)});
			i = j;
		} else if (c == '+' || c == '-' || c == '*' || c == '(' || c == ')') {
			tokens.push_back({c, 0, static_cast<int>(i)});
			++i;
		} else {
			throw ParseError(std::string("unexpected character '") + c + "'",
			                 static_cast<int>(i));
		}
	}
	tokens.push_back({'e', 0, static_cast<int>(s.size())});
	return tokens;
}

struct Parser {
	std::vector<Token> tokens;
	std::size_t i = 0;

	const Token& peek() const { return tokens[i]; }
	Token advance() { return tokens[i++]; }

	Node expr() {
		Node node = term();
		while (peek().kind == '+' || peek().kind == '-') {
			const char op = advance().kind;
			Node rhs = term();
			node = op_node(op, std::move(node), std::move(rhs));
		}
		return node;
	}

	Node term() {
		Node node = factor();
		while (peek().kind == '*') {
			advance();
			Node rhs = factor();
			node = op_node('*', std::move(node), std::move(rhs));
		}
		return node;
	}

	Node factor() {
		const Token token = peek();
		if (token.kind == 'i') {
			advance();
			return num_node(token.value);
		}
		if (token.kind == '(') {
			advance();
			Node node = expr();
			if (peek().kind != ')') throw ParseError("expected )", peek().pos);
			advance();
			return node;
		}
		throw ParseError("expected a number or (", token.pos);
	}
};

static Node parse(const std::string& s) {
	Parser parser{tokenize(s)};
	Node node = parser.expr();
	const Token token = parser.peek();
	if (token.kind != 'e') throw ParseError("unexpected token", token.pos);
	return node;
}

// A random tree, used to feed the round-trip property.
static Node random_ast(std::mt19937& rng, int depth = 0) {
	std::uniform_int_distribution<int> chance(0, 99);
	if (depth >= 3 || chance(rng) < 35) {
		std::uniform_int_distribution<int> pick(0, 99);
		return num_node(pick(rng));
	}
	std::uniform_int_distribution<int> which(0, 2);
	const int w = which(rng);
	const char op = w == 0 ? '+' : (w == 1 ? '-' : '*');
	Node left = random_ast(rng, depth + 1);
	Node right = random_ast(rng, depth + 1);
	return op_node(op, std::move(left), std::move(right));
}

int main() {
	std::cout << "lab 35: a parser, a property test, and a fuzzer\n";

	// Known expressions print in the expected shape.
	CHECK(to_string(parse("1+2")) == "(1 + 2)");
	CHECK(to_string(parse("(1+2)*3")) == "((1 + 2) * 3)");
	CHECK(equal(parse(" 7 "), num_node(7)));

	// Bad input raises ParseError, never anything else.
	{
		bool all_raised = true;
		for (const std::string& bad : {"", "(", "1+", "*3", "1 2", "1+@"}) {
			try {
				parse(bad);
				all_raised = false;
			} catch (const ParseError&) {
				// expected
			}
		}
		CHECK(all_raised);
	}

	// The demo: parse, print, and reparse one expression.
	{
		const std::string src = "(1+2)*3 - 4";
		const Node ast = parse(src);
		std::cout << "parsed:    " << src << "\n";
		std::cout << "printed:   " << to_string(ast) << "\n";
		const bool round_trip = equal(parse(to_string(ast)), ast);
		CHECK(round_trip);
		std::cout << "reparsed:  " << (round_trip ? "true" : "false") << "\n";
	}

	// Property: many random trees round-trip through print and parse.
	{
		std::mt19937 rng(1234);
		int checked = 0;
		bool ok = true;
		for (int i = 0; i < 300; ++i) {
			const Node tree = random_ast(rng);
			ok = ok && equal(parse(to_string(tree)), tree);
			++checked;
		}
		CHECK(ok);
		std::cout << "\nproperty:  " << checked
		          << " random trees round-trip through print and parse\n";
	}

	// Fuzzer: random and malformed strings either parse or raise ParseError.
	{
		std::mt19937 rng(99);
		const std::string alphabet = "0123456789+-*() xyz@#";
		std::uniform_int_distribution<int> length_pick(0, 12);
		std::uniform_int_distribution<std::size_t> char_pick(0, alphabet.size() - 1);
		int accepted = 0;
		int errors = 0;
		bool clean = true;
		for (int i = 0; i < 3000; ++i) {
			const int n = length_pick(rng);
			std::string s;
			for (int k = 0; k < n; ++k) s += alphabet[char_pick(rng)];
			try {
				parse(s);
				++accepted;
			} catch (const ParseError& e) {
				++errors;
				clean = clean && e.position >= 0 && e.position <= static_cast<int>(s.size());
			} catch (...) {
				clean = false;
			}
		}
		CHECK(clean);
		std::cout << "fuzzer:    " << accepted << " accepted, " << errors
		          << " clean ParseError, 0 other exceptions\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
