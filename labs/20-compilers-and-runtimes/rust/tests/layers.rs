//! Pin the pipeline to exact output: a known source string to a known token stream,
//! a known tree to a known bytecode, and a known program to a known result, with and
//! without the folding pass.

use minicomp::{compile, eval, eval_folded, fold, lex, parse, run, Expr, Op, Token};

#[test]
fn lexes_numbers_and_operators() {
	assert_eq!(
		lex("12+3*(4)").unwrap(),
		vec![
			Token::Num(12),
			Token::Plus,
			Token::Num(3),
			Token::Star,
			Token::LParen,
			Token::Num(4),
			Token::RParen,
		]
	);
	assert!(lex("1 @ 2").is_err());
}

#[test]
fn respects_precedence_and_parentheses() {
	assert_eq!(eval("1+2*3").unwrap(), 7);
	assert_eq!(eval("(1+2)*3").unwrap(), 9);
	assert_eq!(eval("10-4-3").unwrap(), 3); // left associative
	assert_eq!(eval("2*3+1").unwrap(), 7);
}

#[test]
fn folding_collapses_a_constant_subtree_to_one_number() {
	let tree = parse(&lex("1+2*3").unwrap()).unwrap();
	assert_eq!(fold(tree), Expr::Num(7));
}

#[test]
fn compiling_the_unfolded_tree_emits_a_postfix_walk() {
	let tree = parse(&lex("1+2*3").unwrap()).unwrap();
	assert_eq!(
		compile(&tree),
		vec![Op::Push(1), Op::Push(2), Op::Push(3), Op::Mul, Op::Add]
	);
	// The same tree, folded first, is a single push.
	assert_eq!(compile(&fold(tree)), vec![Op::Push(7)]);
}

#[test]
fn the_folded_and_unfolded_programs_agree_on_the_result() {
	for src in ["1+2*3", "(1+2)*3", "10-4-3", "2*3+1", "100/5/2"] {
		assert_eq!(eval(src).unwrap(), eval_folded(src).unwrap(), "source {src}");
	}
	assert_eq!(eval_folded("2*3+1").unwrap(), 7);
}

#[test]
fn the_vm_reports_underflow_and_a_dirty_stack() {
	assert!(run(&[Op::Add]).is_err());
	assert!(run(&[Op::Push(1), Op::Push(2)]).is_err()); // two values left
	assert!(run(&[Op::Push(1), Op::Push(0), Op::Div]).is_err());
}
