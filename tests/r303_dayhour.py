# Round 303 probe: picking mayday in the day list during the secret hour, with and without S, from eigengrau vs good morning
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

def now_ms(): return int(time.time() * 1000)

async def run(b, sun, pre_morning, use_s):
    base = sun["rise"] + 4 * 3600000
    tgt = (base // 3600000 + 1) * 3600000 + 2000
    pg = await open_at(b, 0, 0, shift=tgt - now_ms())
    if pre_morning:
        await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1200)
    if use_s:
        await pg.keyboard.press("s"); await pg.wait_for_timeout(1100)
    sec = await pg.evaluate("window.__secretHour")
    n = await pg.locator("[data-testid=mode-list-item-mayday]").count()
    if n:
        await pg.click("[data-testid=mode-list-item-mayday]", force=True)
        seq = []
        for _ in range(6):
            await pg.wait_for_timeout(250); seq.append((await state(pg))["flash"])
    else:
        seq = None
    print(f"pre_morning={pre_morning} S={use_s} secret={sec} mayday_count={n} flash_seq={seq}", pg._errs)
    await pg.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10); sun = await pg.evaluate("window.__sun"); await pg.close()
        await run(b, sun, False, False)
        await run(b, sun, True, False)
        await run(b, sun, False, True)
        await b.close()

asyncio.run(main())
