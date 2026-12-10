/* Defesa da Muralha — SOM: tudo sintetizado em WebAudio (mesmo motor do Guerra de Cores: compressor + limitador + reverb).
   Música de fundo em loop (tensa, marcial) + efeitos: tiros, metralhadoras, morteiro, obuseiro, foguetes, explosões, zumbis, sirene. */
'use strict';
let AC=null,OUT,BUS,MUS,REV,NOISE;const SFXT={};
function audioUnlock(){if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'});}catch(e){return;}
  OUT=AC.createGain();const lim=AC.createDynamicsCompressor();lim.threshold.value=-4;lim.ratio.value=18;lim.attack.value=.002;lim.release.value=.15;
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;comp.knee.value=10;
  BUS=AC.createGain();BUS.connect(comp);comp.connect(lim);lim.connect(OUT);OUT.connect(AC.destination);
  MUS=AC.createGain();MUS.gain.value=.0001;MUS.connect(comp);
  REV=AC.createConvolver();const n=AC.sampleRate*1.8|0,b=AC.createBuffer(2,n,AC.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.8);}
  REV.buffer=b;const rg=AC.createGain();rg.gain.value=.25;REV.connect(rg);rg.connect(comp);
  const L=AC.sampleRate*2,nb=AC.createBuffer(1,L,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<L;i++)nd[i]=Math.random()*2-1;NOISE=nb;
  setVol();musicStart();}
