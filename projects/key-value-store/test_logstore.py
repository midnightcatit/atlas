"""Tests for the key-value store starter.

These cover the parts the skeleton already does: record encoding and decoding,
put and get, delete, the CRC check, and recovery across a reopen. They will
keep passing once you add durability, compaction, and range scans.

Guide: /build/key-value-store, "What to check".
Run: python3 -m unittest -v   (or: python3 test_logstore.py)
"""

import os
import tempfile
import unittest

from logstore import HEADER, LogStore, decode, encode


class TestRecord(unittest.TestCase):
    def test_encode_decode_round_trip(self):
        blob = encode(b"key", b"value")
        key, value, total = decode(blob)
        self.assertEqual(key, b"key")
        self.assertEqual(value, b"value")
        self.assertEqual(total, len(blob))
        self.assertEqual(total, HEADER.size + len(b"key") + len(b"value"))

    def test_empty_value_is_not_a_tombstone(self):
        key, value, _ = decode(encode(b"k", b""))
        self.assertEqual(key, b"k")
        self.assertEqual(value, b"")  # empty, and not None
        self.assertIsNotNone(value)

    def test_tombstone_round_trips_as_none(self):
        _, value, _ = decode(encode(b"k", None))
        self.assertIsNone(value)

    def test_crc_rejects_a_flipped_byte(self):
        blob = bytearray(encode(b"key", b"value"))
        blob[-1] ^= 0xFF
        self.assertIsNone(decode(bytes(blob)))

    def test_short_buffer_is_rejected(self):
        self.assertIsNone(decode(b"\x00\x01\x02"))


class TestLogStore(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.path = os.path.join(self.dir, "log")

    def test_put_get_round_trip(self):
        store = LogStore(self.path)
        store.put(b"a", b"1")
        self.assertEqual(store.get(b"a"), b"1")
        store.close()

    def test_missing_key_is_none(self):
        store = LogStore(self.path)
        self.assertIsNone(store.get(b"nope"))
        store.close()

    def test_delete_returns_none_and_survives_reopen(self):
        store = LogStore(self.path)
        store.put(b"a", b"1")
        store.delete(b"a")
        self.assertIsNone(store.get(b"a"))
        store.close()
        reopened = LogStore(self.path)
        self.assertIsNone(reopened.get(b"a"))
        reopened.close()

    def test_persistence_across_reopen(self):
        store = LogStore(self.path)
        store.put(b"x", b"one")
        store.put(b"y", b"two")
        store.put(b"x", b"one-updated")
        store.close()
        reopened = LogStore(self.path)
        self.assertEqual(reopened.get(b"x"), b"one-updated")
        self.assertEqual(reopened.get(b"y"), b"two")
        reopened.close()

    def test_empty_value_round_trips(self):
        store = LogStore(self.path)
        store.put(b"empty", b"")
        self.assertEqual(store.get(b"empty"), b"")
        store.close()


if __name__ == "__main__":
    unittest.main()
