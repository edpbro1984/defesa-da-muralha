/* =====================================================================
   DEFESA DA MURALHA — jogo cooperativo de live do TikTok (Three.js)
   A live inteira defende a muralha contra hordas de zumbis que sobem o cânion.
   Partes: CONFIG · ESTADO · QUALIDADE · MUNDO (armas fixas, instâncias) · PARTÍCULAS ·
           JOGADORES · ZUMBIS · ONDAS · COMBATE · PRESENTES · CÂMERA · LAÇO
   HUD/interface/teste ficam em hud.js; conexão com a live em live.js; cenário em scene.js.
   ===================================================================== */
'use strict';
/* ============================ CONFIG ============================ */
const GAME_NAME='DEFESA DA MURALHA';
const PFX='ddm';                                   // prefixo do localStorage e do cache
const SET=Object.assign({som:true,musica:true,efeitos:true,vol:.8,q:'auto',cam:true,frente:true,bots:true,demo:false},
  (()=>{try{return JSON.parse(localStorage.getItem(PFX+'-set')||'{}');}catch(_){return{};}})());
function saveSet(){try{localStorage.setItem(PFX+'-set',JSON.stringify(SET));}catch(_){}}
const HORDA=.95;                                   // força da horda = 95% do poder de fogo dos defensores (regra do Edson)
const ondaT=w=>36+2.2*w;                           // segundos de fogo que a horda "aguenta" (vida total = HORDA × poder × ondaT): cresce devagar a cada onda
const BOTS_ALVO=8;                                 // bots sem nome quando a live está vazia
// arma pessoal troca a cada 2 níveis (ganho real de poder)
const WEAPONS=[
  {k:'fuzil',n:'Fuzil',e:'🔫',dps:12,int:.5,range:215,splash:0},
  {k:'escopeta',n:'Escopeta automática',e:'💥',dps:22,int:.75,range:175,splash:2.6},
  {k:'mtl',n:'Metralhadora leve',e:'⚙️',dps:36,int:.14,range:235,splash:0},
  {k:'granada',n:'Lança-granadas',e:'💣',dps:56,int:1.1,range:245,splash:5},
  {k:'chamas',n:'Lança-chamas',e:'🔥',dps:80,int:.13,range:105,splash:4.2},
  {k:'bazuca',n:'Bazuca',e:'🚀',dps:120,int:2,range:290,splash:6.5}];
const weaponOf=l=>WEAPONS[Math.min(5,Math.floor((l-1)/2))];
const PATENTES=['Recruta','Soldado','Cabo','3º Sargento','2º Sargento','1º Sargento','Subtenente','Aspirante','2º Tenente','1º Tenente','Capitão','Major','Comandante','Tenente-Coronel','Coronel','General de Brigada','General de Divisão','General de Exército','Marechal'];
const patente=l=>PATENTES[Math.min(PATENTES.length-1,l-1)];
const xpFor=l=>Math.round(30*Math.pow(l-1,1.75));        // XP acumulado para chegar ao nível l
const NIVEL_P2=7,NIVEL_CMD=13;
const XP_LIKE=3,XP_KILLEQ=40,NIVEL_MAX=30;
const xpGift=c=>10*Math.min(c,100)+40*Math.sqrt(Math.max(0,c-100));   // presentes grandes dão XP, mas sem pular 200 níveis
// presentes por faixa de moedas (valor de UMA unidade). Dano fixo por faixa (determinístico); efeitos são só enfeite.
const TIERS=[
  {k:0,min:1,max:9,e:'🌹',gift:'Rosa',act:'Rajada .50',c:'#ff5c8a',dmg:260,t:'RAJADA .50!'},
  {k:1,min:10,max:99,e:'🧴',gift:'Perfume',act:'Morteiros',c:'#ffb02e',dmg:1500,t:'BARRAGEM DE MORTEIROS!'},
  {k:2,min:100,max:499,e:'🎉',gift:'Confete',act:'Obuseiros + mísseis',c:'#ff7a3a',dmg:9000,t:'OBUSEIROS E MÍSSEIS!'},
  {k:3,min:500,max:999,e:'💸',gift:'Pistola de dinheiro',act:'Bateria completa',c:'#6fd0ff',dmg:30000,t:'BATERIA COMPLETA!'},
  {k:4,min:1000,max:1e12,e:'🦁',gift:'Leão',act:'Ataque supremo',c:'#ffd34d',dmg:120000,t:'ATAQUE SUPREMO!'}];
const tierOf=d=>TIERS.find(t=>d>=t.min&&d<=t.max)||TIERS[0];
// zumbis
const ZT={comum:{hpW:1,sp:11,dps:24,sc:1.45,tint:[1,1,1],xp:1},corredor:{hpW:.6,sp:17,dps:16,sc:1.35,tint:[1.15,.86,.8],xp:.8},
  bruto:{hpW:4.2,sp:6,dps:70,sc:2.2,tint:[.78,.86,1],xp:3},chefe:{hpW:0,sp:4.6,dps:300,sc:4.4,tint:[1,1,1],xp:40}};
/* ============================ UTIL ============================ */
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function clean(n){n=String(n||'').normalize('NFC').replace(/[^\p{L}\p{N} ._]/gu,' ').replace(/\s+/g,' ').trim().slice(0,16).trim();return n||'anon';}
function fmtN(n){n=Math.round(n);if(n>=1e6)return (n/1e6).toFixed(1).replace('.',',')+' mi';if(n>=1e4)return Math.round(n/1e3)+' mil';if(n>=1e3)return (n/1e3).toFixed(1).replace('.',',')+' mil';return String(n);}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;}
/* ============================ ESTADO ============================ */
const G={time:0,rt:0,test:false,live:false,started:false,players:{},list:[],bots:[],reinf:[],zs:[],wave:0,phase:'pausa',phaseT:4,spawnQ:[],spawnT:0,spawnRate:1,
  wallHP:20000,wallMax:20000,crackStage:0,pool:0,avgHP:50,fire:0,maxLvl:1,p2On:false,topOn:false,boss:null,slow:1,slowT:0,shake:0,flash:0,flashC:'#fff',
  gbs:[],feed:[],banner:null,hi:'',hiT:0,record:+(localStorage.getItem(PFX+'-recorde')||0),recordName:localStorage.getItem(PFX+'-recorde-nome')||'',fallT:0,fallWave:0,fallTop:[],killsWave:0,
  auto:false,autoT:0,tip:0};
let T,R3,SC3,CAM3,W3,HUDC,HC;      // THREE, renderer, cena, câmera, mundo construído, canvas do HUD
/* ============================ QUALIDADE ============================ */
// começa no máximo; desce um degrau se ficar <45 fps por 6 s, sobe com 58+ fps por 20 s (mesma regra dos outros jogos)
const QLEV=[{n:'Ultra',pr:2,sh:2048,parts:2200,zcap:200,sol:180,trc:320,labels:40},{n:'Alta',pr:1.5,sh:1024,parts:1600,zcap:170,sol:160,trc:240,labels:34},
  {n:'Média',pr:1.15,sh:0,parts:1100,zcap:130,sol:130,trc:170,labels:28},{n:'Leve',pr:.85,sh:0,parts:700,zcap:90,sol:100,trc:110,labels:22}];
const QUAL={idx:SET.q==='auto'?0:+SET.q,fps:60};let Q=QLEV[QUAL.idx];
const PERF={acc:0,n:0,low:0,high:0,lock:0};
function perf(rdt){PERF.acc+=rdt;PERF.n++;if(PERF.acc<2)return;const fps=PERF.n/PERF.acc;QUAL.fps=fps;PERF.acc=0;PERF.n=0;PERF.lock=Math.max(0,PERF.lock-2);
  const e=$('sFps');if(e&&$('panel').classList.contains('is-open'))e.textContent=`${fps.toFixed(0)} fps · qualidade: ${Q.n}${SET.q==='auto'?' (automática)':''}`;
  if(SET.q!=='auto'||document.hidden||!G.started)return;
  if(fps<45){PERF.low++;PERF.high=0;}else if(fps>=58){PERF.high++;PERF.low=0;}else{PERF.low=0;PERF.high=0;}
  if(PERF.low>=3&&QUAL.idx<QLEV.length-1){QUAL.idx++;PERF.low=0;PERF.lock=40;applyQuality();}
  else if(PERF.high>=10&&QUAL.idx>0&&PERF.lock<=0){QUAL.idx--;PERF.high=0;PERF.lock=20;applyQuality();}}
function applyQuality(){Q=QLEV[QUAL.idx];resize();const sh=Q.sh>0;R3.shadowMap.enabled=sh;W3.sun.castShadow=sh;
  if(sh&&W3.sun.shadow.mapSize.x!==Q.sh){W3.sun.shadow.mapSize.set(Q.sh,Q.sh);if(W3.sun.shadow.map){W3.sun.shadow.map.dispose();W3.sun.shadow.map=null;}}
  SC3.traverse(o=>{if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.needsUpdate=true);}});}
/* ============================ TELA ============================ */
let SW=1,SH=1,HW=1080,HH=1920,HS=1;          // tamanho do palco (px CSS), tela lógica do HUD (1080 de largura)
function resize(){const vw=innerWidth,vh=innerHeight;SW=vw/vh>.62?Math.round(vh*.5625):vw;SH=vh;const left=Math.round((vw-SW)/2);
  for(const c of [R3.domElement,HUDC]){c.style.left=left+'px';c.style.width=SW+'px';c.style.height=SH+'px';}
  const dpr=Math.min(devicePixelRatio||1,3);R3.setPixelRatio(Math.min(dpr,Q.pr));R3.setSize(SW,SH,false);
  HH=Math.round(1080*SH/SW);HS=Math.min(SW*dpr/1080,1.25);HUDC.width=Math.round(1080*HS);HUDC.height=Math.round(HH*HS);
  CAM3.aspect=SW/SH;setViewOffset();}
function setViewOffset(){const off=Math.round(SH*.13);CAM3.setViewOffset(SW,SH+2*off,0,2*off,SW,SH);CAM3.updateProjectionMatrix();}
/* ============================ MUNDO: geometrias do jogo ============================ */
let H;                                   // ajudantes do scene.js (Batch, M4…)
const MESH={};                           // InstancedMesh dos soldados, zumbis, tiros…
const FIXED=[];                          // armas fixas (torretas, morteiros, metralhadoras, obuseiros, foguetes)
const _m=()=>new T.Matrix4(),_v=()=>new T.Vector3();
let TM,TQ,TE,TV,TS,TV2,TL,TO,TM2;                  // objetos temporários (sem lixo por quadro)
function soldierGeo(){const b=new H.Batch(),M=H.M4,bx=H.box;const olive='#6b7448',dark='#3f4630',skin='#d2a27c',boot='#2c2a24';
  b.add(bx(.5,1.7,.55),M(-.33,.85,0),'#5b6340');b.add(bx(.5,1.7,.55),M(.33,.85,0),'#5b6340');b.add(bx(.55,.35,.75),M(-.33,.17,-.1),boot);b.add(bx(.55,.35,.75),M(.33,.17,-.1),boot);
  b.add(bx(1.25,1.45,.72),M(0,2.4,0),olive);b.add(bx(1.38,1.05,.86),M(0,2.45,0),dark);b.add(bx(.9,1.1,.5),M(0,2.45,.62),'#55603c');
  b.add(bx(.36,1.2,.4),M(-.78,2.45,-.25,-.9,0,0),olive);b.add(bx(.36,1.2,.4),M(.78,2.45,-.25,-.9,0,0),olive);
  b.add(bx(.55,.6,.58),M(0,3.42,0),skin);b.add(new T.SphereGeometry(.5,10,6,0,Math.PI*2,0,Math.PI/2),M(0,3.58,0,0,0,0,1.05,.85,1.1),'#4b5532');b.add(bx(1.05,.1,1.15),M(0,3.58,-.05),'#434c2c');
  return b.geo();}
