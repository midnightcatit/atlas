// Lab 14: a tiny compiler pipeline from source to bytecode.
//
// The whole pipeline is here, small enough to hold in your head: a lexer, a parser
// that builds a syntax tree with the usual precedence, a constant folder over the
// tree, a compiler to a stack machine's bytecode, and a virtual machine that runs
// it. The constant folder and the bytecode compiler are the two passes the module
// calls out, written out at the size a garden fits in.
//
// The tree owns its children with std::unique_ptr, which is C++'s answer to Rust's
// Box: one owner per node, freed when the root goes out of scope.

#include <cstdint>
#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": "       \
			          << #cond << "\n";                                      \
			++failures;                                                      \
		}                                                                    \
	} while (0)

// One token of the toy language.
enum class TokenKind { Num, Plus, Minus, Star, Slash, LParen, RParen };

struct Token {
	TokenKind kind;
	std::int64_t num = 0;
};

// Turn source text into tokens.
std::optional<std::vector<Token>> lex(const std::string& src, std::string* error) {
	std::vector<Token> out;
	std::size_t i = 0;
	while (i < src.size()) {
		const char c = src[i];
		switch (c) {
			case ' ':
			case '\t':
			case '\n':
			case '\r':
				++i;
				break;
			case '+':
				out.push_back({TokenKind::Plus});
				++i;
				break;
			case '-':
				out.push_back({TokenKind::Minus});
				++i;
				break;
			case '*':
				out.push_back({TokenKind::Star});
				++i;
				break;
			case '/':
				out.push_back({TokenKind::Slash});
				++i;
				break;
			case '(':
				out.push_back({TokenKind::LParen});
				++i;
				break;
			case ')':
				out.push_back({TokenKind::RParen});
				++i;
				break;
			default:
				if (c >= '0' && c <= '9') {
					std::int64_t n = 0;
					while (i < src.size() && src[i] >= '0' && src[i] <= '9') {
						n = n * 10 + (src[i] - '0');
						++i;
					}
					out.push_back({TokenKind::Num, n});
				} else {
					*error = std::string("unexpected character '") + c + "'";
					return std::nullopt;
				}
		}
	}
	return out;
}

// A node of the syntax tree.
enum class ExprKind { Num, Add, Sub, Mul, Div };

struct Expr {
	ExprKind kind;
	std::int64_t num = 0;
	std::unique_ptr<Expr> a;
	std::unique_ptr<Expr> b;
};

std::unique_ptr<Expr> number(std::int64_t n) {
	auto e = std::make_unique<Expr>();
	e->kind = ExprKind::Num;
	e->num = n;
	return e;
}

std::unique_ptr<Expr> binary(ExprKind kind, std::unique_ptr<Expr> a, std::unique_ptr<Expr> b) {
	auto e = std::make_unique<Expr>();
	e->kind = kind;
	e->a = std::move(a);
	e->b = std::move(b);
	return e;
}

// Structural equality, used to pin the folder's output to one number.
bool same(const Expr& x, const Expr& y) {
	if (x.kind != y.kind || x.num != y.num) {
		return false;
	}
	if (x.a && y.a) {
		if (!same(*x.a, *y.a)) {
			return false;
		}
	} else if (x.a || y.a) {
		return false;
	}
	if (x.b && y.b) {
		return same(*x.b, *y.b);
	}
	return !x.b && !y.b;
}

// A recursive-descent parser over the token stream.
class Parser {
public:
	explicit Parser(const std::vector<Token>& tokens) : tokens_(tokens) {}

	std::optional<std::unique_ptr<Expr>> parse(std::string* error) {
		auto e = expr(error);
		if (!e) {
			return std::nullopt;
		}
		if (pos_ != tokens_.size()) {
			*error = "trailing tokens";
			return std::nullopt;
		}
		return e;
	}

private:
	std::optional<Token> peek() const {
		if (pos_ < tokens_.size()) {
			return tokens_[pos_];
		}
		return std::nullopt;
	}

	std::optional<Token> bump() {
		auto t = peek();
		if (t) {
			++pos_;
		}
		return t;
	}

	// expr := term (('+' | '-') term)*
	std::optional<std::unique_ptr<Expr>> expr(std::string* error) {
		auto left = term(error);
		if (!left) {
			return std::nullopt;
		}
		while (auto op = peek()) {
			if (op->kind == TokenKind::Plus) {
				bump();
				auto rhs = term(error);
				if (!rhs) {
					return std::nullopt;
				}
				left = binary(ExprKind::Add, std::move(*left), std::move(*rhs));
			} else if (op->kind == TokenKind::Minus) {
				bump();
				auto rhs = term(error);
				if (!rhs) {
					return std::nullopt;
				}
				left = binary(ExprKind::Sub, std::move(*left), std::move(*rhs));
			} else {
				break;
			}
		}
		return left;
	}

