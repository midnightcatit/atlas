//! Lab 32: a hash map, a balanced tree, and a graph search, written out.
//!
//! The map uses separate chaining and grows when the load factor is too high.
//! The tree is an AVL tree, so it rebalances with rotations and keeps its height
//! logarithmic even for sorted inserts. The graph search runs breadth-first with
//! a queue and depth-first with a stack over one adjacency list.

use std::collections::hash_map::DefaultHasher;
use std::collections::{BTreeMap, BTreeSet, VecDeque};
use std::hash::{Hash, Hasher};

/// A hash table with separate chaining and a load-factor bound.
pub struct HashMap<K, V> {
    buckets: Vec<Vec<(K, V)>>,
    len: usize,
}

impl<K: Hash + Eq + Clone, V> Default for HashMap<K, V> {
    fn default() -> Self {
        Self::new()
    }
}

impl<K: Hash + Eq + Clone, V> HashMap<K, V> {
    pub fn new() -> Self {
        Self::with_capacity(8)
    }

    pub fn with_capacity(capacity: usize) -> Self {
        let capacity = capacity.max(1);
        let mut buckets = Vec::with_capacity(capacity);
        for _ in 0..capacity {
            buckets.push(Vec::new());
        }
        Self { buckets, len: 0 }
    }

    pub fn len(&self) -> usize {
        self.len
    }

    pub fn is_empty(&self) -> bool {
        self.len == 0
    }

    pub fn load_factor(&self) -> f64 {
        self.len as f64 / self.buckets.len() as f64
    }

    fn index(&self, key: &K) -> usize {
        let mut h = DefaultHasher::new();
        key.hash(&mut h);
        (h.finish() as usize) % self.buckets.len()
    }

    pub fn insert(&mut self, key: K, value: V) -> Option<V> {
        let i = self.index(&key);
        for entry in self.buckets[i].iter_mut() {
            if entry.0 == key {
                return Some(std::mem::replace(&mut entry.1, value));
            }
        }
        self.buckets[i].push((key, value));
        self.len += 1;
        if self.load_factor() > 0.75 {
            self.resize(self.buckets.len() * 2);
        }
        None
    }

    pub fn get(&self, key: &K) -> Option<&V> {
        let i = self.index(key);
        self.buckets[i]
            .iter()
            .find(|(k, _)| k == key)
            .map(|(_, v)| v)
    }

    pub fn remove(&mut self, key: &K) -> Option<V> {
        let i = self.index(key);
        if let Some(pos) = self.buckets[i].iter().position(|(k, _)| k == key) {
            let (_, v) = self.buckets[i].remove(pos);
            self.len -= 1;
            Some(v)
        } else {
            None
        }
    }

    fn resize(&mut self, capacity: usize) {
        let old = std::mem::take(&mut self.buckets);
        self.buckets = (0..capacity).map(|_| Vec::new()).collect();
        self.len = 0;
        for bucket in old {
            for (k, v) in bucket {
                self.insert(k, v);
            }
        }
    }
}

struct Node<K, V> {
    key: K,
    value: V,
    left: Option<Box<Node<K, V>>>,
    right: Option<Box<Node<K, V>>>,
    height: i32,
}

impl<K, V> Node<K, V> {
    fn new(key: K, value: V) -> Self {
        Self {
            key,
            value,
            left: None,
            right: None,
            height: 1,
        }
    }
}

fn height<K, V>(node: &Option<Box<Node<K, V>>>) -> i32 {
    node.as_ref().map_or(0, |n| n.height)
}

/// A self-balancing binary search tree, kept balanced by rotations.
pub struct AVLTree<K, V> {
    root: Option<Box<Node<K, V>>>,
    len: usize,
}

impl<K: Ord + Clone, V> Default for AVLTree<K, V> {
    fn default() -> Self {
        Self::new()
    }
}

impl<K: Ord + Clone, V> AVLTree<K, V> {
    pub fn new() -> Self {
        Self {
            root: None,
            len: 0,
        }
    }

    pub fn len(&self) -> usize {
        self.len
    }

    pub fn is_empty(&self) -> bool {
        self.len == 0
    }

    pub fn height(&self) -> i32 {
        height(&self.root)
    }

    pub fn insert(&mut self, key: K, value: V) {
        let root = self.root.take();
        self.root = self.insert_at(root, key, value);
    }