function gunGeo(k){const b=new H.Batch(),M=H.M4,bx=H.box,c='#26272a';
  if(k==='fuzil'){b.add(bx(.16,.22,1.6),M(0,2.55,-1),c);b.add(bx(.14,.3,.2),M(0,2.35,-.75),c);}
  else if(k==='escopeta'){b.add(bx(.22,.26,1.5),M(0,2.55,-.95),c);b.add(bx(.26,.22,.6),M(0,2.4,-1.2),'#5a4632');}
  else if(k==='mtl'){b.add(bx(.22,.3,1.9),M(0,2.55,-1.1),c);b.add(new T.CylinderGeometry(.24,.24,.22,10),M(0,2.32,-.8,0,0,Math.PI/2),'#3a3c32');}
  else if(k==='granada'){b.add(new T.CylinderGeometry(.2,.2,1.3,10),M(0,2.6,-1,Math.PI/2,0,0),'#3a3e30');b.add(new T.CylinderGeometry(.32,.32,.4,10),M(0,2.6,-.6,Math.PI/2,0,0),c);}
  else if(k==='chamas'){b.add(new T.CylinderGeometry(.13,.13,1.5,8),M(0,2.5,-1.1,Math.PI/2,0,0),c);b.add(new T.CylinderGeometry(.3,.3,1.3,10),M(-.25,2.5,.75),'#8a3a22');b.add(new T.CylinderGeometry(.3,.3,1.3,10),M(.25,2.5,.75),'#8a3a22');}
  else{b.add(new T.CylinderGeometry(.24,.24,2.6,10),M(.45,3.25,-.5,Math.PI/2,0,0),'#4a5a3a');b.add(new T.ConeGeometry(.3,.5,8),M(.45,3.25,-2,-Math.PI/2,0,0),'#2a2a2a');}
  return b.geo();}
function zombieBody(){const b=new H.Batch(),M=H.M4,bx=H.box,skin='#86b05e',shirt='#6a2e22',pants='#2d3442';
  b.add(bx(1.3,1.5,.8),M(0,2.55,-.15,.25,0,0),shirt);b.add(bx(1.32,.5,.82),M(0,1.95,0),pants);
  b.add(bx(.7,.72,.7),M(0,3.55,-.55,.3,0,.08),skin);b.add(bx(.72,.18,.1),M(0,3.65,-.92),'#2a1a1a');
  b.add(bx(.34,.34,1.5),M(-.8,3.0,-.9,.25,.15,0),skin);b.add(bx(.34,.34,1.5),M(.8,2.95,-.95,.15,-.1,0),skin);b.add(bx(1.36,.7,.84),M(0,2.9,-.2,.25,0,0),'#4a2a20');
  return b.geo();}
function zombieLeg(){const g=new T.BoxGeometry(.52,1.85,.56);g.translate(0,-.92,0);const n=g.attributes.position.count,c=new Float32Array(n*3);const col=new T.Color('#2d3442');for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;}g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
function inst(geo,mat,n,cast){const m=new T.InstancedMesh(geo,mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.castShadow=!!cast;m.receiveShadow=false;m.frustumCulled=false;SC3.add(m);return m;}
function buildGameMeshes(){const LM=o=>new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));
  MESH.sold=inst(soldierGeo(),LM({}),220,true);MESH.sold.instanceColor=new T.InstancedBufferAttribute(new Float32Array(220*3).fill(1),3);
  MESH.guns={};for(const w of WEAPONS)MESH.guns[w.k]=inst(gunGeo(w.k),LM({}),220,false);
  MESH.chute=inst(new T.ConeGeometry(2.4,1.4,10,1,true).translate(0,6.2,0),new T.MeshLambertMaterial({color:'#e9e2cf',side:T.DoubleSide}),40,false);
  const zm=LM({});MESH.zb=inst(zombieBody(),zm,240,true);MESH.zb.instanceColor=new T.InstancedBufferAttribute(new Float32Array(240*3).fill(1),3);
  const lg=zombieLeg();MESH.zl=inst(lg,LM({}),240,true);MESH.zr=inst(lg,LM({}),240,true);
  // chefe mutante (malhas próprias, bem maior, com espinhos)
  {const b=new H.Batch(),M=H.M4,bx=H.box,skin='#6f8f4a',dark='#4c6334',rot='#5a2a22',bone='#d6cba3',cloth='#3b2a22',pants='#2b2f2a';
    // corpo curvado e assimétrico, pele podre, costelas expostas, braço gigante, espinhos de osso nas costas
    b.add(bx(1.7,1.6,1.0),M(0,2.6,-.1,.45,0,.06),skin);b.add(bx(1.5,.6,.95),M(0,1.95,0,.1,0,0),pants);
    b.add(bx(1.0,.9,.9),M(.15,2.95,.25,.5,0,-.1),dark);b.add(bx(1.2,.35,1.02),M(0,2.25,-.18,.35,0,0),cloth);
    for(let i=0;i<4;i++)b.add(bx(1.0-i*.08,.07,.08),M(0,2.35+i*.22,-.66+i*.03,.45,0,0),bone);
    b.add(bx(.5,.35,.12),M(-.45,2.9,-.62,.45,0,.3),rot);b.add(bx(.35,.25,.1),M(.5,2.6,-.6,.4,0,-.2),rot);
    b.add(bx(.78,.74,.8),M(.1,3.5,-.85,.55,.15,.2),skin);b.add(bx(.6,.26,.5),M(.1,3.12,-1.05,.3,.15,.2),dark);
    for(let i=0;i<5;i++)b.add(bx(.08,.14,.06),M(-.2+i*.1,3.2,-1.3,.3,0,0),bone);
    b.add(bx(.5,.5,2.1),M(-1.05,2.6,-.8,.6,.25,.2),skin);b.add(bx(.75,.6,.7),M(-1.2,2.05,-1.7,.6,.25,.2),dark);
    for(let i=0;i<3;i++)b.add(new T.ConeGeometry(.08,.45,5),M(-1.35+i*.15,1.8,-2.05,-1.2,0,0),bone);
    b.add(bx(.32,.32,1.6),M(.95,2.7,-.75,.35,-.2,-.15),skin);
    for(let i=0;i<6;i++)b.add(new T.ConeGeometry(.13+.03*(i%2),.7+.15*(i%3),5),M(rnd(-.35,.35),2.6+i*.18,.45+i*.03,-.9,0,rnd(-.35,.35)),bone);
    const bm=new T.MeshLambertMaterial({vertexColors:true,color:'#ffffff',emissive:'#0a0400'});const bg=new T.Group();const body=new T.Mesh(b.geo(),bm);body.castShadow=true;bg.add(body);
    const lm=new T.MeshLambertMaterial({color:'#3a4030'});const l1=new T.Mesh(lg,lm),l2=new T.Mesh(lg,lm);l1.position.set(-.4,1.9,0);l2.position.set(.4,1.9,.05);l1.scale.set(1.25,1,1.2);l2.scale.set(1.1,1,1.1);bg.add(l1,l2);
    const em=new T.MeshBasicMaterial({color:'#ffd23a'});const e1=new T.Mesh(new T.BoxGeometry(.16,.1,.06),em),e2=e1.clone();e1.position.set(-.08,3.6,-1.27);e2.position.set(.3,3.66,-1.22);bg.add(e1,e2);
    bg.scale.setScalar(ZT.chefe.sc);bg.visible=false;SC3.add(bg);MESH.boss={g:bg,l1,l2};}
  // tiros (traçantes) e projéteis
  const trG=new T.BoxGeometry(1,1,1);trG.translate(0,0,-.5);
  MESH.trc=new T.InstancedMesh(trG,new T.MeshBasicMaterial({color:'#ffbe55',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}),400);MESH.trc.count=0;MESH.trc.frustumCulled=false;SC3.add(MESH.trc);
  const pjG=new T.CylinderGeometry(.22,.3,1.6,6);pjG.rotateX(Math.PI/2);MESH.proj=new T.InstancedMesh(pjG,new T.MeshLambertMaterial({color:'#3a3d36',emissive:'#331a00'}),260);MESH.proj.count=0;MESH.proj.frustumCulled=false;SC3.add(MESH.proj);
  // jatos e drones
  MESH.jets=[];for(let i=0;i<3;i++){const b=new H.Batch(),M=H.M4;b.add(new T.CylinderGeometry(.7,.45,11,10),M(0,0,0,Math.PI/2,0,0),'#8d9399');b.add(new T.ConeGeometry(.7,2.2,10),M(0,0,-6.6,-Math.PI/2,0,0),'#6c7277');
    b.add(H.box(12,.25,3.4),M(0,0,.6),'#7f868c');b.add(H.box(4.6,.2,1.8),M(0,.2,4.6),'#7f868c');b.add(H.box(.2,2.2,1.8),M(0,1.2,4.6),'#7f868c');b.add(H.box(.6,.4,1.6),M(0,.6,-3),'#30383f');
    const j=new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true}));j.visible=false;SC3.add(j);MESH.jets.push({m:j,on:false});}
  MESH.drones=[];for(let i=0;i<6;i++){const b=new H.Batch(),M=H.M4;b.add(H.box(1.2,.4,1.2),M(0,0,0),'#2f3438');for(const a of [0,1])b.add(H.box(3.4,.15,.25),M(0,0,0,0,Math.PI/4+a*Math.PI/2,0),'#3d4348');
    for(const [x,z] of [[1.2,1.2],[-1.2,1.2],[1.2,-1.2],[-1.2,-1.2]])b.add(new T.CylinderGeometry(.7,.7,.06,10),M(x,.2,z),'#5a6066');const d=new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true}));d.visible=false;SC3.add(d);MESH.drones.push({m:d,on:false});}
  buildFixed();}
