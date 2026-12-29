# Connect the Server through a USB network adapter

The **Server**'s onboard NIC (`enp46s0`, a Realtek RTL8125B on the in-kernel `r8169` driver) keeps losing link in bursts: about 80 drops between 2026-10-27 and 2026-12-10, 77 on 2026-12-13 and 40 on 2026-12-29 (two of those are normal startup). Each drop stalls NAS reads and takes down both the Cloudflare and Pangolin tunnels, so on 2026-12-29 it looked like a Cloudflare fault. Pinning the NIC to 1 Gbps with Energy-Efficient Ethernet (EEE) off, the previous decision, didn't stop them.

So the **Server** gets its LAN link from a USB 3 gigabit adapter (Realtek RTL8153, `r8152` driver), named `lan-usb0` by `systemd/60-homelab-usb-nic.yaml`. It keeps the same cable and switch port, which also makes it a test: if drops stop, the onboard NIC was at fault. If they continue on `lan-usb0`, suspect the office switch and replace this ADR.

## Considered Options

- **Pin the onboard NIC to 1 Gbps with EEE off**: done 2026-12-10, drops came back on 2026-12-13.
- **Swap the patch cable, move to another switch port**: both done, drops continued.
- **The in-wall cable between the two switches**: ruled out. It can't take down the link between the server and the office switch.
- **Plug the server into the router or the main switch**: not possible where the server stands.
- **An Intel PCIe NIC**: doesn't fit, the server is a mini PC (Lenovo IdeaCentre Mini 01IRH10R).
- **Wi-Fi**: the card (Realtek 8922) has no driver in kernel 6.8, NAS reads and streams would share airtime, and the office access point hangs off the same switch.
- **Realtek's out-of-tree `r8125` driver (DKMS)**: has to be rebuilt on every kernel upgrade, and a failed build leaves the server offline.

## Consequences

- `lan-usb0` has a static `192.168.1.166`, the address the onboard NIC gets by DHCP, because AdGuard binds to it. Never connect both ports at once. The UniFi fixed IP stays on the onboard NIC, so moving the cable back is enough to undo this.
- Boot waits for either port (`systemd/networkd-wait-online.service.d/`), not for both.
- Only adapters on the `r8152` driver are picked up. ASIX-based ones (e.g. TP-Link UE306) aren't.
- The onboard NIC stays pinned as a fallback, by `homelab-nic-tuning@.service`. To undo that at runtime: `sudo ethtool -s enp46s0 advertise 0x80000000602f && sudo ethtool --set-eee enp46s0 eee on`. For good, also run `sudo systemctl disable homelab-nic-tuning@enp46s0.service`.
