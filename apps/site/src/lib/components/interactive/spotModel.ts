/**
 * The model behind the spot-it exercise. A reader is shown a short snippet whose
 * lines are selectable targets and one question: find the line that carries the
 * cost or the bug. The reader picks a line and checks it. Every pick is data, a
 * line id, and the check is a plain function over the same data, so an exercise
 * is tested on its own and the primitive only draws the lines and the result.
 *
 * The check names the mistake rather than calling it wrong. On a wrong pick the
 * result says why that line is not the one, in the exercise's own terms, and then
 * nudges the reader toward the right line, so a wrong guess still teaches.
 */

/** The outcome of an exercise check: a pass or fail and a plain message. */
export interface SpotResult {
	pass: boolean;
	/** The line the reader checked, or null when nothing was picked. */
	picked: string | null;
	message: string;
}

/** One line of the snippet, and a selectable target. */
export interface SpotLine {
	/** A stable id, so a pick is data and the order is the array's. */
	id: string;
	/** The line as it reads in the snippet, shown in mono. */
	text: string;
	/** Shown when the reader picks this line and it is not the answer. */
	why?: string;
	/** A nudge toward the right line, shown after `why` on a wrong pick. */
	nudge?: string;
}

/** The check over a chosen line id. */
export type SpotCheck = (picked: string | null) => SpotResult;

/** One exercise: the question, the snippet lines, and the one right line. */
export interface SpotExercise {
	id: string;
	/** The heading the figure shows above the snippet. */
	title: string;
	/** The question, in the module's own terms. */
	question: string;
	/** The snippet lines, in order. Each is a selectable target. */
	lines: SpotLine[];
	/** The one right line id. */
	answer: string;
	/** The line shown when the reader gets it right. */
	pass: string;
	/** The check over a chosen line. A bound partial of `checkSpot`. */
	check: SpotCheck;
}

/** The line with this id, in the exercise's line list. */
export function spotLineById(exercise: SpotExercise, id: string): SpotLine | undefined {
	return exercise.lines.find((l) => l.id === id);
}

/** The one-based position of a line in the snippet, or 0 when it is not there. */
export function spotLineNumber(exercise: SpotExercise, id: string): number {
	return exercise.lines.findIndex((l) => l.id === id) + 1;
}

/**
 * Check a chosen line against the exercise. Nothing picked fails with a plain
 * line; an id that is not a line fails with a plain line; the answer passes with
 * the exercise's pass line; any other line fails naming why it is not the one and
 * nudging toward the right one. Pure, so the exercises are tested on their own.
 */
export function checkSpot(exercise: SpotExercise, picked: string | null): SpotResult {
	if (picked == null) {
		return { pass: false, picked, message: 'Pick a line first, then check.' };
	}
	const line = spotLineById(exercise, picked);
	if (!line) {
		return {
			pass: false,
			picked,
			message: 'That is not one of the lines. Pick a line in the snippet.',
		};
	}
	if (picked === exercise.answer) {
		return { pass: true, picked, message: exercise.pass };
	}
	const why = line.why ?? 'That line is not where the cost lands.';
	const nudge = line.nudge ?? 'Read the question again and pick the line it points at.';
	return { pass: false, picked, message: `${why} ${nudge}` };
}
