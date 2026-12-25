#!/usr/bin/env python3
"""Rules tests in macOS's jsc (no Node needed).  run_engine.py [rounds of each seat count and mix of expansions]"""
import os, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
def run(test, head=''):
    js = head + '\n'.join(open(os.path.join(R, f), encoding='utf-8').read() for f in ('src/cards.js', 'src/engine.js', 'src/short.js', 'src/proto.js', 'tests/' + test))
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(js)
    p = subprocess.run([JSC, t.name], capture_output=True, text=True); os.unlink(t.name)
    print('== ' + test + '\n' + p.stdout + p.stderr); return p.returncode == 0 and 'all passed' in p.stdout
done = [run('fuzz.js', f'const ROUNDS={int(sys.argv[1]) if sys.argv[1:] else 3};\n'), run('proto_test.js'), run('short_test.js', f'const ROUNDS={int(sys.argv[1]) if sys.argv[1:] else 3};\n')]
sys.exit(0 if all(done) else 1)
