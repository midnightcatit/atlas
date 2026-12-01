//! The behaviour the big-O argument promises: round-trips, a kept balance, and
//! a fixed visit order.

use algorithms::*;

#[test]
fn hash_map_round_trips_and_overwrites() {
    let mut m: HashMap<String, i32> = HashMap::new();
    m.insert("cat".to_string(), 1);
    m.insert("dog".to_string(), 2);
    assert_eq!(m.get(&"cat".to_string()), Some(&1));
    assert_eq!(m.insert("cat".to_string(), 9), Some(1));
    assert_eq!(m.get(&"cat".to_string()), Some(&9));
    assert_eq!(m.len(), 2);
}

#[test]
fn hash_map_grows_and_survives_resize() {
    let mut m: HashMap<i32, i32> = HashMap::with_capacity(4);
    for i in 0..100 {
        m.insert(i, i * i);
    }
    assert_eq!(m.len(), 100);
    assert!(m.load_factor() <= 0.75);
    for i in 0..100 {
        assert_eq!(m.get(&i), Some(&(i * i)));
    }
}

#[test]
fn hash_map_remove_then_missing() {
    let mut m: HashMap<i32, i32> = HashMap::new();
    m.insert(1, 10);
    assert_eq!(m.remove(&1), Some(10));
    assert_eq!(m.len(), 0);
    assert_eq!(m.get(&1), None);
}

#[test]
fn avl_sorted_inserts_stay_sorted_and_short() {
    let mut t: AVLTree<i32, i32> = AVLTree::new();
    let n = 1000;
    for i in 0..n {
        t.insert(i, i);
    }
    let ordered: Vec<i32> = (0..n).collect();
    assert_eq!(t.inorder(), ordered);
    // A plain binary search tree with sorted inserts would have height n.
    let bound = (1.44 * ((n + 2) as f64).log2() - 0.33).ceil() as i32 + 1;
    assert!(t.height() <= bound, "height {} exceeded bound {}", t.height(), bound);
}

#[test]
fn avl_get_and_balance_after_middle_inserts() {
    let mut t: AVLTree<i32, String> = AVLTree::new();
    for k in [5, 3, 8, 1, 4, 7, 9, 2, 6] {
        t.insert(k, k.to_string());
    }
    assert_eq!(t.get(&6), Some(&"6".to_string()));
    assert_eq!(t.inorder(), vec![1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert!(t.height() <= 4);
}

#[test]
fn bfs_visits_by_layer() {
    let edges = [
        ("A", "B"),
        ("A", "C"),
        ("B", "D"),
        ("B", "E"),
        ("C", "F"),
        ("E", "G"),
    ];
    let adj = adjacency(&edges);
    assert_eq!(bfs(&adj, "A"), vec!["A", "B", "C", "D", "E", "F", "G"]);
}

#[test]
fn dfs_dives_and_backtracks() {
    let edges = [
        ("A", "B"),
        ("A", "C"),
        ("B", "D"),
        ("B", "E"),
        ("C", "F"),
        ("E", "G"),
    ];
    let adj = adjacency(&edges);
    assert_eq!(dfs(&adj, "A"), vec!["A", "B", "D", "E", "G", "C", "F"]);
}
