"""
Network Security Module — Standalone API (PRODUCTION VERSION)
Owner: Arnav
Run: python app.py
Starts on http://localhost:5001

PRODUCTION FEATURES:
  - Real-time port monitoring control
  - Dynamic port enable/disable
  - Traffic monitoring with configurable ports
  - ML-based phishing detection
  - Live intrusion detection
  - Port statistics and status tracking
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from traffic_monitor import NetworkMonitor, RULES
from red_team_api import create_lab_api
import os
import json
from datetime import datetime
import threading
import time
from collections import deque

app = Flask(__name__)
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("SENTINEL_UI_ORIGINS", "http://localhost:8080,http://127.0.0.1:8080,https://id-preview--c0db860c-34fd-49bc-99b6-f2350315c619.lovable.app").split(",") if o.strip()]
CORS(app, origins=ALLOWED_ORIGINS, allow_headers=["Content-Type", "Authorization"])

@app.before_request
def reject_foreign_origin():
    origin = request.headers.get("Origin")
    if origin and origin not in ALLOWED_ORIGINS:
        return jsonify(error="This dashboard origin is not allowed by the local operator."), 403

@app.after_request
def private_network_access(response):
    if request.headers.get("Origin") in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    response.headers["Cache-Control"] = "no-store"
    return response

# No startup packets or model training. Missing models stay unavailable.
phishing_clf = None
phishing_error = "No verified trained phishing model has been configured."
MODEL_PATH = os.environ.get("SENTINEL_PHISHING_MODEL", "")
if MODEL_PATH:
    try:
        import joblib
        bundle = joblib.load(MODEL_PATH)
        phishing_clf = bundle["model"]
        import phishing_model
        phishing_model.FEATURE_COLUMNS = bundle["feature_columns"]
        phishing_error = None
    except Exception as error:
        phishing_error = str(error)

# ---- Port Management State (In-memory for now, can be persisted to file/DB) ----
PORT_CONFIG_FILE = "port_config.json"

# Import expanded port configuration (100+ ports!)
try:
    from expanded_ports import EXPANDED_PORTS
    DEFAULT_PORTS = EXPANDED_PORTS
except ImportError:
    # Fallback to basic ports if expanded_ports.py not found
    DEFAULT_PORTS = {
        "21": {"service": "FTP", "risk": "high", "description": "File Transfer Protocol (unencrypted)", "enabled": True, "category": "file"},
        "22": {"service": "SSH", "risk": "low", "description": "Secure Shell", "enabled": True, "category": "remote"},
        "23": {"service": "Telnet", "risk": "critical", "description": "Telnet (unencrypted)", "enabled": True, "category": "remote"},
        "25": {"service": "SMTP", "risk": "medium", "description": "Simple Mail Transfer Protocol", "enabled": True, "category": "email"},
        "80": {"service": "HTTP", "risk": "medium", "description": "Hypertext Transfer Protocol", "enabled": True, "category": "web"},
        "110": {"service": "POP3", "risk": "medium", "description": "Post Office Protocol v3", "enabled": True, "category": "email"},
        "143": {"service": "IMAP", "risk": "medium", "description": "Internet Message Access Protocol", "enabled": True, "category": "email"},
        "443": {"service": "HTTPS", "risk": "low", "description": "HTTP Secure", "enabled": True, "category": "web"},
        "445": {"service": "SMB", "risk": "high", "description": "Server Message Block", "enabled": True, "category": "sharing"},
        "3306": {"service": "MySQL", "risk": "medium", "description": "MySQL Database", "enabled": True, "category": "database"},
        "3389": {"service": "RDP", "risk": "high", "description": "Remote Desktop Protocol", "enabled": True, "category": "remote"},
        "5432": {"service": "PostgreSQL", "risk": "medium", "description": "PostgreSQL Database", "enabled": True, "category": "database"},
        "8080": {"service": "HTTP Alt", "risk": "medium", "description": "HTTP Alternate Port", "enabled": True, "category": "web"},
    }

def load_port_config():
    """Load port configuration from file or return defaults"""
    if os.path.exists(PORT_CONFIG_FILE):
        try:
            with open(PORT_CONFIG_FILE, 'r') as f:
                return json.load(f)
        except:
            return DEFAULT_PORTS.copy()
    return DEFAULT_PORTS.copy()

def save_port_config(config):
    """Persist port configuration to file"""
    with open(PORT_CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)

# Initialize port configuration
port_config = load_port_config()
monitor = NetworkMonitor(lambda port: port_config.get(str(port), {}).get("enabled", True))
capture = {"state": "stopped", "error": None, "interface": os.environ.get("SENTINEL_CAPTURE_IFACE") or None}

def capture_status():
    return dict(capture)

app.register_blueprint(create_lab_api(monitor, capture_status))
local_addresses = set()
try:
    from scapy.all import get_if_addr, get_if_list
    local_addresses = {get_if_addr(interface) for interface in get_if_list()}
except Exception:
    pass
packet_times = deque(maxlen=100000)


# ---- Real-time Packet Statistics (Scapy-based) ----
packet_stats = {
    "incoming": 0,
    "outgoing": 0,
    "total": 0,
    "tcp": 0,
    "udp": 0,
    "icmp": 0,
    "other": 0,
    "unclassified": 0,
    "last_update": None,
    "history": deque(maxlen=60),  # Last 60 seconds of data
}
packet_lock = threading.Lock()

def update_packet_stats(pkt):
    """Real-time packet statistics collector using Scapy"""
    global packet_stats
    try:
        from scapy.all import IP, TCP, UDP, ICMP

        with packet_lock:
            packet_stats["total"] += 1

            # Direction detection (simplified - you can enhance this)
            if pkt.haslayer(IP):
                src_ip = pkt[IP].src
                dst_ip = pkt[IP].dst

                if src_ip in local_addresses:
                    packet_stats["outgoing"] += 1
                elif dst_ip in local_addresses:
                    packet_stats["incoming"] += 1
                else:
                    packet_stats["unclassified"] += 1
            else:
                packet_stats["unclassified"] += 1
            packet_times.append(time.time())

            # Protocol detection
            if pkt.haslayer(TCP):
                packet_stats["tcp"] += 1
            elif pkt.haslayer(UDP):
                packet_stats["udp"] += 1
            elif pkt.haslayer(ICMP):
                packet_stats["icmp"] += 1
            else:
                packet_stats["other"] += 1

            packet_stats["last_update"] = time.time()

            # Store in history
            packet_stats["history"].append({
                "timestamp": time.time(),
                "total": packet_stats["total"],
            })
    except Exception as e:
        print(f"Packet stat error: {e}")

def reset_packet_stats():
    """Reset packet statistics (called every minute for rate calculation)"""
    global packet_stats
    with packet_lock:
        packet_times.clear()
        packet_stats["history"].clear()

        packet_stats.update({
            "incoming": 0,
            "outgoing": 0,
            "total": 0,
            "tcp": 0,
            "udp": 0,
            "icmp": 0,
            "other": 0,
            "last_update": None,
            "unclassified": 0,
            "rate": 0,
        })

# Background thread for packet capture (optional - runs if admin privileges available)
def start_packet_capture():
    """Start real-time packet capture in background"""
    try:
        from scapy.all import AsyncSniffer
        def packet_handler(pkt):
            monitor.process_packet(pkt)
            update_packet_stats(pkt)
        sniffer = AsyncSniffer(prn=packet_handler, store=False, iface=capture["interface"], started_callback=lambda: capture.update(state="active", error=None))
        capture.update(state="starting", error=None)
        sniffer.start()
        sniffer.join()
        capture.update(state="stopped")
    except Exception as error:
        capture.update(state="error", error=str(error))

capture_thread = None

@app.route('/health', methods=['GET'])
def health():
    return jsonify(status="ok", module="network-security", capture=capture_status(), phishing_available=phishing_clf is not None, phishing_error=phishing_error)


@app.route('/detect-intrusion', methods=['GET'])
def detect_intrusion():
    alerts = monitor.get_alerts()
    return jsonify({
        "status": "success",
        "threat_detected": len(alerts) > 0,
        "alert_count": len(alerts),
        "alerts": alerts,  # bounded 1000-alert real capture buffer
        "severity": "critical" if any(a["severity"] == "critical" for a in alerts) else
                    ("high" if any(a["severity"] == "high" for a in alerts) else
                     ("medium" if alerts else "none")),
    })


@app.route('/scan-url', methods=['POST'])
def scan_url():
    data = request.get_json(silent=True) or {}
    url = data.get('url', '')
    if not isinstance(url, str) or not url or len(url) > 4096:
        return jsonify(error="A URL of up to 4096 characters is required."), 400
    if phishing_clf is None:
        return jsonify(error=phishing_error), 503
    from phishing_model import predict_url
    return jsonify(predict_url(phishing_clf, url))

@app.get('/detection-rules')
def detection_rules():
    return jsonify(rules=RULES)

# ---- NEW: Port Management Endpoints ----

@app.route('/ports', methods=['GET'])
def get_ports():
    """Get all port configurations with their current state"""
    return jsonify({
        "status": "success",
        "ports": port_config,
        "monitored_count": sum(1 for p in port_config.values() if p["enabled"]),
        "total_count": len(port_config),
    })


@app.route('/ports/<port>', methods=['GET'])
def get_port(port):
    """Get specific port configuration"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404
    return jsonify({
        "status": "success",
        "port": port,
        "config": port_config[port],
    })