/* ---- armas fixas ---- */
function fixedMesh(build){const b=new H.Batch();build(b,H.M4,H.box);const m=new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;return m;}
const FW={sentry:{n:'Torreta automática',dps:16,int:.12,range:200,splash:0,snd:'sentry'},mortar:{n:'Morteiro leve',dps:22,int:2.4,range:270,splash:6,snd:'mortar',proj:'shell'},
  hmg:{n:'Super metralhadora',dps:48,int:.1,range:270,splash:0,snd:'hmg'},howitzer:{n:'Obuseiro',dps:110,int:4.5,range:420,splash:9,snd:'howitzer',proj:'shell'},
  mlrs:{n:'Lançador de foguetes',dps:140,int:6,range:420,splash:6,snd:'rocket',proj:'rocket',salvo:6}};
function addFixed(k,x,y,z,floor){const W=SCN.WALL,g=new T.Group();g.position.set(x,y,z);SC3.add(g);const head=new T.Group();g.add(head);let tip=new T.Vector3(),pitch=0;
  const olive='#5a6146',dk='#2e3229',mt='#4a4f52';
  if(k==='sentry'){g.add(fixedMesh((b,M,bx)=>{b.add(new T.CylinderGeometry(.9,1.2,1.6,10),M(0,.8,0),mt);b.add(bx(2.6,.3,2.6),M(0,.15,0),'#6a6e66');}));
    head.position.y=1.9;head.add(fixedMesh((b,M,bx)=>{b.add(bx(1.8,1.1,1.6),M(0,0,0),olive);b.add(new T.CylinderGeometry(.13,.13,2.2,8),M(-.35,.05,-1.8,Math.PI/2,0,0),dk);b.add(new T.CylinderGeometry(.13,.13,2.2,8),M(.35,.05,-1.8,Math.PI/2,0,0),dk);b.add(bx(.5,.35,.2),M(0,.4,-.82),'#9fd0ff');}));tip.set(0,1.95,-2.9);}
  else if(k==='mortar'){g.add(fixedMesh((b,M,bx)=>{b.add(new T.CylinderGeometry(1,1,.2,10),M(0,.1,0),mt);for(const s of [-1,1])b.add(bx(.12,1.6,.12),M(s*.5,.75,-.55,.4,0,s*.25),dk);}));
    head.position.y=.3;head.add(fixedMesh((b,M,bx)=>{b.add(new T.CylinderGeometry(.22,.26,2.4,10),M(0,1.1,-.4,.55,0,0),dk);}));tip.set(0,2.3,-1.1);pitch=0;}
  else if(k==='hmg'){g.add(fixedMesh((b,M,bx)=>{for(const a of [0,2.1,4.2])b.add(bx(.12,1.7,.12),M(Math.sin(a)*.45,.8,Math.cos(a)*.45,Math.cos(a)*.35,0,-Math.sin(a)*.35),dk);}));
    head.position.y=1.6;head.add(fixedMesh((b,M,bx)=>{b.add(bx(.55,.55,1.7),M(0,0,0),olive);b.add(new T.CylinderGeometry(.12,.12,2.4,8),M(0,.05,-2,Math.PI/2,0,0),dk);b.add(new T.CylinderGeometry(.22,.22,.9,8),M(0,.05,-1.2,Math.PI/2,0,0),dk);b.add(bx(1.9,1.1,.1),M(0,.3,-.95),'#4f5541');b.add(bx(.4,.4,.5),M(-.4,-.1,.1),'#3a4030');}));tip.set(0,1.65,-3.2);}
  else if(k==='howitzer'){g.add(fixedMesh((b,M,bx)=>{for(const s of [-1,1]){b.add(bx(.5,.45,7),M(s*1.2,.45,3.2,0,s*.22,0),olive);b.add(new T.CylinderGeometry(1,1,.5,14),M(s*1.5,1,-.2,0,0,Math.PI/2),dk);}b.add(bx(2.2,.6,1.6),M(0,1.2,0),olive);}));
    head.position.y=2;head.add(fixedMesh((b,M,bx)=>{b.add(bx(1.6,1,2.2),M(0,0,0),olive);b.add(new T.CylinderGeometry(.28,.36,9,12),M(0,.2,-4.6,Math.PI/2,0,0),'#4f553f');b.add(new T.CylinderGeometry(.45,.45,.8,12),M(0,.2,-9.1,Math.PI/2,0,0),dk);b.add(bx(2.4,1.4,.15),M(0,.1,-1.3),'#545b45');}));
    head.rotation.x=.42;tip.set(0,2+.2+Math.sin(.42)*9.5,-Math.cos(.42)*9.5);pitch=.42;}
  else if(k==='mlrs'){g.add(fixedMesh((b,M,bx)=>{b.add(bx(4,1.6,7.5),M(0,1.3,0),olive);b.add(bx(3.6,1.6,2.4),M(0,2.6,-2.6),'#556048');for(const s of [-1,1])for(const zz of [-2.4,0,2.4])b.add(new T.CylinderGeometry(.75,.75,.6,12),M(s*2,.75,zz,0,0,Math.PI/2),dk);b.add(bx(1.6,.5,.1),M(0,3,-3.82),'#8fb8d8');}));
    head.position.set(0,2.6,1.2);head.add(fixedMesh((b,M,bx)=>{b.add(bx(3.4,2.2,4.4),M(0,1,0),'#5a6346');for(let i=0;i<3;i++)for(let j=0;j<4;j++)b.add(new T.CylinderGeometry(.3,.3,.1,8),M(-1.1+j*.73,.4+i*.7,-2.21,Math.PI/2,0,0),'#1d1f1b');}));
    head.rotation.x=.5;tip.set(0,5,-2);pitch=.5;}
  const spec=FW[k];const f={k,spec,g,head,tip,floor,x,y,z,pitch,fireT:rnd(0,spec.int),temp:0,aimY:0,salvoN:0,salvoT:0};FIXED.push(f);return f;}
function buildFixed(){const W=SCN.WALL;
  for(const x of [-52,-18,18,52])addFixed('sentry',x,W.t1,-33,1);for(const x of [-66,-2,66])addFixed('mortar',x,W.t1,-28,1);
  for(const x of [-48,-14,14,48])addFixed('hmg',x,W.t2,-20.5,2);
  for(const x of [-40,0,40])addFixed('howitzer',x,W.top,-1,3);for(const x of [-74,74])addFixed('mlrs',x,W.top,1,3);}
function fixedActive(f){if(f.floor===1)return true;if(f.floor===2)return G.p2On||G.time<f.temp;return G.topOn||G.time<f.temp;}
function fixedPerm(f){return f.floor===1||(f.floor===2&&G.p2On)||(f.floor===3&&G.topOn);}
/* ============================ PARTÍCULAS (2 nuvens de pontos: brilho somado e fumaça) ============================ */
class Parts{constructor(n,add){this.n=n;this.add=add;this.i=0;const g=new T.BufferGeometry();this.P=new Float32Array(n*3);this.C=new Float32Array(n*4);this.S=new Float32Array(n);
    this.V=new Float32Array(n*3);this.L=new Float32Array(n);this.A=new Float32Array(n);this.G=new Float32Array(n);this.S0=new Float32Array(n);this.S1=new Float32Array(n);this.A0=new Float32Array(n);
    for(let i=0;i<n;i++)this.P[i*3+1]=-9999;
    g.setAttribute('position',new T.BufferAttribute(this.P,3));g.setAttribute('col',new T.BufferAttribute(this.C,4));g.setAttribute('size',new T.BufferAttribute(this.S,1));
    this.mat=new T.ShaderMaterial({uniforms:{uScale:{value:500}},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,
      vertexShader:'attribute float size;attribute vec4 col;varying vec4 vC;uniform float uScale;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(900.,size*uScale/max(1.,-mv.z));gl_Position=projectionMatrix*mv;}',
      fragmentShader:add?'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.6);gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}':
        'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,d);gl_FragColor=vec4(vC.rgb,vC.a*a);}'});
    if(add)this.mat.blending=T.AdditiveBlending;this.pts=new T.Points(g,this.mat);this.pts.frustumCulled=false;this.pts.renderOrder=add?3:2;SC3.add(this.pts);this.g=g;}
  emit(x,y,z,vx,vy,vz,life,s0,s1,r,gg,b,a,grav){const lim=Math.min(this.n,Q.parts*(this.add?.6:.4)|0);const i=this.i=(this.i+1)%lim;
    this.P[i*3]=x;this.P[i*3+1]=y;this.P[i*3+2]=z;this.V[i*3]=vx;this.V[i*3+1]=vy;this.V[i*3+2]=vz;this.L[i]=life;this.A[i]=0;this.S0[i]=s0;this.S1[i]=s1;this.A0[i]=a;this.G[i]=grav||0;
    this.C[i*4]=r;this.C[i*4+1]=gg;this.C[i*4+2]=b;this.C[i*4+3]=a;this.S[i]=s0;}
  update(dt){const P=this.P,V=this.V,n=this.n;for(let i=0;i<n;i++){if(this.L[i]<=0)continue;const a=this.A[i]+=dt;if(a>=this.L[i]){this.L[i]=0;P[i*3+1]=-9999;this.S[i]=0;continue;}
      const k=a/this.L[i];V[i*3+1]-=this.G[i]*dt;P[i*3]+=V[i*3]*dt;P[i*3+1]+=V[i*3+1]*dt;P[i*3+2]+=V[i*3+2]*dt;const dr=this.add?.92:.97;V[i*3]*=Math.pow(dr,dt*60);V[i*3+2]*=Math.pow(dr,dt*60);
      this.S[i]=this.S0[i]+(this.S1[i]-this.S0[i])*k;this.C[i*4+3]=this.A0[i]*(this.add?(1-k):(k<.15?k/.15:1-(k-.15)/.85));}
    this.g.attributes.position.needsUpdate=true;this.g.attributes.col.needsUpdate=true;this.g.attributes.size.needsUpdate=true;}}
let PA,PS;   // brilho (fogo, faíscas, clarões) e fumaça (poeira, fumaça)
function fireball(x,y,z,s,n){n=n||12;for(let i=0;i<n;i++){const a=rnd(0,6.28),u=rnd(0,1),sp=rnd(4,14)*s;PA.emit(x,y+rnd(0,s),z,Math.cos(a)*sp*u,rnd(3,12)*s,Math.sin(a)*sp*u,rnd(.3,.7),5*s,12*s,1,rnd(.45,.75),rnd(.1,.25),1);}
  PA.emit(x,y+s,z,0,0,0,.22,16*s,26*s,1,.95,.7,1);
  for(let i=0;i<n*.6;i++){const a=rnd(0,6.28),sp=rnd(1,5)*s;const g=rnd(.42,.58);PS.emit(x+rnd(-1,1)*s,y+rnd(0,2)*s,z+rnd(-1,1)*s,Math.cos(a)*sp,rnd(2,6)*s,Math.sin(a)*sp,rnd(1.2,2.6),3.5*s,11*s,g,g*.94,g*.88,.6);}
  for(let i=0;i<n*.6;i++){const a=rnd(0,6.28),sp=rnd(10,26)*s;PA.emit(x,y+.5,z,Math.cos(a)*sp,rnd(8,22)*s,Math.sin(a)*sp,rnd(.4,.9),.6,.3,1,.8,.4,1,30);}}
