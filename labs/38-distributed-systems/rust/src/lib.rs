//! Lab 38: a Raft-style leader election and a replicated log.
//!
//! The cluster has nodes that hold a term and a log. An election bumps the term,
//! the candidate votes for itself, and it wins only with a majority of the grants,
//! which is what stops two leaders in one term. Replication appends an entry to the
//! leader log and copies it to the reachable followers, and the entry commits only
//! when a majority holds it. A partition is modelled by marking nodes unreachable,
//! so the minority side can be watched failing to commit while the majority carries
//! on.

/// What a node is doing right now.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
	Follower,
	Candidate,
	Leader,
}

/// One entry in the replicated log: the term it was created in, and a command.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Entry {
	pub term: u32,
	pub command: String,
}

/// The answer to a vote request.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct VoteResponse {
	pub term: u32,
	pub granted: bool,
}

/// One node: its identity, its term, who it voted for, its log, and its commit index.
#[derive(Clone, Debug)]
pub struct Node {
	pub id: u32,
	pub term: u32,
	pub voted_for: Option<u32>,
	pub state: State,
	pub log: Vec<Entry>,
	pub commit_index: u64,
}

impl Node {
	pub fn follower(id: u32) -> Self {
		Self {
			id,
			term: 0,
			voted_for: None,
			state: State::Follower,
			log: Vec::new(),
			commit_index: 0,
		}
	}

	/// The term of the last entry in the log, or zero for an empty log.
	pub fn last_log_term(&self) -> u32 {
		self.log.last().map(|e| e.term).unwrap_or(0)
	}

	/// Decide a vote request. Grant it only if the candidate term is current, the
	/// node has not already voted this term, and the candidate log is at least as up
	/// to date. A candidate with a stale log is rejected, which is how a committed
	/// entry survives a leader change.
	pub fn request_vote(
		&mut self,
		term: u32,
		candidate: u32,
		candidate_len: u64,
		candidate_last_term: u32,
	) -> VoteResponse {
		if term < self.term {
			return VoteResponse { term: self.term, granted: false };
		}
		if term > self.term {
			self.term = term;
			self.state = State::Follower;
			self.voted_for = None;
		}
		let log_ok = candidate_last_term > self.last_log_term()
			|| (candidate_last_term == self.last_log_term()
				&& candidate_len >= self.log.len() as u64);
		let can_vote = self.voted_for.is_none() || self.voted_for == Some(candidate);
		if can_vote && log_ok {
			self.voted_for = Some(candidate);
			VoteResponse { term: self.term, granted: true }
		} else {
			VoteResponse { term: self.term, granted: false }
		}
	}

	/// Accept entries from a leader. This lab appends rather than repairing a
	/// divergent log; the conflict case is left as an exercise. Rejects a term older
	/// than the node has seen.
	pub fn append_entries(&mut self, term: u32, entries: &[Entry], leader_commit: u64) -> bool {
		if term < self.term {
			return false;
		}
		self.term = term;
		self.state = State::Follower;
		self.log.extend_from_slice(entries);
		self.commit_index = self.commit_index.max(leader_commit.min(self.log.len() as u64));
		true
	}
}

/// A cluster of nodes, some of which may be unreachable.
#[derive(Clone, Debug)]
pub struct Cluster {
	pub nodes: Vec<Node>,
	pub down: Vec<bool>,
}

impl Cluster {
	pub fn new(n: usize) -> Self {
		let nodes = (0..n).map(|i| Node::follower(i as u32)).collect();
		Self { nodes, down: vec![false; n] }
	}

	fn index(&self, id: u32) -> usize {
		self.nodes.iter().position(|n| n.id == id).expect("no such node")
	}

	pub fn set_down(&mut self, ids: &[u32]) {
		for &id in ids {
			let i = self.index(id);
			self.down[i] = true;
		}
	}

	pub fn bring_up(&mut self, ids: &[u32]) {
		for &id in ids {
			let i = self.index(id);
			self.down[i] = false;
		}
	}

	/// The single leader, or None when there is none, or when there is more than one
	/// (which a correct cluster must never allow in the same term).
	pub fn leader(&self) -> Option<u32> {
		let mut found = None;
		for n in &self.nodes {
			if n.state == State::Leader {
				if found.is_some() {
					return None;
				}
				found = Some(n.id);
			}
		}
		found
	}

	/// Run one election with `candidate` standing. The candidate bumps the term and
	/// votes for itself, then asks every reachable node. It wins with a majority of
	/// the whole cluster, because a quorum must overlap any other quorum.
	pub fn elect(&mut self, candidate: u32) -> Option<u32> {
		let idx = self.index(candidate);
		self.nodes[idx].state = State::Candidate;
		self.nodes[idx].term += 1;
		self.nodes[idx].voted_for = Some(candidate);
		let term = self.nodes[idx].term;
		let cand_len = self.nodes[idx].log.len() as u64;
		let cand_last = self.nodes[idx].last_log_term();

		let mut votes = 1u32; // the candidate's own vote
		for i in 0..self.nodes.len() {
			if i == idx || self.down[i] {
				continue;
			}
			if self.nodes[i].request_vote(term, candidate, cand_len, cand_last).granted {
				votes += 1;
			}
		}

		if votes * 2 > self.nodes.len() as u32 {
			self.nodes[idx].state = State::Leader;
			Some(candidate)
		} else {
			self.nodes[idx].state = State::Follower;
			None
		}
	}

	/// Append a command on the leader and copy it to reachable followers, sending
	/// whatever entries each follower is missing. The entry commits only when a
	/// majority holds it, which is why a minority partition cannot commit. Returns
	/// the committed index, or None when there is no majority.
	pub fn replicate(&mut self, leader: u32, command: &str) -> Option<u64> {
		let li = self.index(leader);
		if self.nodes[li].state != State::Leader {
			return None;
		}
		let term = self.nodes[li].term;
		let prior_commit = self.nodes[li].commit_index;
		self.nodes[li].log.push(Entry { term, command: command.to_string() });
		let entry_index = self.nodes[li].log.len() as u64;

		let mut have = vec![false; self.nodes.len()];
		have[li] = true;
		for i in 0..self.nodes.len() {
			if i == li || self.down[i] {
				continue;
			}
			let start = (self.nodes[i].log.len()).min(self.nodes[li].log.len());
			let missing: Vec<Entry> = self.nodes[li].log[start..].to_vec();
			if self.nodes[i].append_entries(term, &missing, prior_commit) {
				have[i] = true;
			}
		}

		let count = have.iter().filter(|&&h| h).count() as u32;
		if count * 2 > self.nodes.len() as u32 {
			for i in 0..self.nodes.len() {
				if have[i] {
					let safe = entry_index.min(self.nodes[i].log.len() as u64);
					if safe > self.nodes[i].commit_index {
						self.nodes[i].commit_index = safe;
					}
				}
			}
			Some(entry_index)
		} else {
			None
		}
	}
}
