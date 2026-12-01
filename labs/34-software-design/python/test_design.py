"""The refactor keeps behaviour, and the state machine refuses illegal moves."""

from design import (
    Decision,
    Order,
    OrderState,
    decide,
    parse_order,
    process_line,
    process_line_tangled,
    render,
    transition,
)


def test_tangled_and_layered_agree():
    line = 'BUY,100,12.50'
    assert process_line(line) == process_line_tangled(line)


def test_both_reject_a_malformed_line():
    bad = 'BUY,100'
    assert process_line(bad) == 'ERROR'
    assert process_line_tangled(bad) == 'ERROR'


def test_layers_can_be_tested_alone():
    order = parse_order('SELL,10,3.00')
    assert order == Order('SELL', 10, 3.0)
    decision = decide(order)
    assert decision.notional == 30.0
    assert render(order, decision) == 'SELL 10@3.00 notional=30.00 fee=0.03'


def test_parse_rejects_non_positive_size():
    raised = False
    try:
        parse_order('BUY,0,10')
    except ValueError:
        raised = True
    assert raised


def test_state_machine_allows_the_legal_path():
    state = OrderState.NEW
    state = transition(state, 'submit')
    state = transition(state, 'partial_fill')
    state = transition(state, 'fill')
    assert state is OrderState.FILLED


def test_state_machine_refuses_cancel_after_fill():
    raised = False
    try:
        transition(OrderState.FILLED, 'cancel')
    except ValueError:
        raised = True
    assert raised
