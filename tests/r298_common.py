# Round 298 helpers: shift the sky clock to a local (UTC) time of day and open the site
import os, time, datetime as dt
URL = None
for line in open("/app/frontend/.env"):
    if line.startswith("REACT_APP_BACKEND_URL="):
        URL = line.split("=", 1)[1].strip().rstrip("/") + "/"

def shift_to(hh, mm, ss=0, extra_ms=0):
    now = dt.datetime.now(dt.timezone.utc)
    tgt = now.replace(hour=hh, minute=mm, second=ss, microsecond=0)
    return int((tgt - now).total_seconds() * 1000) + extra_ms

async def open_at(browser, hh, mm, ss=0, w=1440, h=900, query="", tick=500, extra="", shift=None):
    pg = await browser.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    s = shift if shift is not None else shift_to(hh, mm, ss)
    await pg.add_init_script(f"window.__sunShift={s};window.__sunTick={tick};{extra}")
    await pg.goto(URL + query)
    await pg.wait_for_selector("[data-testid=about-text]", timeout=20000)
    await pg.click("[data-testid=about-text]", force=True)
    await pg.wait_for_timeout(2500)
    pg._errs = errs
    return pg

async def state(pg):
    return await pg.evaluate("""() => ({
      sides: window.__sides, secret: window.__secretHour,
      active: [...document.querySelectorAll('[aria-current=true]')].map(e=>e.dataset.testid),
      flash: document.querySelector('[data-testid=effect-flash]')?.dataset.effect,
      morningList: !!document.querySelector('[data-testid=morning-list]'),
      morningFaded: document.querySelector('[data-testid=morning-list]')?.dataset.faded,
      modeList: !!document.querySelector('[data-testid=mode-list]'),
      modeFaded: document.querySelector('[data-testid=mode-list]')?.dataset.faded,
      sleeplessFaded: document.querySelector('[data-testid=sleepless-switch-button]')?.dataset.faded,
      wakenedBtn: !!document.querySelector('[data-testid=morning-switch-button]'),
      sunriseBtn: !!document.querySelector('[data-testid=sunrise-button]'),
      notes: [...document.querySelectorAll('.ml-faded-note')].map(e=>e.dataset.testid+':'+e.textContent),
      sun: window.__sun && {rise: new Date(window.__sun.rise).toISOString(), set: new Date(window.__sun.set).toISOString(), day: window.__sun.day},
    })""")
