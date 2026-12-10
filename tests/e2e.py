"""Prova de punta a punta (Playwright): entrada, instruccions, col·locar tots els elements amb justificació,
redimensionar, desfer, avaluar i descarregar el PDF. Ús: python3 tests/e2e.py http://localhost:8765/ /tmp/e2e [WxH ...]"""
import sys, os, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/e2e'
SIZES = sys.argv[3:] or ['1920x1080', '1366x768', '390x844']
os.makedirs(OUT, exist_ok=True)
JUST = {
  'flood': 'Ho mostra la capa INUNCAT del visor: segueix el torrent dels Alous fins a la riera.',
  'B': 'El parc de bombers és a tocar de la zona inundable i pot quedar aïllat.',
  'E': 'Escola al costat del torrent inundable, alumnes vulnerables.',
  '+': 'CAP a prop de la zona inundable, servei necessari per a la resposta.',
  'hazard': 'Pont on el torrent creua la via: senyalitzar per evitar un segon desastre.',
  'cut': 'Tallar el pas inundable per evitar que entrin vehicles a l\'escenari.',
  'red': 'Edifici esfondrat amb víctimes atrapades: només rescat dels bombers.',
  'yellow': 'Els sanitaris reben els rescatats i fan el triatge; envolta la vermella.',
  'green': 'Perímetre exterior amb control d\'accés, suport logístic i el PMA.',
  'pma': 'Zona verda, ben comunicat per carretera i fora de la zona inundable per coordinar els grups.',
  'psa': 'Zona segura a prop de l\'escenari, fora de la zona inundable, amb accés per a ambulàncies i helicòpter.',
  'heli': 'Esplanada oberta a prop del PSA, sense obstacles per a l\'helicòpter.',
  'route': 'Arriba a l\'hospital per carretera i creua el torrent aigües amunt per evitar la zona inundada.',
}
PLACE = [('B', 2749, 3729), ('E', 3070, 2690), ('+', 2885, 2457), ('hazard', 3108, 3006), ('hazard', 2877, 3668), ('hazard', 2333, 3421),
         ('cut', 2900, 3700), ('cut', 2360, 3450), ('red', 2750, 3250), ('yellow', 2760, 3240), ('green', 2740, 3260),
         ('pma', 3330, 2470), ('psa', 2630, 2650), ('heli', 2700, 2560)]
FLOOD = [[3345, 2665], [3100, 2950], [3000, 3400], [2700, 3800], [2450, 4200], [2330, 4460], [2420, 4250], [2620, 3980], [2820, 3780], [3060, 3330], [3160, 2930], [3380, 2700]]
ROUTE = [[2650, 2620], [3000, 2420], [3330, 2440], [3700, 2650], [3900, 2900], [3800, 3250], [3560, 3540]]

