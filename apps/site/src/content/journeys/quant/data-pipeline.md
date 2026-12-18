---
title: The data pipeline
last_reviewed: 2026-12-02
references:
  - Kleppmann, Designing Data-Intensive Applications, on batch and stream processing
  - Databento and exchange historical data documentation
  - The Parquet columnar file format specification
---

The hot path is fast and tiny. Behind it is a much larger system that is slow and huge: the data pipeline that takes every market event ever recorded, turns it into the features a model wants, and replays history to test an idea. It is the opposite of the hot path in every priority, and it is what keeps the hot path honest.

:::plain[In plain terms]
Before a strategy trades live, it is tested on years of recorded history. That history is far too big to keep in memory, so it lives in files on [[object storage]], and a pipeline reads those files, cleans them, and computes the numbers a model needs. The pipeline runs in minutes and hours, not microseconds, and that is fine, because it is not racing anyone.
:::

## The job

- **Capture.** Record every market event, in order, losslessly, to durable storage.
- **Clean.** Fix or flag the gaps, the crosses, and the bad prints, without hiding them.
- **Compute features.** Turn raw events into the signals a model consumes, over history and live.
- **Replay.** Re-run a strategy over history the same way it will run live, so the [[backtest]] is honest.

## The stages

1. **Raw capture.** The live feed is written, as received, to [[object storage]] as compressed columnar files. Nothing is thrown away, because you cannot recover what you did not keep.
2. **Normalise.** A batch job reads the raw files, aligns timestamps, and produces a clean, partitioned store, usually by symbol and by day.
3. **Feature build.** The same feature code runs over history and live, so a feature cannot drift between the backtest and production. This is the single most important design rule.
4. **Backtest.** The strategy is replayed over the clean history, with the real rules for fees, latency, and [[queue position]], and the research path produces the code the hot path runs.

## The data model

- **Events.** Append-only, ordered, timestamped, immutable. The log is the source of truth.
- **Tables.** Columnar files (Parquet) partitioned by time and symbol, which is what makes a scan over a date range cheap (module 43).
- **Features.** A [[feature store]], so the same definition serves the backtest and the live path from one place.

## Failure modes

- **[[Look-ahead bias]].** A feature that peeks at the future makes a backtest look wonderful and a strategy lose money. The clock is the discipline.
- **[[Survivorship bias]].** Only the symbols that still exist are in the study, so the losers are missing and the result is flattering.
- **Feature skew.** The history feature and the live feature are computed differently. One code path, two speeds, is the fix.

## Where the time goes

Nothing here is fast, and that is the point. A backtest over ten years of ticks is a scan over terabytes, run as a batch in minutes. The pipeline exists so the microseconds of the hot path are spent on a strategy that was tested correctly, and the two clocks, the batch and the tick, are what a trading firm actually runs.
