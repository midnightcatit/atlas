---
tier: working
domain: wireless
kind: concept
related: [carrier wave, gps, pseudorange, differential gps]
last_reviewed: 2026-12-18
---

The phase of the satellite [[carrier wave]], measured far more finely than the code, which lets a receiver reach centimetres once it resolves the whole number of cycles.

## In plain terms

:::plain[In plain terms]
A satellite broadcasts a timing signal. The coarse part of it tells you roughly how far away the satellite is, good to a few metres. The fine part is the phase of the wave itself, which repeats every wavelength and can be measured to a small fraction of one. Once the receiver works out how many whole cycles it has counted, the position sharpens from metres to centimetres.
:::

## A concrete example

The [[GPS]] L1 signal has a wavelength of about 19 centimetres. A receiver that measures the phase to one hundredth of a wavelength resolves it to about 1.9 millimetres, far finer than the metre-level range from the code. The hard part is the unknown whole number of cycles, the integer ambiguity, which the code resolves to within half a cycle. With that fixed, a technique called [[RTK]] holds a position to about 1 to 2 centimetres.

## Where you meet it

You meet [[carrier phase]] in precision GPS: surveying equipment, RTK base stations, precision agriculture, and the guidance of autonomous machines. It is the step that separates a phone's few-metre fix from a surveyor's centimetre fix. The math rests on the [[carrier wave]] the satellite sends, the same pure tone every GPS receiver listens for, and on a reference station that shares its own measured phase so the unknown parts cancel.

## Related terms

- [[carrier wave]]
- [[gps]]
- [[pseudorange]]
- [[differential gps]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
