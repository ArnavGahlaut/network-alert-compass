#!/usr/bin/env python3
"""CLI for the same bounded real engine as the dashboard; no bypass path."""
import argparse
import json
import os
import sys
from red_team_engine import LabExecutor, TECHNIQUES


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', required=True)
    parser.add_argument('--mode', choices=[t['id'] for t in TECHNIQUES], required=True)
    parser.add_argument('--profile')
    parser.add_argument('--authorized', action='store_true')
    args = parser.parse_args(argv)
    if not args.authorized:
        parser.error('Explicit --authorized confirmation is required.')
    technique = next(t for t in TECHNIQUES if t['id'] == args.mode)
    profile = args.profile or technique['profiles'][0]
    if profile not in technique['profiles']:
        parser.error('Unsupported profile for this technique.')
    allowlist = {t.strip() for t in os.environ.get('SENTINEL_LAB_TARGETS', '').split(',') if t.strip()}
    try:
        executor = LabExecutor(args.target, allowlist)
        result = executor.run(args.mode, profile)
        print(json.dumps({'status': 'completed', 'result': result, 'packets_sent': executor.sent, 'blue_team_detection': 'not_verified'}, indent=2))
        return 0
    except Exception as error:
        print(json.dumps({'status': 'failed', 'error': str(error), 'blue_team_detection': 'not_verified'}))
        return 1

if __name__ == '__main__':
    sys.exit(main())