	// term := factor (('*' | '/') factor)*
	std::optional<std::unique_ptr<Expr>> term(std::string* error) {
		auto left = factor(error);
		if (!left) {
			return std::nullopt;
		}
		while (auto op = peek()) {
			if (op->kind == TokenKind::Star) {
				bump();
				auto rhs = factor(error);
				if (!rhs) {
					return std::nullopt;
				}
				left = binary(ExprKind::Mul, std::move(*left), std::move(*rhs));
			} else if (op->kind == TokenKind::Slash) {
				bump();
				auto rhs = factor(error);
				if (!rhs) {
					return std::nullopt;
				}
				left = binary(ExprKind::Div, std::move(*left), std::move(*rhs));
			} else {
				break;
			}
		}
		return left;
	}

	// factor := Number | '(' expr ')'
	std::optional<std::unique_ptr<Expr>> factor(std::string* error) {
		auto t = bump();
		if (!t) {
			*error = "unexpected end of input";
			return std::nullopt;
		}
		if (t->kind == TokenKind::Num) {
			return number(t->num);
		}
		if (t->kind == TokenKind::LParen) {
			auto e = expr(error);
			if (!e) {
				return std::nullopt;
			}
			auto close = bump();
			if (!close || close->kind != TokenKind::RParen) {
				*error = "expected ')'";
				return std::nullopt;
			}
			return e;
		}
		*error = "unexpected token";
		return std::nullopt;
	}

	const std::vector<Token>& tokens_;
	std::size_t pos_ = 0;
};

// Fold subexpressions whose operands are all constants. This is the pass that
// turns 2 * 3 + 1 into 7 before any code is emitted.
std::unique_ptr<Expr> fold(std::unique_ptr<Expr> e) {
	if (e->kind == ExprKind::Num) {
		return e;
	}
	auto a = fold(std::move(e->a));
	auto b = fold(std::move(e->b));
	if (a->kind == ExprKind::Num && b->kind == ExprKind::Num) {
		const std::int64_t x = a->num;
		const std::int64_t y = b->num;
		bool folded = true;
		std::int64_t v = 0;
		switch (e->kind) {
			case ExprKind::Add:
				v = x + y;
				break;
			case ExprKind::Sub:
				v = x - y;
				break;
			case ExprKind::Mul:
				v = x * y;
				break;
			case ExprKind::Div:
				if (y == 0) {
					folded = false;
				} else {
					v = x / y;
				}
				break;
			case ExprKind::Num:
				break;
		}
		if (folded) {
			return number(v);
		}
	}
	return binary(e->kind, std::move(a), std::move(b));
}

// One bytecode instruction for the stack machine.
enum class OpKind { Push, Add, Sub, Mul, Div };

struct Op {
	OpKind kind;
	std::int64_t value = 0;
};

bool operator==(const Op& x, const Op& y) {
	return x.kind == y.kind && x.value == y.value;
}

// Compile a tree to bytecode by a post-order walk.
void emit(const Expr& e, std::vector<Op>& out) {
	switch (e.kind) {
		case ExprKind::Num:
			out.push_back({OpKind::Push, e.num});
			break;
		case ExprKind::Add:
			emit(*e.a, out);
			emit(*e.b, out);
			out.push_back({OpKind::Add});
			break;
		case ExprKind::Sub:
			emit(*e.a, out);
			emit(*e.b, out);
			out.push_back({OpKind::Sub});
			break;
		case ExprKind::Mul:
			emit(*e.a, out);
			emit(*e.b, out);
			out.push_back({OpKind::Mul});
			break;
		case ExprKind::Div:
			emit(*e.a, out);
			emit(*e.b, out);
			out.push_back({OpKind::Div});
			break;
	}
}

std::vector<Op> compile(const Expr& e) {
	std::vector<Op> out;
	emit(e, out);
	return out;
}

