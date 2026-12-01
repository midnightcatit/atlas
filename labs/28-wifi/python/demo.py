"""Report the collision rate for a WiFi contention round as the number of stations
and the contention window change, so the mechanism is a number, not a claim."""

from wifi import simulate


def main() -> None:
    print('collision rate by station count (base window 16, 1000 frames)')
    for stations in (1, 2, 4, 8, 12, 16, 20, 32):
        s = simulate(stations, 16, 1024, 1000, 1234)
        print(f'  {stations:>3} stations  {s.collision_rate() * 100:>5.1f}% collided  '
              f'({s.rounds - 1000} extra rounds for {1000} frames)')

    print('\ncollision rate by base window (16 stations, 1000 frames)')
    for window in (8, 16, 32, 64, 128):
        s = simulate(16, window, 4096, 1000, 99)
        print(f'  window {window:>4}  {s.collision_rate() * 100:>5.1f}% collided')


if __name__ == '__main__':
    main()