    fn insert_at(&mut self, node: Option<Box<Node<K, V>>>, key: K, value: V) -> Option<Box<Node<K, V>>> {
        match node {
            None => {
                self.len += 1;
                Some(Box::new(Node::new(key, value)))
            }
            Some(mut n) => {
                if key < n.key {
                    let left = n.left.take();
                    n.left = self.insert_at(left, key, value);
                } else if key > n.key {
                    let right = n.right.take();
                    n.right = self.insert_at(right, key, value);
                } else {
                    n.value = value;
                    return Some(n);
                }
                Some(self.rebalance(n))
            }
        }
    }

    pub fn get(&self, key: &K) -> Option<&V> {
        let mut cur = self.root.as_deref();
        while let Some(n) = cur {
            if *key == n.key {
                return Some(&n.value);
            }
            cur = if *key < n.key {
                n.left.as_deref()
            } else {
                n.right.as_deref()
            };
        }
        None
    }

    pub fn inorder(&self) -> Vec<K> {
        let mut out = Vec::new();
        inorder_at(self.root.as_deref(), &mut out);
        out
    }

    fn rebalance(&mut self, mut node: Box<Node<K, V>>) -> Box<Node<K, V>> {
        node.height = 1 + height(&node.left).max(height(&node.right));
        let balance = height(&node.left) - height(&node.right);
        if balance > 1 {
            if height(&node.left.as_ref().unwrap().left) < height(&node.left.as_ref().unwrap().right) {
                let child = node.left.take();
                node.left = Some(rotate_left(child.unwrap()));
            }
            return rotate_right(node);
        }
        if balance < -1 {
            if height(&node.right.as_ref().unwrap().right) < height(&node.right.as_ref().unwrap().left) {
                let child = node.right.take();
                node.right = Some(rotate_right(child.unwrap()));
            }
            return rotate_left(node);
        }
        node
    }
}

fn inorder_at<K: Clone, V>(node: Option<&Node<K, V>>, out: &mut Vec<K>) {
    if let Some(n) = node {
        inorder_at(n.left.as_deref(), out);
        out.push(n.key.clone());
        inorder_at(n.right.as_deref(), out);
    }
}

fn rotate_right<K, V>(mut y: Box<Node<K, V>>) -> Box<Node<K, V>> {
    let mut x = y.left.take().unwrap();
    y.left = x.right.take();
    y.height = 1 + height(&y.left).max(height(&y.right));
    x.right = Some(y);
    x.height = 1 + height(&x.left).max(height(&x.right));
    x
}

fn rotate_left<K, V>(mut x: Box<Node<K, V>>) -> Box<Node<K, V>> {
    let mut y = x.right.take().unwrap();
    x.right = y.left.take();
    x.height = 1 + height(&x.left).max(height(&x.right));
    y.left = Some(x);
    y.height = 1 + height(&y.left).max(height(&y.right));
    y
}

/// Build an adjacency list from directed edges, keeping the order given.
pub fn adjacency<'a>(edges: &[(&'a str, &'a str)]) -> BTreeMap<&'a str, Vec<&'a str>> {
    let mut adj: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for &(a, b) in edges {
        adj.entry(a).or_default().push(b);
        adj.entry(b).or_default();
    }
    adj
}

/// Breadth-first visit order from start, over an adjacency list.
pub fn bfs(adj: &BTreeMap<&str, Vec<&str>>, start: &str) -> Vec<String> {
    let mut seen: BTreeSet<String> = BTreeSet::new();
    let mut order = Vec::new();
    let mut q = VecDeque::new();
    seen.insert(start.to_string());
    q.push_back(start.to_string());
    while let Some(v) = q.pop_front() {
        order.push(v.clone());
        if let Some(neigh) = adj.get(v.as_str()) {
            for w in neigh {
                if seen.insert((*w).to_string()) {
                    q.push_back((*w).to_string());
                }
            }
        }
    }
    order
}

/// Depth-first visit order from start, over an adjacency list.
pub fn dfs(adj: &BTreeMap<&str, Vec<&str>>, start: &str) -> Vec<String> {
    let mut seen: BTreeSet<String> = BTreeSet::new();
    let mut order = Vec::new();
    let mut stack = vec![start.to_string()];
    while let Some(v) = stack.pop() {
        if !seen.insert(v.clone()) {
            continue;
        }
        order.push(v.clone());
        if let Some(neigh) = adj.get(v.as_str()) {
            for w in neigh.iter().rev() {
                if !seen.contains(*w) {
                    stack.push((*w).to_string());
                }
            }
        }
    }
    order
}
