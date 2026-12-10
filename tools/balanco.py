# Simula a partida bem rápido (sem desenhar) para conferir a dificuldade: N jogadores, sem presentes.
# Uso: python3 tools/balanco.py [jogadores] [minutos_de_jogo] [curtidas_por_min]
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N=int(sys.argv[1]) if len(sys.argv)>1 else 10; MIN=float(sys.argv[2]) if len(sys.argv)>2 else 5; LK=int(sys.argv[3]) if len(sys.argv)>3 else 0
srv = subprocess.Popen(['python3', '-m', 'http.server', '8778', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
errs=[]
try:
  with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 270, 'height': 480})
    pg.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8778/index.html'); pg.wait_for_function('window.__ddmReady===true', timeout=120000)
    pg.click('#justTest'); time.sleep(.5)
    pg.evaluate("G.auto=false;document.getElementById('demo').checked=false;window.render=function(){};")
    pg.evaluate(f"for(let i=0;i<{N};i++)DDM.testKey('j')")
    t=0
    while t<MIN*60:
      out=pg.evaluate(f"""(()=>{{for(let i=0;i<30*20;i++){{G.time+=1/30;step(1/30);}}
        if({LK})for(let i=0;i<{LK}/3;i++)applyLikes(userOf({{uniqueId:G.list[Math.floor(Math.random()*G.list.length)].id.slice(2)}}),1);
        return JSON.stringify({{t:Math.round(G.time),onda:G.wave,fase:G.phase,muralha:Math.round(G.wallHP),z:G.zs.filter(z=>!z.dead).length,fila:G.spawnQ.length,poder:Math.round(firepower()),pool:Math.round(G.pool),bar:W3.BAR.map(b=>Math.round(b.hp)),lv:G.maxLvl,top:ranking().slice(0,3).map(p=>p.name+':'+p.lvl+':'+Math.round(p.dmg))}})}})()""")
      print(out,flush=True); t+=20
    b.close()
finally: srv.terminate()
print('ERROS:',errs[:10])
