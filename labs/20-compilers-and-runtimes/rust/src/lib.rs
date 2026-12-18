//! Lab 14: a tiny compiler pipeline from source to bytecode.
//!
//! The whole pipeline is here, small enough to hold in your head: a lexer, a parser
//! that builds a syntax tree with the usual precedence, a constant folder over the
//! tree, a compiler to a stack machine's bytecode, and a virtual machine that runs
//! it. The constant folder and the bytecode compiler are the two passes the module
//! calls out, written out at the size a garden fits in.

/// One token of the toy language.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Token {
	Num(i64),
	Plus,
	Minus,
	Star,
	Slash,
	LParen,
	RParen,
}

/// Turn source text into tokens.
pub fn lex(src: &str) -> Result<Vec<Token>, String> {
	let mut out = Vec::new();
	let mut chars = src.chars().peekable();
	while let Some(c) = chars.next() {
		match c {
			' ' | '\t' | '\n' | '\r' => {}
			'+' => out.push(Token::Plus),
			'-' => out.push(Token::Minus),
			'*' => out.push(Token::Star),
			'/' => out.push(Token::Slash),
			'(' => out.push(Token::LParen),
			')' => out.push(Token::RParen),
			'0'..='9' => {
				let mut n = c.to_digit(10).expect("a digit") as i64;
				while let Some(d) = chars.peek().and_then(|c| c.to_digit(10)) {
					n = n * 10 + d as i64;
					chars.next();
				}
				out.push(Token::Num(n));
			}
			other => return Err(format!("unexpected character '{other}'")),
		}
	}
	Ok(out)
}

/// A node of the syntax tree.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Expr {
	Num(i64),
	Add(Box<Expr>, Box<Expr>),
	Sub(Box<Expr>, Box<Expr>),
	Mul(Box<Expr>, Box<Expr>),
	Div(Box<Expr>, Box<Expr>),
}

struct Parser<'a> {
	tokens: &'a [Token],
	pos: usize,
}

impl<'a> Parser<'a> {
	fn peek(&self) -> Option<Token> {
		self.tokens.get(self.pos).copied()
	}

	fn bump(&mut self) -> Option<Token> {
		let t = self.peek();
		if t.is_some() {
			self.pos += 1;
		}
		t
	}

	/// expr := term (('+' | '-') term)*
	fn expr(&mut self) -> Result<Expr, String> {
		let mut left = self.term()?;
		while let Some(op) = self.peek() {
			match op {
				Token::Plus => {
					self.bump();
					left = Expr::Add(Box::new(left), Box::new(self.term()?));
				}
				Token::Minus => {
					self.bump();
					left = Expr::Sub(Box::new(left), Box::new(self.term()?));
				}
				_ => break,
			}
		}
		Ok(left)
	}

	/// term := factor (('*' | '/') factor)*
	fn term(&mut self) -> Result<Expr, String> {
		let mut left = self.factor()?;
		while let Some(op) = self.peek() {
			match op {
				Token::Star => {
					self.bump();
					left = Expr::Mul(Box::new(left), Box::new(self.factor()?));
				}
				Token::Slash => {
					self.bump();
					left = Expr::Div(Box::new(left), Box::new(self.factor()?));
				}
				_ => break,
			}
		}
		Ok(left)
	}

	/// factor := Number | '(' expr ')'
	fn factor(&mut self) -> Result<Expr, String> {
		match self.bump() {
			Some(Token::Num(n)) => Ok(Expr::Num(n)),
			Some(Token::LParen) => {
				let e = self.expr()?;
				match self.bump() {
					Some(Token::RParen) => Ok(e),
					_ => Err("expected ')'".into()),
				}
			}
			other => Err(format!("unexpected token {other:?}")),
		}
	}
}

/// Parse a token stream into a tree.
pub fn parse(tokens: &[Token]) -> Result<Expr, String> {
	let mut p = Parser { tokens, pos: 0 };
	let e = p.expr()?;
	if p.pos != tokens.len() {
		return Err("trailing tokens".into());
	}
	Ok(e)
}

