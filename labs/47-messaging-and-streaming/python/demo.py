"""Print the at-least-once scenario with and without an idempotent consumer, so the
duplicate and the dedupe are numbers on a screen and not a paragraph."""

from broker import Broker, Message, Stream, Worker


def run(idempotent: bool) -> None:
    b = Broker(capacity=10, max_retries=3)
    for i in range(3):
        b.produce(Message(f'order-{i}', f'charge {i}'))
    w = Worker(idempotent=idempotent)
    w.deliver_all(b, ack_lost=True)
    label = 'idempotent' if idempotent else 'plain'
    print(f'{label:>10}: delivered={w.delivered} applied={w.applied} duplicates={w.duplicates}')


def main() -> None:
    print('three messages, the first acknowledgement of each is lost:')
    run(idempotent=False)
    run(idempotent=True)

    print('\na message the consumer can never process:')
    b = Broker(capacity=10, max_retries=3)
    b.produce(Message('bad', 'x'))
    w = Worker(idempotent=True)
    w.deliver_all(b, fail={'bad'})
    print(f'  delivered={w.delivered} applied={w.applied} dlq={[m.key for m in b.dlq]}')

    print('\ntwo groups on one log:')
    s = Stream()
    for i in range(4):
        s.append(Message(f'k{i}', f'm{i}'))
    _, off_a = s.read(0, 2)
    _, off_b = s.read(0, 4)
    print(f'  group A at offset {off_a}, group B at offset {off_b}, same messages')


if __name__ == '__main__':
    main()
