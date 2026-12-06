"""
RED TEAM MODULE - Attack Simulator
Owner: Arnav
Purpose: Safe, controlled attack simulation for testing Blue Team defenses

FEATURES:
- Port scanning (Nmap-style)
- SYN flood attacks
- Packet injection
- Network reconnaissance
- Safe local-only attacks

IMPORTANT: All attacks are LOCAL ONLY. Never run against external targets.
"""

import time
import socket
import random
from scapy.all import IP, TCP, send, sr1
from datetime import datetime


class RedTeamAttacker:
    def __init__(self, target_ip="127.0.0.1"):
        self.target_ip = target_ip
        self.attack_log = []

    def log_attack(self, attack_type, details):
        """Log all attack activities"""
        log_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "attack_type": attack_type,
            "target": self.target_ip,
            "details": details,
        }
        self.attack_log.append(log_entry)
        print(f"[RED TEAM] {attack_type}: {details}")
        return log_entry

    def nmap_style_port_scan(self, port_range=(20, 100), delay=0.1):
        """
        Nmap-style TCP SYN scan
        Scans ports and detects open services
        This WILL trigger Blue Team's port_scan detection
        """
        print(f"\n{'='*60}")
        print(f"🔴 RED TEAM: Port Scanning {self.target_ip}")
        print(f"{'='*60}")

        open_ports = []
        scanned_ports = []

        for port in range(port_range[0], port_range[1] + 1):
            try:
                # Send SYN packet
                pkt = IP(dst=self.target_ip)/TCP(dport=port, flags="S")
                resp = sr1(pkt, timeout=0.5, verbose=0)

                scanned_ports.append(port)

                # Check if port is open (SYN-ACK response)
                if resp and resp.haslayer(TCP):
                    if resp[TCP].flags == 0x12:  # SYN-ACK
                        open_ports.append(port)
                        print(f"  [+] Port {port}/tcp OPEN")

                        # Send RST to close connection cleanly
                        rst = IP(dst=self.target_ip)/TCP(dport=port, flags="R")
                        send(rst, verbose=0)

                time.sleep(delay)

            except Exception as e:
                print(f"  [-] Error scanning port {port}: {e}")

        result = {
            "scanned": len(scanned_ports),
            "open_ports": open_ports,
            "closed": len(scanned_ports) - len(open_ports),
        }

        self.log_attack("PORT_SCAN", f"Scanned {len(scanned_ports)} ports, {len(open_ports)} open")

        print(f"\n[SCAN COMPLETE]")
        print(f"  Total Scanned: {result['scanned']}")
        print(f"  Open Ports: {len(open_ports)}")
        print(f"  Closed: {result['closed']}")
        print(f"{'='*60}\n")

        return result

    def syn_flood_attack(self, target_port=80, packet_count=50, delay=0.01):
        """
        SYN flood attack simulation
        Sends rapid SYN packets to overwhelm target
        This WILL trigger Blue Team's syn_flood detection
        """
        print(f"\n{'='*60}")
        print(f"🔴 RED TEAM: SYN Flood Attack on {self.target_ip}:{target_port}")
        print(f"{'='*60}")

        sent_packets = 0

        for i in range(packet_count):
            try:
                # Randomize source port for realistic attack
                src_port = random.randint(1024, 65535)

                # Create SYN packet
                pkt = IP(dst=self.target_ip)/TCP(sport=src_port, dport=target_port, flags="S")
                send(pkt, verbose=0)

                sent_packets += 1

                if (i + 1) % 10 == 0:
                    print(f"  [+] Sent {i + 1}/{packet_count} SYN packets...")

                time.sleep(delay)

            except Exception as e:
                print(f"  [-] Error sending packet: {e}")

        result = {
            "packets_sent": sent_packets,
            "target_port": target_port,
        }

        self.log_attack("SYN_FLOOD", f"Sent {sent_packets} SYN packets to port {target_port}")

        print(f"\n[ATTACK COMPLETE]")
        print(f"  Packets Sent: {sent_packets}")
        print(f"  Target Port: {target_port}")
        print(f"{'='*60}\n")

        return result

    def risky_port_probe(self, ports=[21, 23, 3389]):
        """
        Probe risky/insecure ports
        This WILL trigger Blue Team's risky_port detection
        """
        print(f"\n{'='*60}")
        print(f"🔴 RED TEAM: Risky Port Probing")
        print(f"{'='*60}")

        probed = []

        for port in ports:
            try:
                print(f"  [+] Probing port {port}...")

                # Send SYN to risky port
                pkt = IP(dst=self.target_ip)/TCP(dport=port, flags="S")
                send(pkt, verbose=0)

                probed.append(port)
                time.sleep(0.5)

            except Exception as e:
                print(f"  [-] Error probing port {port}: {e}")

        result = {"probed_ports": probed}

        self.log_attack("RISKY_PORT_PROBE", f"Probed {len(probed)} risky ports: {probed}")

        print(f"\n[PROBE COMPLETE]")
        print(f"  Risky Ports Probed: {probed}")
        print(f"{'='*60}\n")

        return result

    def full_attack_chain(self):
        """
        Execute a complete attack chain:
        1. Port scan reconnaissance
        2. Identify risky ports
        3. Launch SYN flood

        This simulates a real attack scenario
        """
        print(f"\n{'#'*60}")
        print(f"🔴 RED TEAM: FULL ATTACK CHAIN INITIATED")
        print(f"   Target: {self.target_ip}")
        print(f"   Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'#'*60}\n")

        # Phase 1: Reconnaissance
        print("[PHASE 1] Reconnaissance - Port Scanning...")
        scan_result = self.nmap_style_port_scan(port_range=(20, 100), delay=0.05)

        time.sleep(2)

        # Phase 2: Risky Port Probing
        print("[PHASE 2] Vulnerability Assessment - Risky Port Probing...")
        probe_result = self.risky_port_probe()

        time.sleep(2)

        # Phase 3: Exploitation
        print("[PHASE 3] Exploitation - SYN Flood Attack...")
        flood_result = self.syn_flood_attack(target_port=80, packet_count=50)

        print(f"\n{'#'*60}")
        print(f"🔴 RED TEAM: ATTACK CHAIN COMPLETE")
        print(f"{'#'*60}")
        print(f"Summary:")
        print(f"  - Ports Scanned: {scan_result['scanned']}")
        print(f"  - Open Ports Found: {len(scan_result['open_ports'])}")
        print(f"  - Risky Ports Probed: {len(probe_result['probed_ports'])}")
        print(f"  - SYN Flood Packets: {flood_result['packets_sent']}")
        print(f"{'#'*60}\n")

        return {
            "scan": scan_result,
            "probe": probe_result,
            "flood": flood_result,
            "total_attacks": len(self.attack_log),
        }

    def get_attack_log(self):
        """Return all logged attacks"""
        return self.attack_log


if __name__ == "__main__":
    print("""
    ╔══════════════════════════════════════════════════════════╗
    ║     SENTINEL AI - RED TEAM ATTACK SIMULATOR              ║
    ║     WARNING: Use only in controlled lab environments     ║
    ╚══════════════════════════════════════════════════════════╝
    """)

    # Initialize attacker targeting localhost (safe)
    attacker = RedTeamAttacker(target_ip="127.0.0.1")

    print("\nAvailable attack modes:")
    print("  1. Port Scan (Nmap-style)")
    print("  2. SYN Flood Attack")
    print("  3. Risky Port Probe")
    print("  4. Full Attack Chain")

    choice = input("\nSelect attack mode (1-4): ").strip()

    if choice == "1":
        attacker.nmap_style_port_scan()
    elif choice == "2":
        port = input("Target port (default 80): ").strip()
        port = int(port) if port else 80
        attacker.syn_flood_attack(target_port=port)
    elif choice == "3":
        attacker.risky_port_probe()
    elif choice == "4":
        attacker.full_attack_chain()
    else:
        print("Invalid choice!")

    print("\n[+] Attack log saved. Check Blue Team dashboard for detections.")