/// Fold subexpressions whose operands are all constants. This is the pass that
/// turns `2 * 3 + 1` into `7` before any code is emitted.
pub fn fold(e: Expr) -> Expr {
	match e {
		Expr::Num(n) => Expr::Num(n),
		Expr::Add(a, b) => bin(fold(*a), fold(*b), Expr::Add, |x, y| Some(x + y)),
		Expr::Sub(a, b) => bin(fold(*a), fold(*b), Expr::Sub, |x, y| Some(x - y)),
		Expr::Mul(a, b) => bin(fold(*a), fold(*b), Expr::Mul, |x, y| Some(x * y)),
		Expr::Div(a, b) => bin(fold(*a), fold(*b), Expr::Div, |x, y| if y == 0 { None } else { Some(x / y) }),
	}
}

/// Apply a binary op, folding to a number when both sides are numbers and the
/// operation is defined; otherwise rebuild the node.
fn bin(
	a: Expr,
	b: Expr,
	make: fn(Box<Expr>, Box<Expr>) -> Expr,
	op: impl Fn(i64, i64) -> Option<i64>,
) -> Expr {
	if let (Expr::Num(x), Expr::Num(y)) = (&a, &b) {
		if let Some(v) = op(*x, *y) {
			return Expr::Num(v);
		}
	}
	make(Box::new(a), Box::new(b))
}

/// One bytecode instruction for the stack machine.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Op {
	Push(i64),
	Add,
	Sub,
	Mul,
	Div,
}

/// Compile a tree to bytecode by a post-order walk.
pub fn compile(e: &Expr) -> Vec<Op> {
	let mut out = Vec::new();
	emit(e, &mut out);
	out
}

fn emit(e: &Expr, out: &mut Vec<Op>) {
	match e {
		Expr::Num(n) => out.push(Op::Push(*n)),
		Expr::Add(a, b) => {
			emit(a, out);
			emit(b, out);
			out.push(Op::Add);
		}
		Expr::Sub(a, b) => {
			emit(a, out);
			emit(b, out);
			out.push(Op::Sub);
		}
		Expr::Mul(a, b) => {
			emit(a, out);
			emit(b, out);
			out.push(Op::Mul);
		}
		Expr::Div(a, b) => {
			emit(a, out);
			emit(b, out);
			out.push(Op::Div);
		}
	}
}

/// Run bytecode on a value stack.
pub fn run(code: &[Op]) -> Result<i64, String> {
	let mut stack: Vec<i64> = Vec::new();
	for op in code {
		match op {
			Op::Push(n) => stack.push(*n),
			Op::Add => {
				let (b, a) = pop2(&mut stack)?;
				stack.push(a + b);
			}
			Op::Sub => {
				let (b, a) = pop2(&mut stack)?;
				stack.push(a - b);
			}
			Op::Mul => {
				let (b, a) = pop2(&mut stack)?;
				stack.push(a * b);
			}
			Op::Div => {
				let (b, a) = pop2(&mut stack)?;
				if b == 0 {
					return Err("division by zero".into());
				}
				stack.push(a / b);
			}
		}
	}
	if stack.len() == 1 {
		Ok(stack[0])
	} else {
		Err(format!("stack ended with {} values", stack.len()))
	}
}

fn pop2(stack: &mut Vec<i64>) -> Result<(i64, i64), String> {
	let b = stack.pop().ok_or("stack underflow")?;
	let a = stack.pop().ok_or("stack underflow")?;
	Ok((b, a))
}

/// The whole pipeline, without the folding pass.
pub fn eval(src: &str) -> Result<i64, String> {
	let e = parse(&lex(src)?)?;
	run(&compile(&e))
}

/// The whole pipeline with the folding pass, so the bytecode is shorter.
pub fn eval_folded(src: &str) -> Result<i64, String> {
	let e = parse(&lex(src)?)?;
	run(&compile(&fold(e)))
}
