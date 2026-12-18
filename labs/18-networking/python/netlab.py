"""Lab 12: TCP and UDP echo over loopback, plus a frame builder and parser, in
Python.

The echoes show the API and the round trip: a UDP datagram goes out and comes back
with no setup, and a TCP connection pays a handshake first. The frame code lays an
Ethernet, IPv4, and UDP header over a payload and reads the fields back, so the
offsets and the length arithmetic are checked against the protocol and not against a
comment.
"""

from __future__ import annotations

import socket
import struct
import threading
from dataclasses import dataclass

ETH_HEADER = 14
IPV4_HEADER = 20
UDP_HEADER = 8

ETHERTYPE_IPV4 = 0x0800
IP_PROTO_UDP = 17


class FrameError(Exception):
    """Base for a frame that could not be parsed."""


class TooShort(FrameError):
    """The frame is smaller than the three headers it claims to carry."""


class NotIPv4(FrameError):
    """The EtherType or the IP version is not IPv4."""


class NotUdp(FrameError):
    """The IP protocol byte is not UDP."""


class BadLength(FrameError):
    """A length field does not match the frame."""


@dataclass(eq=True)
class ParsedFrame:
    dst_mac: bytes
    src_mac: bytes
    src_ip: bytes
    dst_ip: bytes
    src_port: int
    dst_port: int
    payload: bytes


def build_udp_frame(
    dst_mac: bytes,
    src_mac: bytes,
    src_ip: bytes,
    dst_ip: bytes,
    src_port: int,
    dst_port: int,
    payload: bytes,
) -> bytes:
    """Wrap a payload in an Ethernet, IPv4, and UDP header. Checksums are left zero."""
    ip_total = IPV4_HEADER + UDP_HEADER + len(payload)
    udp_len = UDP_HEADER + len(payload)

    eth = dst_mac + src_mac + struct.pack('!H', ETHERTYPE_IPV4)
    ip = (
        bytes([0x45, 0])  # version 4, header length 5 words; DSCP and ECN
        + struct.pack('!H', ip_total)
        + struct.pack('!H', 0)  # identification
        + struct.pack('!H', 0)  # flags and fragment offset
        + bytes([64, IP_PROTO_UDP])  # TTL, protocol
        + struct.pack('!H', 0)  # header checksum (left zero)
        + src_ip
        + dst_ip
    )
    udp = struct.pack('!HHHH', src_port, dst_port, udp_len, 0)
    return eth + ip + udp + payload


def parse_udp_frame(frame: bytes) -> ParsedFrame:
    """Read a UDP-over-IPv4-over-Ethernet frame back out, checking every length field."""
    if len(frame) < ETH_HEADER + IPV4_HEADER + UDP_HEADER:
        raise TooShort()

    ethertype = struct.unpack('!H', frame[12:14])[0]
    if ethertype != ETHERTYPE_IPV4:
        raise NotIPv4()

    ip = frame[ETH_HEADER:]
    if ip[0] >> 4 != 4 or (ip[0] & 0x0F) != 5:
        raise NotIPv4()
    if ip[9] != IP_PROTO_UDP:
        raise NotUdp()
    ip_total = struct.unpack('!H', ip[2:4])[0]
    if ip_total != len(frame) - ETH_HEADER:
        raise BadLength()

    udp = ip[IPV4_HEADER:]
    udp_len = struct.unpack('!H', udp[4:6])[0]
    if udp_len != len(frame) - ETH_HEADER - IPV4_HEADER:
        raise BadLength()

    return ParsedFrame(
        dst_mac=frame[0:6],
        src_mac=frame[6:12],
        src_ip=ip[12:16],
        dst_ip=ip[16:20],
        src_port=struct.unpack('!H', udp[0:2])[0],
        dst_port=struct.unpack('!H', udp[2:4])[0],
        payload=frame[ETH_HEADER + IPV4_HEADER + UDP_HEADER:],
    )


def udp_round_trip(payload: bytes) -> bytes:
    """Send a datagram to a loopback UDP echo and return what came back."""
    server = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    server.bind(('127.0.0.1', 0))
    addr = server.getsockname()

    def serve() -> None:
        data, from_addr = server.recvfrom(2048)
        server.sendto(data, from_addr)

    t = threading.Thread(target=serve)
    t.start()

    client = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    client.settimeout(2.0)
    client.sendto(payload, addr)
    data, _ = client.recvfrom(2048)

    t.join()
    client.close()
    server.close()
    return data


def tcp_round_trip(payload: bytes) -> bytes:
    """Connect to a loopback TCP echo, send a payload, and return the reply."""
    listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    listener.bind(('127.0.0.1', 0))
    listener.listen(1)
    addr = listener.getsockname()

    def serve() -> None:
        conn, _ = listener.accept()
        with conn:
            data = conn.recv(2048)
            conn.sendall(data)

    t = threading.Thread(target=serve)
    t.start()

    client = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    client.settimeout(2.0)
    client.connect(addr)
    client.sendall(payload)
    data = client.recv(2048)

    t.join()
    client.close()
    listener.close()
    return data
