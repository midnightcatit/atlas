---
tier: working
domain: wireless
kind: mechanism
related: [beamforming, spatial stream, antenna, ofdma]
last_reviewed: 2026-12-18
---

Multiple input, multiple output: several antennas that send and receive at once, using the different paths through the room.

## In plain terms

:::plain[In plain terms]
Several antennas on each end send and receive at the same time, using the different paths the radio waves take through a room. Each path carries a slightly different mix of the signals, and the receiver separates them again, so the same slice of spectrum carries several streams of data at once. It is extra capacity bought with more antennas and clever maths, not with a wider band.
:::

## A concrete example

A four-by-four [[mimo|MIMO]] link with four antennas at each end can carry roughly four times the data of a single-[[antenna]] link in the same 20 megahertz channel, as long as the paths are different enough to tell apart. In a rich environment, full of walls and reflections, the paths differ well and the gain is close to the ideal; in a wide-open corridor the paths look alike and the gain shrinks. When the paths cannot be separated, the antennas help by focusing energy instead, which is [[beamforming]].

## Where you meet it

You meet MIMO in every modern wireless link: Wi-Fi from 802.11n onward, and 4G and 5G cellular, where the [[base station]] has many antennas and serves several users at once. The number of spatial streams quoted on a router, such as two-by-two or four-by-four, is how many of these parallel paths it can carry. It is one of the main reasons later wireless standards are faster without needing new spectrum.

## Related terms

- [[beamforming]]
- [[spatial stream]]
- [[antenna]]
- [[ofdma]]

## Used in

- [34 WiFi and 802.11](/physical/wifi)
- [36 Cellular](/physical/cellular)
