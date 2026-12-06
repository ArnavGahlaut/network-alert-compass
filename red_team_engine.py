"""Bounded real Scapy operations for explicitly authorized isolated IPv4 labs.
No simulation fallback, spoofing, shell commands, or global Scapy monkeypatches.
"""
import ipaddress
import time
from dataclasses import dataclass
from scapy.all import IP, TCP, send, sr

MAX_PACKETS = 256
MAX_SYN = 50
ALLOWED_RANGES = tuple(ipaddress.ip_network(n) for n in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'))
SCAN_PROFILES = {'standard': (20, 100), 'low': (20, 50), 'mid': (51, 80), 'high': (81, 100), 'extended': (100, 120), 'common': (20, 25)}
PROBE_PROFILES = {'risky': [21, 23, 3389, 5900], 'web': [80, 443, 8080], 'database': [3306, 5432, 1433], 'remote': [22, 23, 3389, 5900], 'ftp': [21], 'telnet': [23], 'rdp': [3389], 'vnc': [5900]}
FLOOD_PORTS = {'http': 80, 'https': 443, 'ssh': 22, 'smtp': 25, 'dns': 53}
TECHNIQUES = [
    {'id': 'scan', 'name': 'TCP SYN port scan', 'mitre': 'T1046', 'rules': ['port_scan', 'risky_port'], 'profiles': list(SCAN_PROFILES), 'max_packets': 162},
    {'id': 'probe', 'name': 'Risky & service port probe', 'mitre': 'T1046 / T1021', 'rules': ['risky_port', 'service_probe'], 'profiles': list(PROBE_PROFILES), 'max_packets': 4},
    {'id': 'flood', 'name': 'Bounded SYN flood test', 'mitre': 'T1498', 'rules': ['syn_flood'], 'profiles': list(FLOOD_PORTS), 'max_packets': MAX_SYN},
    {'id': 'chain', 'name': 'Full attack chain', 'mitre': 'T1046 / T1021 / T1498', 'rules': ['port_scan', 'risky_port', 'syn_flood'], 'profiles': ['standard'], 'max_packets': 216},
]


def validate_target(target, allowlist):
    address = ipaddress.IPv4Address(target)
    if not any(address in network for network in ALLOWED_RANGES):
        raise ValueError('Only RFC1918 private IPv4 lab targets are allowed.')
    if str(address) not in allowlist:
        raise ValueError('Target is not in the operator-configured allowlist.')
    return str(address)


@dataclass
class PacketBudget:
    limit: int = MAX_PACKETS
    used: int = 0

    def consume(self, count):
        if count < 0 or self.used + count > self.limit:
            raise ValueError('Packet budget exceeded; operation stopped.')
        self.used += count


class LabExecutor:
    def __init__(self, target, allowlist, interface=None):
        self.target = validate_target(target, allowlist)
        self.budget = PacketBudget()
        self.interface = interface
        self.source = IP(dst=self.target).route()[1]
        if not self.source or self.source == '0.0.0.0':
            raise ValueError('No local route to the authorized target.')
        self.sent = 0

    def _packets(self, ports):
        return [IP(src=self.source, dst=self.target) / TCP(sport=49152 + i, dport=p, flags='S') for i, p in enumerate(ports)]

    def _send(self, packets, interval=0.02):
        self.budget.consume(len(packets))
        send(packets, inter=interval, verbose=False)
        self.sent += len(packets)

    def scan(self, profile='standard'):
        start, end = SCAN_PROFILES[profile]
        packets = self._packets(range(start, end + 1))
        self.budget.consume(len(packets))
        # Batch exchange avoids 0.5s per-port waits exceeding the IDS's 5s window.
        answered, unanswered = sr(packets, inter=0.02, timeout=1, retry=0, verbose=False)
        self.sent += len(packets)
        opened, closed, resets = [], [], []
        for original, reply in answered:
            if TCP not in reply:
                continue
            if int(reply[TCP].flags) & 0x12 == 0x12:
                opened.append(original[TCP].dport)
                resets.append(IP(src=self.source, dst=self.target) / TCP(sport=original[TCP].sport, dport=original[TCP].dport, seq=reply[TCP].ack, flags='R'))
            elif int(reply[TCP].flags) & 0x04:
                closed.append(original[TCP].dport)
        if resets:
            self._send(resets)
        return {'scanned': len(packets), 'open_ports': sorted(set(opened)), 'closed_ports': sorted(set(closed)), 'unanswered': len(unanswered), 'note': 'No response means filtered or unanswered, not confirmed closed.'}

    def probe(self, profile='risky'):
        ports = PROBE_PROFILES[profile]
        self._send(self._packets(ports))
        return {'probed_ports': ports, 'note': 'SYN probes sent; service availability is not asserted.'}

    def flood(self, profile='http'):
        port = FLOOD_PORTS[profile]
        self._send(self._packets([port] * MAX_SYN))
        return {'packets_sent': MAX_SYN, 'target_port': port}

    def run(self, technique, profile):
        if technique == 'chain':
            return {'scan': self.scan(), 'probe': self.probe(), 'flood': self.flood()}
        return {'scan': self.scan, 'probe': self.probe, 'flood': self.flood}[technique](profile)
