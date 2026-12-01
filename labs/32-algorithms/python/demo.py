"""Run the three structures so the behaviour is something you can watch: a map
that grows, a tree that stays short, and two traversals of one graph."""

from structures import AVLTree, HashMap, bfs, dfs


def main() -> None:
    m = HashMap(capacity=4)
    for i in range(20):
        m.put(f'key-{i}', i * i)
    print(f'hash map: {len(m)} keys in {len(m._buckets)} buckets, load {m.load_factor:.2f}')
    print(f'  key-7 -> {m.get("key-7")}')

    t = AVLTree()
    for i in range(15):
        t.insert(i, i)
    print(f'\navl tree: inserted 0..14 in order, height {t.height} (was 15 without balancing)')
    print(f'  in-order: {t.inorder()}')

    graph = {
        'A': ['B', 'C'],
        'B': ['D', 'E'],
        'C': ['F'],
        'D': [],
        'E': ['G'],
        'F': [],
        'G': [],
    }
    print(f'\nbfs from A: {bfs(graph, "A")}')
    print(f'dfs from A: {dfs(graph, "A")}')


if __name__ == '__main__':
    main()
