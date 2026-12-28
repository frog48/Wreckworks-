import base64, gzip, subprocess, sys
import numpy as np
import glob, hashlib, os
h = hashlib.sha1()          # the stamp that tells a page from before an update apart from the one the server belongs to
for p in sorted(glob.glob('src/**/*.js', recursive=True) + glob.glob('server/*.js')) + ['page.html']:
    if not p.endswith('net/build.js') and not p.endswith('.test.mjs'): h.update(open(p, 'rb').read())
open('src/net/build.js', 'w').write(f"// written by bundle.py\nexport const BUILD = '{h.hexdigest()[:12]}';\n")
subprocess.run("npx esbuild src/main.js --bundle --minify --format=iife --outfile=out.js --log-level=warning", shell=True, check=True)
b64 = lambda b: base64.b64encode(gzip.compress(b, 9)).decode()
z = lambda f: b64(open(f, 'rb').read())
def geo(f):          # steps from the point before (every third number), low bytes first, then high bytes
    a = np.frombuffer(open(f, 'rb').read(), '<i2').astype(np.int32); d = a.copy(); d[3:] -= a[:-3]; d &= 0xffff
    return b64((d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes())
js = open('out.js').read().replace('</script', '<\\/script')
html = open('page.html').read()
f = lambda n: base64.b64encode(open('node_modules/@fontsource/' + n, 'rb').read()).decode()
html = html.replace('/*F1*/', f('saira-extra-condensed/files/saira-extra-condensed-latin-700-normal.woff2')).replace('/*F2*/', f('saira-semi-condensed/files/saira-semi-condensed-latin-500-normal.woff2')).replace('/*F3*/', f('saira-semi-condensed/files/saira-semi-condensed-latin-700-normal.woff2'))
car = lambda p: '["%s","%s","%s","%s"]' % (z(p + 'model.json'), geo(p + 'model.bin'), z(p + 'parts.json'), geo(p + 'parts.bin'))
c5, su = car(''), car('su_'); print('C5', len(c5) // 1024, 'KB, Supra', len(su) // 1024, 'KB, code', len(js) // 1024, 'KB')
html = html.replace('/*THUMBS*/', 'data:image/webp;base64,' + base64.b64encode(open('thumbs.webp', 'rb').read()).decode())
html = html.replace('/*DATA*/', f'window.CARDATA={{c5:{c5},supra:{su}}};').replace('/*CODE*/', js)
open('/mnt/user-data/outputs/wreckworks-arena.html', 'w').write(html)
print(len(html) // 1024, 'KB')
