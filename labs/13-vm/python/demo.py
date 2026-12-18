"""Translate a stream of addresses and watch the TLB do its work, then show how a
larger page size covers far more memory with the same entries."""

from vm import Mmu, tlb_reach


def trace(offset_bits: int, index_bits: int, tlb_entries: int, pages: list[int], stream: list[int]) -> Mmu:
    m = Mmu(offset_bits, index_bits, tlb_entries)
    for i, vpn in enumerate(pages):
        m.table.map(vpn, 100 + i)

    print(f"page size {m.page_size} bytes, {tlb_entries} TLB entries")
    print(f"{'address':>8}  {'vpn':>3}  {'result':<6}  {'frame':>5}  TLB after")
    for a in stream:
        kind, frame = m.access(a)
        after = ", ".join(str(v) for v, _ in m.tlb.order()) or "empty"
        shown = "n/a" if frame is None else str(frame)
        print(f"{a:#08x}  {a >> offset_bits:>3}  {kind:<6}  {shown:>5}  {after}")

    s = m.stats
    print(f"\nhits {s.hits}, walks {s.walks}, faults {s.faults}, hit rate {s.hits / s.accesses:.0%}")
    return m


def main() -> None:
    stream = [
        0x1000, 0x1004, 0x1008, 0x2000, 0x3000, 0x4000, 0x5000, 0x1000, 0x6000, 0x7000, 0x0000,
    ]
    print("=== 4 KiB pages, 4 TLB entries ===")
    trace(12, 4, 4, list(range(8)), stream)

    print("\n=== TLB reach: entries times page size ===")
    for label, size in [("4 KiB", 4096), ("2 MiB", 2 * 1024 * 1024), ("1 GiB", 1024 * 1024 * 1024)]:
        reach = tlb_reach(64, size)
        print(f"  64 entries x {label:>5} pages = {reach / (1024 * 1024):>12,.1f} MiB of reach")

    print("\n=== the same eight addresses, 2 MiB pages ===")
    trace(21, 4, 4, [0], stream)


if __name__ == "__main__":
    main()
