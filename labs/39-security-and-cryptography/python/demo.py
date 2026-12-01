"""Show the round, the hash, and the attack as printed values: one round of the
cipher, the avalanche from a single flipped bit, a digest, and the length-extension
forgery next to the HMAC that refuses it."""

import cipher as c

KEY = list(range(16))


def main() -> None:
    zero = [0] * 16
    print('one round of the cipher on a zero block:')
    print('  ', c.encrypt_block(zero, KEY, rounds=1))

    flipped = list(zero)
    flipped[0] = 1
    print('\na single flipped input bit, after six rounds:')
    diff = c.bit_diff(c.encrypt_block(zero, KEY, rounds=6), c.encrypt_block(flipped, KEY, rounds=6))
    print(f'   {diff} of 128 output bits differ')

    print('\nhash of "abc":', c.digest(b'abc').hex())
    print('hash of empty:', c.digest(b'').hex())

    secret = b'k3y'
    message = b'amount=10'
    naive = c.digest(secret + message)
    print(f'\nthe naive MAC is hash(secret || message) = {naive.hex()}')

    forged, _ = c.extend(naive, len(secret) + len(message), b'&to=me')
    forged_message = message + c.padding_tail(len(secret) + len(message)) + b'&to=me'
    print(f'the attacker forges hash(secret || message || padding || extra) = {forged.hex()}')
    print(f'  the naive verifier accepts: {c.digest(secret + forged_message) == forged}')

    tag = c.hmac(secret, message)
    print(f'\nHMAC of the original message: {tag.hex()}')
    print(f'  HMAC verifies the original: {c.verify_hmac(secret, message, tag)}')
    print(f'  HMAC rejects the forgery:   {not c.verify_hmac(secret, forged_message, forged)}')


if __name__ == '__main__':
    main()
