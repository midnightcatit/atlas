// Lab 38: a Raft-style leader election and a replicated log.
//
// The cluster has nodes that hold a term and a log. An election bumps the term, the
// candidate votes for itself, and it wins only with a majority of the grants, which is
// what stops two leaders in one term. Replication appends an entry to the leader log
// and copies it to the reachable followers, and the entry commits only when a majority
// holds it. A partition is modelled by marking nodes unreachable, so the minority side
// can be watched failing to commit while the majority carries on.
//
// The nodes talk through plain function calls, not a socket, so the rules are the part
// you can read and check.

#include <algorithm>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                    \
	do {                                                               \
		if (!(cond)) {                                                 \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": " \
			          << #cond << "\n";                                \
			++failures;                                                \
		}                                                              \
	} while (0)

enum class State { Follower, Candidate, Leader };

// One entry in the replicated log: the term it was created in, and a command.
struct Entry {
	int term;
	std::string command;
};

// One node: its identity, its term, who it voted for, its log, and its commit index.
struct Node {
	explicit Node(int identity) : id(identity) {}

	int id;
	int term = 0;
	std::optional<int> voted_for;
	State state = State::Follower;
	std::vector<Entry> log;
	int commit_index = 0;

	int last_log_term() const { return log.empty() ? 0 : log.back().term; }

	// Grant a vote only if the term is current, the node has not voted this term,
	// and the candidate log is at least as up to date. A stale-log candidate is
	// rejected, which is how a committed entry survives a leader change.
	bool request_vote(int candidate_term, int candidate, int candidate_len,
	                  int candidate_last_term) {
		if (candidate_term < term) return false;
		if (candidate_term > term) {
			term = candidate_term;
			state = State::Follower;
			voted_for = std::nullopt;
		}
		const bool log_ok =
		    candidate_last_term > last_log_term() ||
		    (candidate_last_term == last_log_term() &&
		     candidate_len >= static_cast<int>(log.size()));
		const bool can_vote = !voted_for.has_value() || *voted_for == candidate;
		if (can_vote && log_ok) {
			voted_for = candidate;
			return true;
		}
		return false;
	}

	// Accept entries from a leader. This lab appends rather than repairing a
	// divergent log; the conflict case is left as an exercise.
	bool append_entries(int leader_term, const std::vector<Entry>& entries, int leader_commit) {
		if (leader_term < term) return false;
		term = leader_term;
		state = State::Follower;
		log.insert(log.end(), entries.begin(), entries.end());
		commit_index =
		    std::max(commit_index, std::min(leader_commit, static_cast<int>(log.size())));
		return true;
	}
};

// A cluster of nodes, some of which may be unreachable.
class Cluster {
public:
	explicit Cluster(int n) : down_(static_cast<std::size_t>(n), false) {
		for (int i = 0; i < n; ++i) nodes_.push_back(Node{i});
	}

	const std::vector<Node>& nodes() const { return nodes_; }

	void set_down(const std::vector<int>& ids) {
		for (int id : ids) down_[static_cast<std::size_t>(index_of(id))] = true;
	}
	void bring_up(const std::vector<int>& ids) {
		for (int id : ids) down_[static_cast<std::size_t>(index_of(id))] = false;
	}

	// The single leader, or none when there is none or more than one.
	std::optional<int> leader() const {
		std::optional<int> found;
		for (const Node& node : nodes_) {
			if (node.state == State::Leader) {
				if (found.has_value()) return std::nullopt;
				found = node.id;
			}
		}
		return found;
	}

	// Run one election with `candidate` standing. It wins with a majority of the
	// whole cluster, because a quorum must overlap any other quorum.
	std::optional<int> elect(int candidate) {
		const int idx = index_of(candidate);
		Node& node = nodes_[static_cast<std::size_t>(idx)];
		node.state = State::Candidate;
		node.term += 1;
		node.voted_for = candidate;
		const int term = node.term;
		const int cand_len = static_cast<int>(node.log.size());
		const int cand_last = node.last_log_term();

		int votes = 1;  // the candidate's own vote
		for (int i = 0; i < static_cast<int>(nodes_.size()); ++i) {
			if (i == idx || down_[static_cast<std::size_t>(i)]) continue;
			if (nodes_[static_cast<std::size_t>(i)].request_vote(term, candidate, cand_len,
			                                                     cand_last)) {
				++votes;
			}
		}
		if (votes * 2 > static_cast<int>(nodes_.size())) {
			nodes_[static_cast<std::size_t>(idx)].state = State::Leader;
			return candidate;
		}
		nodes_[static_cast<std::size_t>(idx)].state = State::Follower;
		return std::nullopt;
	}

