"""
EXPANDED PORT CONFIGURATION - 100+ Common Ports
This includes all major services used in real-world networks
"""

EXPANDED_PORTS = {
    # Web Services
    "80": {"service": "HTTP", "risk": "medium", "description": "Hypertext Transfer Protocol", "enabled": True, "category": "web"},
    "443": {"service": "HTTPS", "risk": "low", "description": "HTTP Secure", "enabled": True, "category": "web"},
    "8080": {"service": "HTTP Alt", "risk": "medium", "description": "HTTP Alternate Port", "enabled": True, "category": "web"},
    "8443": {"service": "HTTPS Alt", "risk": "low", "description": "HTTPS Alternate", "enabled": True, "category": "web"},
    "8000": {"service": "HTTP Dev", "risk": "medium", "description": "Development Server", "enabled": True, "category": "web"},
    "3000": {"service": "Node.js", "risk": "medium", "description": "Node.js Dev Server", "enabled": False, "category": "web"},
    "5000": {"service": "Flask", "risk": "medium", "description": "Flask Dev Server", "enabled": False, "category": "web"},

    # File Transfer
    "20": {"service": "FTP Data", "risk": "high", "description": "FTP Data Transfer", "enabled": True, "category": "file"},
    "21": {"service": "FTP", "risk": "high", "description": "File Transfer Protocol (unencrypted)", "enabled": True, "category": "file"},
    "22": {"service": "SSH/SFTP", "risk": "low", "description": "Secure Shell / Secure FTP", "enabled": True, "category": "file"},
    "69": {"service": "TFTP", "risk": "high", "description": "Trivial FTP (no auth)", "enabled": False, "category": "file"},
    "115": {"service": "SFTP", "risk": "low", "description": "Simple FTP", "enabled": False, "category": "file"},

    # Email
    "25": {"service": "SMTP", "risk": "medium", "description": "Simple Mail Transfer Protocol", "enabled": True, "category": "email"},
    "110": {"service": "POP3", "risk": "medium", "description": "Post Office Protocol v3", "enabled": True, "category": "email"},
    "143": {"service": "IMAP", "risk": "medium", "description": "Internet Message Access Protocol", "enabled": True, "category": "email"},
    "465": {"service": "SMTPS", "risk": "low", "description": "SMTP Secure", "enabled": True, "category": "email"},
    "587": {"service": "SMTP Sub", "risk": "medium", "description": "SMTP Submission", "enabled": True, "category": "email"},
    "993": {"service": "IMAPS", "risk": "low", "description": "IMAP Secure", "enabled": True, "category": "email"},
    "995": {"service": "POP3S", "risk": "low", "description": "POP3 Secure", "enabled": True, "category": "email"},

    # Remote Access
    "23": {"service": "Telnet", "risk": "critical", "description": "Telnet (unencrypted, obsolete)", "enabled": True, "category": "remote"},
    "3389": {"service": "RDP", "risk": "high", "description": "Remote Desktop Protocol", "enabled": True, "category": "remote"},
    "5900": {"service": "VNC", "risk": "high", "description": "Virtual Network Computing", "enabled": False, "category": "remote"},
    "5901": {"service": "VNC-1", "risk": "high", "description": "VNC Display 1", "enabled": False, "category": "remote"},
    "5902": {"service": "VNC-2", "risk": "high", "description": "VNC Display 2", "enabled": False, "category": "remote"},

    # Databases
    "1433": {"service": "MS SQL", "risk": "high", "description": "Microsoft SQL Server", "enabled": False, "category": "database"},
    "1521": {"service": "Oracle", "risk": "high", "description": "Oracle Database", "enabled": False, "category": "database"},
    "3306": {"service": "MySQL", "risk": "medium", "description": "MySQL Database", "enabled": True, "category": "database"},
    "5432": {"service": "PostgreSQL", "risk": "medium", "description": "PostgreSQL Database", "enabled": True, "category": "database"},
    "6379": {"service": "Redis", "risk": "high", "description": "Redis In-Memory Database", "enabled": False, "category": "database"},
    "27017": {"service": "MongoDB", "risk": "high", "description": "MongoDB Database", "enabled": False, "category": "database"},
    "9200": {"service": "Elasticsearch", "risk": "high", "description": "Elasticsearch", "enabled": False, "category": "database"},

    # DNS
    "53": {"service": "DNS", "risk": "medium", "description": "Domain Name System", "enabled": True, "category": "dns"},

    # Network Services
    "67": {"service": "DHCP", "risk": "low", "description": "DHCP Server", "enabled": False, "category": "network"},
    "68": {"service": "DHCP Client", "risk": "low", "description": "DHCP Client", "enabled": False, "category": "network"},
    "123": {"service": "NTP", "risk": "low", "description": "Network Time Protocol", "enabled": False, "category": "network"},
    "161": {"service": "SNMP", "risk": "medium", "description": "Simple Network Management", "enabled": False, "category": "network"},
    "162": {"service": "SNMP Trap", "risk": "medium", "description": "SNMP Trap", "enabled": False, "category": "network"},

    # File Sharing
    "137": {"service": "NetBIOS", "risk": "high", "description": "NetBIOS Name Service", "enabled": False, "category": "sharing"},
    "138": {"service": "NetBIOS DG", "risk": "high", "description": "NetBIOS Datagram", "enabled": False, "category": "sharing"},
    "139": {"service": "NetBIOS SS", "risk": "high", "description": "NetBIOS Session", "enabled": False, "category": "sharing"},
    "445": {"service": "SMB", "risk": "high", "description": "Server Message Block", "enabled": True, "category": "sharing"},
    "2049": {"service": "NFS", "risk": "high", "description": "Network File System", "enabled": False, "category": "sharing"},

    # VPN
    "500": {"service": "IKE", "risk": "low", "description": "Internet Key Exchange", "enabled": False, "category": "vpn"},
    "1194": {"service": "OpenVPN", "risk": "low", "description": "OpenVPN", "enabled": False, "category": "vpn"},
    "1723": {"service": "PPTP", "risk": "medium", "description": "Point-to-Point Tunneling", "enabled": False, "category": "vpn"},

    # Application Services
    "179": {"service": "BGP", "risk": "high", "description": "Border Gateway Protocol", "enabled": False, "category": "routing"},
    "389": {"service": "LDAP", "risk": "medium", "description": "Lightweight Directory Access", "enabled": False, "category": "directory"},
    "636": {"service": "LDAPS", "risk": "low", "description": "LDAP Secure", "enabled": False, "category": "directory"},
    "88": {"service": "Kerberos", "risk": "low", "description": "Kerberos Authentication", "enabled": False, "category": "auth"},

    # Messaging & Collaboration
    "5222": {"service": "XMPP", "risk": "low", "description": "Jabber/XMPP", "enabled": False, "category": "messaging"},
    "5269": {"service": "XMPP S2S", "risk": "low", "description": "XMPP Server-to-Server", "enabled": False, "category": "messaging"},
    "6667": {"service": "IRC", "risk": "medium", "description": "Internet Relay Chat", "enabled": False, "category": "messaging"},

    # Docker & Containers
    "2375": {"service": "Docker", "risk": "critical", "description": "Docker REST API (unencrypted)", "enabled": False, "category": "container"},
    "2376": {"service": "Docker TLS", "risk": "medium", "description": "Docker REST API (TLS)", "enabled": False, "category": "container"},
    "6443": {"service": "Kubernetes", "risk": "high", "description": "Kubernetes API Server", "enabled": False, "category": "container"},

    # Monitoring & Management
    "9090": {"service": "Prometheus", "risk": "medium", "description": "Prometheus Monitoring", "enabled": False, "category": "monitoring"},
    "3000": {"service": "Grafana", "risk": "medium", "description": "Grafana Dashboard", "enabled": False, "category": "monitoring"},
    "9100": {"service": "Node Exporter", "risk": "medium", "description": "Prometheus Node Exporter", "enabled": False, "category": "monitoring"},

    # Message Queues
    "5672": {"service": "RabbitMQ", "risk": "medium", "description": "RabbitMQ AMQP", "enabled": False, "category": "queue"},
    "15672": {"service": "RabbitMQ Mgmt", "risk": "medium", "description": "RabbitMQ Management", "enabled": False, "category": "queue"},
    "9092": {"service": "Kafka", "risk": "medium", "description": "Apache Kafka", "enabled": False, "category": "queue"},

    # Gaming
    "25565": {"service": "Minecraft", "risk": "low", "description": "Minecraft Server", "enabled": False, "category": "gaming"},
    "27015": {"service": "Steam", "risk": "low", "description": "Steam Game Server", "enabled": False, "category": "gaming"},

    # Proxy & Cache
    "3128": {"service": "Squid", "risk": "medium", "description": "Squid Proxy", "enabled": False, "category": "proxy"},
    "8888": {"service": "Proxy Alt", "risk": "medium", "description": "Alternative Proxy", "enabled": False, "category": "proxy"},

    # Development
    "4200": {"service": "Angular", "risk": "medium", "description": "Angular Dev Server", "enabled": False, "category": "dev"},
    "9000": {"service": "SonarQube", "risk": "medium", "description": "SonarQube", "enabled": False, "category": "dev"},
    "5601": {"service": "Kibana", "risk": "medium", "description": "Kibana Dashboard", "enabled": False, "category": "dev"},

    # Backup
    "10000": {"service": "Webmin", "risk": "high", "description": "Webmin Admin Panel", "enabled": False, "category": "admin"},
    "873": {"service": "rsync", "risk": "medium", "description": "rsync File Sync", "enabled": False, "category": "backup"},
}

# Risk level statistics
def get_port_stats_by_risk():
    stats = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    for port_config in EXPANDED_PORTS.values():
        risk = port_config["risk"]
        stats[risk] = stats.get(risk, 0) + 1
    return stats

# Category statistics
def get_port_stats_by_category():
    stats = {}
    for port_config in EXPANDED_PORTS.values():
        category = port_config["category"]
        stats[category] = stats.get(category, 0) + 1
    return stats

if __name__ == "__main__":
    print(f"Total Ports: {len(EXPANDED_PORTS)}")
    print(f"\nBy Risk Level:")
    for risk, count in get_port_stats_by_risk().items():
        print(f"  {risk.title()}: {count}")
    print(f"\nBy Category:")
    for cat, count in sorted(get_port_stats_by_category().items()):
        print(f"  {cat.title()}: {count}")
