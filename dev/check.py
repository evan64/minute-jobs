#!/usr/bin/env python3
"""Gate for every release: python3 dev/check.py  (run from the repo root)
Builds a test copy, checks saves survive, opens every menu page, plays runs, and only then writes index.html.
Exit code 1 = do not ship. Screenshots go to /tmp/mjcheck/."""
import asyncio,base64,json,os,re,subprocess,sys
D=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(D);T='/tmp/mjcheck';os.makedirs(T,exist_ok=True)
run=lambda *a:subprocess.run([sys.executable,D+'/build.py',*a],check=True)
bad=[]
def static(new):
    old=subprocess.run(['git','-C',ROOT,'show','HEAD:index.html'],capture_output=True,text=True).stdout
    if new.count("'minutejobs-v3'")<1:bad.append('save key minutejobs-v3 is gone')
    if 'window.__T=' in new:bad.append('test hook in shipped build')
    hosts=lambda s:set(re.findall(r'https?://([\w.-]+)',s))
    if hosts(new)-hosts(old)-{'docs.google.com'}:bad.append('new outside addresses: '+', '.join(hosts(new)-hosts(old)))
    for w in ('localStorage.clear','removeItem('):
        if new.count(w)>old.count(w):bad.append('new code that can erase saves: '+w)
async def main():
    from playwright.async_api import async_playwright
    font='data:font/woff2;base64,'+base64.b64encode(open(D+'/font.woff2','rb').read()).decode();errs=[]
    open(T+'/blank.html','w').write('<!doctype html><title>x</title>')
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for who in ('fresh','late'):
            pg=await b.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
            pg.on('pageerror',lambda e,w=who:errs.append(f'{w}: {e}'))
            pg.on('console',lambda m,w=who:errs.append(f'{w} console: {m.text}') if m.type=='error' and not re.search('Failed to load|CORS|fetch',m.text) else None)
            await pg.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body='@font-face{font-family:"Press Start 2P";src:url(%s) format("woff2")}'%font))
            await pg.route('**/docs.google.com/**',lambda r:r.abort())
            await pg.goto(f'file://{T}/blank.html');await pg.evaluate('()=>localStorage.clear()')
            if who=='late':await pg.evaluate("s=>localStorage.setItem('minutejobs-v3',s)",open(D+'/late-save.json').read())
            await pg.goto(f'file://{T}/test.html');await pg.wait_for_timeout(1200)
            TT=lambda c:pg.evaluate('c=>__T(c)',c)
            if who=='late':
                o=json.load(open(D+'/late-save.json'));n=json.loads(await TT('JSON.stringify({c:S.cleared,g:S.gold,r:S.roster.map(h=>[h.id,h.job,h.jobs]),b:S.bag.length,m:S.gems.length,eq:S.roster.map(h=>h.eq)})'))
                if n['c']<o['cleared'] or n['g']<o['gold'] or n['b']<len(o['bag']) or n['m']<len(o['gems']):bad.append('old save lost progress on load')
                for h,(i,j,js),eq in zip(o['roster'],n['r'],n['eq']):
                    if h['id']!=i or h['job']!=j or any(js.get(k,{}).get('lv',0)<v['lv'] for k,v in h['jobs'].items()):bad.append('old save lost hero progress: '+i)
                    if sum(1 for v in eq.values() if v)<sum(1 for v in h['eq'].values() if v):bad.append('old save lost worn gear: '+i)
            for _ in range(4):
                if await pg.locator('#mb').count():await pg.locator('#mb').first.click();await pg.wait_for_timeout(200)
            pages=0
            async def look(name):
                nonlocal pages
                pages+=1;await pg.wait_for_timeout(120)
                wide=await pg.evaluate("()=>[...document.querySelectorAll('#ov button,#ov .it,#ov .wb')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>innerWidth+2||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+3))).slice(0,3).map(e=>e.textContent.trim().slice(0,40))")
                if wide:print('note: text may not fit on',who,name,wide)
                await pg.screenshot(path=f'{T}/{who}_{name}.png')
            for t in await pg.evaluate("()=>[...document.querySelectorAll('.tabs [data-t]')].map(b=>b.dataset.t)"):
                await pg.evaluate("t=>document.querySelector(`.tabs [data-t=\"${t}\"]`).click()",t);await look(t)
                for a in ('lt','ms','ws','pt'):
                    for s in await pg.evaluate("a=>[...document.querySelectorAll('#ov [data-'+a+']')].map(b=>b.dataset[a])",a):
                        await pg.evaluate("([a,s])=>{const e=document.querySelector(`#ov [data-${a}=\"${s}\"]`);e&&e.click()}",[a,s]);await look(t+'_'+s)
            for r in (['0'] if who=='fresh' else ['0','30','"dyn"','"amb"']):
                await TT(f"S.dynAt=0;startRun({r})")
                for _ in range(14):await TT("if(G){G.auto=true;G.paused=false;for(let i=0;i<500&&G&&G.state==='play';i++)update(1/20)}")
                st=json.loads(await TT("JSON.stringify(G?[G.state,G.kills,+(G.p/G.goal).toFixed(2)]:null)"));print(who,'run',r,st)
                if not st or st[1]<1:bad.append(f'{who} run {r} did not play')
                await TT("if(G&&G.state==='play')render()");await pg.screenshot(path=f'{T}/{who}_run{r.strip(chr(34))}.png');await TT('toWorld()')
            await TT('save()');await pg.reload();await pg.wait_for_timeout(800)
            print(who,'pages opened:',pages);await pg.close()
        await b.close()
    bad.extend(errs[:10])
run(T+'/test.html','--test');run(T+'/ship.html');static(open(T+'/ship.html',encoding='utf-8').read());asyncio.run(main())
if bad:
    print('\nFAILED');[print(' -',x) for x in bad];sys.exit(1)
open(ROOT+'/index.html','w',encoding='utf-8').write(open(T+'/ship.html',encoding='utf-8').read());print('\nPASSED: index.html updated')
