//! Lab 31: a trilateration solver from pseudo-ranges.
//!
//! A satellite gives a distance. Four of them and four unknowns, the three
//! coordinates and the receiver clock bias, determine a fix. This lab builds the
//! measurement from a known position, then solves the small nonlinear system with
//! Gauss-Newton: linearise around the current guess, solve a four-by-four system for
//! the correction, and repeat until the correction is small. The clock bias falls out
//! with the position.

/// A satellite position in metres.
pub type Sat = [f64; 3];

/// Distance from a state (x, y, z, bias) to a satellite, geometric only.
fn geometric(state: &[f64; 4], s: &Sat) -> f64 {
	let dx = state[0] - s[0];
	let dy = state[1] - s[1];
	let dz = state[2] - s[2];
	(dx * dx + dy * dy + dz * dz).sqrt()
}

/// Solve a four-by-four linear system by Gaussian elimination with partial pivoting.
fn solve4(mut a: [[f64; 4]; 4], mut b: [f64; 4]) -> [f64; 4] {
	for col in 0..4 {
		let mut piv = col;
		for r in (col + 1)..4 {
			if a[r][col].abs() > a[piv][col].abs() {
				piv = r;
			}
		}
		a.swap(col, piv);
		b.swap(col, piv);
		let d = a[col][col];
		for r in (col + 1)..4 {
			let f = a[r][col] / d;
			for c in col..4 {
				a[r][c] -= f * a[col][c];
			}
			b[r] -= f * b[col];
		}
	}
	let mut x = [0.0; 4];
	for i in (0..4).rev() {
		let mut s = b[i];
		for j in (i + 1)..4 {
			s -= a[i][j] * x[j];
		}
		x[i] = s / a[i][i];
	}
	x
}

/// Solve for the fix from measured pseudo-ranges and known satellite positions. The
/// state is (x, y, z, clock bias in metres). Needs at least four satellites.
pub fn solve(measured: &[f64], sats: &[Sat], initial: [f64; 4]) -> Result<[f64; 4], &'static str> {
	if sats.len() < 4 {
		return Err("need at least four satellites");
	}
	if measured.len() != sats.len() {
		return Err("one measurement per satellite");
	}
	let mut x = initial;
	for _ in 0..50 {
		let mut jtj = [[0.0; 4]; 4];
		let mut jte = [0.0; 4];
		for (i, s) in sats.iter().enumerate() {
			let d = geometric(&x, s);
			let row = [(x[0] - s[0]) / d, (x[1] - s[1]) / d, (x[2] - s[2]) / d, 1.0];
			let e = measured[i] - (d + x[3]);
			for a in 0..4 {
				for b in 0..4 {
					jtj[a][b] += row[a] * row[b];
				}
				jte[a] += row[a] * e;
			}
		}
		let dx = solve4(jtj, jte);
		let mut moved = 0.0;
		for a in 0..4 {
			x[a] += dx[a];
			moved += dx[a] * dx[a];
		}
		if moved.sqrt() < 1e-9 {
			break;
		}
	}
	Ok(x)
}

/// Build a noiseless pseudo-range set for a true state and satellite positions.
pub fn pseudoranges(state: [f64; 4], sats: &[Sat]) -> Vec<f64> {
	sats.iter()
		.map(|s| geometric(&state, s) + state[3])
		.collect()
}
