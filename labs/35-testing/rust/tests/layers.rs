//! An example test, a property test, and a fuzzer, over the same parser.

use testing::*;

#[test]
fn known_expressions() {
    assert_eq!(to_string(&parse("1+2").unwrap()), "(1 + 2)");
    assert_eq!(to_string(&parse("(1+2)*3").unwrap()), "((1 + 2) * 3)");
    assert_eq!(parse(" 7 ").unwrap(), Expr::Num(7));
}

#[test]
fn bad_input_is_an_error() {
    for bad in ["", "(", "1+", "*3", "1 2", "1+@"] {
        assert!(parse(bad).is_err(), "{bad:?}");
    }
}

#[test]
fn property_print_parse_round_trips() {
    let mut rng = Rng::new(1234);
    for _ in 0..300 {
        let ast = random_expr(&mut rng, 0);
        assert_eq!(parse(&to_string(&ast)).unwrap(), ast);
    }
}

#[test]
fn fuzzer_never_panics_and_errors_have_a_position() {
    let alphabet = b"0123456789+-*() xyz@#";
    let mut rng = Rng::new(99);
    for _ in 0..3000 {
        let n = rng.below(13) as usize;
        let s: String = (0..n)
            .map(|_| alphabet[rng.below(alphabet.len() as u64) as usize] as char)
            .collect();
        match parse(&s) {
            Ok(_) => {}
            Err(e) => assert!(e.position <= s.len(), "{s:?} position {}", e.position),
        }
    }
}
