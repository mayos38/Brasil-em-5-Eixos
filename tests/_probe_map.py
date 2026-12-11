"""Sonda alpha 15.2: por que o mapa parece apagado? Mede pixels compostos vs PNG original."""
import atexit, os, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8766'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(srv.terminate)
time.sleep(1.2)
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('http://localhost:8766/dev/integrated-preview.html')
    time.sleep(1.0)
    pg.wait_for_selector('#screen-menu:not([hidden])', timeout=15000)
    pg.click('[data-action=go-campaign]')
    pg.wait_for_selector('#screen-campaign-hub:not([hidden])')
    pg.click('#campaign-continue-btn')
    pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    time.sleep(0.5)

    # estados e fundos computados dos hotspots
    info = pg.evaluate("""() => [...document.querySelectorAll('.bq5-cmap__region')].map(el => {
        const cs = getComputedStyle(el);
        return {reg: el.dataset.regiao, state: el.getAttribute('data-state'), bg: cs.backgroundColor, opacity: cs.opacity};
    })""")
    for i in info: print(i)

    # o que está por cima no centro do Norte?
    top = pg.evaluate("""() => {
        const wrap = document.querySelector('#campaign-map-wrap');
        const r = wrap.getBoundingClientRect();
        const pts = [[0.5,0.3],[0.75,0.5],[0.55,0.85]]; // norte/nordeste/sul aprox
        return pts.map(([fx,fy]) => {
            const el = document.elementFromPoint(r.left + r.width*fx, r.top + r.height*fy);
            let chain=[], n=el;
            while (n && n!==document.body) { chain.push((n.tagName||'')+'.'+(n.className&&n.baseVal===undefined?String(n.className).split(' ')[0]:'')); n=n.parentElement; }
            return chain.join(' < ');
        });
    }""")
    for t in top: print('stack:', t)

    # screenshot do wrap e comparação de cor com o PNG original
    pg.locator('#campaign-map-wrap').screenshot(path='_probe_map.png')
    print('screenshot salvo em _probe_map.png')
    b.close()
