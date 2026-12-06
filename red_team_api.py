"""New localhost lab API; mounted in app.py, not a second fake attack service."""
import hmac
import os
import threading
import time
import uuid
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from red_team_engine import LabExecutor, TECHNIQUES, validate_target


def create_lab_api(monitor, capture_status):
    lab = Blueprint('red_team', __name__, url_prefix='/red-team')
    lock = threading.Lock()
    run = None

    def allowlist():
        return {entry.strip() for entry in os.environ.get('SENTINEL_LAB_TARGETS', '').split(',') if entry.strip()}

    @lab.before_request
    def authorize():
        if request.method == 'OPTIONS':
            return None
        token = os.environ.get('SENTINEL_LAB_TOKEN', '')
        if not token or len(token) < 24:
            return jsonify(error='Local lab is locked. Configure a random SENTINEL_LAB_TOKEN of at least 24 characters.'), 503
        if not hmac.compare_digest(request.headers.get('Authorization', ''), 'Bearer ' + token):
            return jsonify(error='A valid local lab token is required.'), 401
        return None

    @lab.get('/status')
    def status():
        with lock:
            return jsonify(techniques=TECHNIQUES, allowlist=sorted(allowlist()), packet_budget=256, capture=capture_status(), run=run)

    @lab.post('/execute')
    def execute():
        nonlocal run
        data = request.get_json(silent=True) or {}
        if data.get('authorized') is not True:
            return jsonify(error='Explicit target authorization is required for every run.'), 403
        try:
            target = validate_target(data.get('target', ''), allowlist())
            technique = next((t for t in TECHNIQUES if t['id'] == data.get('technique')), None)
            if not technique or data.get('profile') not in technique['profiles']:
                raise ValueError('Unknown technique or unsupported profile.')
        except (ValueError, TypeError) as error:
            return jsonify(error=str(error)), 400
        if capture_status()['state'] != 'active':
            return jsonify(error='Blue Team capture must be active before executing a detection test.'), 409
        with lock:
            if run and run['status'] == 'running':
                return jsonify(error='Another lab operation is already running.'), 409
            run = {'id': str(uuid.uuid4()), 'status': 'running', 'target': target, 'technique': technique['id'], 'profile': data['profile'], 'started_at': datetime.now(timezone.utc).isoformat(), 'packets_sent': 0, 'detection': 'pending', 'matched_alerts': []}
            current = run

        def work():
            engine = None
            started = time.time()
            try:
                engine = LabExecutor(target, allowlist())
                result = engine.run(technique['id'], data['profile'])
                # Detection evidence comes ONLY from the actual capture callback.
                # Never feed generated packets directly into the production detector.
                time.sleep(1)
                alerts = [a for a in monitor.get_alerts() if a.get('observed_at', 0) >= started and a.get('source_ip') == engine.source and a.get('destination_ip') == target and a['type'] in technique['rules']]
                observed = {a['type'] for a in alerts}
                required = set(technique['rules'])
                if technique['id'] == 'scan':
                    required = {'risky_port'} if data['profile'] == 'common' else {'port_scan'}
                elif technique['id'] == 'probe':
                    required = {'service_probe'} if data['profile'] in ('web', 'database') else {'risky_port'}
                with lock:
                    current.update(status='completed', result=result, packets_sent=engine.sent, packet_budget_used=engine.budget.used, source_ip=engine.source, detection='confirmed' if required <= observed else 'not_observed', matched_alerts=alerts, expected_rules=sorted(required))
            except Exception as error:
                with lock:
                    current.update(status='failed', error=str(error), packets_sent=engine.sent if engine else 0, detection='not_verified')
            finally:
                with lock:
                    current['finished_at'] = datetime.now(timezone.utc).isoformat()
        threading.Thread(target=work, daemon=True).start()
        return jsonify(id=current['id'], status='running'), 202

    return lab
