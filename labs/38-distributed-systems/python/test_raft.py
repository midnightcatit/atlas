"""Pin the election to a known winner, the vote rule to a known grant, and the
commit index to a majority, so the safety rules are checked and not asserted."""

from raft import CANDIDATE, FOLLOWER, LEADER, Cluster, Entry, Node


def test_an_election_with_a_majority_wins():
    c = Cluster(5)
    assert c.elect(0) == 0
    assert c.leader() == 0
    assert c.nodes[0].state == LEADER
    assert c.nodes[0].term >= 1
    assert c.nodes[0].voted_for == 0


def test_an_election_without_a_majority_fails():
    c = Cluster(5)
    # Only nodes 0 and 4 can vote, which is two of five, short of a majority.
    c.set_down([1, 2, 3])
    assert c.elect(0) is None
    assert c.leader() is None
    assert c.nodes[0].state == FOLLOWER


def test_a_node_votes_once_per_term():
    n = Node(1)
    assert n.request_vote(3, 0, 0, 0)
    # The same term, a different candidate: the vote is already spent.
    assert not n.request_vote(3, 2, 0, 0)


def test_a_candidate_with_a_stale_log_is_rejected():
    n = Node(1)
    n.term = 2
    n.log.append(Entry(2, 'a=1'))
    # Term 3 is current, but the candidate's last log term of 1 is behind the node.
    assert not n.request_vote(3, 0, 5, 1)
    # A candidate at least as up to date is granted.
    assert n.request_vote(3, 2, 1, 2)


def test_a_stale_term_leader_cannot_append():
    n = Node(1)
    n.term = 5
    assert not n.append_entries(3, [], 0)
    assert n.term == 5


def test_a_follower_appends_and_commits_what_the_leader_sends():
    n = Node(1)
    assert n.append_entries(2, [Entry(2, 'x=1')], 1)
    assert len(n.log) == 1
    assert n.commit_index == 1


def test_a_committed_entry_needs_a_majority():
    c = Cluster(5)
    assert c.elect(0) == 0
    assert c.replicate(0, 'x=1') == 1
    assert c.nodes[0].commit_index == 1
    assert c.nodes[1].commit_index == 1

    # A partition that leaves only two of five nodes reachable cannot commit.
    c2 = Cluster(5)
    assert c2.elect(0) == 0
    c2.set_down([1, 2, 3])
    assert c2.replicate(0, 'x=1') is None
    assert c2.nodes[0].commit_index == 0

    # Restore the cluster and the same write commits.
    c2.bring_up([1, 2, 3])
    assert c2.replicate(0, 'x=1') == 2
    assert c2.nodes[0].commit_index == 2