def run(size):
    w, h = map(int, size.split('x')); mobile = w < 700
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=mobile, accept_downloads=True, device_scale_factor=1)
        pg = ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(600)
        pg.screenshot(path=f'{OUT}/{size}-1-login.png')
        pg.fill('input[name=name]', 'Prova Alumna Test'); pg.fill('input[name=email]', 'alum.prova@isvh.cat'); pg.fill('input[name=pass]', 'tes2026')
        pg.click('#lg button'); pg.wait_for_timeout(700)
        pg.screenshot(path=f'{OUT}/{size}-2-intro.png')
        pg.click('.modal [data-close]'); pg.wait_for_timeout(300)

        def scr(x, y):
            return pg.evaluate("""([x,y]) => { const s = document.querySelector('#stage svg.map'); const pt = s.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }""", [x, y])
        def fit():
            pg.click('[data-z="fit"]'); pg.wait_for_timeout(150)
        def justify(t):
            pg.wait_for_selector('#jf textarea'); pg.fill('#jf textarea', JUST[t])
            for lab in pg.query_selector_all('#jf .chips label')[:2]: lab.click()
            pg.click('#js'); pg.wait_for_timeout(200)
        def tap_map(x, y):
            sx, sy = scr(x, y)
            if mobile: pg.touchscreen.tap(sx, sy)
            else: pg.mouse.click(sx, sy)
            pg.wait_for_timeout(120)
        def scroll_map():
            if mobile: pg.evaluate("document.querySelector('#stage').scrollIntoView()"); pg.wait_for_timeout(150)
        ZR = {'red': 240, 'yellow': 560, 'green': 1000}
        def set_rad(r):
            pg.wait_for_selector('#rad', timeout=3000)
            pg.evaluate(f"(()=>{{const r=document.querySelector('#rad'); r.value={r}; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change'));}})()")
            pg.wait_for_timeout(150)
        def palette(t):
            btn = pg.locator(f'.pal-i[data-t="{t}"]'); btn.scroll_into_view_if_needed(); return btn
        fit()
        for i, (t, x, y) in enumerate(PLACE):
            btn = palette(t)
            if not mobile and i % 2 == 0:  # arrossegar
                bb = btn.bounding_box(); scroll_map(); sx, sy = scr(x, y)
                pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pg.mouse.down(); pg.mouse.move(sx - 30, sy - 30, steps=6); pg.mouse.move(sx, sy, steps=4); pg.mouse.up()
            else:  # tocar i tocar
                btn.tap() if mobile else btn.click(); scroll_map(); tap_map(x, y)
            if t in ZR:  # la zona no es justifica fins que l'alumne l'ha ubicada i redimensionada
                pg.wait_for_timeout(200)
                assert not pg.query_selector('#jf'), f'{t}: la justificació no ha d\'aparèixer en col·locar la zona'
                pg.wait_for_selector('#zbar #zdone', timeout=3000)
                set_rad(ZR[t])
                assert not pg.query_selector('#jf'), f'{t}: la justificació no ha d\'aparèixer en redimensionar'
                pg.click('#zbar #zdone')
            justify(t)
        # Zona inundable i ruta (polilínies)
        for t, pts in (('flood', FLOOD), ('route', ROUTE)):
            btn = palette(t); btn.tap() if mobile else btn.click(); scroll_map()
            for x, y in pts: tap_map(x, y)
            try: pg.click('.drawbar [data-d="done"]', timeout=4000)
            except Exception: pg.screenshot(path=f'{OUT}/{size}-fail2.png'); raise
            justify(t)
        # Ajusta els radis amb el control lliscant (selecciona cada zona)
        pg.click('[data-z="f7"]'); pg.wait_for_timeout(200)
        for t, r in (('yellow', 560), ('green', 1000), ('red', 240)):
            zid = pg.evaluate(f"window.__app.state.els.find(e => e.type === '{t}').id")
            # tocar a la vora del cercle (fora de les fitxes)
            st = pg.evaluate(f"window.__app.state.els.find(e => e.type === '{t}')")
            pg.click('[data-z="fit"]' if t == 'green' else '[data-z="f7"]'); pg.wait_for_timeout(200)
            tap_map(st['x'] - {'yellow': 400, 'green': 780, 'red': 200}[t], st['y'])
            assert pg.evaluate('window.__app.map.sel') == zid, f'{t}: no s\'ha seleccionat la zona'
            try: set_rad(r + 20)
            except Exception: pg.screenshot(path=f'{OUT}/{size}-fail.png'); print('SEL', pg.evaluate('document.querySelector("#insp").innerText')[:200]); raise
            set_rad(r)  # canvi d'una zona justificada: queda pendent fins a Fet · Justifica
            assert not pg.query_selector('#jf')
            pg.click('#zbar #zdone'); pg.click('#jf #jk'); pg.wait_for_timeout(150)
            assert not pg.evaluate(f"window.__app.state.els.find(e => e.type === '{t}').pend")
        # Desfer: amplia massa la vermella i desfà
        pg.evaluate("(()=>{const r=document.querySelector('#rad'); r.value=900; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change'));})()")
        assert pg.evaluate("window.__app.state.els.find(e => e.type === 'red').pend") == 'edit'
        pg.click('#b-undo'); pg.wait_for_timeout(150)
        assert pg.query_selector('#zbar').is_hidden()
        n = pg.evaluate("window.__app.state.els.find(e => e.type === 'red').r")
        pg.screenshot(path=f'{OUT}/{size}-3-map.png')
        state = pg.evaluate('window.__app.state')
        ev = pg.evaluate('window.__app.evaluate()')
        # Avalua
        pg.click('#b-eval2'); pg.click('#ev'); pg.wait_for_timeout(600)
        pg.screenshot(path=f'{OUT}/{size}-4-result.png', full_page=True)
        pg.check('#showref'); pg.wait_for_timeout(200)
        with pg.expect_download(timeout=60000) as dl:
            pg.click('#pdf')
        d = dl.value; d.save_as(f'{OUT}/{size}-informe.pdf')
        pg.wait_for_timeout(300)
        b.close()
    print(json.dumps({'size': size, 'els': len(state['els']), 'red_after_undo': n, 'log': len(state['log']), 'grade': ev['grade'], 'blocks': [(x['k'], x['pts']) for x in ev['blocks']], 'warns': ev['warns'][:6], 'errors': errs}, ensure_ascii=False))
    return not errs

ok = all([run(s) for s in SIZES])
sys.exit(0 if ok else 1)