function dust(x,y,z,s,n){for(let i=0;i<(n||5);i++){const a=rnd(0,6.28),sp=rnd(1,4)*s;const g=rnd(.55,.7);PS.emit(x+rnd(-1,1)*s,y,z+rnd(-1,1)*s,Math.cos(a)*sp,rnd(1,3)*s,Math.sin(a)*sp,rnd(.8,1.8),2*s,6*s,g,g*.88,g*.72,.55);}}
function muzzle(x,y,z,s,r,g,b){PA.emit(x,y,z,0,0,0,.07,2.2*s,3.4*s,r||1,g||.85,b||.45,1);}
/* ============================ TIROS (traçantes) e PROJÉTEIS ============================ */
const TR=[];function tracer(x0,y0,z0,x1,y1,z1,spd,w,c){if(TR.length>=Q.trc)return;const d=Math.hypot(x1-x0,y1-y0,z1-z0);TR.push({x0,y0,z0,x1,y1,z1,d,t:0,dur:Math.max(.05,d/(spd||420)),w:(w||.18)*.75,len:Math.min(d,(spd||420)*.022)});}
const PJ=[];// {k,x0,y0,z0,x1,y1,z1,t,dur,arc,dmg,r,owner,big,trail}
function projectile(o){if(PJ.length>=250){o.t=o.dur;impact(o);return;}o.t=0;PJ.push(o);}
function impact(o){const big=o.big||1;fireball(o.x1,o.y1+.5,o.z1,big,Math.round(6+big*6));if(o.k!=='flame')sfx(big>=2?'bigboom':'boom',Math.min(1,.5+big*.25));
  if(big>=2){G.shake=Math.max(G.shake,.25*big);}
  damageArea(o.x1,o.z1,o.r,o.dmg,o.owner);}
function updProjectiles(dt){let n=0;const m=MESH.proj;for(let i=PJ.length-1;i>=0;i--){const p=PJ[i];p.t+=dt;const k=Math.min(1,p.t/p.dur);
    const x=lerp(p.x0,p.x1,k),z=lerp(p.z0,p.z1,k),y=lerp(p.y0,p.y1,k)+p.arc*4*k*(1-k);
    if(k>=1){PJ.splice(i,1);impact(p);continue;}
    if(p.k==='rocket'||p.k==='missile'){PA.emit(x,y,z,rnd(-1,1),rnd(-1,1),rnd(-1,1),.25,1.6*(p.big||1),.4,1,.7,.25,1);if(Math.random()<.6)PS.emit(x,y,z,rnd(-.5,.5),rnd(.5,1.5),rnd(-.5,.5),rnd(1,2),1.2,4,.75,.72,.68,.5);}
    if(n<m.instanceMatrix.count){const k2=Math.min(1,k+.02),x2=lerp(p.x0,p.x1,k2),z2=lerp(p.z0,p.z1,k2),y2=lerp(p.y0,p.y1,k2)+p.arc*4*k2*(1-k2);
      TV.set(x,y,z);TV2.set(x2,y2,z2);TM.lookAt(TV2,TV,CAM3.up);TQ.setFromRotationMatrix(TM);TS.setScalar(p.k==='bomb'?2:(p.big||1));TM.compose(TV,TQ,TS);m.setMatrixAt(n++,TM);}}
  m.count=n;m.instanceMatrix.needsUpdate=true;}
function updTracers(dt){const m=MESH.trc;let n=0;for(let i=TR.length-1;i>=0;i--){const t=TR[i];t.t+=dt;const k=t.t/t.dur;if(k>=1){TR.splice(i,1);continue;}
    const hx=lerp(t.x0,t.x1,k),hy=lerp(t.y0,t.y1,k),hz=lerp(t.z0,t.z1,k);const L=Math.min(t.len,t.d*k+.5);
    TV.set(hx,hy,hz);TV2.set(t.x0,t.y0,t.z0);TM.lookAt(TV,TV2,CAM3.up);TQ.setFromRotationMatrix(TM);TS.set(t.w,t.w,L);TM.compose(TV,TQ,TS);if(n<400)m.setMatrixAt(n++,TM);}
  m.count=n;m.instanceMatrix.needsUpdate=true;}
/* ============================ JOGADORES / SOLDADOS ============================ */
function hashX(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))|0;return ((h>>>0)%10007)/10007;}
const IMG={};function loadPhoto(p){if(!p.photo||p.img)return;const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{p.img=im;};im.onerror=()=>{p.img=null;};im.src=p.photo;p.img=0;}
function mkSoldier(o){const s=Object.assign({lvl:1,xp:0,dmg:0,kills:0,likes:0,coins:0,hp:100,dead:0,fireT:rnd(0,1),x:0,y:0,z:-80,yaw:0,floor:0,slot:Math.random(),recoil:0,seen:G.time,photo:null,img:null},o);return s;}
function getPlayer(u){let p=G.players[u.id];if(!p){p=mkSoldier({id:u.id,name:clean(u.name),photo:u.photo||null,human:true,slot:hashX(u.id),join:G.time});G.players[u.id]=p;G.list.push(p);
    placeSoldier(p,true);dropIn(p);sfx('join');G.feed.unshift({t:G.time,txt:`🪖 ${p.name} entrou na defesa`});balanceBots();}
  else{if(u.photo&&!p.photo)p.photo=u.photo;if(u.name&&p.name==='anon')p.name=clean(u.name);}
  p.seen=G.time;loadPhoto(p);return p;}
function activeHumans(){return G.list.filter(p=>G.time-p.seen<1200);}
function balanceBots(){const want=SET.bots?Math.max(0,BOTS_ALVO-activeHumans().length):0;while(G.bots.length>want){const b=G.bots.pop();}
  while(G.bots.length<want){const b=mkSoldier({id:'bot'+Math.random(),name:'',bot:true,lvl:ri(1,4),slot:Math.random()});placeSoldier(b,true);G.bots.push(b);}}
function groundZ(){for(const b of W3.BAR)if(b.shown>0&&b.kind==='sand')return b.z+6;return W3.TRZ-1.5;}
function placeSoldier(p,snap){if(p.lvl>=NIVEL_P2&&!p.bot&&!p.reinf){p.floor=2;const W=SCN.WALL;p.tx=-80+p.slot*160;for(const f of FIXED)if(f.floor===2&&Math.abs(f.x-p.tx)<3)p.tx+=p.tx<f.x?-3:3;p.ty=W.t2;p.tz=-21.2+((p.slot*97)%1)*2.5;}
  else{p.floor=0;p.tx=-58+p.slot*116;p.ty=0;p.tz=groundZ()+((p.slot*53)%1)*5;}
  if(snap){p.x=p.tx;p.y=p.ty;p.z=p.tz;}}
function dropIn(p){p.drop=1;p.y=p.ty+34;}
function addXP(p,x){if(!p||p.bot)return;p.xp+=x;while(p.lvl<NIVEL_MAX&&p.xp>=xpFor(p.lvl+1))levelUp(p);if(p.lvl>=NIVEL_MAX)p.xp=Math.min(p.xp,xpFor(NIVEL_MAX));}
function levelUp(p){const old=weaponOf(p.lvl);p.lvl++;G.maxLvl=Math.max(G.maxLvl,p.lvl);const w=weaponOf(p.lvl);if(p.reinf)return;
  sfx(p.lvl%2?'levelup':'rank');let msg=`${p.name} agora é ${patente(p.lvl)}`;if(w!==old)msg+=` · ${w.e} ${w.n}`;
  if(p.lvl===NIVEL_P2){msg=`${p.name} subiu para a muralha! · ${w.e} ${w.n}`;placeSoldier(p,false);p.climb=1;}
  if(p.lvl>=NIVEL_P2&&!G.p2On){G.p2On=true;banner('🔥 SUPER METRALHADORAS ATIVADAS','#ffb02e',2.6);sfx('activate');camEvent(0,44,-20,2.5);}
  if(p.lvl>=NIVEL_CMD&&!G.topOn){G.topOn=true;banner(`⭐ ${p.name} virou COMANDANTE! Obuseiros e foguetes ativados`,'#ffd34d',3);sfx('activate');camEvent(0,62,-2,3);}
  hiText(msg);}
/* reforços: curtidas soltam soldados temporários com o nome de quem curtiu */
const REINF_VIDA=30,REINF_POR_USER=6;
function reinforce(p,n){const cap=Math.min(36,Math.round(Q.sol*.2));let made=0;for(let i=0;i<n;i++){if(G.reinf.length>=cap){const o=G.reinf.find(r=>r.owner!==p)||G.reinf[0];o.life=Math.min(o.life,.5);}
    if(G.reinf.filter(r=>r.owner===p).length>=REINF_POR_USER){const o=G.reinf.find(r=>r.owner===p);if(o)o.life=REINF_VIDA;continue;}
    const r=mkSoldier({id:'r'+Math.random(),name:p.name,reinf:true,owner:p,lvl:Math.min(6,Math.max(1,p.lvl)),slot:Math.random(),life:REINF_VIDA});placeSoldier(r,true);dropIn(r);G.reinf.push(r);made++;}
  if(made){sfx('drop');}}
function soldierDPS(p){return weaponOf(p.lvl).dps;}
/* ============================ ZUMBIS ============================ */
function spawnZombie(type,hp){const z=-300-rnd(0,30),lane=rnd(-1,1);const t=ZT[type];
  const zb={type,t,hp,max:hp,x:SCN.pathX(z)+lane*(SCN.halfW(z)-18)*.6,y:0,z,lane:rnd(-56,56),sp:t.sp*rnd(.85,1.15),ph:rnd(0,6),state:'walk',atkT:rnd(0,1),dead:0,yaw:0,boss:type==='chefe',hit:0};
  if(zb.boss){G.boss=zb;MESH.boss.g.visible=true;banner('☠️ CHEFE MUTANTE!','#9fd45a',3);sfx('boss');camEvent(zb.x,8,zb.z,3.5,1.5);}
  G.zs.push(zb);return zb;}
