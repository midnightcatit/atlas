//! Pin the election to a known winner, the vote rule to a known grant, and the
//! commit index to a majority, so the safety rules are checked and not asserted.

use raft::{Cluster, Entry, Node, State};

fn cluster5() -> Cluster {
	Cluster::new(5)
}

#[test]
fn an_election_with_a_majority_wins() {
	let mut c = cluster5();
	assert_eq!(c.elect(0), Some(0));
	assert_eq!(c.leader(), Some(0));
	assert_eq!(c.nodes[0].state, State::Leader);
	assert!(c.nodes[0].term >= 1);
	assert_eq!(c.nodes[0].voted_for, Some(0));
}

#[test]
fn an_election_without_a_majority_fails() {
	let mut c = cluster5();
	// Only nodes 0 and 4 can vote, which is two of five, short of a majority.
	c.set_down(&[1, 2, 3]);
	assert_eq!(c.elect(0), None);
	assert_eq!(c.leader(), None);
	assert_eq!(c.nodes[0].state, State::Follower);
}

#[test]
fn a_node_votes_once_per_term() {
	let mut n = Node::follower(1);
	assert!(n.request_vote(3, 0, 0, 0).granted);
	// The same term, a different candidate: the vote is already spent.
	assert!(!n.request_vote(3, 2, 0, 0).granted);
}

#[test]
fn a_candidate_with_a_stale_log_is_rejected() {
	let mut n = Node::follower(1);
	n.term = 2;
	n.log.push(Entry { term: 2, command: "a=1".to_string() });

	// Term 3 is current, but the candidate's last log term of 1 is behind the node.
	assert!(!n.request_vote(3, 0, 5, 1).granted);
	// A candidate at least as up to date is granted.
	assert!(n.request_vote(3, 2, 1, 2).granted);
}

#[test]
fn a_stale_term_leader_cannot_append() {
	let mut n = Node::follower(1);
	n.term = 5;
	assert!(!n.append_entries(3, &[], 0));
	assert_eq!(n.term, 5);
}

#[test]
fn a_follower_appends_and_commits_what_the_leader_sends() {
	let mut n = Node::follower(1);
	let entry = Entry { term: 2, command: "x=1".to_string() };
	assert!(n.append_entries(2, std::slice::from_ref(&entry), 1));
	assert_eq!(n.log.len(), 1);
	assert_eq!(n.commit_index, 1);
}

#[test]
fn a_committed_entry_needs_a_majority() {
	let mut c = cluster5();
	assert_eq!(c.elect(0), Some(0));
	assert_eq!(c.replicate(0, "x=1"), Some(1));
	assert_eq!(c.nodes[0].commit_index, 1);
	assert_eq!(c.nodes[1].commit_index, 1);

	// A partition that leaves only two of five nodes reachable cannot commit.
	let mut c2 = cluster5();
	assert_eq!(c2.elect(0), Some(0));
	c2.set_down(&[1, 2, 3]);
	assert_eq!(c2.replicate(0, "x=1"), None);
	assert_eq!(c2.nodes[0].commit_index, 0);

	// Restore the cluster and the same write commits.
	c2.bring_up(&[1, 2, 3]);
	assert_eq!(c2.replicate(0, "x=1"), Some(2));
	assert_eq!(c2.nodes[0].commit_index, 2);
}
