/**
 * The key a trace step uses in the play control's list.
 *
 * A step may carry an id, and a map passes the node id it walks to. When it has
 * no id, the step's position is the key. The title is not a key: a graph can
 * have several nodes with the same label, such as three followers.
 */
export function traceStepKey(step: { id?: string; title?: string }, index: number): string | number {
	return step.id ?? index;
}
