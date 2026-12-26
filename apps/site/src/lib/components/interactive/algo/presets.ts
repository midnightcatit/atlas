/**
 * The presets: one per stepper, each naming the input, the labels, and the pure
 * generator it draws from. A preset is plain data plus a function, so a figure
 * wrapper is a two-line file that hands its preset to the shared figure.
 */
import type { AlgoPreset } from './core';
import { bubbleSort, bucketSort, countingSort, heapSort, insertionSort, mergeSort, quickSort, radixSort, selectionSort, shellSort } from './sort';
import { binarySearch, exponentialSearch, interpolationSearch, lowerBound, rotatedSearch, upperBound } from './search';

export const BUBBLE_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-bubble',
	title: 'Bubble sort',
	lede: 'Walk the array and swap neighbours that are out of order. Each pass carries the largest remaining value to the end.',
	caption: 'A pass with no swaps means the array is sorted, so the sort can stop early. Otherwise the sorted suffix grows by one each pass, at the cost of comparing every remaining pair.',
	invariant: 'the sorted suffix',
	moveLabel: 'swaps',
	input: [5, 1, 4, 2, 8],
	target: 0,
	run: (input) => bubbleSort(input),
};

export const INSERTION_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-insertion',
	title: 'Insertion sort',
	lede: 'Grow a sorted prefix one value at a time, walking each new value left until it sits in place.',
	caption: 'The cost is the number of inversions: a nearly sorted array moves each value a little, a reversed one moves every value the whole way. Real sort routines fall back to it for small runs.',
	invariant: 'the sorted prefix',
	moveLabel: 'swaps',
	input: [5, 2, 4, 6, 1, 3],
	target: 0,
	run: (input) => insertionSort(input),
};

export const SELECTION_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-selection',
	title: 'Selection sort',
	lede: 'Scan the unsorted part for the smallest value and swap it into the next position.',
	caption: 'Selection sort always makes the same number of comparisons, about n squared over two, and at most one swap per position. It does the fewest moves of the simple sorts, which matters when a write is the expensive part.',
	invariant: 'the sorted prefix',
	moveLabel: 'swaps',
	input: [29, 10, 14, 37, 13],
	target: 0,
	run: (input) => selectionSort(input),
};

export const SHELL_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-shell',
	title: 'Shell sort',
	lede: 'Insertion sort over wide gaps first, then narrower ones, so values jump a long way in few moves.',
	caption: 'Each pass leaves the array closer to sorted at the current gap, so the final gap of one has little left to do. The gap sequence decides the speed; the plain halving here is the original and not the fastest.',
	invariant: 'the pair being compared across the gap',
	moveLabel: 'swaps',
	input: [35, 33, 42, 10, 14, 19, 27, 44],
	target: 0,
	run: (input) => shellSort(input),
};

export const MERGE_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-merge',
	title: 'Merge sort',
	lede: 'Split the array down to single values, then merge sorted runs back together into a buffer.',
	caption: 'Merging two sorted runs is linear: each step takes the smaller of the two heads. The cost is the extra buffer, which is why merge sort is stable and predictable but not in place.',
	invariant: 'the run being merged',
	moveLabel: 'writes',
	input: [38, 27, 43, 3, 9, 82, 10],
	target: 0,
	run: (input) => mergeSort(input),
};

export const QUICK_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-quick',
	title: 'Quicksort',
	lede: 'Pick a pivot, move smaller values to its left and larger to its right, then sort each side.',
	caption: 'Each partition puts the pivot in its final place. The split is even on average and terrible on an already sorted array with a bad pivot, which is why real implementations shuffle or pick a median.',
	invariant: 'the pivots already placed',
	moveLabel: 'swaps',
	input: [10, 7, 8, 9, 1, 5],
	target: 0,
	run: (input) => quickSort(input),
};

export const HEAP_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-heap',
	title: 'Heapsort',
	lede: 'Build a max-heap in the array, then repeatedly swap the root to the end and repair the heap.',
	caption: 'The heap is a tree stored in an array: index i has children at 2i+1 and 2i+2. Sorting in place and always n log n, it trades the cache friendliness of quicksort for a hard worst case.',
	invariant: 'the sorted tail, with the heap in front',
	moveLabel: 'swaps',
	input: [4, 10, 3, 5, 1],
	target: 0,
	run: (input) => heapSort(input),
};

