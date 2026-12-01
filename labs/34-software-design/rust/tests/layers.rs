//! The refactor keeps behaviour, and the state machine refuses illegal moves.

use design::*;

#[test]
fn tangled_and_layered_agree() {
    let line = "BUY,100,12.50";
    assert_eq!(process_line(line), process_line_tangled(line));
}

#[test]
fn both_reject_a_malformed_line() {
    assert_eq!(process_line("BUY,100"), "ERROR");
    assert_eq!(process_line_tangled("BUY,100"), "ERROR");
}

#[test]
fn layers_can_be_tested_alone() {
    let order = parse_order("SELL,10,3.00").unwrap();
    assert_eq!(
        order,
        Order {
            side: "SELL".to_string(),
            qty: 10,
            price: 3.0
        }
    );
    let decision = decide(&order);
    assert_eq!(decision.notional, 30.0);
    assert_eq!(render(&order, &decision), "SELL 10@3.00 notional=30.00 fee=0.03");
}

#[test]
fn parse_rejects_non_positive_size() {
    assert!(parse_order("BUY,0,10").is_err());
}

#[test]
fn state_machine_allows_the_legal_path() {
    let state = transition(OrderState::New, "submit").unwrap();
    let state = transition(state, "partial_fill").unwrap();
    let state = transition(state, "fill").unwrap();
    assert_eq!(state, OrderState::Filled);
}

#[test]
fn state_machine_refuses_cancel_after_fill() {
    assert!(transition(OrderState::Filled, "cancel").is_err());
}
