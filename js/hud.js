/* =====================================================================
   DEFESA DA MURALHA — HUD (canvas 2D por cima do 3D), eventos da live, opções do painel,
   barra de teste, simulação (demo) e partida do jogo.
   Os dois cartões (faixa dos PRESENTES e cartão de quem mandou) são copiados do Guerra de Cores.
   ===================================================================== */
'use strict';
/* ============================ EVENTOS DA LIVE (vindos do live.js) ============================ */
function userOf(d){const id=String(d.uniqueId||d.userId||d.nickname||'anon');return{id:'u:'+id.toLowerCase(),name:d.nickname||d.uniqueId||'anon',photo:d.profilePictureUrl||null};}
function onChat(d){const u=userOf(d);if(u.id==='u:anon')return;const isNew=!G.players[u.id];const p=getPlayer(u);
  if(isNew)hiText(`🪖 ${p.name} entrou na defesa! · ${weaponOf(p.lvl).e} ${weaponOf(p.lvl).n}`);}
const likeQ=new Map();
function onLike(d){const u=userOf(d);if(u.id==='u:anon')return;const n=Math.min(300,Math.max(1,+d.likeCount||1));const e=likeQ.get(u.id);if(e){e.n+=n;e.u=u;}else likeQ.set(u.id,{u,n});}
setInterval(()=>{if(!likeQ.size||typeof G==='undefined'||!G.started)return;const L=[...likeQ.values()];likeQ.clear();for(const e of L)try{applyLikes(e.u,e.n);}catch(err){console.error(err);}},1000);
function applyLikes(u,n){const p=getPlayer(u);const before=p.likes;p.likes+=n;addXP(p,n*XP_LIKE);sfx('like');
  // curtida = tiro: o soldado dispara na hora (dano extra pequeno por curtida)
  p.fireT=0;const t=pickTarget(p.x,p.y,p.z,400);if(t&&!p.dead){const gy=p.y+2.6;hit(t,Math.min(n,30)*4,p);tracer(p.x,gy,p.z,t.x,1.8*t.t.sc,t.z,480,.24);}
  // curtidas chamam REFORÇOS com o nome de quem curtiu (1 a cada 10 curtidas; a 1ª leva sempre traz 1)
  const mine=G.reinf.filter(r=>r.owner===p).length;let k=Math.floor(p.likes/10)-Math.floor(before/10);if(!mine&&k<1)k=1;k=Math.min(4,k);
  if(k>0){reinforce(p,k);if(k>=3)hiText(`🪂 ${p.name} chamou um pelotão de reforço!`);}}
const STK={};   // combos do TikTok (presente em sequência): aplica AO VIVO pela diferença da contagem
function onGift(d){const u=userOf(d);if(u.id==='u:anon')return;const p=getPlayer(u);const dia=Math.max(1,+d.diamondCount||1),tier=tierOf(dia);const name=giftName(d,tier);
  const key=u.id+'|'+(d.giftId||d.giftName||dia),rc=Math.max(1,+d.repeatCount||1),streaking=Number(d.giftType)===1&&!(d.repeatEnd===true||Number(d.repeatEnd)===1);
  let s=STK[key];if(!s||s.done||rc<s.n){if(s&&s.done&&rc<=s.n&&G.time-s.t<3)return;s=STK[key]={n:0,done:false,t:G.time};const ks=Object.keys(STK);if(ks.length>200)delete STK[ks[0]];}
  const delta=rc-s.n;if(!streaking){s.done=true;}s.t=G.time;if(delta<=0)return;const prev=s.n;s.n=rc;
  p.coins+=dia*delta;addXP(p,xpGift(dia*delta));
  let combo=0;for(const th of [5,10,15,20])if(prev<th&&rc>=th)combo=th;if(rc>20&&Math.floor(prev/10)<Math.floor(rc/10))combo=Math.max(combo,Math.floor(rc/10)*10);
  giftAttack(p,tier,delta,combo);giftBanner(p,tier,rc,name);try{giftFX(p,tier,delta);}catch(e){console.error(e);}
  if(combo){banner(`${tier.e} COMBO x${combo}! · ${p.name}`,tier.c,1.8);sfx('rank');}
  hiText(`${tier.e} ${p.name}: ${tier.t}${rc>1?' x'+rc:''}`);}
