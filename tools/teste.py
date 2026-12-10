# Teste automático sem celular: abre o jogo no Chromium headless (WebGL por swiftshader), entra no modo teste,
# simula público, dispara todos os presentes/combos/chefe/dano/queda da muralha e tira prints.
# Uso:  python3 tools/teste.py [pasta_dos_prints]
#  (instalar uma vez: pip install --user playwright && python3 -m playwright install chromium && python3 -m playwright install-deps chromium)
import sys, time, subprocess, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ddm_shots'
os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(['python3', '-m', 'http.server', '8777', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(.8)
errs = []
def st(pg):
    return pg.evaluate("JSON.stringify({fps:Math.round(QUAL.fps),q:Q.n,onda:G.wave,fase:G.phase,muralha:Math.round(G.wallHP),zumbis:G.zs.filter(z=>!z.dead).length,fila:G.spawnQ.length,humanos:G.list.length,bots:G.bots.length,reforcos:G.reinf.length,poder:Math.round(firepower()),barreiras:W3.BAR.map(b=>Math.round(b.hp)),p2:G.p2On,topo:G.topOn,maxNivel:G.maxLvl,calls:R3.info.render.calls,tris:R3.info.render.triangles})")
def shot(pg, name, hide_tb=True):
    if hide_tb: pg.evaluate("document.body.classList.add('tb-min')")
    pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=120000)
    print('print:', name, st(pg), flush=True)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server'])
        pg = b.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=1)
        pg.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
        pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        pg.goto('http://localhost:8777/index.html')
        pg.wait_for_function('window.__ddmReady===true', timeout=120000)
        time.sleep(1)
        shot(pg, '00_entrada', False)
        pg.click('#justTest')
        time.sleep(1.5)
        pg.evaluate("for(let i=0;i<12;i++)DDM.testKey('j');window.__fast=4;")
        time.sleep(14)
        pg.evaluate("window.__fast=1;window.__camHold=0;CAM.ev=null;CAM.front=0")
        time.sleep(1.2)
        shot(pg, '01_centro_onda')
        pg.evaluate("DDM.testKey('l');DDM.testKey('l');DDM.testKey('1');DDM.testKey('2');CAM.ev=null")
        time.sleep(2.5)
        shot(pg, '02_curtidas_reforcos')
        pg.evaluate("DDM.testKey('3')"); time.sleep(2.2)
        pg.evaluate("CAM.ev=null"); time.sleep(.6)
        shot(pg, '03_confete_obuseiros')
        pg.evaluate("DDM.testKey('4')"); time.sleep(2.2)
        shot(pg, '04_pistola_bateria')
        pg.evaluate("DDM.testKey('c10')"); time.sleep(2)
        shot(pg, '05_combo10')
        pg.evaluate("DDM.testKey('5')"); time.sleep(2.5)
        shot(pg, '06_leao_supremo')
        pg.evaluate("for(let i=0;i<14;i++)DDM.testKey('u');window.__fast=3"); time.sleep(5)
        pg.evaluate("window.__fast=1;window.__camHold=96*0.25;CAM.ev=null"); time.sleep(1.2)
        shot(pg, '07_lado_esquerdo')
        pg.evaluate("window.__camHold=96*0.75;CAM.ev=null"); time.sleep(1.2)
        shot(pg, '08_lado_direito')
        pg.evaluate("window.__camHold=0;CAM.ev=null;CAM.front=4.2"); time.sleep(1.5)
        shot(pg, '09_frente')
        pg.evaluate("CAM.front=0;DDM.testKey('b');DDM.testKey('w');DDM.testKey('w');window.__fast=3"); time.sleep(5)
        pg.evaluate("window.__fast=1;CAM.ev=null"); time.sleep(1)
        shot(pg, '10_chefe_rachaduras')
        pg.evaluate("DDM.testKey('f')"); time.sleep(8)
        shot(pg, '11_muralha_caiu')
        pg.evaluate("window.__camHold=null")
        print('estado final:', st(pg))
        b.close()
finally:
    srv.terminate()
errs=[e for e in errs if 'net::ERR_FAILED' not in e]   # fontes/SDK externos bloqueados de propósito no teste
print('ERROS:' if errs else 'sem erros de JS', *errs[:30], sep='\n')
