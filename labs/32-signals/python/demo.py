"""Sample a sine, modulate a message onto a carrier, and recover it, so the
bits-to-samples step and the envelope are both something you ran."""

import math

from signals import am_demodulate, am_modulate, bits_per_symbol, sample_sine, wavelength


def main() -> None:
    print('wavelength')
    for label, f in [('FM broadcast', 100e6), ('WiFi 2.4 GHz', 2.4e9), ('WiFi 5 GHz', 5.18e9)]:
        print(f'  {label:<14} {f / 1e6:>8.1f} MHz  ->  {wavelength(f) * 100:>6.2f} cm')

    print('\nsampler (one cycle at four samples)')
    print('  ', [round(x, 3) for x in sample_sine(1.0, 4.0, 4)])

    print('\namplitude modulation at depth 0.8')
    rate, carrier, depth, count = 8000.0, 500.0, 0.8, 800
    message = [math.sin(2.0 * math.pi * 100.0 * (n / rate)) for n in range(count)]
    signal = am_modulate(message, carrier, rate, depth)
    recovered = am_demodulate(signal, carrier, rate, depth)
    worst = max(abs(recovered[n] - message[n]) for n in range(16, count - 16))
    print(f'  carrier {carrier:.0f} Hz, message 100 Hz, {count} samples at {rate:.0f} Hz')
    print(f'  peak envelope {max(signal):.3f}, worst recovered error {worst:.4f}')

    print('\nbits per symbol')
    for order in (2, 4, 16, 64, 256):
        print(f'  {order:>3}-QAM -> {bits_per_symbol(order)} bits/symbol')


if __name__ == '__main__':
    main()
