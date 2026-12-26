//! Lab 37: a tiny query engine over rows, with and without an index.
//!
//! A table holds rows. A sequential scan reads every row and keeps the ones that
//! match, which costs one comparison per row. A sorted index holds the row offsets
//! in key order, so an equality lookup binary-searches to the first match and walks
//! the equal keys, which costs a handful of comparisons plus the matches. A small
//! planner rule chooses between them from an estimate of how many rows will match,
//! which is the reason the plan, not the query text, decides the cost.

/// A column the engine can filter on.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Column {
	Id,
	Age,
}

/// One record: a key, a name, and a number to filter on.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Row {
	pub id: u32,
	pub name: String,
	pub age: u32,
}

impl Row {
	pub fn new(id: u32, name: &str, age: u32) -> Self {
		Self { id, name: name.to_string(), age }
	}
}

/// The value of a row in the column the query names.
pub fn key(row: &Row, col: Column) -> u32 {
	match col {
		Column::Id => row.id,
		Column::Age => row.age,
	}
}

/// A table: a list of rows, in insertion order.
#[derive(Clone, Debug, Default)]
pub struct Table {
	pub rows: Vec<Row>,
}

impl Table {
	pub fn new(rows: Vec<Row>) -> Self {
		Self { rows }
	}

	pub fn len(&self) -> usize {
		self.rows.len()
	}

	pub fn is_empty(&self) -> bool {
		self.rows.is_empty()
	}

	/// A sequential scan: read every row, keep the ones that match, and count one
	/// comparison per row. The count is the cost this lab charges the scan.
	pub fn scan_eq(&self, col: Column, value: u32) -> (Vec<usize>, u32) {
		let mut hits = Vec::new();
		let mut comparisons = 0u32;
		for (i, row) in self.rows.iter().enumerate() {
			comparisons += 1;
			if key(row, col) == value {
				hits.push(i);
			}
		}
		(hits, comparisons)
	}
}

/// A sorted index over one column: the row offsets, ordered by that column's key.
/// Building it costs a sort, which is why it is built once and reused for many
/// queries rather than rebuilt each time.
#[derive(Clone, Debug)]
pub struct SortedIndex {
	pub col: Column,
	order: Vec<usize>,
}

impl SortedIndex {
	/// Build the index by sorting row offsets by key. A stable sort keeps rows with
	/// equal keys in table order, so a lookup returns the same order a scan would.
	pub fn build(table: &Table, col: Column) -> Self {
		let mut order: Vec<usize> = (0..table.len()).collect();
		order.sort_by_key(|&i| key(&table.rows[i], col));
		Self { col, order }
	}

	pub fn len(&self) -> usize {
		self.order.len()
	}

	pub fn order(&self) -> &[usize] {
		&self.order
	}

	/// Binary search for the first key not less than `value`, then walk the equal
	/// keys. Every key comparison is counted, including the ones that end the
	/// search, because they are real work.
	pub fn lookup(&self, table: &Table, value: u32) -> (Vec<usize>, u32) {
		let mut lo = 0usize;
		let mut hi = self.order.len();
		let mut comparisons = 0u32;

		while lo < hi {
			comparisons += 1;
			let mid = (lo + hi) / 2;
			if key(&table.rows[self.order[mid]], self.col) < value {
				lo = mid + 1;
			} else {
				hi = mid;
			}
		}

		let mut hits = Vec::new();
		let mut i = lo;
		while i < self.order.len() {
			comparisons += 1;
			if key(&table.rows[self.order[i]], self.col) == value {
				hits.push(self.order[i]);
				i += 1;
			} else {
				break;
			}
		}
		(hits, comparisons)
	}
}

/// Which access path the engine chose.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Plan {
	SeqScan,
	IndexScan,
}

/// A crude planner rule. An index costs a few probes plus the matching rows; a scan
/// costs every row. The index wins when the estimate is a small fraction of the
/// table. The quarter here is illustrative; a real planner compares actual costs.
pub fn index_helps(rows: usize, estimate_match: usize) -> bool {
	estimate_match.saturating_mul(4) < rows
}

/// Choose a plan from the estimate and run it. Returns the plan, the matching row
/// offsets, and the comparisons the chosen path spent.
pub fn execute(
	table: &Table,
	index: &SortedIndex,
	value: u32,
	estimate_match: usize,
) -> (Plan, Vec<usize>, u32) {
	if index_helps(table.len(), estimate_match) {
		let (hits, comparisons) = index.lookup(table, value);
		(Plan::IndexScan, hits, comparisons)
	} else {
		let (hits, comparisons) = table.scan_eq(index.col, value);
		(Plan::SeqScan, hits, comparisons)
	}
}