// Run bytecode on a value stack.
std::optional<std::int64_t> run(const std::vector<Op>& code, std::string* error) {
	std::vector<std::int64_t> stack;
	for (const auto& op : code) {
		if (op.kind == OpKind::Push) {
			stack.push_back(op.value);
			continue;
		}
		if (stack.size() < 2) {
			*error = "stack underflow";
			return std::nullopt;
		}
		const std::int64_t b = stack.back();
		stack.pop_back();
		const std::int64_t a = stack.back();
		stack.pop_back();
		switch (op.kind) {
			case OpKind::Add:
				stack.push_back(a + b);
				break;
			case OpKind::Sub:
				stack.push_back(a - b);
				break;
			case OpKind::Mul:
				stack.push_back(a * b);
				break;
			case OpKind::Div:
				if (b == 0) {
					*error = "division by zero";
					return std::nullopt;
				}
				stack.push_back(a / b);
				break;
			case OpKind::Push:
				break;
		}
	}
	if (stack.size() != 1) {
		*error = "stack ended with " + std::to_string(stack.size()) + " values";
		return std::nullopt;
	}
	return stack[0];
}

static std::optional<std::unique_ptr<Expr>> parse_source(const std::string& src,
                                                         std::string* error) {
	auto tokens = lex(src, error);
	if (!tokens) {
		return std::nullopt;
	}
	Parser p(*tokens);
	return p.parse(error);
}

// The whole pipeline, without the folding pass.
std::optional<std::int64_t> eval(const std::string& src, std::string* error) {
	auto tree = parse_source(src, error);
	if (!tree) {
		return std::nullopt;
	}
	return run(compile(**tree), error);
}

// The whole pipeline with the folding pass, so the bytecode is shorter.
std::optional<std::int64_t> eval_folded(const std::string& src, std::string* error) {
	auto tree = parse_source(src, error);
	if (!tree) {
		return std::nullopt;
	}
	return run(compile(*fold(std::move(*tree))), error);
}

int main() {
	std::cout << "lab 14: lex, parse, fold, compile, and run\n";

	// lexes numbers and operators.
	{
		std::string err;
		auto tokens = lex("12+3*(4)", &err);
		CHECK(tokens.has_value());
		if (tokens) {
			std::vector<TokenKind> kinds;
			for (const auto& t : *tokens) {
				kinds.push_back(t.kind);
			}
			CHECK((kinds == std::vector<TokenKind>{TokenKind::Num, TokenKind::Plus,
			                                       TokenKind::Num, TokenKind::Star,
			                                       TokenKind::LParen, TokenKind::Num,
			                                       TokenKind::RParen}));
			CHECK((*tokens)[0].num == 12);
		}
		CHECK(!lex("1 @ 2", &err).has_value());
		std::cout << "  lex -> 7 tokens, bad char rejected\n";
	}

	// respects precedence and parentheses.
	{
		std::string err;
		CHECK(eval("1+2*3", &err) == 7);
		CHECK(eval("(1+2)*3", &err) == 9);
		CHECK(eval("10-4-3", &err) == 3); // left associative
		CHECK(eval("2*3+1", &err) == 7);
		std::cout << "  1+2*3=7, (1+2)*3=9, 10-4-3=3\n";
	}

	// folding collapses a constant subtree to one number.
	{
		std::string err;
		auto tree = parse_source("1+2*3", &err);
		CHECK(tree.has_value());
		auto folded = fold(std::move(*tree));
		CHECK(same(*folded, *number(7)));
		std::cout << "  fold(1+2*3) -> 7\n";
	}

	// compiling the unfolded tree emits a postfix walk.
	{
		std::string err;
		auto tree = parse_source("1+2*3", &err);
		CHECK(tree.has_value());
		auto code = compile(**tree);
		CHECK((code == std::vector<Op>{{OpKind::Push, 1}, {OpKind::Push, 2},
		                               {OpKind::Push, 3}, {OpKind::Mul}, {OpKind::Add}}));
		// The same tree, folded first, is a single push.
		auto folded_code = compile(*fold(std::move(*tree)));
		CHECK((folded_code == std::vector<Op>{{OpKind::Push, 7}}));
		std::cout << "  compile -> push 1, push 2, push 3, mul, add\n";
	}

	// the folded and unfolded programs agree on the result.
	{
		std::string err;
		bool agree = true;
		for (const char* src : {"1+2*3", "(1+2)*3", "10-4-3", "2*3+1", "100/5/2"}) {
			agree = agree && eval(src, &err) == eval_folded(src, &err);
		}
		CHECK(agree);
		CHECK(eval_folded("2*3+1", &err) == 7);
		std::cout << "  folded and unfolded agree on 5 programs\n";
	}

	// the vm reports underflow and a dirty stack.
	{
		std::string err;
		CHECK(!run({{OpKind::Add}}, &err).has_value());
		CHECK(!run({{OpKind::Push, 1}, {OpKind::Push, 2}}, &err).has_value());
		CHECK(!run({{OpKind::Push, 1}, {OpKind::Push, 0}, {OpKind::Div}}, &err).has_value());
		std::cout << "  vm -> underflow, dirty stack, div by zero all rejected\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
