// Defesa da Muralha: service worker. Todos os jogos ficam no mesmo endereço (edpbro1984.github.io),
// então este arquivo só mexe nos caches que começam com 'ddm-' e nunca apaga os dos outros jogos.
// SUBA O NÚMERO DA VERSÃO (ddm-v2, v3…) a cada atualização (e o ?v=N dos <script> no index.html).
const PRE='ddm-',C=PRE+'v6',CORE=['./','./index.html','./js/three.module.min.js?v=6','./js/audio.js?v=6','./js/scene.js?v=6','./js/game.js?v=6','./js/hud.js?v=6','./js/live.js?v=6','./manifest.json?v=6','./icon-192.png?v=6','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PRE)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.protocol.startsWith('ws'))return;
  if(u.origin!==location.origin)return;                                               // fotos do TikTok, fontes etc.: não mexe
  if(!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;        // arquivos de outro jogo: não mexe
  // rede primeiro, sempre a versão nova; cache só quando a internet cair
  e.respondWith(fetch(r,{cache:'no-store'}).then(x=>{if(x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));}return x;})
    .catch(()=>caches.open(C).then(c=>c.match(r)).then(x=>x||caches.open(C).then(c=>c.match(r,{ignoreSearch:true}))).then(x=>x||(r.mode==='navigate'?caches.open(C).then(c=>c.match('./index.html')):Response.error()))));});
