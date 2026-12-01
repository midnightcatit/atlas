// Lab 20: a feed-handler pipeline.
//
// A small length-prefixed binary market-data stream is decoded, sequenced, and
// applied to an order book, with the time spent in each stage measured. The format
// is an unsigned sequence number, a one-byte type, and an order id, price, and
// size, all big-endian. The sequencer flags a gap rather than applying it, which is
// how a lost multicast packet is caught.

#include <cstdint>
#include <functional>
#include <iostream>
#include <map>
#include <optional>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": "       \
			          << #cond << "\n";                                      \
			++failures;                                                      \
		}                                                                    \
	} while (0)

// The message types this feed carries.
enum class MsgType { Add, Execute, Cancel };

// One decoded market-data message.
struct Message {
	std::uint32_t seq = 0;
	MsgType kind = MsgType::Add;
	std::uint32_t order_id = 0;
	std::uint32_t price = 0;
	std::uint32_t size = 0;
};

bool operator==(const Message& x, const Message& y) {
	return x.seq == y.seq && x.kind == y.kind && x.order_id == y.order_id &&
	       x.price == y.price && x.size == y.size;
}

static void put_u16_be(std::vector<std::uint8_t>& v, std::uint16_t x) {
	v.push_back(static_cast<std::uint8_t>(x >> 8));
	v.push_back(static_cast<std::uint8_t>(x & 0xff));
}

static void put_u32_be(std::vector<std::uint8_t>& v, std::uint32_t x) {
	v.push_back(static_cast<std::uint8_t>(x >> 24));
	v.push_back(static_cast<std::uint8_t>((x >> 16) & 0xff));
	v.push_back(static_cast<std::uint8_t>((x >> 8) & 0xff));
	v.push_back(static_cast<std::uint8_t>(x & 0xff));
}

// Encode one message as a length-prefixed frame.
std::vector<std::uint8_t> encode_message(std::uint32_t seq, MsgType kind,
                                         std::uint32_t order_id, std::uint32_t price,
                                         std::uint32_t size) {
	std::vector<std::uint8_t> out;
	out.reserve(19);
	put_u16_be(out, 17); // payload length
	put_u32_be(out, seq);
	out.push_back(kind == MsgType::Add ? 'A' : kind == MsgType::Execute ? 'E' : 'X');
	put_u32_be(out, order_id);
	put_u32_be(out, price);
	put_u32_be(out, size);
	return out;
}

static std::uint32_t be_u32(const std::vector<std::uint8_t>& buf, std::size_t at) {
	return (static_cast<std::uint32_t>(buf[at]) << 24) |
	       (static_cast<std::uint32_t>(buf[at + 1]) << 16) |
	       (static_cast<std::uint32_t>(buf[at + 2]) << 8) |
	       static_cast<std::uint32_t>(buf[at + 3]);
}

// Decode a whole length-prefixed stream in one pass.
std::vector<Message> decode_stream(const std::vector<std::uint8_t>& buf) {
	std::vector<Message> out;
	std::size_t i = 0;
	while (i + 2 <= buf.size()) {
		const auto len = static_cast<std::size_t>((buf[i] << 8) | buf[i + 1]);
		i += 2;
		if (i + len > buf.size()) {
			break;
		}
		Message m;
		m.seq = be_u32(buf, i);
		m.kind = buf[i + 4] == 'A'   ? MsgType::Add
		         : buf[i + 4] == 'E' ? MsgType::Execute
		                             : MsgType::Cancel;
		m.order_id = be_u32(buf, i + 5);
		m.price = be_u32(buf, i + 9);
		m.size = be_u32(buf, i + 13);
		out.push_back(m);
		i += len;
	}
	return out;
}

// What the sequencer decided about an incoming sequence number.
enum class SeqStatus { Ok, Gap, Duplicate };

// Tracks the next expected sequence number and records any gap.
class Sequencer {
public:
	// A sequencer that expects sequence number 1 first.
	Sequencer() : expected_(1) {}

	SeqStatus check(std::uint32_t seq) {
		if (seq == expected_) {
			++expected_;
			return SeqStatus::Ok;
		}
		if (seq > expected_) {
			gaps_.emplace_back(expected_, seq - 1);
			expected_ = seq + 1;
			return SeqStatus::Gap;
		}
		return SeqStatus::Duplicate;
	}

	const std::vector<std::pair<std::uint32_t, std::uint32_t>>& gaps() const { return gaps_; }

private:
	std::uint32_t expected_;
	std::vector<std::pair<std::uint32_t, std::uint32_t>> gaps_;
};

// A resting order: its price and remaining size.
struct Resting {
	std::uint32_t price = 0;
	std::uint32_t size = 0;
};

// The order book, keyed by order id. A std::map keeps the ids ordered, the C++
// twin of the Rust BTreeMap.
class OrderBook {
public:
	void apply(const Message& m) {
		switch (m.kind) {
			case MsgType::Add:
				orders_[m.order_id] = Resting{m.price, m.size};
				break;
			case MsgType::Execute:
				if (auto it = orders_.find(m.order_id); it != orders_.end()) {
					it->second.size = it->second.size > m.size ? it->second.size - m.size : 0;
					if (it->second.size == 0) {
						orders_.erase(it);
					}
				}
				break;
			case MsgType::Cancel:
				orders_.erase(m.order_id);
				break;
		}
	}