export const COUNTING_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-counting',
	title: 'Counting sort',
	lede: 'Count how often each value appears, turn the counts into positions, then place each value once.',
	caption: 'No comparisons at all: the cost is the value range, not the count. That makes it linear when the values are small integers and wasteful when they are not.',
	invariant: 'the count table',
	moveLabel: 'writes',
	input: [4, 2, 2, 8, 3, 3, 1],
	target: 0,
	run: (input) => countingSort(input),
};

export const RADIX_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-radix',
	title: 'Radix sort',
	lede: 'Sort by the units digit, then the tens, then the hundreds, so the order settles digit by digit.',
	caption: 'Each pass groups values into ten buckets by one digit. Sorting the least significant digit first works because later passes are stable, so the earlier order survives.',
	invariant: 'the buckets for the current digit',
	moveLabel: 'writes',
	input: [170, 45, 75, 90, 802, 24, 2, 66],
	target: 0,
	run: (input) => radixSort(input),
};

export const BUCKET_PRESET: AlgoPreset = {
	kind: 'sort',
	slug: 'sort-bucket',
	title: 'Bucket sort',
	lede: 'Spread the values into buckets by size, sort each small bucket, then read the buckets out in order.',
	caption: 'It is linear when the values spread evenly, because each bucket holds few values. A bad spread puts everything in one bucket, and the inner sort becomes the whole cost.',
	invariant: 'the value buckets',
	moveLabel: 'writes',
	input: [0.42, 0.32, 0.23, 0.52, 0.37, 0.47, 0.51],
	target: 0,
	run: (input) => bucketSort(input),
};

export const BINARY_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-binary',
	title: 'Binary search',
	lede: 'In a sorted array, compare the target with the middle value and drop the half that cannot hold it.',
	caption: 'Each comparison halves the range, so a million items take about twenty, against a million for a linear scan. The price is the sort that has to come first.',
	invariant: 'the live window',
	moveLabel: 'swaps',
	input: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91],
	target: 23,
	run: (input, target) => binarySearch(input, target),
};

export const LOWER_BOUND_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-lower-bound',
	title: 'Lower bound',
	lede: 'Find the first index whose value is at least the target, the insertion point that keeps the array sorted.',
	caption: 'With ties it matters: lower bound is the first equal value, not any equal value. It is the primitive behind a sorted insert and a range query.',
	invariant: 'the window around the boundary',
	moveLabel: 'swaps',
	input: [1, 2, 2, 2, 3, 4, 5],
	target: 2,
	run: (input, target) => lowerBound(input, target),
};

export const UPPER_BOUND_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-upper-bound',
	title: 'Upper bound',
	lede: 'Find the first index whose value is greater than the target, one past the last equal value.',
	caption: 'Upper bound minus lower bound is the count of equal values, which is how a binary search answers how many times a value appears in a sorted array.',
	invariant: 'the window around the boundary',
	moveLabel: 'swaps',
	input: [1, 2, 2, 2, 3, 4, 5],
	target: 2,
	run: (input, target) => upperBound(input, target),
};

export const ROTATED_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-rotated',
	title: 'Search a rotated array',
	lede: 'A sorted array that was rotated still has one sorted half around every middle, and that half says which way to go.',
	caption: 'The trick is to ask which side is sorted, then whether the target falls inside that sorted run. The range still halves each step, so the search stays logarithmic.',
	invariant: 'the live window',
	moveLabel: 'swaps',
	input: [4, 5, 6, 7, 0, 1, 2],
	target: 0,
	run: (input, target) => rotatedSearch(input, target),
};

export const INTERPOLATION_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-interpolation',
	title: 'Interpolation search',
	lede: 'When the values are spread evenly, guess the position from the value instead of always halving.',
	caption: 'It can beat binary search to a near constant number of probes on evenly spread data, and degrade to linear when the values clump. The guess is an estimate, clamped to the live window.',
	invariant: 'the live window',
	moveLabel: 'swaps',
	input: [10, 20, 30, 40, 50, 60, 70, 80],
	target: 50,
	run: (input, target) => interpolationSearch(input, target),
};

export const EXPONENTIAL_PRESET: AlgoPreset = {
	kind: 'search',
	slug: 'search-exponential',
	title: 'Exponential search',
	lede: 'Double the reach until the value overshoots the target, then binary search the small range found.',
	caption: 'Useful when the target is near the front or the array is unbounded: the doubling finds a bracket in a few probes, and the binary search then runs on a range no bigger than the distance.',
	invariant: 'the range found by doubling',
	moveLabel: 'swaps',
	input: [1, 2, 4, 8, 16, 32, 64, 128, 256],
	target: 32,
	run: (input, target) => exponentialSearch(input, target),
};
