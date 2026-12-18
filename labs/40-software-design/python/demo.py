"""Watch the layered pipeline run, then the state machine walk the lifecycle."""

from design import OrderState, process_line, transition


def main() -> None:
    print('layered pipeline:')
    for line in ['BUY,100,12.50', 'SELL,10,3.00', 'BAD,0,1']:
        print(f'  {line:16} -> {process_line(line)}')

    print('\norder state machine:')
    state = OrderState.NEW
    print(f'  new')
    for event in ['submit', 'partial_fill', 'fill']:
        state = transition(state, event)
        print(f'  {event:13} -> {state.value}')

    print('\n  cancel after fill:')
    try:
        transition(OrderState.FILLED, 'cancel')
    except ValueError as e:
        print(f'  refused: {e}')


if __name__ == '__main__':
    main()