function lineAhead(z){for(const b of W3.BAR){if(b.shown>0&&z<b.z-1)return b;}return null;}   // primeira barreira viva à frente
function updZombies(dt){const W=SCN.WALL;for(let i=G.zs.length-1;i>=0;i--){const z=G.zs[i];
    if(z.dead){z.dead+=dt;if(z.dead>1.1){if(z.boss){MESH.boss.g.visible=false;G.boss=null;}G.zs.splice(i,1);}continue;}
    z.hit=Math.max(0,z.hit-dt*4);
    if(G.phase==='caiu'){// invasão: sobem pela brecha e correm para a vila
      const tx=z.lane*.18,tz=260;z.x+=(tx-z.x)*dt*.8;z.z+=z.sp*1.6*dt;z.y=z.z<-50?0:z.z<8?(z.z+50)/58*W.top:58.5;z.ph+=dt*z.sp*.9;z.yaw=0;if(z.z>tz)z.z=-60-rnd(0,40);continue;}
    const bar=lineAhead(z.z);let stopZ=bar?bar.z-2.2-(z.boss?3:0):W.zBase-1-(z.boss?4:0)-(z.t.sc-1)*1.2;
    // soldado no chão por perto → ataca o soldado
    let foe=null;if(!bar){for(const s of groundSoldiers())if(!s.dead&&!s.drop&&Math.abs(s.x-z.x)<3.2&&Math.abs(s.z-z.z)<3.5){foe=s;break;}}
    const desiredX=z.z<-160?SCN.pathX(z.z)+z.lane*.55*(SCN.halfW(z.z)-14)/70:z.lane;z.x+=(desiredX-z.x)*Math.min(1,dt*.6);
    if(foe){z.state='atk';z.atkT-=dt;if(z.atkT<=0){z.atkT=.8;foe.hp-=z.t.dps*.8*(z.boss?3:1);if(foe.hp<=0)killSoldier(foe);}}
    else if(z.z<stopZ){z.state='walk';z.z+=z.sp*dt;if(z.z>stopZ)z.z=stopZ;z.ph+=dt*z.sp*.9;}
    else{z.state='atk';z.atkT-=dt;if(z.atkT<=0){z.atkT=1;const dmg=z.t.dps*(1+G.wave*.05);if(bar)hitBarrier(bar,dmg);else hitWall(dmg,z);}}
    z.yaw=Math.atan2(-(desiredX-z.x)*.2,1)*.5;}
  if(G.zs.length&&Math.random()<dt*.5)sfx(Math.random()<.2?'brute':'zombie');}
function hitBarrier(b,dmg){b.hp-=dmg;const frac=Math.max(0,b.hp/b.max),want=Math.ceil(frac*b.items.length);
  while(b.shown>want){b.shown--;const idx=b.order[b.shown];const it=b.items[idx];hideInst(b.mesh,idx);if(b.extra)hideInst(b.extra,idx);dust(it[0],1,it[1],2,6);if(Math.random()<.5)fireball(it[0],1,it[1],.6,4);}
  if(b.hp<=0&&!b.down){b.down=true;b.shown=0;banner(`💥 ${{wire:'ARAME FARPADO',hog:'OURIÇOS TCHECOS',sand:'SACOS DE AREIA'}[b.kind]} DESTRUÍDOS!`,'#ff8a5a',2);sfx('crack');
    if(b.kind==='sand'){hiText('Soldados do chão recuam para as trincheiras!');for(const s of groundSoldiers())placeSoldier(s,false);}}}
function hideInst(m,i){TM.makeScale(0,0,0);m.setMatrixAt(i,TM);m.instanceMatrix.needsUpdate=true;}
// entre ondas os soldados consertam metade do que foi perdido (barreira destruída volta com 50%); recomeço = tudo novo
function resetBarriers(full){const sc=1+G.wave*.1;for(const b of W3.BAR){const fr=full||b.max==null?1:Math.max(0,b.hp)/b.max;b.max={wire:1500,hog:2200,sand:3000}[b.kind]*sc;b.hp=b.max*Math.min(1,fr+.5);b.down=false;b.shown=Math.ceil(b.hp/b.max*b.items.length);
    b.items.forEach((it,i)=>{const on=b.order.indexOf(i)<b.shown;const m=on?H.M4(it[0],0,it[1],0,it[2]||0,0):H.M4(0,-50,0,0,0,0,0,0,0);b.mesh.setMatrixAt(i,m);if(b.extra)b.extra.setMatrixAt(i,m);});b.mesh.instanceMatrix.needsUpdate=true;if(b.extra)b.extra.instanceMatrix.needsUpdate=true;}}
function hitWall(dmg,z){if(G.phase==='caiu')return;G.wallHP-=dmg;if(Math.random()<.25){dust(z.x,rnd(1,6),SCN.WALL.zBase+1,2,4);sfx('wallhit');}
  const f=G.wallHP/G.wallMax,st=f<=.25?3:f<=.5?2:f<=.75?1:0;if(st>G.crackStage){G.crackStage=st;showCracks();sfx('crack');G.shake=Math.max(G.shake,.8);banner(`🧱 A MURALHA ESTÁ RACHANDO! ${Math.round(f*100)}%`,'#ff6a4a',2.4);breakMerlons(st);}
  if(G.wallHP<=0)wallFalls();}
function showCracks(){for(const c of W3.cracks)c.m.visible=c.stage<=G.crackStage;}
function breakMerlons(st){const M=W3.merlons;for(let i=0;i<M.length;i++){if(((i*7919)%100)<st*14){const m=M[i];hideInst(W3.merM,i);fireball(m.x,m.y+1,m.z,.8,5);}}}
function restoreWall(){const M=W3.merlons;M.forEach((m,i)=>W3.merM.setMatrixAt(i,H.M4(m.x,m.y+1.2,m.z)));W3.merM.instanceMatrix.needsUpdate=true;G.crackStage=0;
  const f=G.wallHP/G.wallMax;G.crackStage=f<=.25?3:f<=.5?2:f<=.75?1:0;showCracks();W3.breach.position.set(0,0,0);W3.breach.rotation.set(0,0,0);}
/* ============================ ONDAS ============================ */
// poder de fogo = jogadores reais + reforços + armas fixas ligadas de vez (bots e ligações por presente não contam)
function firepower(){let f=0;for(const p of activeHumans())f+=soldierDPS(p);for(const r of G.reinf)f+=soldierDPS(r);for(const w of FIXED)if(fixedPerm(w))f+=w.spec.dps;return f;}
function startWave(){G.wave++;G.phase='onda';G.killsWave=0;const boss=G.wave%5===0;resetBarriers();
  const F=G.fire=firepower(),pool=Math.max(900,HORDA*F*ondaT(G.wave));G.pool=pool;
  const n=Math.round(cl(10+G.wave*2.2+F/22,10,Math.min(260,Q.zcap*1.3)));const mix=[];
  for(let i=0;i<n;i++){const r=Math.random();mix.push(G.wave>=3&&r<Math.min(.18,.05+G.wave*.012)?'bruto':G.wave>=2&&r<.32?'corredor':'comum');}
  const wsum=mix.reduce((s,k)=>s+ZT[k].hpW,0),unit=pool/wsum;G.avgHP=pool/n;
  G.spawnQ=mix.map(k=>({k,hp:Math.max(18,unit*ZT[k].hpW)}));G.spawnQ.sort(()=>Math.random()-.5);
  if(boss)G.spawnQ.splice(Math.floor(n*.4),0,{k:'chefe',hp:HORDA*F*14*1.25});
  G.spawnRate=G.spawnQ.length/10;G.spawnT=0;
  banner(boss?`☠️ ONDA ${G.wave} · CHEFE MUTANTE`:`🧟 ONDA ${G.wave}`,boss?'#9fd45a':'#ffd34d',2.4);sfx('wave');sfx('siren');
}
function updWaves(dt){if(G.phase==='pausa'){G.phaseT-=dt;if(G.phaseT<=0)startWave();return;}
  if(G.phase==='caiu'){G.fallT-=dt;const k=G.fallT;W3.breach.position.y=Math.max(-26,W3.breach.position.y-dt*9);W3.breach.rotation.x=Math.min(.25,W3.breach.rotation.x+dt*.08);
    if(Math.random()<dt*6)dust(rnd(-14,14),rnd(0,40),rnd(-40,0),5,4);if(G.zs.filter(z=>!z.dead).length<60&&Math.random()<dt*8)spawnZombie('comum',100).z=rnd(-120,-60);
    if(k<=0)restartGame();return;}
  if(G.spawnQ.length){G.spawnT+=dt*G.spawnRate;const lim=Q.zcap;while(G.spawnT>=1&&G.spawnQ.length&&G.zs.length<lim){G.spawnT--;const s=G.spawnQ.shift();spawnZombie(s.k,s.hp);}}
  else if(!G.zs.some(z=>!z.dead)){G.phase='pausa';G.phaseT=6;const rep=Math.min(G.wallMax-G.wallHP,G.wallMax*.08);G.wallHP+=rep;
    banner(`✅ ONDA ${G.wave} VENCIDA!`,'#7dff9a',2.4);sfx('win');if(G.wave>G.record){G.record=G.wave;saveRecord();}restoreWall();}}
function saveRecord(){try{localStorage.setItem(PFX+'-recorde',String(G.record));const t=ranking()[0];if(t){G.recordName=t.name;localStorage.setItem(PFX+'-recorde-nome',t.name);}}catch(_){}}
function wallFalls(){if(G.phase==='caiu')return;G.phase='caiu';G.fallT=15;G.fallWave=G.wave;G.wallHP=0;G.spawnQ.length=0;G.fallTop=ranking().slice(0,3);
  const best=Math.max(G.record,G.wave-1);const isRec=G.wave-1>G.record;if(isRec){G.record=G.wave-1;saveRecord();}G.fallRec=isRec;
  sfx('fall');sfx('lose');G.shake=2;G.flash=1;G.flashC='#ffdcb0';for(let i=0;i<30;i++)fireball(rnd(-14,14),rnd(0,55),rnd(-40,8),2,8);CAM.fall=0;CAM.fall0=performance.now();
  for(const s of groundSoldiers())killSoldier(s,99);}
function restartGame(){G.wave=0;G.phase='pausa';G.phaseT=5;G.wallHP=G.wallMax;G.zs.length=0;G.boss=null;MESH.boss.g.visible=false;PJ.length=0;TR.length=0;G.reinf.length=0;
  for(const p of G.list){p.dmg=0;p.kills=0;p.dead=0;p.hp=100;placeSoldier(p,true);}for(const b of G.bots){b.dead=0;b.hp=100;placeSoldier(b,true);}
  CAM.fall=-1;restoreWall();resetBarriers(true);banner('🛡️ NOVA DEFESA! Prepare-se','#ffd34d',2.6);G.gbs=[];}
/* ============================ COMBATE ============================ */
let ZS=[];   // zumbis vivos ordenados (mais perto da muralha primeiro)
/* formação: soldados do chão em fila lado a lado; se não couber, nova fila atrás */
const FILA_N=28,FILA_DX=4.1,FILA_DZ=3.4;
function layoutGround(){const a=groundSoldiers(),gz=groundZ();const n=a.length;for(let i=0;i<n;i++){const p=a[i];if(p.climb)continue;const row=Math.floor(i/FILA_N),col=i%FILA_N,inRow=Math.min(FILA_N,n-row*FILA_N);
  p.tx=(col-(inRow-1)/2)*FILA_DX;p.tz=gz+row*FILA_DZ;p.ty=0;}}
