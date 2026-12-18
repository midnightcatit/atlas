//! The measured ratios match the predicted classes.

use complexity::*;

fn descending(n: usize) -> Vec<i64> {
    (1..=n as i64).rev().collect()
}

fn ascending(n: usize) -> Vec<i64> {
    (0..n as i64).collect()
}

#[test]
fn linear_search_is_linear() {
    let (_, c1) = linear_search(&ascending(2000), -1);
    let (_, c2) = linear_search(&ascending(4000), -1);
    let ratio = c2 as f64 / c1 as f64;
    assert!((1.8..=2.2).contains(&ratio), "ratio {ratio}");
}

#[test]
fn binary_search_is_logarithmic() {
    let (_, c1) = binary_search(&ascending(1024), -1);
    let (_, c2) = binary_search(&ascending(2048), -1);
    // One extra halving per doubling means the count rises by about one.
    assert!((1..=2).contains(&(c2 - c1)), "{} to {}", c1, c2);
}

#[test]
fn insertion_sort_is_quadratic() {
    let (_, c1) = insertion_sort(&descending(400));
    let (_, c2) = insertion_sort(&descending(800));
    let ratio = c2 as f64 / c1 as f64;
    assert!((3.5..=4.5).contains(&ratio), "ratio {ratio}");
}

#[test]
fn merge_sort_is_nlogn() {
    let (a, c1) = merge_sort(&descending(1024));
    let (b, c2) = merge_sort(&descending(2048));
    assert_eq!(a, ascending(1024).iter().map(|x| x + 1).collect::<Vec<i64>>());
    assert_eq!(b, ascending(2048).iter().map(|x| x + 1).collect::<Vec<i64>>());
    let ratio = c2 as f64 / c1 as f64;
    assert!((2.0..=2.6).contains(&ratio), "ratio {ratio}");
}
