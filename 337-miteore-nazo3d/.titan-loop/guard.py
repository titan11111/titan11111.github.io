#!/usr/bin/env python3
"""Read-only completion gate, plus a small health record. No AI/API calls."""
import hashlib
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def read_state(project):
    p = Path(project) / '.titan-loop/state.json'
    try:
        state = json.loads(p.read_text(encoding='utf-8'))
        if state['schema_version'] != 1 or not isinstance(state['lessons'], list):
            raise ValueError('unsupported schema or lessons')
        component = state['component']
        if not isinstance(component['version'], str) or len(component['sha256']) != 64:
            raise ValueError('invalid component')
        seen = set()
        for item in state['lessons']:
            if item['id'] in seen or item['scope'] not in ('common', 'project') or item['status'] not in ('pending', 'promoted', 'kept_local', 'rejected'):
                raise ValueError('invalid/duplicate lesson')
            if not isinstance(item['text'], str) or not item['text'].strip():
                raise ValueError('empty lesson')
            seen.add(item['id'])
        check = state.get('verification')
        if check is not None:
            if not isinstance(check, dict) or check.get('result') not in ('PASS', 'FAIL'):
                raise ValueError('invalid verification')
            for key in ('component_sha256', 'html', 'html_sha256', 'log', 'log_sha256'):
                if not isinstance(check.get(key), str) or not check[key]:
                    raise ValueError('missing verification field: ' + key)
        return state
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise ValueError(f'INVALID_STATE: {p}: {exc}') from exc


def inspect(project):
    project = Path(project)
    if not (project / '.titan-loop').exists():
        return {'status': 'NOT_INITIALIZED', 'issues': ['制作開始時に titan-game-loop の start を実行してください。']}
    try:
        state = read_state(project)
        actual = digest(project / 'shared/titan-controller.js')
    except (ValueError, OSError) as exc:
        return {'status': 'READ_ERROR', 'issues': [str(exc)]}
    issues = []
    pending = [x['id'] for x in state['lessons'] if x['status'] == 'pending']
    if pending:
        issues.append('未処理の改善: ' + ', '.join(pending))
    if actual != state['component']['sha256']:
        issues.append('共通部品に未反映の変更があります。promote または keep-local を実行してください。')
    unsaved = [x['id'] for x in state['lessons'] if x['status'] == 'promoted' and x.get('persistence') != 'SAVED']
    if unsaved:
        issues.append('共通部品の永続保存を確認していません: ' + ', '.join(unsaved))
    check = state.get('verification') or {}
    if check.get('result') != 'PASS' or check.get('component_sha256') != actual:
        issues.append('現在の部品に対応する検証結果がありません。')
    else:
        try:
            html = (project / check['html']).resolve()
            html.relative_to(project.resolve())
            if digest(html) != check['html_sha256']:
                issues.append('ゲームが検証後に変更されています。再検証してください。')
            log = (project / check['log']).resolve()
            log.relative_to(project.resolve())
            if digest(log) != check['log_sha256']:
                issues.append('検証ログが変更されています。再検証してください。')
        except (ValueError, OSError, KeyError) as exc:
            issues.append('検証証拠を読み込めません: ' + str(exc))
    return {'status': 'NEEDS_WORK' if issues else 'OK', 'issues': issues,
            'component_version': state['component']['version'], 'pending_count': len(pending),
            'device_check': check.get('device_check', 'NOT_TESTED'), 'lessons_total': len(state['lessons'])}


def main():
    try:
        event = json.load(sys.stdin)
        if not isinstance(event, dict):
            raise ValueError('event must be an object')
    except (ValueError, OSError) as exc:
        print(json.dumps({'systemMessage': 'Titan loop hook input error: ' + str(exc)}))
        return 1
    # Installed at <project>/.titan-loop/guard.py, independent of shell cwd.
    project = Path(__file__).resolve().parent.parent
    result = inspect(project)
    result['checked_at'] = datetime.now(timezone.utc).isoformat()
    try:
        temp = project / '.titan-loop' / f'.health-{os.getpid()}.tmp'
        temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        temp.replace(project / '.titan-loop/health.json')
    except OSError as exc:
        result['issues'].append('health記録失敗: ' + str(exc))
        result['status'] = 'WRITE_ERROR'
    message = 'Titan loop ' + json.dumps(result, ensure_ascii=False)
    name = event.get('hook_event_name')
    if name == 'Stop' and result['status'] != 'OK':
        if event.get('stop_hook_active'):
            print(json.dumps({'systemMessage': message + '。未完了としてユーザーへ報告してください。'}, ensure_ascii=False))
        else:
            print(json.dumps({'decision': 'block', 'reason': message + '。titan-game-loop の手順で解決し、未確認事項を明示してください。'}, ensure_ascii=False))
    elif name in ('SessionStart', 'UserPromptSubmit'):
        print(json.dumps({'hookSpecificOutput': {'hookEventName': name, 'additionalContext': message + '\nゲーム作業には titan-game-loop を適用し、共通部品の版・改善反映・証拠を記録する。'}}, ensure_ascii=False))
    else:
        print('{}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
