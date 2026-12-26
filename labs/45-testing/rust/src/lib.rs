//! Lab 35: a small expression parser, a printer, and the generators a property
//! test and a fuzzer need.
//!
//! The grammar:
//!     expr   := term (('+' | '-') term)*
//!     term   := factor ('*' factor)*
//!     factor := INT | '(' expr ')'
//!
//! The parser returns an Err with a position on anything it cannot read, which is
//! what lets the fuzzer check that it fails cleanly on input it never expected.

#[derive(Debug, Clone, PartialEq)]
pub enum Expr {
    Num(i64),
    Add(Box<Expr>, Box<Expr>),
    Sub(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}

#[derive(Debug, PartialEq)]
pub struct ParseError {
    pub message: String,
    pub position: usize,
}

#[derive(Debug, Clone)]
enum Tok {
    Int(i64, usize),
    Plus(usize),
    Minus(usize),
    Star(usize),
    LParen(usize),
    RParen(usize),
    Eof(usize),
}

fn tokenize(s: &str) -> Result<Vec<Tok>, ParseError> {
    let bytes = s.as_bytes();
    let mut i = 0;
    let mut tokens = Vec::new();
    while i < bytes.len() {
        let c = bytes[i] as char;
        if c.is_ascii_whitespace() {
            i += 1;
        } else if c.is_ascii_digit() {
            let start = i;
            while i < bytes.len() && (bytes[i] as char).is_ascii_digit() {
                i += 1;
            }
            let n: i64 = s[start..i].parse().map_err(|_| ParseError {
                message: "bad number".to_string(),
                position: start,
            })?;
            tokens.push(Tok::Int(n, start));
        } else {
            let token = match c {
                '+' => Tok::Plus(i),
                '-' => Tok::Minus(i),
                '*' => Tok::Star(i),
                '(' => Tok::LParen(i),
                ')' => Tok::RParen(i),
                other => {
                    return Err(ParseError {
                        message: format!("unexpected character {other:?}"),
                        position: i,
                    })
                }
            };
            tokens.push(token);
            i += 1;
        }
    }
    tokens.push(Tok::Eof(s.len()));
    Ok(tokens)
}

fn tag(token: &Tok) -> char {
    match token {
        Tok::Int(..) => 'n',
        Tok::Plus(_) => '+',
        Tok::Minus(_) => '-',
        Tok::Star(_) => '*',
        Tok::LParen(_) => '(',
        Tok::RParen(_) => ')',
        Tok::Eof(_) => 'e',
    }
}

fn pos(token: &Tok) -> usize {
    match token {
        Tok::Int(_, p)
        | Tok::Plus(p)
        | Tok::Minus(p)
        | Tok::Star(p)
        | Tok::LParen(p)
        | Tok::RParen(p)
        | Tok::Eof(p) => *p,
    }
}

struct Parser {
    tokens: Vec<Tok>,
    i: usize,
}

impl Parser {
    fn peek(&self) -> &Tok {
        &self.tokens[self.i]
    }

    fn advance(&mut self) -> Tok {
        let token = self.tokens[self.i].clone();
        self.i += 1;
        token
    }

    fn expr(&mut self) -> Result<Expr, ParseError> {
        let mut node = self.term()?;
        loop {
            match tag(self.peek()) {
                '+' => {
                    self.advance();
                    let rhs = self.term()?;
                    node = Expr::Add(Box::new(node), Box::new(rhs));
                }
                '-' => {
                    self.advance();
                    let rhs = self.term()?;
                    node = Expr::Sub(Box::new(node), Box::new(rhs));
                }
                _ => break,
            }
        }
        Ok(node)
    }

    fn term(&mut self) -> Result<Expr, ParseError> {
        let mut node = self.factor()?;
        while tag(self.peek()) == '*' {
            self.advance();
            let rhs = self.factor()?;
            node = Expr::Mul(Box::new(node), Box::new(rhs));
        }
        Ok(node)
    }

    fn factor(&mut self) -> Result<Expr, ParseError> {
        match self.peek().clone() {
            Tok::Int(n, _) => {
                self.advance();
                Ok(Expr::Num(n))
            }
            Tok::LParen(_) => {
                self.advance();
                let node = self.expr()?;
                if tag(self.peek()) != ')' {
                    return Err(ParseError {
                        message: "expected )".to_string(),
                        position: pos(self.peek()),
                    });
                }
                self.advance();
                Ok(node)
            }
            token => Err(ParseError {
                message: "expected a number or (".to_string(),
                position: pos(&token),
            }),
        }
    }
}

pub fn parse(s: &str) -> Result<Expr, ParseError> {
    let mut parser = Parser {
        tokens: tokenize(s)?,
        i: 0,
    };
    let node = parser.expr()?;
    let token = parser.peek().clone();
    if tag(&token) != 'e' {
        return Err(ParseError {
            message: "unexpected trailing input".to_string(),
            position: pos(&token),
        });
    }
    Ok(node)
}

pub fn to_string(ast: &Expr) -> String {
    match ast {
        Expr::Num(n) => n.to_string(),
        Expr::Add(a, b) => format!("({} + {})", to_string(a), to_string(b)),
        Expr::Sub(a, b) => format!("({} - {})", to_string(a), to_string(b)),
        Expr::Mul(a, b) => format!("({} * {})", to_string(a), to_string(b)),
    }
}

/// A small deterministic generator, so the property test and fuzzer are repeatable.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Self {
        Rng(seed)
    }

    pub fn next(&mut self) -> u64 {
        self.0 = self
            .0
            .wrapping_mul(6364136223846793005)
            .wrapping_add(1442695040888963407);
        self.0 >> 33
    }

    pub fn below(&mut self, n: u64) -> u64 {
        self.next() % n
    }
}

/// A random tree, used to feed the round-trip property.
pub fn random_expr(rng: &mut Rng, depth: u32) -> Expr {
    if depth >= 3 || rng.below(100) < 35 {
        return Expr::Num(rng.below(100) as i64);
    }
    let a = Box::new(random_expr(rng, depth + 1));
    let b = Box::new(random_expr(rng, depth + 1));
    match rng.below(3) {
        0 => Expr::Add(a, b),
        1 => Expr::Sub(a, b),
        _ => Expr::Mul(a, b),
    }
}
