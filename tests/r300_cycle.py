# Round 300: cycle starts on Eigengrau once, day and night
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

WHICH = sys.argv[1]
def out(name, ok, info=""): print(("PASS " if ok else "FAIL ") + name, "" if ok else info)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        hh = 12 if WHICH == "day" else 23
        pg = await open_at(b, hh, 10, extra="window.__journeyMs=1500;window.__journeyFadeSecs=1;")
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        await pg.click("[data-testid=rotate-button]")
        seq = []
        for _ in range(int(26 * 5)):
            f = await pg.evaluate("document.querySelector('[data-testid=effect-flash]')?.dataset.effect")
            if not seq or seq[-1] != f: seq.append(f)
            await pg.wait_for_timeout(200)
        print(WHICH, seq)
        je = await pg.get_attribute("[data-testid=journey-end]", "data-on")
        m = ["morning", "stillwater", "hypnopompia", "inertia", "chorus", "madeit"]
        out("starts on eigengrau", seq and seq[0] == "eigengrau", seq)
        out("eigengrau once", seq.count("eigengrau") == 1, seq)
        if WHICH == "day":
            out("day: eig then wakened only", seq[1:] == m, seq)
        else:
            out("night: no wakened", not any(x in m for x in seq) and len(set(seq)) == 11, seq)
        out("ended with fade", je == "true", je)
        out("no page errors", not pg._errs, pg._errs)
        await b.close()

asyncio.run(main())