function setVol(){if(!AC)return;const t=AC.currentTime;OUT.gain.setTargetAtTime(SET.som?SET.vol:0,t,.05);MUS.gain.setTargetAtTime(SET.musica?.38:0.0001,t,.3);BUS.gain.setTargetAtTime(SET.efeitos===false?0:1,t,.05);}
function dst(g,rev){const x=AC.createGain();x.gain.value=g;x.connect(BUS);if(rev){const s=AC.createGain();s.gain.value=rev;x.connect(s);s.connect(REV);}return x;}
function tone(type,f0,f1,t,dur,peak,to,a){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(a||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(to);o.start(t);o.stop(t+dur+.05);}
function noise(t,dur,peak,type,f0,f1,q,to,a){const s=AC.createBufferSource();s.buffer=NOISE;s.loop=true;const f=AC.createBiquadFilter();f.type=type;f.Q.value=q||1;
  f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=AC.createGain();
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(a||.01));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(to);s.start(t,Math.random());s.stop(t+dur+.05);}
// limita repetição do mesmo som (live com muitos eventos não pode virar barulho)
const GAP={rifle:.09,shotgun:.14,lmg:.07,gl:.15,flame:.18,bazooka:.2,sentry:.08,hmg:.06,mortar:.25,howitzer:.35,rocket:.08,boom:.07,bigboom:.18,zombie:.7,brute:.9,hit:.12,join:.12,like:.12,drop:.3,giftIn:.3,crack:.5,wallhit:.4,mine:.06};
function sfx(name,arg){if(!AC||!SET.som||AC.state!=='running')return;const now=AC.currentTime,gap=GAP[name]||.05;
  if(SFXT[name]&&now-SFXT[name]<gap)return;SFXT[name]=now;const t=now+.01,v=arg==null?1:arg;
  switch(name){
  case 'rifle':{const d=dst(.16*v,.12);noise(t,.07,.5,'bandpass',2200,900,1.2,d,.001);tone('square',160,60,t,.06,.3,d);break;}
  case 'shotgun':{const d=dst(.24*v,.18);noise(t,.18,.7,'lowpass',3000,300,.8,d,.001);tone('sine',120,45,t,.16,.5,d);break;}
  case 'lmg':case 'sentry':case 'hmg':{const d=dst((name==='hmg'?.2:.12)*v,.1);const k=name==='hmg'?3:2;for(let i=0;i<k;i++){noise(t+i*.05,.05,.6,'bandpass',name==='hmg'?1200:1900,500,1.3,d,.001);tone('square',name==='hmg'?110:150,50,t+i*.05,.05,.3,d);}break;}
  case 'gl':{const d=dst(.22*v,.15);tone('sine',300,120,t,.12,.4,d);noise(t,.1,.4,'bandpass',900,300,1,d,.002);break;}
  case 'flame':{const d=dst(.16*v,.1);noise(t,.35,.5,'lowpass',900,400,.7,d,.05);noise(t,.3,.2,'bandpass',2500,1200,1,d,.05);break;}
  case 'bazooka':case 'rocket':{const d=dst((name==='bazooka'?.3:.18)*v,.2);noise(t,.45,.6,'bandpass',600,2600,1.2,d,.02);tone('sawtooth',90,40,t,.3,.2,d);break;}
  case 'mortar':{const d=dst(.3*v,.25);tone('sine',180,60,t,.15,.6,d);noise(t,.12,.5,'lowpass',1400,200,1,d,.001);break;}
  case 'howitzer':{const d=dst(.55*v,.45);tone('sine',70,26,t,.9,1,d,.002);noise(t,.7,.9,'lowpass',1500,60,.8,d,.001);noise(t,.06,.5,'highpass',2500,0,1,d,.001);break;}
  case 'boom':{const d=dst(.34*v,.3);tone('sine',100+Math.random()*30,30,t,.5,.8,d,.003);noise(t,.45,.7,'lowpass',2000,120,1,d,.003);break;}
  case 'bigboom':{const d=dst(.7*v,.5);tone('sine',60,20,t,1.4,1,d,.003);noise(t,1.2,.9,'lowpass',1800,50,.8,d,.003);noise(t,.15,.5,'highpass',3000,0,1,d,.001);tone('sawtooth',45,25,t,1,.3,d,.01);break;}
  case 'mine':{const d=dst(.28*v,.2);tone('sine',140,40,t,.35,.7,d,.002);noise(t,.3,.6,'lowpass',2400,150,1,d,.002);break;}
  case 'jet':{const d=dst(.5,.4);noise(t,3,.6,'bandpass',300,2400,.6,d,1);noise(t+1,2,.4,'highpass',2000,600,1,d,.5);break;}
  case 'siren':{const d=dst(.22,.3);for(let i=0;i<3;i++){tone('sawtooth',420,780,t+i*.9,.45,.2,d,.05);tone('sawtooth',780,420,t+i*.9+.45,.45,.2,d,.02);}break;}
  case 'zombie':{const d=dst(.16,.35);const f=90+Math.random()*50;tone('sawtooth',f,f*.7,t,.9,.25,d,.1);noise(t,.8,.2,'bandpass',500,300,4,d,.1);break;}
  case 'brute':{const d=dst(.3,.4);tone('sawtooth',60,40,t,1.2,.4,d,.1);noise(t,1,.3,'bandpass',300,180,3,d,.1);break;}
  case 'boss':{const d=dst(.6,.6);tone('sawtooth',48,30,t,2.4,.5,d,.2);tone('square',72,50,t,2,.18,d,.2);noise(t,2,.5,'bandpass',260,120,2,d,.3);tone('sine',36,24,t,2.5,.8,d,.1);break;}
  case 'wallhit':{const d=dst(.3,.2);tone('sine',80,40,t,.25,.6,d);noise(t,.2,.4,'lowpass',700,120,1,d);break;}
  case 'crack':{const d=dst(.6,.5);noise(t,.5,.9,'highpass',1500,400,1,d,.002);tone('sine',55,25,t,1.2,.9,d);noise(t+.1,1.2,.5,'lowpass',500,60,1,d,.05);break;}
  case 'fall':{const d=dst(.9,.6);tone('sine',40,18,t,3.5,1,d,.05);noise(t,3.2,.9,'lowpass',600,40,.7,d,.05);noise(t+.3,2.5,.5,'bandpass',300,90,1,d,.2);break;}
  case 'join':{const d=dst(.22,.25);tone('sine',520,780,t,.12,.6,d);tone('sine',780,1170,t+.07,.14,.5,d);break;}
  case 'like':{const d=dst(.1,.2);tone('sine',1200,1500,t,.08,.4,d);break;}
  case 'drop':{const d=dst(.2,.3);tone('triangle',900,500,t,.25,.3,d);noise(t,.3,.15,'highpass',3000,6000,1,d,.05);break;}
  case 'levelup':{const d=dst(.3,.4);[392,494,587,784,988].forEach((f,i)=>{tone('sawtooth',f,f*1.01,t+i*.06,.22,.16,d,.01);tone('sine',f*2,f*2,t+i*.06,.25,.18,d);});break;}
  case 'rank':{const d=dst(.45,.5);[523,659,784,1047].forEach((f,i)=>{tone('sawtooth',f,f,t+i*.09,.5,.18,d,.02);tone('square',f/2,f/2,t+i*.09,.4,.07,d);});tone('sine',70,40,t,.6,.6,d);break;}
  case 'activate':{const d=dst(.4,.4);tone('square',220,440,t,.3,.15,d);tone('square',330,660,t+.15,.3,.15,d);noise(t,.5,.2,'bandpass',800,3000,1,d,.1);break;}
  case 'giftIn':{const d=dst(.4,.5),lv=arg||0;noise(t,.4,.3,'bandpass',800,5000,1,d,.15);const base=[659,784,880,988,1047][lv]||784;[1,1.25,1.5,2].forEach((m,i)=>tone('triangle',base*m,base*m,t+.12+i*.06,.4,.2,d));if(lv>=2)tone('sine',80,45,t,.6,.6,d);break;}
  case 'wave':{const d=dst(.5,.5);[262,330,392,523].forEach((f,i)=>tone('sawtooth',f,f,t+i*.12,.45,.16,d,.02));tone('sine',65,40,t,.8,.6,d);break;}
  case 'win':{const d=dst(.45,.55);const seq=[523,523,523,659,784,659,784,1047];seq.forEach((f,i)=>{tone('sawtooth',f,f,t+i*.13,.3,.18,d,.01);tone('sine',f*2,f*2,t+i*.13,.35,.1,d);});break;}
  case 'lose':{const d=dst(.5,.55);[392,349,311,262,196].forEach((f,i)=>{tone('sawtooth',f,f*.98,t+i*.3,.6,.18,d,.03);tone('sine',f/2,f/2,t+i*.3,.6,.2,d);});break;}
  case 'tick':{const d=dst(.18,0);tone('square',1000,1000,t,.05,.3,d);break;}
  }}
