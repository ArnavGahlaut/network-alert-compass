"""Thread-safe TCP IDS. Production data enters only through live packet capture."""
import copy
import threading
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime, timezone
from scapy.all import IP, TCP

PORT_SCAN_THRESHOLD = 8
PORT_SCAN_WINDOW_SEC = 5
SYN_FLOOD_THRESHOLD = 40
SYN_FLOOD_WINDOW_SEC = 5
RISKY_PORTS = {21: 'FTP', 23: 'Telnet', 3389: 'RDP', 5900: 'VNC'}
SERVICE_GROUPS = {'web': {80, 443, 8080}, 'database': {3306, 5432, 1433}}
COMMON_PORT_SERVICES = {20: 'FTP data', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 443: 'HTTPS', 8080: 'HTTP alternate', 3306: 'MySQL', 5432: 'PostgreSQL', 1433: 'SQL Server', 3389: 'RDP', 5900: 'VNC'}
RULES = [
    {'id': 'port_scan', 'name': 'TCP port scan', 'detail': '8 distinct destination ports per source/target within 5 seconds.', 'severity': 'high'},
    {'id': 'syn_flood', 'name': 'SYN flood', 'detail': '40 SYNs per source/target/port within 5 seconds.', 'severity': 'critical'},
    {'id': 'risky_port', 'name': 'Risky port probe', 'detail': 'SYN to FTP 21, Telnet 23, RDP 3389, or VNC 5900.', 'severity': 'medium'},
    {'id': 'service_probe', 'name': 'Service group probe', 'detail': 'All 3 web or database service ports per source/target within 5 seconds.', 'severity': 'medium'},
]


class NetworkMonitor:
    def __init__(self, port_enabled=None):
        self.syn_log = defaultdict(deque)
        self.alerts = deque(maxlen=1000)
        self._active = {}
        self._lock = threading.RLock()
        self.port_enabled = port_enabled or (lambda port: True)

    def process_packet(self, pkt):
        if IP not in pkt or TCP not in pkt or int(pkt[TCP].flags) != 2:
            return
        src, dst, port = pkt[IP].src, pkt[IP].dst, int(pkt[TCP].dport)
        if not self.port_enabled(port):
            return
        now = time.time()
        with self._lock:
            # Bound and expire tracking keys even when sources disappear.
            if len(self.syn_log) >= 4096:
                for key in list(self.syn_log):
                    if not self.syn_log[key] or now - self.syn_log[key][-1][0] > 5:
                        del self.syn_log[key]
                if len(self.syn_log) >= 4096 and (src, dst) not in self.syn_log:
                    del self.syn_log[next(iter(self.syn_log))]
            history = self.syn_log[(src, dst)]
            history.append((now, port))
            while history and now - history[0][0] > 5:
                history.popleft()
            while len(history) > 1024:
                history.popleft()
            ports = sorted({p for _, p in history})
            if len(ports) >= PORT_SCAN_THRESHOLD:
                self._raise(src, dst, 'port_scan', 'high', f'{len(ports)} distinct ports probed within 5 seconds.', now, ports=ports)
            count = sum(1 for _, p in history if p == port)
            if count >= SYN_FLOOD_THRESHOLD:
                self._raise(src, dst, 'syn_flood', 'critical', f'{count} SYN packets to port {port} within 5 seconds.', now, port=port)
            if port in RISKY_PORTS:
                self._raise(src, dst, 'risky_port', 'medium', f'SYN probe to {RISKY_PORTS[port]} port {port}; this does not establish a connection.', now, port=port)
            for group, group_ports in SERVICE_GROUPS.items():
                if group_ports <= set(ports):
                    self._raise(src, dst, 'service_probe', 'medium', f'All {group} service ports probed within 5 seconds.', now, ports=sorted(group_ports), group=group)

    def _raise(self, src, dst, kind, severity, message, now, port=None, ports=None, group=None):
        key = (src, dst, kind, port, group)
        prior = self._active.get(key)
        if prior and now - prior['observed_at'] <= 8:
            alert = prior
        else:
            alert = {'id': uuid.uuid4().hex[:12], 'source_ip': src, 'destination_ip': dst, 'type': kind, 'severity': severity, 'mitre_id': {'port_scan': 'T1046', 'syn_flood': 'T1498', 'risky_port': 'T1021', 'service_probe': 'T1046'}[kind], 'recommendations': ['Verify whether this source is authorized.', 'Review target services and firewall policy; detection does not block traffic.']}
            self.alerts.append(alert)
            self._active[key] = alert
        alert.update(timestamp=datetime.now(timezone.utc).isoformat(), observed_at=now, message=message)
        if port is not None:
            alert['destination_port'] = port
        if ports:
            alert['detected_ports'] = ports
            alert['port_services'] = {str(p): COMMON_PORT_SERVICES.get(p, 'Unknown service') for p in ports}
        if len(self._active) > 2000:
            self._active = {key: a for key, a in self._active.items() if now - a['observed_at'] <= 8}

    def get_alerts(self):
        with self._lock:
            return copy.deepcopy(list(self.alerts))
