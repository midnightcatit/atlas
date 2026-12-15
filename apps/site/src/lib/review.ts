/**
 * The review schedule for the site's self-check questions. It is a small Leitner
 * box: every question sits in a box numbered 0 to 5, and the box sets the gap
 * before that question comes back. A miss drops it to box 0, one day away. A hit
 * moves it up one box, which doubles the gap: 1, 2, 4, 8, 16, then 32 days at the
 * cap, so the questions you know fade out and the ones you do not keep returning.
 *
 * The whole schedule lives in one localStorage key, a record per question keyed
 * by a hash of its text. The site is prerendered, so this module runs in the
 * browser only and every storage access is guarded: it never throws when storage
 * is blocked, full, or holds something unexpected.
 */

/** One scheduled question: which box it sits in, and when it should return. */
export interface ReviewRecord {
	/** The box, 0 to 5. Higher is further out. */
	box: number;
	/** When it comes back, in epoch milliseconds. */
	due: number;
}

/** Every record, keyed by question key. */
export type ReviewState = Record<string, ReviewRecord>;

/** The single storage key. Clear it to clear the schedule. */
export const STORAGE_KEY = 'm2m-review';

/** How a question was marked. */
export type Rating = 'again' | 'got';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The gap per box, in days, doubling: 1, 2, 4, 8, 16, 32. Box 5 is the cap. */
const GAP_DAYS = [1, 2, 4, 8, 16, 32];

/** The highest box a question can reach. */
export const MAX_BOX = GAP_DAYS.length - 1;

/** The gap, in milliseconds, for a box, clamped to the range. */
export function gapMs(box: number): number {
	const i = Math.max(0, Math.min(MAX_BOX, Math.floor(box)));
	return (GAP_DAYS[i] ?? GAP_DAYS[MAX_BOX] ?? 1) * DAY_MS;
}

/** Read every record. An empty schedule stands in when storage is unavailable. */
export function load(): ReviewState {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== 'object') return {};
		const out: ReviewState = {};
		for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
			if (!value || typeof value !== 'object') continue;
			const box = (value as { box?: unknown }).box;
			const due = (value as { due?: unknown }).due;
			if (typeof box !== 'number' || typeof due !== 'number') continue;
			out[key] = { box, due };
		}
		return out;
	} catch {
		return {};
	}
}

/** Write the whole schedule back. Silent when storage is unavailable. */
function save(state: ReviewState): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Storage can be blocked or full. The in-memory copy still stands.
	}
}

/**
 * Mark one question and write the schedule back, returning the new state.
 * "again" resets it to box 0, one day out. "got" moves it up one box, doubling
 * the gap. A question marked for the first time is treated as box 0, so its
 * first "got" lands on box 1, two days out.
 */
export function mark(key: string, rating: Rating, now: number = Date.now()): ReviewState {
	const state = load();
	const prev = state[key];
	if (rating === 'again') {
		state[key] = { box: 0, due: now + gapMs(0) };
	} else {
		const box = Math.min((prev ? prev.box : 0) + 1, MAX_BOX);
		state[key] = { box, due: now + gapMs(box) };
	}
	save(state);
	return state;
}

/** The items whose record is due at or before now, soonest first. */
export function dueItems<T extends { key: string }>(
	state: ReviewState,
	items: readonly T[],
	now: number = Date.now()
): T[] {
	return items
		.filter((item) => {
			const record = state[item.key];
			return record != null && record.due <= now;
		})
		.sort((a, b) => (state[a.key]?.due ?? 0) - (state[b.key]?.due ?? 0));
}

/** How many questions have ever been marked. */
export function count(state: ReviewState): number {
	return Object.keys(state).length;
}