/* ---------- música: loop tenso em ré menor com tambor marcial ---------- */
const MUSIC={on:false,next:0,step:0};
function musicStart(){if(MUSIC.on)return;MUSIC.on=true;MUSIC.next=AC.currentTime+.2;setInterval(musicTick,120);}
function musicTick(){if(!AC||AC.state!=='running')return;const spb=60/104/2;
  const CH=[[146.8,174.6,220],[116.5,146.8,174.6],[130.8,164.8,196],[110,138.6,164.8]];
  while(MUSIC.next<AC.currentTime+.4){const t=MUSIC.next,s=MUSIC.step,bar=(s>>3)%4,ch=CH[bar],i=s%8;
    if(i===0){for(const f of ch){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=700;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.4);g.gain.exponentialRampToValueAtTime(.0001,t+spb*8);o.connect(fl);fl.connect(g);g.connect(MUS);o.start(t);o.stop(t+spb*8+.1);}
      tone('sine',ch[0]/2,ch[0]/2,t,spb*3,.4,MUS,.01);}
    if(i===4)tone('sine',ch[0]/2,ch[0]/2,t,spb*3,.3,MUS,.01);
    if(i===0||i===3||i===6)tone('sine',95,38,t,.25,.5,MUS,.002);                     // tambor grave
    if(i===2||i===6)noise(t,.09,.18,'bandpass',1800,900,1.5,MUS,.002);                // caixa
    if(i%2===1)noise(t,.04,.05,'highpass',7000,0,1,MUS,.002);
    if(bar===3&&i>=4)noise(t,.06,.12,'bandpass',1600,800,1.5,MUS,.002);               // rufar
    const arp=[0,2,1,2,0,2,1,2][i];tone('triangle',ch[arp]*2,ch[arp]*2,t,spb*.8,.05,MUS,.005);
    MUSIC.next+=spb;MUSIC.step++;}}
