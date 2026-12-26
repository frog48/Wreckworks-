import re
"""One of two players for the test of the real online game.  WHO=A|B  RUN=any-shared-word  URL=https://...  python live.py
Run A and B at the same time on two different machines. They find each other through the game itself."""
import os, sys, time, json
from playwright.sync_api import sync_playwright
WHO, RUN, URL = os.environ['WHO'], os.environ.get('RUN', '1')[-5:], os.environ['URL'].rstrip('/') + '/'
ME, YOU = f'{RUN}_{WHO}', f'{RUN}_' + ('B' if WHO == 'A' else 'A')
LOW = "localStorage.setItem('wreckworks.settings.2',JSON.stringify({gfx:2,season:'Fall',weather:'Clear',hour:14,clock:2,res:60,shadows:0,reflect:0,water:0,ao:false,blur:0,detail:0,view:0,clouds:0,bloom:false,fog:0,surf:false,smoke:false,haze:false,rooms:false,grass:0,npc:0,lod:0,particles:0,debris:0,density:0,parked:0,people:0,auto:false}));"
FAST = "(()=>{const R=game.renderer,r0=R.render.bind(R);game.vis=0;R.render=(...a)=>game.vis?r0(...a):undefined})()"
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
OTHER = "(n=>[...game.online.others.map.values()].find(e=>e.name.startsWith(n)))"
bad = 0; t0 = time.time()
def ok(name, good, more=''):
    global bad; bad += not good; print(f"{time.time()-t0:6.1f}s  {'ok  ' if good else 'FAIL'} {name} {more}", flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=ARGS); c = b.new_context(viewport={'width': 960, 'height': 540}); p = c.new_page(); p.set_default_timeout(120000); p.add_init_script(LOW); crash = []; p.on('pageerror', lambda e: crash.append(str(e)[:200]))
    os.makedirs('shots', exist_ok=True)
    def shot(n): p.evaluate("new Promise(r=>{game.vis=1;let n=0;const t=()=>++n>2?r():requestAnimationFrame(t);t()})"); p.screenshot(path=f'shots/{WHO}-{n}.png'); p.evaluate('game.vis=0')
    def see(js, s=90):
        try: p.wait_for_function(js, timeout=s * 1000); return True
        except Exception: return False
    def lst():
        if p.evaluate("document.getElementById('mp').hidden"): p.click('#mMulti')
        p.click('[data-v=list]'); p.wait_for_selector('.srv button')
    def name(n):
        r = p.evaluate("async n=>{const r=await game.account.claim(n);game.account.close();return r}", re.sub(r'[^A-Za-z0-9_-]', '_', n)[:16])
        if not r.get('ok'): print('name', n, r.get('text'))
    def join(i): lst(); p.wait_for_selector(f'[data-id="{i}"]'); p.click(f'[data-id="{i}"]'); return see('game.online.on', 30)
    def leave(): p.evaluate('game.online.leave()'); p.wait_for_function('!game.online.on'); p.wait_for_selector('#mMulti', state='visible')
    r = p.goto(URL, wait_until='load'); p.wait_for_function('window.game&&!document.getElementById("load")'); p.evaluate(FAST); name(ME); ok('the game opens from its public link', r.ok, p.url)
    ok('the page is secure', p.evaluate('location.protocol') == 'https:' or '127.0.0.1' in URL)
    lst(); t = p.inner_text('.mpMain'); ok('the three public servers are listed', all(f'Public Server {k}' in t for k in (1, 2, 3)) and '/20 players' in t); name(ME); p.screenshot(path=f'shots/{WHO}-servers.png')
    ok('joined Public Server 1', join('public-1')); ok('the other player is here', see(f"!!{OTHER}('{YOU}')", 240), YOU)
    # drive, and watch the other one drive
    if WHO == 'B': p.wait_for_timeout(1500)
    p.evaluate(f"window.seen0=null;window.far=0;setInterval(()=>{{const e={OTHER}('{YOU}');if(e&&e.st){{seen0??=[e.st.x,e.st.z];far=Math.max(far,Math.hypot(e.st.x-seen0[0],e.st.z-seen0[1]))}}}},100)"); p.wait_for_timeout(4000); p.keyboard.down('w'); p.wait_for_timeout(9000); p.keyboard.up('w')
    ok('the other car was seen driving', see('far>15', 60), f"{p.evaluate('far'):.0f} m, delay to the server {p.evaluate('game.online.link.lag'):.0f} ms"); p.wait_for_timeout(5000)
    # a race together
    if WHO == 'A': p.evaluate("game.online.open('race')"); p.click('[data-k=speedway]'); p.click('[data-g=cap][data-k="4"]'); p.click('#mpGo')
    else: p.wait_for_function("[...game.online.races.values()].some(r=>r.state==='lobby')"); p.evaluate('game.online.joinFirst()')
    ok('the race started with both of us in it', see(f"game.online.racing.on&&[...game.online.races.values()].some(r=>r.who.length===2)", 90)); ok('the race is under way', see('game.online.racing.goAt?game.online.link.now()>game.online.racing.goAt:game.online.racing.on', 60)); p.wait_for_timeout(6000); p.keyboard.down('w'); p.wait_for_timeout(5000); shot('race'); p.keyboard.up('w'); leave()
    # a private server. The code travels in a player name, the only thing two strangers can pass each other here
    if WHO == 'A':
        lst(); name(ME); p.click('[data-v=create]'); p.click('[data-k=private]'); p.click('#mpMake'); p.wait_for_function('game.online.on'); code = p.evaluate('game.online.room.code'); mine = p.evaluate('game.online.room.id'); ok('made a private server', len(code) == 6); leave(); lst(); name(f'{RUN}A{code}'); join('public-2'); p.wait_for_timeout(1000); see(f"[...game.online.people.values()].some(q=>q.name==='{RUN}_got_it')", 200); leave(); lst(); name(ME); ok('back in my own private server', join(mine))
    else:
        lst(); name(ME); join('public-2'); F = f"[...game.online.people.values()].map(q=>q.name).find(n=>n.startsWith('{RUN}A'))"; see('!!' + F, 200); code = (p.evaluate(F) or '')[len(RUN) + 1:]; leave(); lst(); name(f'{RUN}_got_it'); join('public-2'); p.wait_for_timeout(3000); leave(); lst(); ok('the private server is not in the public list', code not in p.inner_text('.mpMain') and "A's server" not in p.inner_text('.mpMain')); name(ME); p.click('[data-v=code]'); p.fill('#mpC', 'ZZZZ22'); p.click('[data-f=cgo]'); p.wait_for_timeout(2500); ok('a wrong code is refused', not p.evaluate('game.online.on'), p.inner_text('#mpMsg')); p.fill('#mpC', code); p.click('[data-f=cgo]'); ok('joined with the code', see("game.online.on&&game.online.room.kind==='private'", 30))
    ok('together in the private server', see(f"!!{OTHER}('{YOU}')", 200)); p.wait_for_timeout(4000)
    # the line drops and comes back
    if WHO == 'B': n = p.evaluate('game.online.me_'); c.set_offline(True); p.evaluate('game.online.link.ws.close()'); ok('the lost line is noticed', see("!document.getElementById('netLost').hidden", 20)); p.wait_for_timeout(4000); c.set_offline(False); ok('reconnected to the same place', see("game.online.on&&game.online.link.state_==='open'", 40) and p.evaluate('game.online.me_') == n)
    else: ok('saw the other player lose the line', see("[...game.online.people.values()].some(q=>q.away)", 60)); ok('and come back', see(f"[...game.online.people.values()].some(q=>q.name.startsWith('{YOU}')&&!q.away)", 60))
    p.wait_for_timeout(3000)
    # owner makes it public and full
    if WHO == 'A':
        p.evaluate("game.online.link.send({t:'edit',name:'Test '+%s,kind:'public',cap:2})" % json.dumps(RUN)); p.wait_for_timeout(2500); L = p.evaluate("fetch('/api/servers').then(r=>r.json())"); me = [s for s in L if s['id'] == mine]; ok("a player's public server is in everybody's list", bool(me) and me[0]['kind'] == 'public', str(me[:1])[:120])
        no = p.evaluate("id=>new Promise(r=>{const w=new WebSocket(location.origin.replace('http','ws')+'/play');w.onopen=()=>w.send(JSON.stringify({t:'hello',v:1,name:'Third',token:'third-'+Math.random().toString(36).slice(2).padEnd(20,'x')}));w.onmessage=e=>{if(typeof e.data!=='string')return;const m=JSON.parse(e.data);if(m.t==='hello')w.send(JSON.stringify({t:'join',id}));if(m.t==='no'||m.t==='joined'){r(m.why||m.t);w.close()}};setTimeout(()=>r('nothing'),9000)})", mine); ok('a third player is refused when it is full', no == 'full', no); p.wait_for_timeout(1500); p.evaluate("game.online.link.send({t:'close'})"); p.wait_for_timeout(2000)
    else: ok('told when the owner closes the server', see('!game.online.on', 60))
    ok('no errors in the game', not crash, str(crash[:3])); b.close()
print('FAILED' if bad else 'ALL PASSED', WHO, bad); sys.exit(bool(bad))