	// Append a command on the leader and copy it to reachable followers, sending
	// whatever entries each follower is missing. The entry commits only when a
	// majority holds it.
	std::optional<int> replicate(int leader, const std::string& command) {
		const int li = index_of(leader);
		if (nodes_[static_cast<std::size_t>(li)].state != State::Leader) return std::nullopt;
		const int term = nodes_[static_cast<std::size_t>(li)].term;
		const int prior_commit = nodes_[static_cast<std::size_t>(li)].commit_index;
		nodes_[static_cast<std::size_t>(li)].log.push_back(Entry{term, command});
		const int entry_index = static_cast<int>(nodes_[static_cast<std::size_t>(li)].log.size());
		const std::vector<Entry>& leader_log = nodes_[static_cast<std::size_t>(li)].log;

		std::vector<bool> have(nodes_.size(), false);
		have[static_cast<std::size_t>(li)] = true;
		for (int i = 0; i < static_cast<int>(nodes_.size()); ++i) {
			if (i == li || down_[static_cast<std::size_t>(i)]) continue;
			const int start = std::min(static_cast<int>(nodes_[static_cast<std::size_t>(i)].log.size()),
			                           static_cast<int>(leader_log.size()));
			const std::vector<Entry> missing(leader_log.begin() + start, leader_log.end());
			if (nodes_[static_cast<std::size_t>(i)].append_entries(term, missing, prior_commit)) {
				have[static_cast<std::size_t>(i)] = true;
			}
		}

		int holders = 0;
		for (bool h : have) {
			if (h) ++holders;
		}
		if (holders * 2 > static_cast<int>(nodes_.size())) {
			for (int i = 0; i < static_cast<int>(nodes_.size()); ++i) {
				if (!have[static_cast<std::size_t>(i)]) continue;
				const int safe =
				    std::min(entry_index, static_cast<int>(nodes_[static_cast<std::size_t>(i)].log.size()));
				if (safe > nodes_[static_cast<std::size_t>(i)].commit_index) {
					nodes_[static_cast<std::size_t>(i)].commit_index = safe;
				}
			}
			return entry_index;
		}
		return std::nullopt;
	}

private:
	int index_of(int id) const {
		for (int i = 0; i < static_cast<int>(nodes_.size()); ++i) {
			if (nodes_[static_cast<std::size_t>(i)].id == id) return i;
		}
		return -1;
	}

	std::vector<Node> nodes_;
	std::vector<bool> down_;
};

static std::string opt_str(const std::optional<int>& value) {
	return value.has_value() ? std::to_string(*value) : "none";
}

static std::string commit_list(const Cluster& c) {
	std::string out = "[";
	for (std::size_t i = 0; i < c.nodes().size(); ++i) {
		if (i) out += ", ";
		out += std::to_string(c.nodes()[i].commit_index);
	}
	out += "]";
	return out;
}

int main() {
	std::cout << "lab 38: a Raft-style election and a replicated log\n";

	// An election with a majority wins.
	{
		Cluster c(5);
		CHECK(c.elect(0) == 0);
		CHECK(c.leader() == 0);
		CHECK(c.nodes()[0].state == State::Leader);
		CHECK(c.nodes()[0].term >= 1);
		CHECK(c.nodes()[0].voted_for == 0);
	}

	// An election without a majority fails.
	{
		Cluster c(5);
		c.set_down({1, 2, 3});
		CHECK(!c.elect(0).has_value());
		CHECK(!c.leader().has_value());
		CHECK(c.nodes()[0].state == State::Follower);
	}

	// A node votes once per term.
	{
		Node n{1};
		CHECK(n.request_vote(3, 0, 0, 0));
		CHECK(!n.request_vote(3, 2, 0, 0));
	}

	// A candidate with a stale log is rejected.
	{
		Node n{1};
		n.term = 2;
		n.log.push_back(Entry{2, "a=1"});
		CHECK(!n.request_vote(3, 0, 5, 1));
		CHECK(n.request_vote(3, 2, 1, 2));
	}

	// A stale-term leader cannot append.
	{
		Node n{1};
		n.term = 5;
		CHECK(!n.append_entries(3, {}, 0));
		CHECK(n.term == 5);
	}

	// A follower appends and commits what the leader sends.
	{
		Node n{1};
		CHECK(n.append_entries(2, {Entry{2, "x=1"}}, 1));
		CHECK(n.log.size() == 1);
		CHECK(n.commit_index == 1);
	}

	// A committed entry needs a majority.
	{
		Cluster c(5);
		CHECK(c.elect(0) == 0);
		CHECK(c.replicate(0, "x=1") == 1);
		CHECK(c.nodes()[0].commit_index == 1);
		CHECK(c.nodes()[1].commit_index == 1);

		Cluster c2(5);
		CHECK(c2.elect(0) == 0);
		c2.set_down({1, 2, 3});
		CHECK(!c2.replicate(0, "x=1").has_value());
		CHECK(c2.nodes()[0].commit_index == 0);
		c2.bring_up({1, 2, 3});
		CHECK(c2.replicate(0, "x=1") == 2);
		CHECK(c2.nodes()[0].commit_index == 2);
	}

	// The demo: elect, commit, split, and heal.
	{
		Cluster c(5);
		std::cout << "cluster of five nodes, all reachable\n";
		std::cout << "  election with node 0 standing: " << opt_str(c.elect(0)) << "\n";
		std::cout << "  leader: " << opt_str(c.leader()) << ", its term: " << c.nodes()[0].term
		          << "\n";

		const auto first = c.replicate(0, "x=1");
		std::cout << "\nreplicate \"x=1\": committed at index " << opt_str(first) << "\n";
		std::cout << "  commit index per node: " << commit_list(c) << "\n";

		const auto second = c.replicate(0, "y=2");
		std::cout << "replicate \"y=2\": committed at index " << opt_str(second) << "\n";
		std::cout << "  commit index per node: " << commit_list(c) << "\n";

		std::cout << "\nnow partition the cluster: nodes 1, 2 and 3 go unreachable\n";
		c.set_down({1, 2, 3});
		const auto minority = c.replicate(0, "z=3");
		std::cout << "  replicate \"z=3\" on the minority side: " << opt_str(minority) << "\n";
		std::cout << "  commit index per node: " << commit_list(c) << "\n";

		std::cout << "\nheal the partition and write again\n";
		c.bring_up({1, 2, 3});
		const auto healed = c.replicate(0, "w=4");
		std::cout << "  replicate \"w=4\": committed at index " << opt_str(healed) << "\n";
		std::cout << "  commit index per node: " << commit_list(c) << "\n";
		std::cout << "  node 0 is the leader: "
		          << (c.nodes()[0].state == State::Leader ? "true" : "false") << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
