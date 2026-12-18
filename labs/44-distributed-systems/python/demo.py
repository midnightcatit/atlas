"""Elect a leader, commit an entry, then split the cluster, so the election, the
commit rule, and the minority-side failure are things you can watch happen."""

from raft import LEADER, Cluster


def main() -> None:
    c = Cluster(5)
    print('cluster of five nodes, all reachable')
    print(f'  election with node 0 standing: {c.elect(0)}')
    print(f'  leader: {c.leader()}, its term: {c.nodes[0].term}')

    first = c.replicate(0, 'x=1')
    print(f'\nreplicate "x=1": committed at index {first}')
    print(f'  commit index per node: {[n.commit_index for n in c.nodes]}')

    second = c.replicate(0, 'y=2')
    print(f'replicate "y=2": committed at index {second}')
    print(f'  commit index per node: {[n.commit_index for n in c.nodes]}')

    print('\nnow partition the cluster: nodes 1, 2 and 3 go unreachable')
    c.set_down([1, 2, 3])
    minority = c.replicate(0, 'z=3')
    print(f'  replicate "z=3" on the minority side: {minority}')
    print(f'  commit index per node: {[n.commit_index for n in c.nodes]}')

    print('\nheal the partition and write again')
    c.bring_up([1, 2, 3])
    healed = c.replicate(0, 'w=4')
    print(f'  replicate "w=4": committed at index {healed}')
    print(f'  commit index per node: {[n.commit_index for n in c.nodes]}')
    print(f'  node 0 is the leader: {c.nodes[0].state == LEADER}')


if __name__ == '__main__':
    main()
