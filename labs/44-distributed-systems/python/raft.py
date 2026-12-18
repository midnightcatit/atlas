"""Lab 38: a Raft-style leader election and a replicated log.

The cluster has nodes that hold a term and a log. An election bumps the term, the
candidate votes for itself, and it wins only with a majority of the grants, which is
what stops two leaders in one term. Replication appends an entry to the leader log
and copies it to the reachable followers, and the entry commits only when a majority
holds it. A partition is modelled by marking nodes unreachable, so the minority side
can be watched failing to commit while the majority carries on.
"""

from __future__ import annotations

from dataclasses import dataclass, field

FOLLOWER = 'follower'
CANDIDATE = 'candidate'
LEADER = 'leader'


@dataclass
class Entry:
    """One entry in the replicated log: the term it was created in, and a command."""

    term: int
    command: str


@dataclass
class Node:
    """One node: its identity, its term, who it voted for, its log, and its commit index."""

    id: int
    term: int = 0
    voted_for: int | None = None
    state: str = FOLLOWER
    log: list[Entry] = field(default_factory=list)
    commit_index: int = 0

    def last_log_term(self) -> int:
        return self.log[-1].term if self.log else 0

    def request_vote(
        self, term: int, candidate: int, candidate_len: int, candidate_last_term: int
    ) -> bool:
        """Grant a vote only if the term is current, the node has not voted this
        term, and the candidate log is at least as up to date. A stale-log candidate
        is rejected, which is how a committed entry survives a leader change."""
        if term < self.term:
            return False
        if term > self.term:
            self.term = term
            self.state = FOLLOWER
            self.voted_for = None
        log_ok = candidate_last_term > self.last_log_term() or (
            candidate_last_term == self.last_log_term() and candidate_len >= len(self.log)
        )
        can_vote = self.voted_for is None or self.voted_for == candidate
        if can_vote and log_ok:
            self.voted_for = candidate
            return True
        return False

    def append_entries(self, term: int, entries: list[Entry], leader_commit: int) -> bool:
        """Accept entries from a leader. This lab appends rather than repairing a
        divergent log; the conflict case is left as an exercise."""
        if term < self.term:
            return False
        self.term = term
        self.state = FOLLOWER
        self.log.extend(entries)
        self.commit_index = max(self.commit_index, min(leader_commit, len(self.log)))
        return True


class Cluster:
    """A cluster of nodes, some of which may be unreachable."""

    def __init__(self, n: int) -> None:
        self.nodes = [Node(i) for i in range(n)]
        self.down = [False] * n

    def _index(self, id: int) -> int:
        for i, node in enumerate(self.nodes):
            if node.id == id:
                return i
        raise ValueError(f'no such node {id}')

    def set_down(self, ids: list[int]) -> None:
        for id in ids:
            self.down[self._index(id)] = True

    def bring_up(self, ids: list[int]) -> None:
        for id in ids:
            self.down[self._index(id)] = False

    def leader(self) -> int | None:
        """The single leader, or None when there is none or more than one."""
        found: int | None = None
        for node in self.nodes:
            if node.state == LEADER:
                if found is not None:
                    return None
                found = node.id
        return found

    def elect(self, candidate: int) -> int | None:
        """Run one election with ``candidate`` standing. It wins with a majority of
        the whole cluster, because a quorum must overlap any other quorum."""
        idx = self._index(candidate)
        node = self.nodes[idx]
        node.state = CANDIDATE
        node.term += 1
        node.voted_for = candidate
        term = node.term
        cand_len = len(node.log)
        cand_last = node.last_log_term()

        votes = 1  # the candidate's own vote
        for i, other in enumerate(self.nodes):
            if i == idx or self.down[i]:
                continue
            if other.request_vote(term, candidate, cand_len, cand_last):
                votes += 1

        if votes * 2 > len(self.nodes):
            node.state = LEADER
            return candidate
        node.state = FOLLOWER
        return None

    def replicate(self, leader: int, command: str) -> int | None:
        """Append a command on the leader and copy it to reachable followers,
        sending whatever entries each follower is missing. The entry commits only
        when a majority holds it."""
        li = self._index(leader)
        if self.nodes[li].state != LEADER:
            return None
        term = self.nodes[li].term
        prior_commit = self.nodes[li].commit_index
        self.nodes[li].log.append(Entry(term, command))
        entry_index = len(self.nodes[li].log)
        leader_log = self.nodes[li].log

        have = [False] * len(self.nodes)
        have[li] = True
        for i, node in enumerate(self.nodes):
            if i == li or self.down[i]:
                continue
            start = min(len(node.log), len(leader_log))
            missing = leader_log[start:]
            if node.append_entries(term, missing, prior_commit):
                have[i] = True

        if sum(have) * 2 > len(self.nodes):
            for i, node in enumerate(self.nodes):
                if have[i]:
                    safe = min(entry_index, len(node.log))
                    if safe > node.commit_index:
                        node.commit_index = safe
            return entry_index
        return None
