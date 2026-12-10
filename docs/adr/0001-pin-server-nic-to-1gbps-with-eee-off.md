# Pin the server NIC to 1 Gbps with EEE off

The **Server**'s onboard NIC (`enp46s0`, a Realtek RTL8125B 2.5 GbE on the in-kernel `r8169` driver) kept losing link in bursts: about 80 drops between 2026-10-27 and 2026-12-10, many at night with nobody touching anything, and once (2026-12-02) it came back downshifted to 100 Mbps. Each drop stalls NAS reads and the Pangolin tunnel, so streams buffer or stop. On 2026-12-10 we stopped the NIC from advertising anything but `1000baseT/Full` and turned off Energy-Efficient Ethernet (EEE). `homelab-nic-tuning@.service` reapplies this at every boot. The switch only advertises up to 1 Gbps, so this costs no speed.

This is the cheapest of the fixes below, so it's being tried first. If the **Stream watchdog**'s "Server NIC link dropped" alerts come back, this decision failed: move on to the next option and replace this ADR.

## Considered Options

- **Swap the server↔switch patch cable**: done several times, drops continued.
- **Move to another switch port**: done, drops continued.
- **The in-wall cable between the two switches**: ruled out. It can't take down the server's own link, which only spans server NIC ↔ first switch.
- **PCIe power saving (ASPM)**: already off on this device.
- **Plug the server into a different switch or the router for a few days**: tells a faulty switch apart from a faulty NIC. Next step if this ADR fails.
- **Realtek's out-of-tree `r8125` driver (DKMS)**: often fixes RTL8125 drops, but it has to be rebuilt on every kernel upgrade, and a failed build leaves the server offline.
- **An Intel I210 PCIe NIC (about €20–30)**: the most reliable fix. Kept as the last step because it needs hardware.

## Consequences

- The NIC no longer offers 2.5 Gbps. After moving to a 2.5 GbE switch, revisit this ADR rather than silently widening the advertise mask.
- Starting the unit (at boot, or when `scripts/install-systemd-units.sh` runs) makes the link renegotiate once, which shows up as one watchdog alert.
- To undo it at runtime: `sudo ethtool -s enp46s0 advertise 0x80000000602f && sudo ethtool --set-eee enp46s0 eee on`. To remove it for good, also run `sudo systemctl disable homelab-nic-tuning@enp46s0.service`.
