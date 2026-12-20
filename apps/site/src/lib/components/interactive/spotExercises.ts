/**
 * The spot-it exercises. Each one is a short snippet in the module's own terms,
 * one question, and the one line that carries the cost or the bug. The snippet,
 * the question and the reason for every wrong line live here, beside the
 * primitive that draws them, and a figure component places each one in the module
 * it belongs to.
 *
 * There is one right line per exercise, and the snippet is written so the answer
 * follows from the module's own content: a backtest that reads today's close to
 * trade today's open, two hot counters sharing a cache line, a clone where a move
 * would do, and a storage tier that does not match the access pattern.
 */
import { checkSpot, type SpotExercise } from './spotModel';

/** Build an exercise, binding its check to its own data. */
function ex(spec: Omit<SpotExercise, 'check'>): SpotExercise {
	const exercise: SpotExercise = {
		...spec,
		check: (picked) => checkSpot(exercise, picked),
	};
	return exercise;
}

/**
 * Module 31, backtesting and execution. The signal decides the side from today's
 * close, and the fill is at today's open, which prints first. The reader finds
 * the line that reads a price the trade could not have had.
 */
export const SPOT_BACKTEST: SpotExercise = ex({
	id: 'spot-backtest',
	title: 'Find the look-ahead',
	question:
		"This loop decides a trade from today's close and fills it at today's open. Which line reads a price the trade could not have had at the time it was placed?",
	lines: [
		{
			id: 'l1',
			text: 'closes = data["close"].to_numpy()',
			why: 'This just loads the close series into an array. Reading it is not look-ahead; the bug is in which element one line below reads.',
			nudge: 'The peek is inside the loop, where the side is chosen.',
		},
		{
			id: 'l2',
			text: 'opens = data["open"].to_numpy()',
			why: 'Loading the open series is fine, and you need it for the fill. Nothing here looks forward.',
			nudge: 'The fill price is not the problem; what the signal reads is.',
		},
		{
			id: 'l3',
			text: 'for t in range(20, len(closes)):',
			why: 'The loop walks forward in time, one day at a time. Moving forward is exactly what an honest backtest does.',
			nudge: 'Look at what the loop reads on each day, not the loop itself.',
		},
		{
			id: 'l4',
			text: '    window = closes[t-20:t]   # the twenty closes before today',
			why: 'The slice stops before t, so it only sees yesterday and earlier. That window is clean.',
			nudge: 'The line right after the window is the one to read.',
		},
		{
			id: 'l5',
			text: "    signal = closes[t] > window.mean()   # today's close decides the side",
		},
		{
			id: 'l6',
			text: '    side = 1 if signal else -1',
			why: 'This turns the signal into a side. It only reads a value that was already computed, so it cannot be the look-ahead.',
			nudge: 'Find the line that computed the signal, one line up.',
		},
		{
			id: 'l7',
			text: "    fill = opens[t]   # the trade is placed at today's open",
			why: 'Filling at the open is correct: the open is a price that really traded today, and a trade placed this morning could get it. The bug is upstream, in what the signal reads.',
			nudge: 'The peek is where the side is decided, before the fill.',
		},
		{
			id: 'l8',
			text: '    pnl += side * (closes[t] - opens[t])',
			why: "Marking the position to today's close is normal: you fill at the open, hold through the day, and mark at the close. Using the close here is not look-ahead.",
			nudge: 'The peek is where the side is chosen, not where the held position is marked.',
		},
		{
			id: 'l9',
			text: '    equity.append(pnl)',
			why: 'Recording the running result reads nothing from the data. It cannot look forward.',
			nudge: 'Look for a line that reads a future-looking price, not one that records a number.',
		},
	],
	answer: 'l5',
	pass: "Line 5 reads closes[t], today's close, to choose the side, but the trade is filled at opens[t] on line 7. The open prints before the close, so at the moment of the fill the close is not yet known. That is look-ahead bias. The honest version decides from closes[t-1], yesterday's close, and fills at today's open.",
});

/**
 * Module 23, the lock-free ring buffer. A producer and a consumer each bump one
 * counter per message, and the two counters share a cache line. The reader finds
 * the declaration that lets the two cores fight over one line.
 */
export const SPOT_FALSE_SHARING: SpotExercise = ex({
	id: 'spot-false-sharing',
	title: 'Find the false sharing',
	question:
		'A producer thread bumps write and a consumer thread bumps read, once each per message. The hand-off costs far more than two counter updates should. Which line places the two counters so the two cores fight over one cache line?',
	lines: [
		{
			id: 'l1',
			text: '// a cache line is 64 bytes, a u64 counter is 8',
			why: 'This is a comment, and a true one. It declares no field the CPU can share, so it cannot be the line at fault.',
			nudge: 'The problem is a declaration, not a comment.',
		},
		{
			id: 'l2',
			text: 'const LINE: usize = 64;',
			why: 'A constant is read once and never written by a thread, so it never causes coherence traffic on the hot path.',
			nudge: 'Look at the struct fields the two threads write, not a constant.',
		},
		{
			id: 'l3',
			text: 'struct Spsc {',
			why: 'This opens the struct but declares no field. The fields below are what share a line.',
			nudge: 'Read the lines inside the struct.',
		},
		{
			id: 'l4',
			text: '    write: u64, read: u64,   // producer bumps write, consumer bumps read',
		},
		{
			id: 'l5',
			text: '    slots: [u64; N],',
			why: 'The message slots are shared data, but they cross between the threads through the release and acquire hand-off, not by two cores writing the same line on every message. The contention is on the counters.',
			nudge: 'The slow part is the counter line, not the payload.',
		},
		{
			id: 'l6',
			text: '}',
			why: 'This closes the struct. There is no field on this line to share.',
			nudge: 'The fields are above the closing brace.',
		},
	],
	answer: 'l4',
	pass: "Line 4 declares write and read next to each other, so both 8-byte counters land in the same 64-byte cache line. Coherence works at the line, not the byte, so every bump of write invalidates the line in the consumer's cache and every bump of read invalidates it in the producer's: the two cores ping-pong one line. Pad each counter onto its own cache line, 56 wasted bytes apart, and the sharing stops.",
});