function giftName(d,tier){const n=String(d.giftName||'').trim();if(!n)return tier.gift;if(/^rose$/i.test(n))return 'Rosa';return n.length>16?n.slice(0,15)+'…':n;}
function onJoin(d){if(G.time-(onJoin.t||0)<6)return;onJoin.t=G.time;const u=userOf(d);if(G.players[u.id])return;G.feed.unshift({t:G.time,txt:`👋 ${clean(u.name)} chegou · comente para entrar`});}
function onFollow(d){const u=userOf(d);hiText(`⭐ ${clean(u.name)} seguiu a live!`);const x=rnd(-40,40);for(let i=0;i<3;i++)GQ.push({t:G.time+i*.3,fn:()=>{fireball(x+rnd(-10,10),rnd(30,50),rnd(-160,-100),.8,8);}});}
function onShare(d){const u=userOf(d);hiText(`📣 ${clean(u.name)} compartilhou a live!`);}
/* ============================ ANIMAÇÃO DE PRESENTE NA TELA (todos os presentes) ============================ */
// cada presente ganha uma animação 2D por cima do jogo; quanto maior o presente, maior o show. Sem valores na tela.
const FX2={list:[],parts:[],last:0};
function giftFX(p,tier,n){const k=tier.k;const now=G.rt;
  const cur=FX2.list.find(f=>f.k===k&&now-f.t0<f.dur*.5);if(cur&&k<=1){cur.n=Math.max(cur.n,n);burst2(k,Math.min(30,6+n*2));return;}
  if(k>=3)FX2.list=FX2.list.filter(f=>f.k>=3);   // os grandes têm a tela só para eles
  FX2.list.push({k,t0:now,dur:[1.8,2.4,3,3.6,4][k],p,tier,n,col:tier.c});burst2(k,[26,40,150,90,120][k]+Math.min(60,n*4));
  if(k===4){sfx('boss');setTimeout(()=>sfx('bigboom'),600);}else if(k===3)sfx('rank');}
function burst2(k,n){const W=1080,Hh=HH,P=FX2.parts;if(P.length>700)P.splice(0,P.length-700);
  for(let i=0;i<n;i++){const o={k,life:0,rot:rnd(0,6.28),vr:rnd(-6,6)};
    if(k===0){const a=rnd(0,6.28),sp=rnd(250,900);Object.assign(o,{x:W/2,y:Hh*.42,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-200,g:700,max:rnd(1.1,1.8),sz:rnd(16,30),col:pick(['#ff5c8a','#ff8fb0','#e0335f','#ffc2d4']),sh:'petal'});}
    else if(k===1){const a=rnd(0,6.28),r=rnd(40,140);Object.assign(o,{x:W/2+Math.cos(a)*r,y:Hh*.42+Math.sin(a)*r,a,r,swirl:1,max:rnd(1.4,2.2),sz:rnd(8,18),col:pick(['#ffb02e','#ffd98a','#c77dff','#fff3c4']),sh:'spark'});}
    else if(k===2){const L=i%2===0,sp=rnd(900,1700),a=L?rnd(-1.45,-.95):rnd(-2.2,-1.7);Object.assign(o,{x:L?0:W,y:Hh*.78,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:1100,drag:.6,max:rnd(2.2,3),sz:rnd(14,24),col:pick(['#ff5c8a','#ffd34d','#5fe36a','#6fd0ff','#c77dff','#ff7a3a']),sh:'conf'});}
    else if(k===3){Object.assign(o,{x:rnd(0,W),y:rnd(-600,-40),vx:rnd(-60,60),vy:rnd(350,650),g:120,max:3.4,sz:rnd(38,58),col:'#5fbf5a',sh:'bill'});}
    else{const a=rnd(0,6.28),sp=rnd(300,1300);Object.assign(o,{x:W/2,y:Hh*.45,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:300,drag:.9,max:rnd(1.6,2.8),sz:rnd(10,22),col:pick(['#ffd34d','#fff0a8','#ffb02e','#ffffff']),sh:'spark',del:rnd(0,1.2)});}
    P.push(o);}}
