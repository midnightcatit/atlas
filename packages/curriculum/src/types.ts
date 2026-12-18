/**
 * The vocabulary of the curriculum. The spine is data so the site can build nav,
 * the concept map, and progress from one source instead of inventing structure
 * inside pages. See docs/curriculum.md for the prose copy of the same order.
 */

/** The four bands of the spine, lowest to highest. */
export type Level = 'foundations' | 'systems' | 'low-latency' | 'quant';

/** A language a module's lab is written in. */
export type Language = 'c' | 'cpp' | 'rust' | 'python';

/** Whether a module is written out or still a placeholder. */
export type Status = 'built' | 'stub';

export interface Module {
	/** Stable two-digit id, e.g. "00". Sorts the spine and names the content file. */
	id: string;
	/** URL segment, e.g. "bits-and-gates". */
	slug: string;
	title: string;
	/** One sentence the map and nav show. */
	summary: string;
	/** Which labs exist or are planned. */
	languages: Language[];
	/** Lab directory under labs/, e.g. "05-pipeline". Falls back to "<id>-<slug>". */
	lab?: string;
	status: Status;
	/**
	 * Where this topic bites in trading or low latency, in a sentence. The spine
	 * is architecture and systems; this is the lens at the end, not the point.
	 */
	quantLens: string;
	/**
	 * Why the topic is built the way it is: the forces behind it, the trade it
	 * makes, and where it shows up, one idea per line. Renders as a panel on the
	 * module page. Optional, so a module without one reads as before.
	 */
	why?: string[];
	/**
	 * Modules this one assumes, by id, lowest floor first. Renders as "Read first"
	 * on the module page, in the atlas row and on the concept map, so a reader
	 * with gaps is pointed at the floor to stand on before this module. Optional,
	 * and omitted when empty.
	 */
	requires?: string[];
}

export interface Track {
	/** e.g. "track-0". */
	id: string;
	/** URL segment, e.g. "foundations". */
	slug: string;
	/** Position in the spine, 0-based. */
	index: number;
	title: string;
	/** One paragraph framing what the track covers and why it sits here. */
	lede: string;
	level: Level;
	modules: Module[];
}