function groundSoldiers(){const a=[];for(const p of G.list)if(p.floor===0)a.push(p);for(const b of G.bots)a.push(b);for(const r of G.reinf)a.push(r);return a;}
function allSoldiers(){return G.list.concat(G.bots,G.reinf);}
function pickTarget(x,y,z,range){const n=ZS.length;if(!n)return null;const k=Math.min(n,8);for(let tries=0;tries<4;tries++){const t=ZS[Math.floor(Math.random()*Math.random()*k*(tries+1))%n];
    if(t&&Math.hypot(t.x-x,t.z-z)<range)return t;}for(const t of ZS)if(Math.hypot(t.x-x,t.z-z)<range)return t;return null;}
function hit(t,dmg,owner){if(!t||t.dead)return 0;const d=Math.min(t.hp,dmg);t.hp-=dmg;t.hit=1;if(owner&&!owner.bot){owner.dmg+=d;const o=owner.reinf?owner.owner:owner;if(owner.reinf){o.dmg+=d;}addXP(o,d/G.avgHP*XP_KILLEQ*(t.boss?.4:1));}
  if(t.hp<=0)kill(t,owner);return d;}
function kill(t,owner){t.dead=.001;G.killsWave++;if(owner&&!owner.bot){const o=owner.reinf?owner.owner:owner;if(o)o.kills++;}dust(t.x,1,t.z,1.2*t.t.sc,4);
  if(t.boss){fireball(t.x,6,t.z,3,30);sfx('bigboom');banner('☠️ CHEFE MUTANTE DERROTADO!','#9fd45a',2.6);G.shake=1;camEvent(t.x,6,t.z,2.5,1.5);}}
function damageArea(x,z,r,dmg,owner){let tot=0;for(const t of G.zs){if(t.dead)continue;const d=Math.hypot(t.x-x,t.z-z);if(d<r+(t.t.sc-1)*1.5)tot+=hit(t,dmg*(1-.45*d/(r+1)),owner);}return tot;}
function killSoldier(s,resp){s.dead=resp||3;s.hp=0;dust(s.x,1,s.z,1,4);}
function fireSoldier(p,dt){if(p.dead){p.dead-=dt;if(p.dead<=0&&G.phase!=='caiu'){p.dead=0;p.hp=100;placeSoldier(p,true);dropIn(p);}return;}
  if(p.drop){p.y-=dt*16;if(p.y<=p.ty){p.y=p.ty;p.drop=0;dust(p.x,.5,p.z,1,4);}return;}
  if(p.climb){p.x+=(p.tx-p.x)*Math.min(1,dt*2);p.z+=(p.tz-p.z)*Math.min(1,dt*2);p.y+=(p.ty-p.y)*Math.min(1,dt*2);if(Math.abs(p.y-p.ty)<.3){p.climb=0;p.y=p.ty;}}
  else if(Math.abs(p.z-p.tz)>.2||Math.abs(p.x-p.tx)>.2){p.x+=(p.tx-p.x)*Math.min(1,dt*1.5);p.z+=(p.tz-p.z)*Math.min(1,dt*1.5);}
  p.recoil=Math.max(0,p.recoil-dt*6);if(G.phase==='caiu')return;
  const w=weaponOf(p.lvl);p.fireT-=dt;if(p.fireT>0)return;p.fireT=w.int*rnd(.9,1.1);
  const gy=p.y+2.6,t=pickTarget(p.x,gy,p.z,w.range+(p.floor===2?20:0));if(!t)return;
  p.yaw=Math.atan2(-(t.x-p.x),-(t.z-p.z));p.recoil=1;const dmg=w.dps*w.int,tx=t.x,ty=1.8*t.t.sc,tz=t.z;const mx=p.x-Math.sin(p.yaw)*1.8,mz=p.z-Math.cos(p.yaw)*1.8;
  if(w.k==='fuzil'||w.k==='mtl'){hit(t,dmg,p);tracer(mx,gy,mz,tx,ty,tz,460,w.k==='mtl'?.2:.16);muzzle(mx,gy,mz,.6);sfx(w.k==='mtl'?'lmg':'rifle',.6);}
  else if(w.k==='escopeta'){for(let i=0;i<3;i++)tracer(mx,gy,mz,tx+rnd(-1.5,1.5),ty+rnd(-.5,.5),tz+rnd(-1,1),380,.12);damageArea(tx,tz,w.splash,dmg,p);muzzle(mx,gy,mz,1);sfx('shotgun',.6);}
  else if(w.k==='granada'){projectile({k:'grenade',x0:mx,y0:gy,z0:mz,x1:tx,y1:0,z1:tz,dur:.8,arc:6,dmg,r:w.splash,owner:p,big:.7});muzzle(mx,gy,mz,.9);sfx('gl',.6);}
  else if(w.k==='chamas'){damageArea(tx,tz,w.splash,dmg,p);const d=Math.hypot(tx-mx,tz-mz,ty-gy);for(let i=0;i<4;i++){const s=rnd(.6,1.1),k=rnd(.7,1);PA.emit(mx,gy,mz,(tx-mx)/d*60*k+rnd(-4,4),(ty-gy)/d*60*k+rnd(1,6),(tz-mz)/d*60*k+rnd(-4,4),d/60*rnd(.9,1.2),1.2,4.5*s,1,rnd(.35,.6),.1,1);}
    if(Math.random()<.4)PS.emit(tx,ty,tz,0,3,0,1.4,2,6,.25,.22,.2,.5);sfx('flame',.5);}
  else{projectile({k:'rocket',x0:mx,y0:gy+.6,z0:mz,x1:tx,y1:ty*.5,z1:tz,dur:Math.hypot(tx-mx,tz-mz)/120,arc:2,dmg,r:w.splash,owner:p,big:1.1});muzzle(mx,gy+.6,mz,1.4);sfx('bazooka',.7);}}
function fireFixed(f,dt){const on=fixedActive(f);if(!on||G.phase==='caiu')return;f.fireT-=dt;
  if(f.spec.salvo&&f.salvoN>0){f.salvoT-=dt;if(f.salvoT<=0){f.salvoN--;f.salvoT=.16;shootFixed(f,f.spec.dps*f.spec.int/f.spec.salvo);}return;}
  if(f.fireT>0)return;f.fireT=f.spec.int*rnd(.9,1.1);if(f.spec.salvo){f.salvoN=f.spec.salvo;f.salvoT=0;return;}shootFixed(f,f.spec.dps*f.spec.int);}
function tipWorld(f){f.head.updateWorldMatrix(true,false);TV.copy(f.tip).sub(f.head.position);return TV.applyMatrix4(f.head.matrixWorld).clone();}
function shootFixed(f,dmg,tgt){const t=tgt||pickTarget(f.x,f.y,f.z,f.spec.range);if(!t)return null;f.aimY=Math.atan2(-(t.x-f.x),-(t.z-f.z));f.head.rotation.y=f.aimY;
  const p=tipWorld(f),ty=1.8*t.t.sc;sfx(f.spec.snd,.7);
  if(f.k==='sentry'||f.k==='hmg'){hit(t,dmg,null);tracer(p.x,p.y,p.z,t.x+rnd(-.4,.4),ty,t.z,f.k==='hmg'?520:460,f.k==='hmg'?.32:.2,0);muzzle(p.x,p.y,p.z,f.k==='hmg'?1.4:.9);if(Math.random()<.3)dust(t.x,.3,t.z,.6,1);}
  else if(f.k==='mortar'){projectile({k:'shell',x0:p.x,y0:p.y,z0:p.z,x1:t.x+rnd(-2,2),y1:0,z1:t.z+t.sp*1.6,dur:1.6,arc:38,dmg,r:f.spec.splash,owner:null,big:1});muzzle(p.x,p.y,p.z,1.5);PS.emit(p.x,p.y,p.z,0,4,0,1.5,2,6,.8,.78,.74,.6);}
  else if(f.k==='howitzer'){projectile({k:'shell',x0:p.x,y0:p.y,z0:p.z,x1:t.x,y1:0,z1:t.z+t.sp*1.4,dur:1.4,arc:30,dmg,r:f.spec.splash,owner:null,big:2});muzzle(p.x,p.y,p.z,4);for(let i=0;i<8;i++)PS.emit(p.x,p.y,p.z,rnd(-4,4),rnd(1,5),rnd(-6,0),rnd(1.5,3),3,10,.82,.8,.76,.7);G.shake=Math.max(G.shake,.25);}
  else{projectile({k:'rocket',x0:p.x,y0:p.y,z0:p.z,x1:t.x+rnd(-4,4),y1:0,z1:t.z+rnd(-4,4)+t.sp,dur:1.5,arc:22,dmg,r:f.spec.splash,owner:null,big:1.3});muzzle(p.x,p.y,p.z,1.6);}
  return t;}