/**
 * Module 17, systems programming in C and Rust. A buffer is cloned on every
 * frame, but it is only ever borrowed, so a move or a borrow would do and the
 * clone is a wasted allocation and copy on the hot path.
 */
export const SPOT_CLONE: SpotExercise = ex({
	id: 'spot-clone',
	title: 'Find the needless copy',
	question:
		'This runs on every frame of a hot path. Which line copies the whole buffer where a move or a borrow would do just as well?',
	lines: [
		{
			id: 'l1',
			text: 'fn on_frame(frame: &Frame, buf: Vec<u8>) {',
			why: 'Taking buf by value is what lets the code move it instead of copying. This signature is the fix, not the bug.',
			nudge: 'The waste is in the body, where the buffer is duplicated.',
		},
		{
			id: 'l2',
			text: '    let owned = buf.clone();   // duplicate the whole buffer',
		},
		{
			id: 'l3',
			text: '    let n = owned.len();',
			why: 'A length read costs nothing and copies nothing. It is not where the buffer is duplicated.',
			nudge: 'The copy happens before this line, in the binding of owned.',
		},
		{
			id: 'l4',
			text: '    if n < frame.header_len() {',
			why: 'This is a comparison on a number already in a register. It touches no buffer.',
			nudge: 'Look for the line that allocates and copies, not one that tests a length.',
		},
		{
			id: 'l5',
			text: '        return;',
			why: 'An early return frees the buffer on the error path, which is what a destructor is for. It copies nothing.',
			nudge: 'The cost is upstream, where the buffer is created.',
		},
		{
			id: 'l6',
			text: '    decode(&owned);',
			why: 'Passing &owned is a borrow, which copies nothing. The clone above it already paid for the buffer.',
			nudge: 'The copy line is above the use, so find where owned is created.',
		},
		{
			id: 'l7',
			text: '    publish();',
			why: 'This publishes the result and touches no buffer at all.',
			nudge: 'The buffer is handled higher up the function.',
		},
	],
	answer: 'l2',
	pass: 'Line 2 clones the buffer. owned is only borrowed (owned.len() on line 3, decode(&owned) on line 6) and never consumed, and buf is not used again, so the clone buys nothing: let owned = buf; moves it for free, or decode(&buf) borrows it directly. On a hot path, removing that allocation and copy is the whole point of ownership.',
});

/**
 * Module 50, cloud storage. Clips read many times a day are moved to an archive
 * tier built for rare access with a long retrieval delay and a minimum duration.
 * The reader finds the rule that does not match the access pattern.
 */
export const SPOT_TIER: SpotExercise = ex({
	id: 'spot-tier',
	title: 'Find the mismatched tier',
	question:
		'This is a lifecycle rule for a video bucket. Which line moves the objects to a tier that does not match how they are actually used?',
	lines: [
		{
			id: 'l1',
			text: 'bucket: media-store            # object storage, single region',
			why: 'Object storage is the right primitive for whole video files read by key. The bucket line is not the mismatch.',
			nudge: 'The mismatch is the rule below it, against the read pattern.',
		},
		{
			id: 'l2',
			text: 'objects: 40 TB of video, each clip read about 50 times a day',
			why: 'This is the access pattern itself, the thing a lifecycle rule has to match. It is the input to the decision, not the bug.',
			nudge: 'Find the line that acts on this pattern and gets it wrong.',
		},
		{
			id: 'l3',
			text: 'lifecycle: move to Archive 7 days after upload',
		},
		{
			id: 'l4',
			text: 'Archive: retrieval takes hours, 180-day minimum storage duration',
			why: 'The retrieval delay and the minimum are facts about the Archive tier, not the mistake. They are the cost you take on by picking it.',
			nudge: 'Find the line that picks the tier, not the line that describes it.',
		},
		{
			id: 'l5',
			text: 'serving: each request streams the object straight from the bucket',
			why: 'Streaming from the bucket is normal for object storage. It adds request and egress cost, but it is not the mismatch between the rule and the read pattern.',
			nudge:
				'The question is the tier against the access pattern, not where the bytes are served from.',
		},
	],
	answer: 'l3',
	pass: 'Line 3 moves the clips to Archive, but line 2 says each is read about fifty times a day. Archive is priced for data read rarely and answers in hours, and its 180-day minimum bills as if the object never left even once you delete it. A tier has to match the access pattern the data actually has, so a clip read fifty times a day belongs in a hot tier.',
});

/** Every spot-it exercise, so a count of them is the list and not a hand-kept number. */
export const SPOT_EXERCISES: SpotExercise[] = [
	SPOT_BACKTEST,
	SPOT_FALSE_SHARING,
	SPOT_CLONE,
	SPOT_TIER,
];
