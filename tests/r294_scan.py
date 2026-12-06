# Round 294 sundial: scan time shifts in one page for body/x/warm/trail/stroke/tooltip
import asyncio, os, re, json
from playwright.async_api import async_playwright
URL = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0]
H = 3600000
async def read(pg):
    return await pg.evaluate("""()=>{const a=document.querySelector('[data-testid=sky-arc]');const p=a.querySelector('.sky-arc-line path');
      const tr=document.querySelector('[data-testid=sky-trail]');const m=document.querySelector('[data-testid=sky-moon]');
      return {body:a.dataset.body,x:+a.dataset.x,warm:+a.dataset.warm,var:a.style.getPropertyValue('--arc-stroke'),stroke:getComputedStyle(p).stroke,
      trans:getComputedStyle(p).transition,trail:tr?tr.getAttribute('d'):null,label:a.getAttribute('aria-label'),
      moonL:m.style.left, moonT:m.style.top}}""")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width":1920,"height":800})
        await pg.add_init_script("window.__sunShift=0; window.__skyTick=150;")
        await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
        rows=[]
        for q in range(0, 24*6):
            s = q*10*60000
            await pg.evaluate(f"window.__sunShift={s}"); await pg.wait_for_timeout(200)
            r = await read(pg); r['h']=q/6; rows.append(r)
        prev=None
        for r in rows:
            flag = '' if prev is None or prev['body']==r['body'] else '  <-- switch'
            print(f"{r['h']:5.2f}h {r['body']} x={r['x']:.3f} warm={r['warm']:.2f} trail={'Y' if r['trail'] else '-'} var={r['var']}{flag}")
            prev=r
        # sanity checks
        bad=[]
        for r in rows:
            if r['body']=='sun' and r['trail']: bad.append(('trail by day',r['h']))
            if r['body']=='moon' and not r['trail']: bad.append(('no trail at night',r['h']))
            if r['trail']:
                nums=[float(v) for v in re.findall(r'-?\d+\.?\d*', r['trail'])]
                if abs(nums[4]-100*r['x'])>0.2: bad.append(('trail end x mismatch',r['h'],nums,r['x']))
        print('BAD', bad)
        print('transition', rows[0]['trans']); print('stroke sample', rows[0]['stroke'], rows[-1]['stroke'])
        print('label night', next((r['label'] for r in rows if r['body']=='moon'),None))
        json.dump(rows, open('/tmp/r294rows.json','w'))
        await b.close()
asyncio.run(main())