@app.route('/ports/<port>/toggle', methods=['POST'])
def toggle_port(port):
    """Toggle port monitoring on/off"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    # Toggle the enabled state
    port_config[port]["enabled"] = not port_config[port]["enabled"]

    # Save to file
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": port_config[port]["enabled"],
        "message": f"Port {port} monitoring {'enabled' if port_config[port]['enabled'] else 'disabled'}",
    })


@app.route('/ports/<port>/enable', methods=['POST'])
def enable_port(port):
    """Enable monitoring for a specific port"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    port_config[port]["enabled"] = True
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": True,
        "message": f"Port {port} monitoring enabled",
    })


@app.route('/ports/<port>/disable', methods=['POST'])
def disable_port(port):
    """Disable monitoring for a specific port"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    port_config[port]["enabled"] = False
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": False,
        "message": f"Port {port} monitoring disabled",
    })


@app.route('/ports/stats', methods=['GET'])
def port_stats():
    """Get port monitoring statistics"""
    enabled = [p for p, cfg in port_config.items() if cfg["enabled"]]
    disabled = [p for p, cfg in port_config.items() if not cfg["enabled"]]

    # Count by risk level
    high_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "high" and cfg["enabled"])
    medium_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "medium" and cfg["enabled"])
    low_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "low" and cfg["enabled"])

    return jsonify({
        "status": "success",
        "total": len(port_config),
        "monitored": len(enabled),
        "disabled": len(disabled),
        "by_risk": {
            "high": high_risk,
            "medium": medium_risk,
            "low": low_risk,
        },
        "enabled_ports": enabled,
        "disabled_ports": disabled,
    })


# ---- NEW: Real-time Packet Statistics Endpoint ----

@app.route('/packet-stats', methods=['GET'])
def get_packet_stats():
    """Get real-time packet statistics from Scapy capture"""
    with packet_lock:
        current_time = time.time()
        while packet_times and current_time - packet_times[0] > 1:
            packet_times.popleft()
        pps = len(packet_times)

        return jsonify({
            "status": "success",
            "incoming": packet_stats["incoming"],
            "outgoing": packet_stats["outgoing"],
            "total": packet_stats["total"],
            "protocols": {
                "tcp": packet_stats["tcp"],
                "udp": packet_stats["udp"],
                "icmp": packet_stats["icmp"],
                "other": packet_stats["other"],
            },
            "packets_per_second": round(pps, 2),
            "unclassified": packet_stats["unclassified"],
            "last_update": datetime.fromtimestamp(packet_stats["last_update"]).isoformat() if packet_stats["last_update"] else None,
            "capture_active": capture["state"] == "active",
            "capture": capture_status(),
        })


@app.route('/packet-stats/reset', methods=['POST'])
def reset_stats():
    """Reset packet statistics"""
    reset_packet_stats()
    return jsonify({"status": "success", "message": "Packet statistics reset"})


@app.get('/')
def dashboard():
    return jsonify(module="Sentinel local capture service", dashboard="Open the Sentinel web application.")

if __name__ == '__main__':
    capture_thread = threading.Thread(target=start_packet_capture, daemon=True)
    capture_thread.start()
    app.run(host="127.0.0.1", port=5001, debug=False, use_reloader=False)
