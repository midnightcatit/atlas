"""Pin the round output, the hash of a known input, and the attack, so the claim
that a Merkle-Damgard hash over a secret prefix is forgeable is checked and not
asserted. The expected values are the output of this exact toy, worked out and
frozen here."""

import cipher as c

KEY = list(range(16))
ZERO = [0] * 16


def test_one_round_outputs_known_bytes():
    assert c.encrypt_block(ZERO, KEY, rounds=1) == [
        204, 205, 206, 207, 200, 201, 202, 203,
        196, 197, 198, 199, 192, 193, 194, 195,
    ]


def test_a_few_rounds_spread_one_flipped_bit():
    flipped = list(ZERO)
    flipped[0] = 1
    a = c.encrypt_block(ZERO, KEY, rounds=6)
    b = c.encrypt_block(flipped, KEY, rounds=6)
    assert c.bit_diff(a, b) >= 28, c.bit_diff(a, b)


def test_the_hash_of_known_inputs():
    assert c.digest(b'abc') == bytes.fromhex('8c4e5c0b')
    assert c.digest(b'') == bytes.fromhex('fe4e5959')


def test_length_extension_forges_the_naive_mac():
    secret = b'k3y'
    message = b'amount=10'
    naive = c.digest(secret + message)

    # The attacker knows only the digest and the secret-plus-message length.
    forged, _ = c.extend(naive, len(secret) + len(message), b'&to=me')
    forged_message = message + c.padding_tail(len(secret) + len(message)) + b'&to=me'

    # The naive verifier computes hash(secret || message) and compares. It accepts.
    assert c.digest(secret + forged_message) == forged
    assert forged != naive


def test_hmac_verifies_a_correct_tag_and_rejects_the_forgery():
    secret = b'k3y'
    message = b'amount=10'
    tag = c.hmac(secret, message)
    assert c.verify_hmac(secret, message, tag)

    naive = c.digest(secret + message)
    forged, _ = c.extend(naive, len(secret) + len(message), b'&to=me')
    forged_message = message + c.padding_tail(len(secret) + len(message)) + b'&to=me'
    # The same forgery does not produce a valid HMAC, because the chaining state the
    # attacker would resume from is inside a hash they cannot compute.
    assert not c.verify_hmac(secret, forged_message, forged)