	const Resting* get(std::uint32_t order_id) const {
		auto it = orders_.find(order_id);
		return it == orders_.end() ? nullptr : &it->second;
	}

	std::size_t len() const { return orders_.size(); }
	bool is_empty() const { return orders_.empty(); }

private:
	std::map<std::uint32_t, Resting> orders_;
};

// Per-stage nanosecond totals from running a stream through the pipeline.
struct StageTimes {
	std::uint64_t decode = 0;
	std::uint64_t sequencer = 0;
	std::uint64_t update = 0;
};

// Run a byte stream through decode, sequencing, and book update, timing each stage
// with the supplied clock. A gap is detected and skipped, never applied.
StageTimes process_stream(const std::vector<std::uint8_t>& buf, OrderBook& book,
                          Sequencer& seq, const std::function<std::uint64_t()>& clock) {
	StageTimes times;

	auto t = clock();
	auto msgs = decode_stream(buf);
	times.decode = clock() - t;

	for (const auto& m : msgs) {
		t = clock();
		const auto status = seq.check(m.seq);
		times.sequencer += clock() - t;

		if (status != SeqStatus::Ok) {
			continue;
		}
		t = clock();
		book.apply(m);
		times.update += clock() - t;
	}
	return times;
}

static std::vector<std::uint8_t> known_stream() {
	std::vector<std::uint8_t> buf;
	auto append = [&buf](const std::vector<std::uint8_t>& b) {
		buf.insert(buf.end(), b.begin(), b.end());
	};
	append(encode_message(1, MsgType::Add, 100, 1000, 50));
	append(encode_message(2, MsgType::Add, 101, 1010, 30));
	append(encode_message(3, MsgType::Execute, 100, 0, 20));
	append(encode_message(4, MsgType::Cancel, 101, 0, 0));
	return buf;
}

int main() {
	std::cout << "lab 20: the feed-handler pipeline\n";

	// decode reads the wire format exactly.
	{
		auto msgs = decode_stream(known_stream());
		CHECK(msgs.size() == 4);
		CHECK((msgs[0] == Message{1, MsgType::Add, 100, 1000, 50}));
		CHECK(msgs[2].kind == MsgType::Execute);
		CHECK(msgs[3].kind == MsgType::Cancel);
		std::cout << "  decode -> 4 messages, first is add 100\n";
	}

	// the book applies add, execute, and cancel.
	{
		OrderBook book;
		Sequencer seq;
		std::function<std::uint64_t()> zero = [] { return 0; };
		process_stream(known_stream(), book, seq, zero);

		// Order 100 was reduced from 50 to 30, order 101 was cancelled.
		const Resting* r100 = book.get(100);
		CHECK(r100 != nullptr && r100->size == 30);
		CHECK(r100 != nullptr && r100->price == 1000);
		CHECK(book.get(101) == nullptr);
		CHECK(book.len() == 1);
		std::cout << "  book -> order 100 size 30, order 101 gone\n";
	}

	// a gap is flagged and not applied.
	{
		Sequencer seq;
		CHECK(seq.check(1) == SeqStatus::Ok);
		CHECK(seq.check(2) == SeqStatus::Ok);
		// Sequence 3 is missing.
		CHECK(seq.check(4) == SeqStatus::Gap);
		CHECK(seq.gaps().size() == 1);
		CHECK(seq.gaps()[0] == std::make_pair(std::uint32_t{3}, std::uint32_t{3}));
		// A late copy of 2 is a duplicate, never re-applied.
		CHECK(seq.check(2) == SeqStatus::Duplicate);
		std::cout << "  sequencer -> gap (3,3) flagged, 2 is a duplicate\n";
	}

	// a gap message is skipped by the pipeline.
	{
		// Sequence 2 is missing, so message 3 must not reach the book.
		std::vector<std::uint8_t> buf;
		auto append = [&buf](const std::vector<std::uint8_t>& b) {
			buf.insert(buf.end(), b.begin(), b.end());
		};
		append(encode_message(1, MsgType::Add, 100, 1000, 50));
		append(encode_message(3, MsgType::Add, 300, 1030, 10));

		OrderBook book;
		Sequencer seq;
		std::function<std::uint64_t()> zero = [] { return 0; };
		process_stream(buf, book, seq, zero);

		CHECK(book.len() == 1); // only the in-sequence add should be applied
		CHECK(book.get(100) != nullptr);
		CHECK(book.get(300) == nullptr); // the out-of-sequence add must be skipped
		std::cout << "  pipeline -> out-of-sequence add skipped\n";
	}

	// per-stage timing is exact with a step clock.
	{
		std::uint64_t ticks = 0;
		std::function<std::uint64_t()> clock = [&ticks] {
			ticks += 10;
			return ticks;
		};

		OrderBook book;
		Sequencer seq;
		auto times = process_stream(known_stream(), book, seq, clock);

		// Four messages: one decode span, four sequencer spans, four update spans.
		CHECK(times.decode == 10);
		CHECK(times.sequencer == 40);
		CHECK(times.update == 40);
		std::cout << "  timing -> decode 10, sequencer 40, update 40 ns\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