function updFixed(dt){for(const f of FIXED){fireFixed(f,dt);const on=fixedActive(f);if(!on){f.head.rotation.y+=(0-f.head.rotation.y)*dt;}}}
/* ============================ PRESENTES (dano fixo por faixa; efeitos por cima) ============================ */
const GQ=[];   // fila de ataques de presente (espaça os efeitos no tempo)
function giftAttack(p,tier,count,comboN){const dmgTot=tier.dmg*count;const k=tier.k;const owner=p;const W=SCN.WALL;
  addXP(p,0);G.flash=Math.max(G.flash,.25+k*.12);G.flashC=tier.c;
  if(k===0)camEvent(0,40,-50,3,2);else if(k===1)camEvent(0,0,-80,3,2);
  if(k===0){// .50 do parapeito: liga as super metralhadoras por uns segundos + rajada pesada
    for(const f of FIXED)if(f.k==='hmg')f.temp=Math.max(f.temp,G.time+6+Math.min(10,count*.5));
    const shots=Math.min(40,8+count*2),per=dmgTot/shots;for(let i=0;i<shots;i++)GQ.push({t:G.time+i*.07,fn:()=>{const f=pick(FIXED.filter(f=>f.k==='hmg'));const t=shootFixed(f,0);if(t){hit(t,per,owner);}else{}}});}
  else if(k===1){// barragem de morteiros / lança-granadas
    const n=Math.min(30,8+count*2),per=dmgTot/n;for(let i=0;i<n;i++)GQ.push({t:G.time+i*.18,fn:()=>{const t=pickTarget(0,0,-60,999),f=pick(FIXED.filter(f=>f.k==='mortar'));const p0=tipWorld(f);
      const x=t?t.x+rnd(-4,4):rnd(-50,50),z=t?t.z+rnd(-4,4)+t.sp:rnd(-200,-90);projectile({k:'shell',x0:p0.x,y0:p0.y,z0:p0.z,x1:x,y1:0,z1:z,dur:1.3,arc:34,dmg:per,r:7,owner,big:1.1});sfx('mortar');muzzle(p0.x,p0.y,p0.z,2);}});}
  else if(k===2){// obuseiros + mísseis anticarro + campo minado
    for(const f of FIXED)if(f.k==='howitzer')f.temp=Math.max(f.temp,G.time+10);
    const nh=6,nm=6,share=dmgTot/3;for(let i=0;i<nh;i++)GQ.push({t:G.time+i*.35,fn:()=>{const f=pick(FIXED.filter(f=>f.k==='howitzer'));const t=pickTarget(0,0,-80,999);const p0=tipWorld(f);
      f.head.rotation.y=t?Math.atan2(-(t.x-f.x),-(t.z-f.z)):0;projectile({k:'shell',x0:p0.x,y0:p0.y,z0:p0.z,x1:t?t.x:rnd(-40,40),y1:0,z1:t?t.z+t.sp:rnd(-220,-100),dur:1.2,arc:28,dmg:share/nh,r:10,owner,big:2.2});sfx('howitzer');muzzle(p0.x,p0.y,p0.z,4);G.shake=Math.max(G.shake,.4);}});
    for(let i=0;i<nm;i++)GQ.push({t:G.time+.2+i*.25,fn:()=>{const t=pickTarget(0,0,-60,999);const sx=rnd(-60,60);projectile({k:'missile',x0:sx,y0:SCN.WALL.t2+4,z0:-24,x1:t?t.x:rnd(-40,40),y1:1,z1:t?t.z:rnd(-200,-90),dur:.9,arc:10,dmg:share/nm,r:7,owner,big:1.4});sfx('rocket');}});
    GQ.push({t:G.time+1.6,fn:()=>{mineField(share,owner);}});camEvent(0,0,-160,2.8,2);}
  else if(k===3){// bateria completa: obuseiros, foguetes, drones e holofotes
    for(const f of FIXED)if(f.floor>=2)f.temp=Math.max(f.temp,G.time+15);for(const s of W3.spots){s.cone.visible=true;s.on=G.time+9;}
    const share=dmgTot/4;const nr=24;for(let i=0;i<nr;i++)GQ.push({t:G.time+i*.11,fn:()=>{const f=pick(FIXED.filter(f=>f.k==='mlrs'));const p0=tipWorld(f);const t=pickTarget(0,0,-60,999);
      projectile({k:'rocket',x0:p0.x,y0:p0.y,z0:p0.z,x1:(t?t.x:rnd(-50,50))+rnd(-6,6),y1:0,z1:(t?t.z:rnd(-250,-100))+rnd(-6,6),dur:1.4,arc:30,dmg:share/nr,r:7,owner,big:1.3});sfx('rocket');}});
    for(let i=0;i<6;i++)GQ.push({t:G.time+.5+i*.5,fn:()=>{const f=pick(FIXED.filter(f=>f.k==='howitzer'));const p0=tipWorld(f);const t=pickTarget(0,0,-60,999);projectile({k:'shell',x0:p0.x,y0:p0.y,z0:p0.z,x1:t?t.x:rnd(-40,40),y1:0,z1:t?t.z:rnd(-200,-100),dur:1.2,arc:28,dmg:share/6,r:10,owner,big:2.2});sfx('howitzer');G.shake=Math.max(G.shake,.4);}});
    for(let i=0;i<4;i++)GQ.push({t:G.time+.3+i*.4,fn:()=>{launchDrone(share/4,owner);}});
    GQ.push({t:G.time+1,fn:()=>{const t=pickTarget(0,0,-60,999);damageArea(t?t.x:0,t?t.z:-120,18,share,owner);}});
    banner('🔦 HOLOFOTES LIGADOS · BATERIA COMPLETA','#6fd0ff',2.4);camEvent(0,0,-140,3.2,2);}
  else{// supremo: chuva de foguetes + ataque aéreo + câmera lenta
    G.slow=.35;G.slowT=2.6;G.flash=1;const share=dmgTot/2;const nr=46;for(let i=0;i<nr;i++)GQ.push({t:G.time+.4+i*.06,fn:()=>{const x=rnd(-60,60),z=rnd(-330,-70);const t=pickTarget(0,0,-60,999);
      const tx=t&&Math.random()<.6?t.x:x,tz=t&&Math.random()<.6?t.z:z;projectile({k:'rocket',x0:tx+rnd(-30,30),y0:160,z0:tz-120,x1:tx,y1:0,z1:tz,dur:1.1,arc:0,dmg:share/nr,r:8,owner,big:1.6});}});
    GQ.push({t:G.time+.2,fn:()=>airStrike(share,owner)});sfx('jet');banner('✈️ ATAQUE AÉREO · CHUVA DE FOGUETES','#ffd34d',3);camEvent(0,0,-170,3.8,2);}
  giftWorldFX(k);
  if(comboN>=5){G.combo={n:comboN,t:G.time,c:tier.c,p};const extra=comboN>=20?40:comboN>=15?26:comboN>=10?16:8;for(let i=0;i<extra;i++)GQ.push({t:G.time+.3+i*.05,fn:()=>{const x=rnd(-60,60),z=rnd(-260,-80);
      projectile({k:'rocket',x0:x,y0:120,z0:z-60,x1:x,y1:0,z1:z,dur:.9,arc:0,dmg:0,r:6,owner,big:1+comboN/20});}});}}
/* efeito no mundo: onda de choque em anel + coluna de luz (presentes maiores) */
function shockRing(x,z,rad,r,g,b,n){n=n||70;for(let i=0;i<n;i++){const a=i/n*6.283;PA.emit(x+Math.cos(a)*2,1.5,z+Math.sin(a)*2,Math.cos(a)*rad,rnd(1,4),Math.sin(a)*rad,rnd(.7,1),7,2,r,g,b,1);}
  for(let i=0;i<n*.5;i++){const a=rnd(0,6.283);PS.emit(x+Math.cos(a)*3,1,z+Math.sin(a)*3,Math.cos(a)*rad*.5,rnd(1,3),Math.sin(a)*rad*.5,rnd(1,1.8),4,10,.8,.72,.55,.5);}}
function lightPillar(x,z,r,g,b,h){for(let i=0;i<60;i++){PA.emit(x+rnd(-3,3),rnd(0,h||90),z+rnd(-3,3),rnd(-1,1),rnd(10,30),rnd(-1,1),rnd(.6,1.2),rnd(4,9),1,r,g,b,1);}}
function giftWorldFX(k){const t=pickTarget(0,0,-60,999),x=t?t.x:0,z=t?t.z:-150;
  if(k===2){GQ.push({t:G.time+.9,fn:()=>{shockRing(x,z,45,1,.55,.25,60);}});}
  else if(k===3){GQ.push({t:G.time+.6,fn:()=>{shockRing(x,z,55,.45,.85,1,80);lightPillar(x,z,.45,.85,1,110);}});}
  else if(k===4){for(let j=0;j<3;j++)GQ.push({t:G.time+.5+j*.45,fn:()=>{shockRing(0,-160+j*25,70+j*15,1,.82,.3,90);}});GQ.push({t:G.time+.4,fn:()=>{lightPillar(0,-160,1,.85,.35,160);fireball(0,4,-160,4,30);G.shake=Math.max(G.shake,1.4);}});}}
function mineField(dmg,owner){const n=W3.mines.length,per=dmg/n;W3.mines.forEach((m,i)=>GQ.push({t:G.time+i*.04,fn:()=>{fireball(m[0],0,m[1],1.3,7);sfx('mine');damageArea(m[0],m[1],7,per,owner);hideInst(W3.mineM,i);}}));
  GQ.push({t:G.time+n*.04+8,fn:()=>{W3.mines.forEach((m,i)=>W3.mineM.setMatrixAt(i,H.M4(m[0],.1,m[1])));W3.mineM.instanceMatrix.needsUpdate=true;}});}
function launchDrone(dmg,owner){const d=MESH.drones.find(d=>!d.on);const t=pickTarget(0,0,-60,999);if(!d){if(t)damageArea(t.x,t.z,9,dmg,owner);return;}
  d.on=true;d.m.visible=true;d.t=0;d.p0=new T.Vector3(rnd(-30,30),70,-5);d.tgt=t;d.p1=t?new T.Vector3(t.x,1,t.z):new T.Vector3(rnd(-40,40),1,rnd(-200,-90));d.dmg=dmg;d.owner=owner;}
function updDrones(dt){for(const d of MESH.drones){if(!d.on)continue;d.t+=dt/2.2;if(d.tgt&&!d.tgt.dead)d.p1.set(d.tgt.x,1,d.tgt.z);const k=Math.min(1,d.t);
    d.m.position.lerpVectors(d.p0,d.p1,k);d.m.position.y+=Math.sin(k*Math.PI)*25;d.m.rotation.y+=dt*3;PA.emit(d.m.position.x,d.m.position.y,d.m.position.z,0,0,0,.1,.8,.4,1,.3,.2,1);
    if(k>=1){d.on=false;d.m.visible=false;fireball(d.p1.x,1,d.p1.z,1.8,14);sfx('bigboom',.7);damageArea(d.p1.x,d.p1.z,9,d.dmg,d.owner);}}}
function airStrike(dmg,owner){const lanes=[-30,0,30];MESH.jets.forEach((j,i)=>{j.on=true;j.m.visible=true;j.t=-i*.25;j.x=lanes[i];j.dmg=dmg/3;j.owner=owner;j.drops=0;});}
function updJets(dt){for(const j of MESH.jets){if(!j.on)continue;j.t+=dt;const k=j.t/3.2;if(k<0)continue;const z=lerp(-520,120,k),y=95-Math.sin(k*Math.PI)*25;j.m.position.set(j.x,y,z);j.m.rotation.set(-.05,Math.PI,Math.sin(j.t*2)*.1);
    PS.emit(j.x,y,z+6,0,0,0,1.2,1.5,5,.85,.85,.9,.5);
    if(z>-330&&z<-60&&j.drops<12&&Math.random()<dt*12){j.drops++;projectile({k:'bomb',x0:j.x,y0:y-1,z0:z,x1:j.x+rnd(-10,10),y1:0,z1:z+20,dur:.9,arc:0,dmg:j.dmg/12,r:11,owner:j.owner,big:2.4});}
    if(k>=1){j.on=false;j.m.visible=false;}}}
function updGQ(){for(let i=GQ.length-1;i>=0;i--){if(GQ[i].t<=G.time){const q=GQ.splice(i,1)[0];try{q.fn();}catch(e){console.error(e);}}}}
/* ============================ CÂMERA (DRONE AÉREO) ============================ */
// vista aérea estilo transmissão de futebol: drone alto atrás/acima da muralha, olhando o campo todo
// (soldados, muralha e horda). Gira 360° devagar, sempre na mesma altura. Presente tem prioridade: o drone
// desliza até o efeito, mantém a altura e volta para a vista geral.
const CAM={t:0,ev:null,front:0,fall:-1,shx:0,shy:0,init:false,p:null,f:null,fz:-150,evk:0,fov:62};
function camEvent(x,y,z,dur,prio){prio=prio||1;const e=CAM.ev;if(e&&e.prio>prio&&e.t<e.dur)return;CAM.ev={x,y,z,t:0,dur:Math.max(3,(dur||2.5)+.8),prio};}
function camFront(){let fz=-999,sum=0,n=0;for(const z of G.zs){if(z.dead)continue;if(z.z>fz)fz=z.z;if(n<40){sum+=z.z;n++;}}
  if(n===0)return -150;const avg=sum/n;return cl(lerp(fz,avg,.35),-380,-70);}
