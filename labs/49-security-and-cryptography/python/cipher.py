"""Lab 39: a substitution-permutation round, a Merkle-Damgard hash, and a
length-extension attack.

This is a toy, built to be small enough to read, not to be secure. The block cipher
is a 16-byte state put through a nibble substitution, a row shift, a column mix, and
a round-key XOR, which is the shape of one AES round. The hash processes 8-byte
blocks and passes a 4-byte chaining value from one block to the next, which is the
Merkle-Damgard shape of SHA-256. That shape is what makes the length-extension attack
in the last function possible, and HMAC is what closes it.
"""

from __future__ import annotations

# A permutation of the 16 nibble values, applied to the high and low nibble of each
# byte. Illustrative, not the AES s-box.
SBOX = [0xC, 5, 6, 0xB, 9, 0, 0xA, 0xD, 3, 0xE, 0xF, 8, 4, 7, 1, 2]

BLOCK = 8
IV = [0x01, 0x23, 0x45, 0x67]


def sbox_byte(x: int) -> int:
    """Substitute the high and low nibble of a byte."""
    return (SBOX[(x >> 4) & 0xF] << 4) | SBOX[x & 0xF]


def sub_bytes(state: list[int]) -> list[int]:
    return [sbox_byte(b) for b in state]


def shift_rows(state: list[int]) -> list[int]:
    """The state is a 4 by 4 grid, row-major. Rotate row r left by r positions."""
    out = [0] * 16
    for r in range(4):
        for c in range(4):
            out[r * 4 + c] = state[r * 4 + (c + r) % 4]
    return out


def mix_columns(state: list[int]) -> list[int]:
    """Mix each column so a byte depends on the others in its column."""
    out = [0] * 16
    for c in range(4):
        b0, b1, b2, b3 = (state[r * 4 + c] for r in range(4))
        a = b0 ^ b1
        b = b2 ^ b3
        out[0 * 4 + c] = b0 ^ b
        out[1 * 4 + c] = b1 ^ b
        out[2 * 4 + c] = b2 ^ a
        out[3 * 4 + c] = b3 ^ a
    return out


def round_key(key: list[int], r: int) -> list[int]:
    """A simple key schedule: rotate the key left by r bytes for round r."""
    r %= 16
    return key[r:] + key[:r]


def encrypt_block(block: list[int], key: list[int], rounds: int = 4) -> list[int]:
    state = list(block)
    for r in range(rounds):
        state = sub_bytes(state)
        state = shift_rows(state)
        state = mix_columns(state)
        rk = round_key(key, r)
        state = [b ^ k for b, k in zip(state, rk)]
    return state


def bit_diff(a: list[int], b: list[int]) -> int:
    """The number of differing bits between two byte lists."""
    return sum(bin(x ^ y).count('1') for x, y in zip(a, b))


def compress(state: list[int], block: bytes) -> list[int]:
    """One Merkle-Damgard compression step: fold a block into the chaining value."""
    s = list(state)
    for i, b in enumerate(block):
        idx = i % 4
        s[idx] = sbox_byte((s[idx] + b + i) & 0xFF)
    t = s[0]
    s[0] = s[1] ^ s[2]
    s[1] = (s[2] + s[3]) & 0xFF
    s[2] = s[3] ^ t
    s[3] = (t + s[0]) & 0xFF
    return s


def pad(msg: bytes) -> bytes:
    """Merkle-Damgard padding: a one bit, zeros, then the length in bits."""
    out = bytearray(msg)
    bit_len = len(msg) * 8
    out.append(0x80)
    while len(out) % BLOCK != 0:
        out.append(0)
    out += bit_len.to_bytes(8, 'big')
    return bytes(out)


def digest(msg: bytes) -> bytes:
    state = list(IV)
    padded = pad(msg)
    for i in range(0, len(padded), BLOCK):
        state = compress(state, padded[i : i + BLOCK])
    return bytes(state)


def padded_len(n: int) -> int:
    """The number of bytes the padded form of an n-byte message occupies."""
    length = n + 1
    while length % BLOCK != 0:
        length += 1
    return length + 8


def padding_tail(n: int) -> bytes:
    """The padding bytes a message of length n gets, without the message."""
    return pad(bytes(n))[n:]


def extend(digest_value: bytes, original_len: int, extra: bytes) -> tuple[bytes, bytes]:
    """Forge a digest for the longer message without knowing the original message.

    The attacker knows only the digest and the total length of the secret-prefixed
    message. They resume from the digest as the chaining value, hashing a padding for
    the extended length and then the extra bytes.
    """
    glen = padded_len(original_len)
    total = glen + len(extra)
    tail = bytearray(extra)
    tail.append(0x80)
    while len(tail) % BLOCK != 0:
        tail.append(0)
    tail += (total * 8).to_bytes(8, 'big')
    state = list(digest_value)
    for i in range(0, len(tail), BLOCK):
        state = compress(state, bytes(tail[i : i + BLOCK]))
    return bytes(state), bytes(tail)


def hmac(key: bytes, msg: bytes) -> bytes:
    """A toy HMAC in the shape of RFC 2104: hash the key in twice. The inner hash is
    secret, so an attacker cannot resume the chaining state the way the plain hash
    allows."""
    kpad = bytearray(16)
    for i, b in enumerate(key[:16]):
        kpad[i] = b
    ipad = bytes(b ^ 0x36 for b in kpad)
    opad = bytes(b ^ 0x5C for b in kpad)
    inner = digest(ipad + msg)
    return digest(opad + inner)


def verify_hmac(key: bytes, msg: bytes, tag: bytes) -> bool:
    return hmac(key, msg) == tag
