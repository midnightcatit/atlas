"""Tests for the I/O lab. Pin each piece to a number you can defend.

The lab module is loaded by path because its file name, io.py, collides with the
standard library io, which is already loaded when the interpreter starts.
"""

from __future__ import annotations

import importlib.util
from pathlib import Path


def _load_lab():
    path = Path(__file__).with_name('io.py')
    spec = importlib.util.spec_from_file_location('io_lab', path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


lab = _load_lab()


def test_device_dominates_the_path():
    path = lab.read_path()
    assert lab.stage_share(path, 'device (SSD)') > 0.9
    assert lab.total_ns(path) == lab.SSD_NS + 300 + 1_000 + 1_000 + 1_000


def test_known_queue_costs_a_known_total_under_each_policy():
    q = [98, 183, 37, 122, 14, 124, 65, 67]
    assert lab.fcfs(q, 53) == 640
    assert lab.sstf(q, 53) == 236
    assert lab.scan(q, 53, 199, True) == 331


def test_scan_serves_downward_when_it_starts_downward():
    q = [98, 183, 37, 122, 14, 124, 65, 67]
    expected = (
        (53 - 37)
        + (37 - 14)
        + (14 - 0)
        + 65
        + (67 - 65)
        + (98 - 67)
        + (122 - 98)
        + (124 - 122)
        + (183 - 124)
    )
    assert lab.scan(q, 53, 199, False) == expected


def test_dma_beats_programmed_io_for_a_real_transfer():
    mib = 1 << 20
    assert lab.programmed_io_cpu_ops(mib, 8) == 262_144
    assert lab.dma_is_cheaper(mib, 8)
    assert not lab.dma_is_cheaper(8, 8)