function drawFX2(c){const W=1080,Hh=HH,now=G.rt,dt=Math.min(.05,Math.max(0,now-(FX2.last||now)));FX2.last=now;
  // fundo dos grandes (escurece + raios de luz girando)
  for(const f of FX2.list){const k=(now-f.t0)/f.dur;if(f.k<3||k>1)continue;const a=Math.min(1,k*6)*Math.min(1,(1-k)*4);
    c.save();c.globalAlpha=a*(f.k===4?.55:.35);c.fillStyle='#000';c.fillRect(0,0,W,Hh);c.restore();
    c.save();c.translate(W/2,Hh*.45);c.rotate((now-f.t0)*(f.k===4?.6:.9));c.globalAlpha=a*.5;const R=Hh*.9,nr=f.k===4?18:12;
    for(let i=0;i<nr;i++){c.rotate(6.283/nr);const g=c.createLinearGradient(0,0,R,0);g.addColorStop(0,hexA(f.col,.95));g.addColorStop(1,hexA(f.col,0));c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(R,-R*.09);c.lineTo(R,R*.09);c.closePath();c.fill();}
    c.restore();}
  // partículas
  const P=FX2.parts;for(let i=P.length-1;i>=0;i--){const o=P[i];if(o.del>0){o.del-=dt;continue;}o.life+=dt;if(o.life>=o.max){P.splice(i,1);continue;}
    if(o.swirl){o.a+=dt*4;o.r+=dt*260;o.x=W/2+Math.cos(o.a)*o.r;o.y=Hh*.42+Math.sin(o.a)*o.r*.8-o.life*80;}
    else{if(o.drag){o.vx*=Math.pow(o.drag,dt*3);o.vy*=Math.pow(o.drag,dt*3);}o.vy+=o.g*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;}o.rot+=o.vr*dt;
    const a=Math.min(1,(o.max-o.life)*2.5);c.save();c.globalAlpha=a;c.translate(o.x,o.y);c.rotate(o.rot);c.fillStyle=o.col;
    if(o.sh==='petal'){c.beginPath();c.ellipse(0,0,o.sz,o.sz*.55,0,0,6.283);c.fill();}
    else if(o.sh==='conf'){c.fillRect(-o.sz/2,-o.sz/4,o.sz,o.sz/2);}
    else if(o.sh==='bill'){c.fillRect(-o.sz/2,-o.sz/4,o.sz,o.sz/2);c.strokeStyle='#2f7a2c';c.lineWidth=3;c.strokeRect(-o.sz/2+4,-o.sz/4+4,o.sz-8,o.sz/2-8);c.fillStyle='#e8ffd8';c.font=`900 ${o.sz*.35}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('$',0,1);}
    else{c.globalCompositeOperation='lighter';c.beginPath();c.arc(0,0,o.sz*(1-o.life/o.max*.5),0,6.283);c.fill();}
    c.restore();}
  // ícone gigante do presente + anéis de choque + nome de quem mandou
  for(let i=FX2.list.length-1;i>=0;i--){const f=FX2.list[i],t=now-f.t0,k=t/f.dur;if(k>=1){FX2.list.splice(i,1);continue;}
    const cy=Hh*(f.k>=3?.45:.42),big=[150,180,230,270,360][f.k];
    const pop=t<.35?ease(t/.35)*1.25:t<.55?1.25-(t-.35)/.2*.25:1+Math.sin(t*6)*.04,out=Math.min(1,(f.dur-t)/.5),s=pop*(.6+.4*out);
    for(let r=0;r<(f.k>=2?3:2);r++){const rt=t-r*.18;if(rt<0||rt>1.1)continue;const rk=rt/1.1;c.save();c.globalAlpha=(1-rk)*.9;c.strokeStyle=f.col;c.lineWidth=(f.k+2)*6*(1-rk)+2;c.beginPath();c.arc(W/2,cy,big*.4+rk*(W*.55),0,6.283);c.stroke();c.restore();}
    c.save();c.globalAlpha=out;c.translate(W/2,cy);if(f.k===4&&t<1.2)c.translate(rnd(-8,8),rnd(-8,8));c.scale(s,s);
    c.shadowColor=f.col;c.shadowBlur=60;c.font=`${big}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(f.tier.e,0,0);c.restore();
    if(f.k>=2){const ty=cy+big*.62;c.save();c.globalAlpha=out*Math.min(1,t*3);txt(c,f.tier.t,W/2,ty,f.k===4?64:48,f.col,'center',900);txt(c,fit(c,String(f.p&&f.p.name||''),900,34),W/2,ty+(f.k===4?62:52),34,'#fff','center',800);c.restore();}}}
/* ============================ ANÚNCIOS ============================ */
function banner(txt,c,life){G.banner={txt,c:c||'#ffd34d',t0:G.rt,life:life||2.2};}
function hiText(t){G.hi=t;G.hiT=G.rt;}
function ranking(){return G.list.slice().sort((a,b)=>b.dmg-a.dmg||b.lvl-a.lvl||b.likes-a.likes);}
/* ---- cartão de quem mandou o presente (copiado do Guerra de Cores): atravessa a tela da ESQUERDA p/ DIREITA em 10 s; até 3 faixas ---- */
const GBQ=[],GB_DUR=10,GB_LANES=3;
function giftBanner(p,tier,n,name){const cur=G.gbs.find(b=>b.p===p&&b.tier===tier);if(cur){cur.n=n;cur.bump=1;return;}
  const q=GBQ.find(b=>b.p===p&&b.tier===tier);if(q){q.n=n;return;}
  GBQ.push({p,tier,n,name,t:0,bump:0});GBQ.sort((a,b)=>b.tier.k-a.tier.k);if(GBQ.length>8)GBQ.length=8;}
function updGiftBanner(dt){for(const b of G.gbs){b.t+=dt;b.bump=Math.max(0,b.bump-dt*3);}G.gbs=G.gbs.filter(b=>b.t<GB_DUR);
  while(GBQ.length&&G.gbs.length<GB_LANES){const used=G.gbs.map(b=>b.lane);let l=0;while(used.includes(l))l++;
    const b=GBQ.shift();b.t=0;b.lane=l;G.gbs.push(b);sfx('giftIn',b.tier.k);}}
function updHud(dt){updGiftBanner(Math.min(dt/G.slow,.05));G.tip+=dt;}
/* ============================ DESENHO DO HUD ============================ */
function rr(x,c,y,w,h,r){x.beginPath();x.moveTo(c+r,y);x.arcTo(c+w,y,c+w,y+h,r);x.arcTo(c+w,y+h,c,y+h,r);x.arcTo(c,y+h,c,y,r);x.arcTo(c,y,c+w,y,r);x.closePath();}
function glass(c,x,y,w,h,r,a){rr(c,x,y,w,h,r);c.fillStyle=`rgba(14,10,6,${a==null?.62:a})`;c.fill();c.lineWidth=2;c.strokeStyle='rgba(255,226,170,.22)';c.stroke();}
function txt(c,s,x,y,size,col,align,weight){c.font=`${weight||800} ${size}px "Baloo 2",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;c.textAlign=align||'left';c.textBaseline='middle';c.lineWidth=Math.max(3,size/5);c.strokeStyle='rgba(0,0,0,.8)';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle=col||'#fff';c.fillText(s,x,y);}
function avatar(c,p,x,y,r,ring){c.save();c.beginPath();c.arc(x,y,r,0,7);c.closePath();c.fillStyle='#3a3a2c';c.fill();c.clip();
  if(p&&p.img){try{c.drawImage(p.img,x-r,y-r,r*2,r*2);}catch(_){}}else{c.fillStyle='#8a9066';c.beginPath();c.arc(x,y-r*.15,r*.42,0,7);c.fill();c.beginPath();c.arc(x,y+r*.95,r*.75,0,7);c.fill();}
  c.restore();if(ring){c.lineWidth=Math.max(2,r*.14);c.strokeStyle=ring;c.beginPath();c.arc(x,y,r,0,7);c.stroke();}}
function fit(c,s,max,size,weight){c.font=`${weight||800} ${size}px "Baloo 2",system-ui,sans-serif`;while(s.length>2&&c.measureText(s).width>max)s=s.slice(0,-2)+'…';return s;}
const TIPS=['💬 Comente qualquer coisa para entrar na defesa','❤️ Curtida = tiro + reforço com o seu nome','⭐ Dano e curtidas sobem a sua patente','🧱 Nível 7 sobe para a muralha · nível 13 vira Comandante'];
let _pv=null;
function drawLabels(c){if(!_pv)_pv=new THREE.Vector3();const W=1080,Hh=HH;const S=[];for(const p of G.list)if(!p.dead)S.push(p);for(const r of G.reinf)if(!r.dead)S.push(r);
  S.sort((a,b)=>(b.reinf?0:1)-(a.reinf?0:1)||b.dmg-a.dmg);let n=0;const top=ranking()[0];const seenR=new Set();
  for(const p of S){if(n>=Q.labels)break;_pv.set(p.x,p.y+(p.floor===2?6.6:6),p.z).project(CAM3);if(_pv.z>1||_pv.x<-1.05||_pv.x>1.05||_pv.y<-1||_pv.y>1)continue;
    const x=(_pv.x+1)/2*W,y=(1-_pv.y)/2*Hh;if(y>Hh-440)continue;const dist=CAM3.position.distanceTo(TV.set(p.x,p.y,p.z));const sc=cl(110/dist,.55,1.15);n++;
    if(p.reinf){if(seenR.has(p.owner))continue;seenR.add(p.owner);const k=G.reinf.filter(r=>r.owner===p.owner).length;txt(c,(k>1?'🪂'+k+' ':'')+fit(c,p.name,170*sc,Math.round(19*sc)),x,y,Math.round(19*sc),'#bfe3ff','center',800);continue;}
    const fs=Math.round(23*sc),nm=fit(c,p.name,200*sc,fs),hasA=!!p.img,ar=fs*.62;c.font=`800 ${fs}px "Baloo 2",system-ui,sans-serif`;const tw=c.measureText(nm).width,w=tw+(hasA?ar*2+10:0)+18,h=fs*1.35;
    const col=p===top?'#ffd34d':p.lvl>=NIVEL_CMD?'#ffb02e':p.lvl>=NIVEL_P2?'#9fe0ff':'#ffffff';
    rr(c,x-w/2,y-h/2,w,h,h/2);c.fillStyle='rgba(16,14,8,.62)';c.fill();c.lineWidth=2;c.strokeStyle=hexA(col,.7);c.stroke();
    if(hasA)avatar(c,p,x-w/2+ar+5,y,ar,col);txt(c,nm,x-w/2+(hasA?ar*2+12:9),y+1,fs,col,'left',800);}}
function drawHud(){const c=HC,W=1080,Hh=HH;c.setTransform(HS,0,0,HS,0,0);c.clearRect(0,0,W,Hh);
  if(G.flash>0){c.globalAlpha=Math.min(.55,G.flash*.55);c.fillStyle=G.flashC;c.fillRect(0,0,W,Hh);c.globalAlpha=1;G.flash=Math.max(0,G.flash-1/40);}
  if(G.slow<1){const g=c.createRadialGradient(W/2,Hh*.4,Hh*.25,W/2,Hh*.4,Hh*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,20,0,.5)');c.fillStyle=g;c.fillRect(0,0,W,Hh);txt(c,'⏱ CÂMERA LENTA',W/2,Hh*.17,34,'#ffd34d','center',900);}
  if(!document.body.classList.contains('is-entry'))drawLabels(c);
  // ---- topo: onda, zumbis, muralha, defensores, recorde ----
  {const g=c.createLinearGradient(0,0,0,240);g.addColorStop(0,'rgba(10,6,2,.55)');g.addColorStop(1,'rgba(10,6,2,0)');c.fillStyle=g;c.fillRect(0,0,W,240);}
  glass(c,150,22,330,92,24);txt(c,G.wave?`ONDA ${G.wave}`:'PREPARAR',176,56,44,'#ffd34d','left',900);
  const zl=G.zs.filter(z=>!z.dead).length+G.spawnQ.length;
  txt(c,G.phase==='pausa'?`próxima onda em ${Math.max(0,Math.ceil(G.phaseT))}s`:G.phase==='caiu'?'a muralha caiu':`🧟 ${zl} zumbis`,176,94,24,'#fff','left',700);
  {const x=500,w=W-24-x,f=Math.max(0,G.wallHP/G.wallMax);glass(c,x,22,w,92,24);txt(c,'🧱 MURALHA',x+22,52,28,'#fff','left',900);txt(c,Math.ceil(f*100)+'%',x+w-22,52,30,f>.5?'#9dff9a':f>.25?'#ffd34d':'#ff6a5a','right',900);
    const bx=x+22,bw=w-44,by=78,bh=22;rr(c,bx,by,bw,bh,11);c.fillStyle='rgba(255,255,255,.12)';c.fill();if(f>0){const fw=Math.max(bh,bw*f),gg=c.createLinearGradient(bx,0,bx+bw,0);
      gg.addColorStop(0,'#ff4a3a');gg.addColorStop(.45,'#ffc23a');gg.addColorStop(1,'#5fe36a');rr(c,bx,by,fw,bh,11);c.fillStyle=gg;c.fill();}
    for(const m of [.25,.5,.75]){c.fillStyle='rgba(0,0,0,.45)';c.fillRect(bx+bw*m-1.5,by,3,bh);}}
  {const hum=activeHumans().length,rf=G.reinf.length;glass(c,150,124,W-174,48,24,.5);
    txt(c,`🪖 ${hum} defensores${rf?` · 🪂 ${rf} reforços`:''}${G.bots.length?` · 🤖 ${G.bots.length} bots`:''}`,176,149,24,'#e8f0d8','left',800);
    txt(c,`🏆 Recorde: onda ${G.record}`,W-48,149,24,'#ffd34d','right',800);}
  {const i=Math.floor(G.tip/6)%TIPS.length,k=G.tip%6,a=cl(Math.min(k*3,(6-k)*3),0,1);c.globalAlpha=a;txt(c,TIPS[i],W/2,198,26,'#fff','center',800);c.globalAlpha=1;}
  // armas fixas ligadas por presente
  {const tmp=FIXED.filter(f=>!fixedPerm(f)&&G.time<f.temp);if(tmp.length){const s=Math.ceil(Math.max(...tmp.map(f=>f.temp-G.time)));txt(c,`⚡ armas pesadas ligadas por presente · ${s}s`,W/2,238,24,'#ffcf6a','center',800);}}
  if(G.phase==='caiu'){drawFall(c);return;}
  for(const b of G.gbs)drawGiftCard(c,b);
  drawFX2(c);drawBanner(c);drawCombo(c);drawBottom(c);
  if(G.hi&&G.rt-G.hiT<5){c.globalAlpha=cl(5-(G.rt-G.hiT),0,1);const y=Hh-RANK_H-150;txt(c,fit(c,G.hi,W-60,30),W/2,y,30,'#ffe48a','center',900);c.globalAlpha=1;}}
let RANK_H=430;
function drawBottom(c){const W=1080,Hh=HH,rows=5,RH=58,ph=46+rows*RH+14,py=Hh-ph-14;RANK_H=ph+110;
  {const g=c.createLinearGradient(0,py-140,0,Hh);g.addColorStop(0,'rgba(10,6,2,0)');g.addColorStop(.35,'rgba(10,6,2,.55)');g.addColorStop(1,'rgba(10,6,2,.8)');c.fillStyle=g;c.fillRect(0,py-140,W,Hh-py+140);}
  // faixa dos PRESENTES (copiada do Guerra de Cores): cada presente na sua caixinha, passando da ESQUERDA p/ DIREITA, 10 s para cruzar; uma onda e 30 s de pausa
  {const TW=250,TH=70,step=W/2,N=TIERS.length,sp=(W+TW)/10,y=py-TH-14,run=(W+TW+(N-1)*step)/sp,cyc=run+30,t=G.rt%cyc;
   c.save();c.beginPath();c.rect(0,y-4,W,TH+8);c.clip();
   for(let i=0;i<N&&t<run;i++){const g=TIERS[i],x=-TW+sp*t-i*step;if(x>W||x+TW<0)continue;const on=G.gbs.some(b=>b.tier===g);
     rr(c,x,y,TW,TH,16);c.fillStyle=on?hexA(g.c,.27+.12*Math.sin(G.rt*8)):'rgba(10,12,30,.51)';c.fill();c.lineWidth=on?3:2;c.strokeStyle=on?g.c:hexA(g.c,.7);c.stroke();
     txt(c,g.e,x+36,y+TH/2+2,40,'#fff','center');txt(c,fit(c,g.gift,TW-80,21,900),x+68,y+23,21,on?'#fff':g.c,'left',900);txt(c,g.act,x+68,y+50,18,'#fff','left',700);}
   c.restore();}
  glass(c,18,py,W-36,ph,22,.66);txt(c,'🏅 DEFENSORES',42,py+26,26,'#ffd34d','left',900);txt(c,'patente',560,py+26,20,'#cdbf9a','left',700);txt(c,'dano',W-46,py+26,20,'#cdbf9a','right',700);
  const R=ranking().slice(0,rows);
  if(!R.length){txt(c,'💬 Comente para entrar na defesa da muralha!',W/2,py+46+RH*1.5,28,'#fff','center',800);return;}
  R.forEach((p,i)=>{const y=py+46+i*RH,cy=y+RH/2;if(i%2===0){rr(c,28,y+3,W-56,RH-6,14);c.fillStyle='rgba(255,230,180,.05)';c.fill();}
    txt(c,['🥇','🥈','🥉'][i]||String(i+1),58,cy,i<3?30:26,'#ffd34d','center',900);avatar(c,p,108,cy,22,i===0?'#ffd34d':'#cdbf9a');
    txt(c,fit(c,p.name,390,27),142,cy,27,'#fff','left',800);txt(c,fit(c,`${weaponOf(p.lvl).e} ${patente(p.lvl)} · nv ${p.lvl}`,360,21,700),560,cy,21,p.lvl>=NIVEL_CMD?'#ffb02e':p.lvl>=NIVEL_P2?'#9fe0ff':'#e8dcc0','left',700);
    txt(c,fmtN(p.dmg),W-46,cy,27,'#ffe48a','right',900);});}
function drawGiftCard(c,b){if(!b.p)return;const col=b.tier.c,t=b.t,W=1080;
  const PW=440,PH=86,x=-PW+(W+PW)*(t/GB_DUR),y=318+b.lane*(PH+12),sc=1+b.bump*.08;
  c.save();c.translate(x+PW/2,y);c.scale(sc,sc);const x0=-PW/2;
  const g=c.createLinearGradient(x0,0,-x0,0);g.addColorStop(0,hexA(col,.92));g.addColorStop(.42,'rgba(18,14,8,.9)');g.addColorStop(1,'rgba(18,14,8,.75)');
  rr(c,x0,-PH/2,PW,PH,PH/2);c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle=col;c.stroke();
  const ax=x0+PH/2,ar=34;avatar(c,b.p,ax,0,ar,col);const tx=ax+ar+14;
  txt(c,fit(c,String(b.p.name||'?'),250,26),tx,-15,26,'#fff','left',900);txt(c,fit(c,b.tier.e+' '+b.name,250,22),tx,17,22,col,'left',800);
  if(b.n>1)txt(c,'x'+b.n,-x0-22,2,46,'#fff','right',900);
  c.restore();}
function drawBanner(c){const b=G.banner;if(!b)return;const W=1080,k=G.rt-b.t0;if(k>b.life){G.banner=null;return;}const s=k<.25?ease(k/.25)*1.1:k<.4?1.1-(k-.25)/.15*.1:1;
  c.globalAlpha=cl((b.life-k)*3,0,1);c.save();c.translate(W/2,HH*.34);c.scale(s,s);c.font='900 50px "Baloo 2",system-ui,sans-serif';const tw=c.measureText(b.txt).width,fsz=Math.min(50,50*980/Math.max(1,tw)),w=Math.min(1060,tw*fsz/50+160);
  const g=c.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.18,'rgba(16,10,4,.86)');g.addColorStop(.82,'rgba(16,10,4,.86)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-w/2,-50,w,100);
  c.fillStyle=b.c;c.fillRect(-w*.35,-52,w*.7,3);c.fillRect(-w*.35,49,w*.7,3);txt(c,b.txt,0,2,fsz,b.c,'center',900);c.restore();c.globalAlpha=1;}
function drawCombo(c){const cb=G.combo;if(!cb)return;const k=G.time-cb.t;if(k>2.2){G.combo=null;return;}const W=1080,s=k<.2?ease(k/.2)*1.25:1.25-Math.min(.25,(k-.2));
  c.globalAlpha=cl((2.2-k)*2.5,0,1);c.save();c.translate(W/2,HH*.47);c.scale(s,s);txt(c,`x${cb.n}`,0,0,cb.n>=20?150:cb.n>=15?130:cb.n>=10?116:100,'#fff','center',900);
  txt(c,'COMBO',0,cb.n>=15?82:70,40,cb.c,'center',900);c.restore();c.globalAlpha=1;}
function drawFall(c){const W=1080,Hh=HH;c.fillStyle='rgba(12,4,2,.62)';c.fillRect(0,0,W,Hh);const cy=Hh*.33;
  txt(c,'A MURALHA CAIU',W/2,cy-40,84,'#ff6a4a','center',900);txt(c,`na onda ${G.fallWave}`,W/2,cy+40,54,'#ffd34d','center',900);
  txt(c,`🏆 Recorde: onda ${G.record}${G.recordName?' · '+G.recordName:''}`,W/2,cy+110,32,'#fff','center',800);
  if(G.fallRec)txt(c,'NOVO RECORDE!',W/2,cy+160,36,'#7dff9a','center',900);
  const top=G.fallTop;if(top.length){txt(c,'MELHORES DEFENSORES',W/2,cy+232,30,'#cdbf9a','center',900);
    top.forEach((p,i)=>{const x=W/2+(i-(top.length-1)/2)*320,y=cy+350;avatar(c,p,x,y,i===0?74:58,i===0?'#ffd34d':'#cdbf9a');
      txt(c,(['🥇','🥈','🥉'][i])+' '+fit(c,p.name,280,28),x,y+(i===0?108:92),28,'#fff','center',800);txt(c,patente(p.lvl),x,y+(i===0?144:128),22,'#ffd34d','center',700);txt(c,fmtN(p.dmg)+' de dano',x,y+(i===0?176:160),22,'#e8dcc0','center',700);});}
  txt(c,`Nova defesa em ${Math.max(0,Math.ceil(G.fallT))} s…`,W/2,Hh-160,34,'#fff','center',800);}
/* ============================ OPÇÕES DO PAINEL ============================ */
function syncPanel(){const s=(id,v)=>{const e=$(id);if(e)e.checked=v;};s('botsOn',SET.bots);s('sfxOn',SET.efeitos!==false);s('musOn',SET.musica);s('sCam',SET.cam);s('sFrente',SET.frente);s('demo',G.auto);
  $('vol').value=Math.round(SET.vol*100);$('sQ').value=SET.q;}
function bindPanel(){$('botsOn').addEventListener('change',e=>{SET.bots=e.target.checked;saveSet();balanceBots();});
  $('sfxOn').addEventListener('change',e=>{SET.efeitos=e.target.checked;saveSet();setVol();});$('musOn').addEventListener('change',e=>{SET.musica=e.target.checked;saveSet();setVol();});
  $('vol').addEventListener('input',e=>{SET.vol=+e.target.value/100;SET.som=true;saveSet();audioUnlock();setVol();});
  $('sQ').addEventListener('change',e=>{SET.q=e.target.value;QUAL.idx=SET.q==='auto'?0:+SET.q;saveSet();applyQuality();});
  $('sCam').addEventListener('change',e=>{SET.cam=e.target.checked;saveSet();});$('sFrente').addEventListener('change',e=>{SET.frente=e.target.checked;saveSet();});
  $('demo').addEventListener('change',e=>{G.auto=e.target.checked;});
  $('resetBtn').addEventListener('click',()=>{if(!confirm('Recomeçar a defesa do zero (onda 1, muralha nova)?'))return;togglePanel(false);restartGame();});
  $('resetRec').addEventListener('click',()=>{if(!confirm('Zerar o recorde e as patentes de todos?'))return;G.record=0;G.recordName='';try{localStorage.removeItem(PFX+'-recorde');localStorage.removeItem(PFX+'-recorde-nome');}catch(_){}
    for(const p of G.list){p.lvl=1;p.xp=0;p.dmg=0;p.kills=0;placeSoldier(p,true);}G.p2On=false;G.topOn=false;G.maxLvl=1;});
  document.querySelectorAll('[data-tb]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();audioUnlock();testKey(b.getAttribute('data-tb'));}));
  $('tbHide').addEventListener('click',e=>{e.preventDefault();document.body.classList.toggle('tb-min');});}
/* ============================ TESTE (eventos falsos pelo MESMO caminho da live) ============================ */
const NOMES=['ana_bela','lucas.gamer','Mari🌸','joaozinho','bia_lima','Pedro_BR','Duda','rafa.s','Lari✨','gui_top','Juninho','Sargento Zé','Thiago','Nanda','Vitor','Luana','Caio','Isa','Davi','Clara','Edinho','Brayan','Kaio','Gabi'];
let fakeN=0;function fakeU(){const n=fakeN++;const nm=NOMES[n%NOMES.length]+(n>=NOMES.length?(n/NOMES.length|0):'');return{uniqueId:'teste_'+n,nickname:nm,_sim:true};}
function fakeJoined(){const L=G.list;if(!L.length||Math.random()<.15)return fakeU();const p=pick(L);return{uniqueId:p.id.slice(2),nickname:p.name,_sim:true};}
function fakeGift(name,dia,n,streak){const u=fakeJoined();if(!streak){DDM_LIVE.onGift(Object.assign({giftName:name,diamondCount:dia,repeatCount:n||1,repeatEnd:true,giftType:1},u));return;}
  let i=0;(function tick(){i++;DDM_LIVE.onGift(Object.assign({giftName:name,diamondCount:dia,repeatCount:i,repeatEnd:i===n,giftType:1},u));if(i<n)setTimeout(tick,110);})();}
function testKey(k){if(!G.started)return;
  if(k==='j')onChat(Object.assign({comment:'entrar'},fakeU()));
  else if(k==='p'){for(let i=0;i<10;i++)onChat(Object.assign({comment:'bora'},fakeU()));}
  else if(k==='l')onLike(Object.assign({likeCount:50},fakeJoined()));
  else if(k==='1')fakeGift('Rose',1,1);else if(k==='2')fakeGift('Perfume',20,1);else if(k==='3')fakeGift('Confetti',100,1);else if(k==='4')fakeGift('Money Gun',500,1);else if(k==='5')fakeGift('Lion',29999,1);
  else if(k==='c5')fakeGift('Rose',1,5,true);else if(k==='c10')fakeGift('Rose',1,10,true);else if(k==='c15')fakeGift('Perfume',20,15,true);else if(k==='c20')fakeGift('Rose',1,20,true);
  else if(k==='b'){const F=firepower();spawnZombie('chefe',HORDA*F*14*1.25);}
  else if(k==='w'){hitWall(G.wallMax*.26,{x:rnd(-40,40)});}
  else if(k==='f'){G.wallHP=1;hitWall(10,{x:0});}
  else if(k==='n'){G.spawnQ.length=0;for(const z of G.zs)z.dead=z.dead||.001;G.phase='pausa';G.phaseT=.5;}
  else if(k==='u'){const p=G.list.length?ranking()[0]||G.list[0]:getPlayer(userOf(fakeU()));addXP(p,xpFor(p.lvl+1)-p.xp+1);}
  else if(k==='a'){G.auto=!G.auto;$('demo').checked=G.auto;$('demo').dispatchEvent(new Event('change'));}}
function autoSim(dt){if(!G.auto||G.phase==='caiu')return;G.autoT-=dt;if(G.autoT>0)return;G.autoT=rnd(.4,1.2);const r=Math.random(),hum=G.list.length;
  if(r<.28||hum<6)onChat(Object.assign({comment:pick(['entrar','bora defender','💪','salve'])},hum>22?fakeJoined():fakeU()));
  else if(r<.75)onLike(Object.assign({likeCount:ri(1,12)},fakeJoined()));
  else if(r<.93)fakeGift('Rose',1,Math.random()<.2?ri(5,12):1,true);
  else if(r<.985)fakeGift(pick(['Perfume','Doughnut']),20,1);
  else fakeGift('Confetti',100,1);}
/* ============================ PARTIDA ============================ */
function start(){if(G.started)return;G.started=true;G.phase='pausa';G.phaseT=4;banner('🛡️ DEFENDAM A MURALHA!','#ffd34d',2.6);}
window.DDM={onChat,onLike,onGift,onJoin,onFollow,onShare,testKey,start,syncPanel};
function boot(){try{initGame();bindPanel();syncPanel();$('load').hidden=true;window.__ddmReady=true;}catch(e){console.error(e);const b=$('err');b.hidden=false;b.textContent='Erro: '+(e.message||e);}}
if(window.THREE)boot();else addEventListener('three-ready',boot,{once:true});
