#!/usr/bin/env python3
"""Rules scenes in macOS's jsc (no Node needed): every rule in DESIGN.md, then every card in cards.js.  run_rules.py"""
import os, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
js = '\n'.join(open(os.path.join(R, f), encoding='utf-8').read() for f in ('src/cards.js', 'src/engine.js', 'tests/rules_test.js'))
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(js)
p = subprocess.run([JSC, t.name], capture_output=True, text=True); os.unlink(t.name); print(p.stdout + p.stderr); sys.exit(0 if p.returncode == 0 and 'all passed' in p.stdout else 1)
