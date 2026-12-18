//! Lab 33: count the operations, then confirm the growth the theory predicts.
//!
//! Every routine returns the number of comparisons it made, so the measurement is
//! deterministic. Doubling the input and comparing the counts is how the tests
//! check the claimed complexity without ever looking at the clock.

/// Return (index if found, comparisons). Cost grows with n.
pub fn linear_search(items: &[i64], target: i64) -> (Option<usize>, usize) {
    let mut comparisons = 0;
    for (i, &value) in items.iter().enumerate() {
        comparisons += 1;
        if value == target {
            return (Some(i), comparisons);
        }
    }
    (None, comparisons)
}

/// Return (index if found, comparisons) over a sorted slice. Cost grows with log n.
pub fn binary_search(items: &[i64], target: i64) -> (Option<usize>, usize) {
    let mut lo: i64 = 0;
    let mut hi: i64 = items.len() as i64 - 1;
    let mut comparisons = 0;
    while lo <= hi {
        let mid = (lo + hi) / 2;
        comparisons += 1;
        let value = items[mid as usize];
        if value == target {
            return (Some(mid as usize), comparisons);
        }
        if value < target {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    (None, comparisons)
}

/// Return (sorted list, comparisons). Worst-case cost grows with n squared.
pub fn insertion_sort(items: &[i64]) -> (Vec<i64>, usize) {
    let mut a = items.to_vec();
    let mut comparisons = 0;
    for i in 1..a.len() {
        let key = a[i];
        let mut j = i as i64 - 1;
        while j >= 0 {
            comparisons += 1;
            if a[j as usize] > key {
                a[(j + 1) as usize] = a[j as usize];
                j -= 1;
            } else {
                break;
            }
        }
        a[(j + 1) as usize] = key;
    }
    (a, comparisons)
}

/// Return (sorted list, comparisons). Cost grows with n log n.
pub fn merge_sort(items: &[i64]) -> (Vec<i64>, usize) {
    let mut comparisons = 0;
    let out = merge_sort_inner(items.to_vec(), &mut comparisons);
    (out, comparisons)
}

fn merge_sort_inner(a: Vec<i64>, comparisons: &mut usize) -> Vec<i64> {
    if a.len() <= 1 {
        return a;
    }
    let mid = a.len() / 2;
    let left = merge_sort_inner(a[..mid].to_vec(), comparisons);
    let right = merge_sort_inner(a[mid..].to_vec(), comparisons);
    merge(left, right, comparisons)
}

fn merge(left: Vec<i64>, right: Vec<i64>, comparisons: &mut usize) -> Vec<i64> {
    let mut out = Vec::with_capacity(left.len() + right.len());
    let (mut i, mut j) = (0usize, 0usize);
    while i < left.len() && j < right.len() {
        *comparisons += 1;
        if left[i] <= right[j] {
            out.push(left[i]);
            i += 1;
        } else {
            out.push(right[j]);
            j += 1;
        }
    }
    out.extend_from_slice(&left[i..]);
    out.extend_from_slice(&right[j..]);
    out
}
