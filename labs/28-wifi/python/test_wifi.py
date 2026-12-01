"""Pin a single station to no collisions, a fixed seed to a repeatable result, every
chosen slot to the window, and a rising collision rate with more stations."""

import random

from wifi import Stats, contend, simulate


def test_a_single_station_never_collides():
    stats = simulate(1, 16, 1024, 200, 42)
    assert stats.collisions == 0
    assert stats.collision_rate() == 0.0


def test_the_same_seed_gives_the_same_run():
    assert simulate(8, 16, 1024, 500, 7) == simulate(8, 16, 1024, 500, 7)


def test_every_chosen_slot_is_inside_the_window():
    rng = random.Random(1)
    round_ = contend(50, 32, rng)
    assert len(round_.slots) == 50
    assert all(s < 32 for s in round_.slots)


def test_a_shared_smallest_slot_is_a_collision():
    rng = random.Random(3)
    round_ = contend(20, 16, rng)
    assert round_.collisions >= 2, round_.collisions


def test_more_stations_collide_more_often():
    quiet = simulate(2, 16, 1024, 1000, 11).collision_rate()
    busy = simulate(12, 16, 1024, 1000, 11).collision_rate()
    assert busy > quiet, (quiet, busy)
    assert busy > 0.15, busy


def test_a_wider_window_lowers_the_collision_rate():
    narrow = simulate(16, 8, 1024, 1000, 5).collision_rate()
    wide = simulate(16, 128, 1024, 1000, 5).collision_rate()
    assert wide < narrow, (narrow, wide)
