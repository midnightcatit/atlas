"""Lab 27: build and check an Ethernet frame on the wire, in Python.

A frame is not just the twelve bytes of addresses and a type. On the wire it is
preceded by a preamble the receiver locks onto and closed by a CRC that catches
corruption. This lab lays that out field by field, pads a short payload to the
minimum frame size, and checks a received frame the way a port does: preamble first,
length next, then the checksum.
"""

from __future__ import annotations

from dataclasses import dataclass

PREAMBLE = 0xAA
SFD = 0xAB
MIN_FRAME = 64
MIN_PAYLOAD = 46
MAX_PAYLOAD = 1500
FCS_RESIDUE = 0x2144DF1C


class FrameError(Exception):
    """Base for a frame that was rejected."""


class BadPreamble(FrameError):
    """The preamble or the start delimiter is wrong."""


class TooShort(FrameError):
    """The frame is below the minimum size."""


class BadChecksum(FrameError):
    """The checksum does not match the frame."""


@dataclass(eq=True)
class Frame:
    dst: bytes
    src: bytes
    ethertype: int
    payload: bytes


def crc32(data: bytes) -> int:
    """The reflected CRC-32 Ethernet uses, polynomial 0xEDB88320, with the usual inversions."""
    crc = 0xFFFFFFFF
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ (0xEDB88320 if (crc & 1) else 0)
    return crc ^ 0xFFFFFFFF


def build_frame(dst: bytes, src: bytes, ethertype: int, payload: bytes) -> bytes:
    """Build a frame: preamble, delimiter, addresses, type, padded payload, checksum."""
    assert len(payload) <= MAX_PAYLOAD, 'payload too large'
    body = dst + src + ethertype.to_bytes(2, 'big') + payload
    if len(body) < MIN_FRAME - 4:
        body = body + bytes(MIN_FRAME - 4 - len(body))
    fcs = crc32(body)
    return bytes([PREAMBLE]) * 7 + bytes([SFD]) + body + fcs.to_bytes(4, 'little')


def check_frame(frame: bytes) -> Frame:
    """Check and read a received frame the way a port does."""
    if len(frame) < 8 + MIN_FRAME:
        raise TooShort()
    if frame[:7] != bytes([PREAMBLE]) * 7 or frame[7] != SFD:
        raise BadPreamble()
    body = frame[8:-4]
    received = int.from_bytes(frame[-4:], 'little')
    if crc32(body) != received:
        raise BadChecksum()
    return Frame(dst=body[0:6], src=body[6:12], ethertype=int.from_bytes(body[12:14], 'big'),
                 payload=body[14:])


def verify_residue(frame: bytes) -> bool:
    """Whether the same CRC over the frame proper, checksum included, is the fixed
    residue. The preamble and delimiter are excluded, since the checksum covers only
    the frame."""
    if len(frame) < 8 + MIN_FRAME:
        return False
    return crc32(frame[8:]) == FCS_RESIDUE
