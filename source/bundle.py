import base64, gzip, json, subprocess, sys
import numpy as np
import glob, hashlib, os
h = hashlib.sha1()          # the stamp that tells a page from before an update apart from the one the server belongs to
for p in sorted(glob.glob('src/**/*.js', recursive=True) + glob.glob('server/*.js')) + ['page.html']:
    if not p.endswith('net/build.js') and not p.endswith('.test.mjs'): h.update(open(p, 'rb').read())
open('src/net/build.js', 'w').write(f"// written by bundle.py\nexport const BUILD = '{h.hexdigest()[:12]}';\n")
os.makedirs('/tmp/rl', exist_ok=True); W = open('node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs').read(); a = W.index('oC.toByteArray("') if 'oC.toByteArray("' in W else W.index('.toByteArray("AGFzbQ') - 2; q = W.index('"', a); e = W.index('"', q + 1); wasm = base64.b64decode(W[q + 1:e])
open('/tmp/rl/rapier.mjs', 'w').write(W[:a] + 'globalThis.RAPIERWASM' + W[e + 2:])          # the physics engine without its program: that travels packed, in a file of its own
subprocess.run("npx esbuild src/main.js --bundle --minify --format=iife --outfile=out.js --alias:@dimforge/rapier3d-compat=/tmp/rl/rapier.mjs --log-level=warning", shell=True, check=True)
b64 = lambda b: base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()
z = lambda f: b64(open(f, 'rb').read())
def geo(f):          # steps from the point before (every third number), low bytes first, then high bytes
    a = np.frombuffer(open(f, 'rb').read(), '<i2').astype(np.int32); d = a.copy(); d[3:] -= a[:-3]; d &= 0xffff
    return b64((d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes())
OUT = '/mnt/user-data/outputs/wreckworks/'; os.makedirs(OUT, exist_ok=True); car = lambda p: [z(p + 'model.json'), geo(p + 'model.bin'), z(p + 'parts.json'), geo(p + 'parts.bin')]
open(OUT + 'c5.json', 'w').write(json.dumps(car(''))); open(OUT + 'supra.json', 'w').write(json.dumps(car('su_'))); open(OUT + 'physics.json', 'w').write(json.dumps([b64(wasm)])); open(OUT + 'game.js', 'w').write(open('out.js').read()); open(OUT + 'thumbs.webp', 'wb').write(open('thumbs.webp', 'rb').read())
html = open('page.html').read()
f = lambda n: base64.b64encode(open('node_modules/@fontsource/' + n, 'rb').read()).decode()
html = html.replace('/*F1*/', f('saira-extra-condensed/files/saira-extra-condensed-latin-700-normal.woff2')).replace('/*F2*/', f('saira-semi-condensed/files/saira-semi-condensed-latin-500-normal.woff2')).replace('/*F3*/', f('saira-semi-condensed/files/saira-semi-condensed-latin-700-normal.woff2'))
S = {n: os.path.getsize(OUT + n) for n in ('game.js', 'physics.json', 'c5.json', 'supra.json')}; html = html.replace('/*SIZES*/', json.dumps(S)); open(OUT + 'index.html', 'w').write(html); S['index.html'] = len(html.encode()); print({k: v // 1024 for k, v in S.items()}, 'KB')