function updCam(dt){CAM.t+=dt;if(!CAM.init){CAM.init=true;CAM.p=new T.Vector3(0,190,60);CAM.f=new T.Vector3(0,0,-50);}
  let fov=62;const tp=new T.Vector3(),tf=new T.Vector3();
  if(CAM.fall>=0){CAM.fall=(performance.now()-CAM.fall0)/1000;const k=ease(Math.min(1,CAM.fall/3));tp.set(lerp(CAM.p.x,46,k),lerp(CAM.p.y,112,k),lerp(CAM.p.z,-70,k));tf.set(0,20,120);
    CAM.p.lerp(tp,1-Math.exp(-dt*2));CAM.f.lerp(tf,1-Math.exp(-dt*2));fov=70;}
  else{
    CAM.fz=lerp(CAM.fz,camFront(),1-Math.exp(-dt*.4));
    // foco: entre os soldados (frente da muralha) e a frente da horda
    const fz=cl(lerp(-90,CAM.fz,.1),-110,-90);let fx=SCN.cx(fz)*.5,fzz=fz;fx=0;
    let ek=0;if(CAM.ev){const e=CAM.ev;e.t+=dt;ek=Math.min(1,e.t/.7)*Math.min(1,Math.max(0,(e.dur-e.t)/1));if(e.t>=e.dur)CAM.ev=null;else{fx=lerp(fx,cl(e.x,-60,60),ek);fzz=lerp(fzz,cl(e.z-40,-160,-90),ek);}}
    CAM.evk=lerp(CAM.evk,ek,1-Math.exp(-dt*2.5));const E=CAM.evk;
    // drone gira 360° em volta do campo, sempre na mesma altura e no mesmo ângulo (≈80 s por volta); presente desacelera o giro
    CAM.th=((CAM.th||0)+2*Math.PI/80*dt*(1-.85*E))%(2*Math.PI);const R=lerp(105,112,E),Hh=lerp(185+Math.sin(CAM.t*2*Math.PI/37)*6,175,E);
    tp.set(fx+Math.sin(CAM.th)*R,Hh,fzz+Math.cos(CAM.th)*R);
    tf.set(fx,0,fzz);fov=lerp(70,62,E);
    const kp=1-Math.exp(-dt*(.8+1.2*E)),kf=1-Math.exp(-dt*(1.2+1.8*E));CAM.p.lerp(tp,kp);CAM.f.lerp(tf,kf);}
  CAM.fov=lerp(CAM.fov,fov,1-Math.exp(-dt*2));
  CAM.shx=(Math.random()-.5)*G.shake*1.2;CAM.shy=(Math.random()-.5)*G.shake*1.2;G.shake=Math.max(0,G.shake-dt*1.8);
  CAM3.position.set(CAM.p.x+CAM.shx,CAM.p.y+CAM.shy,CAM.p.z);CAM3.lookAt(CAM.f);if(Math.abs(CAM3.fov-CAM.fov)>.05){CAM3.fov=CAM.fov;CAM3.updateProjectionMatrix();}}
/* ============================ INSTÂNCIAS (desenha soldados e zumbis) ============================ */
const RCOL=[.62,.78,1],SCOL=[1,1,1],BCOL=[.86,.86,.8];
function drawSoldiers(){const S=allSoldiers(),m=MESH.sold;let n=0,nc=0;const gc={};for(const w of WEAPONS)gc[w.k]=0;const cap=Q.sol;
  for(const p of S){if(n>=cap)break;const dead=p.dead>0;TV.set(p.x,p.y,p.z);TE.set(dead?-1.5:0,p.yaw,0,'YXZ');TQ.setFromEuler(TE);const sc=p.floor===2?1.45:1.3;TS.set(sc,sc,sc);
    if(p.recoil){TV.x+=Math.sin(p.yaw)*p.recoil*.15;TV.z+=Math.cos(p.yaw)*p.recoil*.15;}if(dead){TV.y+=.4;}
    TM.compose(TV,TQ,TS);m.setMatrixAt(n,TM);const c=p.reinf?RCOL:p.bot?BCOL:SCOL;m.instanceColor.setXYZ(n,c[0],c[1],c[2]);
    const w=weaponOf(p.lvl),gm=MESH.guns[w.k];if(!dead){gm.setMatrixAt(gc[w.k]++,TM);}
    if(p.drop&&nc<40){TV.y+=0;TM.compose(TV,TQ,TS);MESH.chute.setMatrixAt(nc++,TM);}n++;}
  m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;for(const k in gc){MESH.guns[k].count=gc[k];MESH.guns[k].instanceMatrix.needsUpdate=true;}MESH.chute.count=nc;MESH.chute.instanceMatrix.needsUpdate=true;}
function drawZombies(dt){const mb=MESH.zb,ml=MESH.zl,mr=MESH.zr;let n=0;const cap=240;
  for(const z of G.zs){if(z.boss){drawBoss(z);continue;}if(n>=cap)break;const sc=z.t.sc;let rx=0,yy=z.y;if(z.dead){rx=-Math.min(1.5,z.dead*3);yy-=Math.max(0,z.dead-.6)*3;}
    const sw=z.state==='walk'?Math.sin(z.ph)*.6:Math.sin(G.time*8+z.ph)*.12,bob=z.state==='walk'?Math.abs(Math.cos(z.ph))*.15:0,atk=z.state==='atk'?Math.sin(G.time*9+z.ph)*.25:0;
    TV.set(z.x,yy+bob*sc,z.z);TE.set(rx+atk*.4,Math.PI+z.yaw,Math.sin(z.ph*.5)*.08,'YXZ');TQ.setFromEuler(TE);TS.setScalar(sc);TM.compose(TV,TQ,TS);mb.setMatrixAt(n,TM);
    const tn=z.t.tint,h=z.hit;mb.instanceColor.setXYZ(n,tn[0]+h,tn[1]+h*.6,tn[2]+h*.3);
    for(let k=0;k<2;k++){const side=k?1:-1,sg=k?-1:1;TL.makeRotationX(sw*sg);TO.makeTranslation(side*.35,1.9,0);TM2.copy(TM).multiply(TO).multiply(TL);(k?mr:ml).setMatrixAt(n,TM2);}
    n++;}
  for(const m of [mb,ml,mr]){m.count=n;m.instanceMatrix.needsUpdate=true;}mb.instanceColor.needsUpdate=true;}
function drawBoss(z){const b=MESH.boss;b.g.visible=true;let rx=0,y=z.y;if(z.dead){rx=-Math.min(1.5,z.dead*2);}b.g.position.set(z.x,y,z.z);b.g.rotation.set(rx,Math.PI+z.yaw,0,'YXZ');
  const sw=z.state==='walk'?Math.sin(z.ph)*.5:0;b.l1.rotation.x=sw;b.l2.rotation.x=-sw;b.g.children[0].material.emissive.setRGB(.04+z.hit*.5,.015+z.hit*.1,0);}
function updSpots(){for(const s of W3.spots){if(s.on&&G.time<s.on){s.cone.material.opacity=.12+.04*Math.sin(G.time*7);s.lamp.rotation.y=Math.sin(G.time*1.3+s.lamp.position.x)*.6;s.lamp.rotation.x=-.5;}else if(s.cone.visible){s.cone.visible=false;}}}
/* ============================ LAÇO ============================ */
let last=0;
function frame(now){requestAnimationFrame(frame);const rdt=Math.min(.05,(now-(last||now))/1000);last=now;perf(rdt);if(document.hidden)return;
  if(G.slowT>0){G.slowT-=rdt;if(G.slowT<=0)G.slow=1;}const dt=rdt*G.slow;G.time+=dt;G.rt+=rdt;
  try{const k=window.__fast||1;for(let i=0;i<k;i++){if(i){G.time+=dt;}step(dt);}}catch(e){console.error(e);}
  render(rdt);}
function step(dt){updGQ();if(G.started){updWaves(dt);if(typeof autoSim==='function')autoSim(dt);}
  ZS=G.zs.filter(z=>!z.dead);ZS.sort((a,b)=>b.z-a.z);
  updZombies(dt);for(const p of G.list)fireSoldier(p,dt);for(const b of G.bots)fireSoldier(b,dt);
  for(let i=G.reinf.length-1;i>=0;i--){const r=G.reinf[i];r.life-=dt;if(r.life<=0){dust(r.x,.5,r.z,1,3);G.reinf.splice(i,1);continue;}fireSoldier(r,dt);}
  layoutGround();updFixed(dt);updProjectiles(dt);updTracers(dt);updDrones(dt);updJets(dt);updSpots();PA.update(dt);PS.update(dt);
  if(G.crackStage>=2&&Math.random()<dt*(G.crackStage===3?6:2.5)){const x=rnd(-70,70);PS.emit(x,rnd(20,58),rnd(-30,-8),rnd(-1,1),rnd(3,6),rnd(-1,1),rnd(2,4),3,12,.2,.19,.18,.55);if(G.crackStage===3)PA.emit(x,rnd(20,58),rnd(-30,-8),0,rnd(2,4),0,.6,2,4,1,.5,.15,1);}
  if(typeof updHud==='function')updHud(dt);}
function render(rdt){updCam(rdt);drawSoldiers();drawZombies(rdt);const h=R3.domElement.height;PA.mat.uniforms.uScale.value=PS.mat.uniforms.uScale.value=h*1.2/(2*Math.tan(CAM3.fov*Math.PI/360));
  W3.radar.rotation.y+=rdt*.8;R3.render(SC3,CAM3);if(typeof drawHud==='function')drawHud();}
function initGame(){T=window.THREE;TM=new T.Matrix4();TQ=new T.Quaternion();TE=new T.Euler();TV=new T.Vector3();TS=new T.Vector3();TV2=new T.Vector3();TL=new T.Matrix4();TO=new T.Matrix4();TM2=new T.Matrix4();
  R3=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});R3.toneMapping=T.ACESFilmicToneMapping;R3.toneMappingExposure=1.08;
  R3.shadowMap.enabled=Q.sh>0;R3.shadowMap.type=T.PCFSoftShadowMap;HUDC=$('hud');HC=HUDC.getContext('2d');
  CAM3=new T.PerspectiveCamera(74,1,1,3000);
  SCN_LOAD();W3=SCN.build(R3,{shadows:Q.sh>0});SC3=W3.scene;H=W3.helpers;if(Q.sh){W3.sun.castShadow=true;W3.sun.shadow.mapSize.set(Q.sh,Q.sh);}
  PA=new Parts(1500,true);PS=new Parts(1000,false);buildGameMeshes();resize();addEventListener('resize',resize);
  resetBarriers(true);showCracks();balanceBots();requestAnimationFrame(frame);}
