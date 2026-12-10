/* =====================================================================
   DEFESA DA MURALHA — CENÁRIO 3D (Three.js, geometria procedural + texturas de canvas)
   Muralha em degraus (3 terraços com contrafortes) fechando um cânion entre penhascos,
   escadas em zigue-zague, torres de vigia, pontes de corda, vila no alto, bunkers,
   arame farpado, ouriços tchecos, trincheiras com sacos de areia, armas modernas fixas.
   Expõe window.SCN (usado pelo game.js).
   ===================================================================== */
'use strict';
window.SCN_LOAD=function(){
const T=window.THREE;
/* ---------------- aleatório com semente + ruído ---------------- */
let seed=20261210;function R(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;}
const RR=(a,b)=>a+R()*(b-a);
function hash(x,y,p){if(p){x=((x%p)+p)%p;y=((y%p)+p)%p;}let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function vnoise(x,y,p){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi,p),b=hash(xi+1,yi,p),c=hash(xi,yi+1,p),d=hash(xi+1,yi+1,p);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,o,p){let s=0,a=.5,f=1,n=0;for(let i=0;i<(o||4);i++){s+=a*vnoise(x*f,y*f,p?p*f:0);n+=a;f*=2;a*=.5;}return s/n;}
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
/* ---------------- forma do cânion ---------------- */
// o cânion corre ao longo de -Z (inimigos vêm de z muito negativo); a muralha fica em z≈0
const cx=z=>sm(-90,-280,z)*(34*Math.sin((z+90)*0.0072));
const halfW=z=>70+sm(-70,-260,z)*(24+14*Math.sin(z*0.011+1));
const topH=z=>z>-30?62:62+sm(-30,-300,z)*(20+10*fbm(z*0.012,3.3,3));
function faceX(s,z,y){const b=cx(z)+s*halfW(z);const st=Math.floor(y/15)*3.4+((y%15)/15)*1.1;
  const n=(fbm(z*0.045,y*0.05+(s>0?40:0),4)-.5)*10;const col=Math.abs(Math.sin(z*0.075+(s>0?1.7:0)+Math.floor(y/15)))*4.5;return b+s*(st+n+col+2);}
const pathX=z=>cx(z)+(z<-60?10*Math.sin(z*0.022):0)*sm(-60,-120,z);
const groundY=(x,z)=>(fbm(x*0.03+50,z*0.03,3)-.5)*1.6;
/* ---------------- texturas pintadas em canvas ---------------- */
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function grain(ctx,w,h,amt){const im=ctx.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}ctx.putImageData(im,0,0);}
function texStone(){const S=512,c=mk(S,S),x=c.getContext('2d');x.fillStyle='#9a9284';x.fillRect(0,0,S,S);
  const rh=64;for(let r=0;r<8;r++){let xx=-RR(0,80);while(xx<S){const w=RR(110,190),l=RR(.9,1.06),wa=RR(-5,5);
      const col=(a)=>`rgb(${Math.min(255,(214*l+wa)*a)|0},${Math.min(255,(208*l)*a)|0},${Math.min(255,(194*l-wa)*a)|0})`;
      for(const ox of [0,-S,S]){const bx=xx+ox+2,by=r*rh+2,bw=w-4,bh=rh-4;if(bx>S||bx+bw<0)continue;
        const g=x.createLinearGradient(0,by,0,by+bh);g.addColorStop(0,col(1.08));g.addColorStop(.25,col(1));g.addColorStop(1,col(.86));
        x.fillStyle=g;x.beginPath();x.roundRect?x.roundRect(bx,by,bw,bh,5):x.rect(bx,by,bw,bh);x.fill();
        x.fillStyle='rgba(255,250,235,.18)';x.fillRect(bx+3,by+2,bw-6,3);x.fillStyle='rgba(40,30,20,.16)';x.fillRect(bx+2,by+bh-4,bw-4,4);
        for(let k=0;k<4;k++){x.fillStyle=`rgba(${R()<.5?'80,70,55':'230,225,210'},${RR(.05,.12)})`;x.beginPath();x.ellipse(bx+RR(0,bw),by+RR(0,bh),RR(6,22),RR(3,9),0,0,7);x.fill();}}
      xx+=w;}}
  for(let i=0;i<26;i++){const sx=RR(0,S),g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'rgba(60,50,40,0)');g.addColorStop(RR(.3,.9),'rgba(70,58,45,.16)');g.addColorStop(1,'rgba(60,50,40,0)');x.fillStyle=g;x.fillRect(sx,0,RR(3,12),S);}
  grain(x,S,S,16);return c;}
function texRock(){const S=512,c=mk(S,S),x=c.getContext('2d'),im=x.createImageData(S,S),d=im.data;
  const B=[[190,162,128],[202,176,140],[178,150,118],[212,188,152],[184,156,124],[196,170,134],[170,142,112],[206,182,146]];
  for(let y=0;y<S;y++)for(let i=0;i<S;i++){const w=y+6*Math.sin(i*Math.PI*2/S*2+y*.01)+10*(fbm(i/64,y/64,3,8)-.5);
    const bi=Math.floor(((w/26)%B.length+B.length)%B.length),b=B[bi];const n=.78+.42*fbm(i/24,y/90,4,S/24|0);
    const crack=Math.pow(vnoise(i/7,y/48,S/7|0),9)*1.4;const col=.86+.28*Math.pow(vnoise(i/22,y/160,S/22|0),2);const k=n*col*(1-crack*.6);const o=(y*S+i)*4;d[o]=b[0]*k;d[o+1]=b[1]*k;d[o+2]=b[2]*k;d[o+3]=255;}
  x.putImageData(im,0,0);
  x.strokeStyle='rgba(60,38,24,.45)';for(let i=0;i<40;i++){x.lineWidth=RR(1,3);x.beginPath();let px=RR(0,S),py=RR(0,S);x.moveTo(px,py);for(let k=0;k<6;k++){px+=RR(-8,8);py+=RR(8,22);x.lineTo(px,py);}x.stroke();}
  x.fillStyle='rgba(255,230,190,.08)';for(let i=0;i<60;i++)x.fillRect(RR(0,S),RR(0,S),RR(10,60),RR(2,4));
  grain(x,S,S,10);return c;}
function texDirt(){const S=512,c=mk(S,S),x=c.getContext('2d'),im=x.createImageData(S,S),d=im.data;
  for(let y=0;y<S;y++)for(let i=0;i<S;i++){const n=fbm(i/40,y/40,5,S/40|0),m=fbm(i/12+7,y/12,3,S/12|0);const k=.8+.4*n;const o=(y*S+i)*4;
    d[o]=(176*k+(m-.5)*30);d[o+1]=(146*k+(m-.5)*26);d[o+2]=(104*k+(m-.5)*20);d[o+3]=255;}
  x.putImageData(im,0,0);
  for(let i=0;i<500;i++){const px=RR(0,S),py=RR(0,S),r=RR(1,3.5);x.fillStyle=`rgba(${R()<.5?'110,90,66':'226,206,170'},${RR(.3,.7)})`;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
  grain(x,S,S,14);return c;}
function texWood(){const S=256,c=mk(S,S),x=c.getContext('2d');for(let i=0;i<8;i++){const l=RR(.8,1.1);x.fillStyle=`rgb(${132*l|0},${92*l|0},${58*l|0})`;x.fillRect(i*32,0,32,S);
    x.fillStyle='rgba(40,25,12,.55)';x.fillRect(i*32,0,2,S);for(let k=0;k<10;k++){x.fillStyle=`rgba(60,38,20,${RR(.1,.25)})`;x.fillRect(i*32+RR(3,28),RR(0,S),1.5,RR(20,90));}}
  grain(x,S,S,14);return c;}
function texWire(){const c=mk(256,128),x=c.getContext('2d');x.strokeStyle='#8d8f8a';x.lineWidth=3;
  for(let k=-2;k<6;k++){x.beginPath();for(let i=0;i<=256;i+=4){const y=k*32+i*.25+Math.sin(i*.05)*2;i?x.lineTo(i,y):x.moveTo(i,y);}x.stroke();}
  x.strokeStyle='#b9bbb4';x.lineWidth=1.2;for(let k=-2;k<6;k++){x.beginPath();for(let i=0;i<=256;i+=4){const y=k*32+i*.25-1;i?x.lineTo(i,y):x.moveTo(i,y);}x.stroke();}
  x.strokeStyle='#6c6e69';x.lineWidth=2;for(let i=0;i<70;i++){const px=RR(0,256),py=RR(0,128);x.beginPath();x.moveTo(px-4,py-4);x.lineTo(px+4,py+4);x.moveTo(px+4,py-4);x.lineTo(px-4,py+4);x.stroke();}
  return c;}
function texCrack(){const S=512,c=mk(S,S),x=c.getContext('2d');x.lineCap='round';
  function br(px,py,a,len,w,dep){if(dep>5||w<.6)return;x.lineWidth=w;x.strokeStyle='rgba(28,22,16,.9)';x.beginPath();x.moveTo(px,py);let cx2=px,cy2=py;
    const n=6;for(let i=0;i<n;i++){a+=RR(-.5,.5);cx2+=Math.cos(a)*len/n;cy2+=Math.sin(a)*len/n;x.lineTo(cx2,cy2);if(R()<.35)br(cx2,cy2,a+RR(-1.2,1.2),len*.55,w*.6,dep+1);}x.stroke();
    x.lineWidth=w*.4;x.strokeStyle='rgba(255,245,225,.25)';x.stroke();}
  for(let i=0;i<5;i++)br(S/2+RR(-40,40),S/2+RR(-40,40),RR(0,6.28),RR(160,250),RR(6,10),0);
  const g=x.createRadialGradient(S/2,S/2,10,S/2,S/2,120);g.addColorStop(0,'rgba(30,24,18,.5)');g.addColorStop(1,'rgba(30,24,18,0)');x.fillStyle=g;x.fillRect(0,0,S,S);return c;}
function texSoft(){const c=mk(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return c;}
function texSky(){const W=2048,H=1024,c=mk(W,H),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H*.52);g.addColorStop(0,'#4f86c4');g.addColorStop(.45,'#8db7dc');g.addColorStop(.82,'#e6dcc4');g.addColorStop(1,'#f3e2bf');x.fillStyle=g;x.fillRect(0,0,W,H*.52);
  x.fillStyle='#d9c9a4';x.fillRect(0,H*.52,W,H*.48);
  // sol (à frente-direita de quem olha o cânion) com raios
  const sx=W*.62,sy=H*.2;let sg=x.createRadialGradient(sx,sy,0,sx,sy,420);sg.addColorStop(0,'rgba(255,248,225,1)');sg.addColorStop(.12,'rgba(255,236,190,.85)');sg.addColorStop(.5,'rgba(255,220,160,.25)');sg.addColorStop(1,'rgba(255,220,160,0)');x.fillStyle=sg;x.fillRect(0,0,W,H*.55);
  // nuvens macias
  function cloud(cx0,cy0,s,a){for(let i=0;i<14;i++){const px=cx0+RR(-1.3,1.3)*s,py=cy0+RR(-.25,.25)*s,r=RR(.28,.62)*s;
      let cg=x.createRadialGradient(px,py-r*.25,r*.1,px,py,r);cg.addColorStop(0,`rgba(255,255,252,${a})`);cg.addColorStop(.6,`rgba(246,240,232,${a*.7})`);cg.addColorStop(1,'rgba(230,226,220,0)');x.fillStyle=cg;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
    for(let i=0;i<6;i++){const px=cx0+RR(-1,1)*s,py=cy0+s*.22,r=RR(.25,.45)*s;let cg=x.createRadialGradient(px,py,0,px,py,r);cg.addColorStop(0,`rgba(150,150,165,${a*.28})`);cg.addColorStop(1,'rgba(150,150,165,0)');x.fillStyle=cg;x.beginPath();x.arc(px,py,r,0,7);x.fill();}}
  for(let i=0;i<34;i++){const px=RR(0,W),py=RR(H*.12,H*.43),sz=RR(40,110),a=RR(.55,.95);for(const o of [-W,0,W]){const sd=seed;cloud(px+o,py,sz,a);seed=sd;}cloud(-9999,0,1,0);}
  for(let i=0;i<10;i++){const px=RR(0,W),py=RR(H*.42,H*.48),sz=RR(25,55);for(const o of [-W,0,W]){const sd=seed;cloud(px+o,py,sz,.5);seed=sd;}cloud(-9999,0,1,0);}
  // raios de luz
  x.save();x.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const a=RR(.25,2.6);x.fillStyle=`rgba(255,236,190,${RR(.04,.09)})`;x.beginPath();x.moveTo(sx,sy);x.lineTo(sx+Math.cos(a)*1400,sy+Math.sin(a)*1400);x.lineTo(sx+Math.cos(a+.06)*1400,sy+Math.sin(a+.06)*1400);x.fill();}x.restore();
  // montanhas em camadas (névoa azulada)
  const hz=H*.5;
  const L=[[hz-14,'#aab8c0',34,.004],[hz-8,'#97a796',24,.007],[hz-2,'#8c9a78',14,.012]];
  for(const [base,col,amp,fq] of L){x.fillStyle=col;x.beginPath();x.moveTo(0,H*.54);for(let i=0;i<=W;i+=8){const t=i/W*Math.PI*2;
      const y=base-amp*(.55*(1+Math.sin(t*3+fq*1e3))*.5+.45*fbm(i*fq,base*.01,4,Math.round(W*fq)))-amp*.4*Math.max(0,Math.sin(t*7+base));x.lineTo(i,y);}x.lineTo(W,H*.54);x.closePath();x.fill();
    const hg=x.createLinearGradient(0,base-amp,0,base+20);hg.addColorStop(0,'rgba(230,226,212,0)');hg.addColorStop(1,'rgba(230,222,200,.55)');x.fillStyle=hg;x.fillRect(0,base-amp*1.6,W,amp*1.6+24);}
  return c;}
function canvasTex(c,rep,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep,rep);if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
/* ---------------- montagem de geometria em lotes (poucas chamadas de desenho) ---------------- */
const _c=new T.Color(),_e=new T.Euler(),_q=new T.Quaternion();
function M4(x,y,z,rx,ry,rz,sx,sy,sz){_e.set(rx||0,ry||0,rz||0,'YXZ');_q.setFromEuler(_e);return new T.Matrix4().compose(new T.Vector3(x,y,z),_q,new T.Vector3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));}
class Batch{constructor(){this.P=[];this.N=[];this.U=[];this.C=[];}
  add(g,m,col,o){o=o||{};if(g.index)g=g.toNonIndexed();if(m)g.applyMatrix4(m);const p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null,cnt=p.length/3;
    _c.set(col||'#ffffff');if(o.jit){const k=1+(R()-.5)*o.jit;_c.r*=k;_c.g*=k;_c.b*=k;}
    const wt=o.wuv,ou=o.ou||0,ov=o.ov||0;
    for(let i=0;i<cnt;i++){const X=p[i*3],Y=p[i*3+1],Z=p[i*3+2],nx=n[i*3],ny=n[i*3+1],nz=n[i*3+2];this.P.push(X,Y,Z);this.N.push(nx,ny,nz);
      if(wt){const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);if(ay>ax&&ay>az)this.U.push(X/wt+ou,Z/wt+ov);else if(ax>az)this.U.push(Z/wt+ou,Y/wt+ov);else this.U.push(X/wt+ou,Y/wt+ov);}
      else if(uv)this.U.push(uv[i*2]*(o.us||1)+ou,uv[i*2+1]*(o.vs||1)+ov);else this.U.push(0,0);
      let k=1;if(o.shade)k=1-o.shade*(1-Math.min(1,Math.max(0,Y/(o.shadeH||10))));this.C.push(_c.r*k,_c.g*k,_c.b*k);}
    g.dispose();}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.N,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.U,2));g.setAttribute('color',new T.Float32BufferAttribute(this.C,3));g.computeBoundingSphere();return g;}
  mesh(mat,cast,recv){if(!this.P.length)return null;const m=new T.Mesh(this.geo(),mat);m.castShadow=!!cast;m.receiveShadow=recv!==false;m.matrixAutoUpdate=false;m.updateMatrix();return m;}}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
function boxMM(b,x0,y0,z0,x1,y1,z1,col,o){b.add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)),M4((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),col,o);}
function wedgeG(w,h,d){ // prisma: face de trás vertical (z=0), rampa descendo para -z
  const g=new T.BufferGeometry(),hw=w/2;const v=[[-hw,0,0],[hw,0,0],[hw,h,0],[-hw,h,0],[-hw,0,-d],[hw,0,-d]];
  const f=[[0,1,2],[0,2,3],[3,2,5],[3,5,4],[0,4,1],[1,4,5],[0,3,4],[1,5,2]];const P=[];for(const t of f)for(const i of t)P.push(...v[i]);
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Array(P.length/3*2).fill(0),2));return g;}
function prismRoof(w,h,d){ // telhado de duas águas, cumeeira ao longo de x
  const g=new T.BufferGeometry(),hw=w/2,hd=d/2;const v=[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd],[-hw,h,0],[hw,h,0]];
  const f=[[0,4,5],[0,5,1],[3,2,5],[3,5,4],[0,3,4],[1,5,2],[0,1,2],[0,2,3]];const P=[];for(const t of f)for(const i of t)P.push(...v[i]);
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();const U=[];for(let i=0;i<P.length/3;i++)U.push(P[i*3]/4,P[i*3+2]/4+P[i*3+1]/4);g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g;}
/* ======================= CONSTRUÇÃO DO MUNDO ======================= */
const WALL={top:60,t2:42,t1:24,zTopF:-10,zTopB:10,zT2:-24,zT1:-38,zBase:-50,xMax:86,breach:15};
function build(renderer,quality){
  const scene=new T.Scene();
  const TX={stone:canvasTex(texStone()),rock:canvasTex(texRock()),dirt:canvasTex(texDirt()),wood:canvasTex(texWood()),wire:canvasTex(texWire()),crack:canvasTex(texCrack()),soft:canvasTex(texSoft()),sky:canvasTex(texSky())};
  TX.sky.wrapT=T.ClampToEdgeWrapping;
  const L=(o)=>new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));
  const MAT={stone:L({map:TX.stone}),rock:L({map:TX.rock}),dirt:L({map:TX.dirt}),grass:L({map:TX.dirt}),wood:L({map:TX.wood}),plain:L({}),
    wire:new T.MeshLambertMaterial({map:TX.wire,transparent:false,alphaTest:.4,side:T.DoubleSide,color:'#9a9c96'}),
    crack:new T.MeshBasicMaterial({map:TX.crack,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,opacity:.9})};
  // céu + luz + névoa
  const sky=new T.Mesh(new T.SphereGeometry(1800,40,20),new T.MeshBasicMaterial({map:TX.sky,side:T.BackSide,fog:false,depthWrite:false}));sky.rotation.y=Math.PI*.5;sky.renderOrder=-1;scene.add(sky);
  scene.fog=new T.Fog('#d8ccae',200,1050);
  const hemi=new T.HemisphereLight('#dbe7f5','#8a6a48',1.25);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffe0b0',2.6);sun.position.set(140,190,-170);sun.target.position.set(0,0,-40);scene.add(sun);scene.add(sun.target);
  sun.shadow.camera.left=-130;sun.shadow.camera.right=130;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;sun.shadow.camera.near=40;sun.shadow.camera.far=520;sun.shadow.bias=-.0008;sun.shadow.normalBias=.6;
  const B={stone:new Batch(),rock:new Batch(),dirt:new Batch(),grass:new Batch(),wood:new Batch(),plain:new Batch()};
  const W=WALL;
  /* ---- penhascos (paredes do cânion) ---- */
  function cliff(s){const zs=[],Z0=14,Z1=-1100,dz=5;for(let z=Z0;z>=Z1;z-=dz)zs.push(z);const rows=30;
    const pos=[],col=[],uv=[],idx=[];
    zs.forEach((z,i)=>{const top=topH(z);for(let j=0;j<=rows;j++){let y,xv;
        if(j<rows){y=-3+(top+3)*j/(rows-1);xv=faceX(s,z,Math.min(y,top));}else{y=top+.5;xv=faceX(s,z,top)+s*5;}
        pos.push(xv,y,z);uv.push(z/30,y/30);
        const n=fbm(z*.03+(s>0?9:0),y*.08,3);const lip=j>=rows-1;let k=.78+.38*n;const ledge=(y%15)<2.2?1.08:1;k*=ledge;
        if(lip)col.push(.62,.7,.42);else col.push(k,k*.98,k*.94);}});
    const W1=rows+1;for(let i=0;i<zs.length-1;i++)for(let j=0;j<rows;j++){const a=i*W1+j,b=(i+1)*W1+j,c=a+1,d=b+1;idx.push(a,b,c,c,b,d);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
    // garante que a face aponta para dentro do cânion
    const nn=g.attributes.normal;let sx=0;for(let i=0;i<nn.count;i+=37)sx+=nn.getX(i);if(sx*(-s)<0){for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;}g.setIndex(idx);g.computeVertexNormals();}
    const m=new T.Mesh(g,MAT.rock);m.receiveShadow=true;m.castShadow=false;scene.add(m);
    // planalto do lado (grama + terra)
    const P2=[],C2=[],U2=[],I2=[],cols=12;
    zs.forEach((z,i)=>{const top=topH(z),lip=faceX(s,z,top)+s*5;for(let j=0;j<=cols;j++){const t=j/cols,xv=lip+s*Math.pow(t,1.6)*700;const far=Math.abs(xv-lip);
        const y=top+.5+far*.02*fbm(xv*.01,z*.01,3)*(far>60?6:0)+(far>200?(fbm(xv*.004,z*.004,3)-.3)*80*sm(200,600,far):0);
        P2.push(xv,y,z);U2.push(xv/18,z/18);const g2=fbm(xv*.02,z*.02,3);C2.push(.55+.2*g2,.62+.16*g2,.36+.08*g2);}});
    const W2=cols+1;for(let i=0;i<zs.length-1;i++)for(let j=0;j<cols;j++){const a=i*W2+j,b=(i+1)*W2+j,c=a+1,d=b+1;I2.push(a,b,c,c,b,d);}
    const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(P2,3));g2.setAttribute('uv',new T.Float32BufferAttribute(U2,2));g2.setAttribute('color',new T.Float32BufferAttribute(C2,3));g2.setIndex(I2);g2.computeVertexNormals();
    const nn2=g2.attributes.normal;if(nn2.getY(5)<0){for(let i=0;i<I2.length;i+=3){const t=I2[i];I2[i]=I2[i+1];I2[i+1]=t;}g2.setIndex(I2);g2.computeVertexNormals();}
    const m2=new T.Mesh(g2,MAT.grass);m2.receiveShadow=true;scene.add(m2);}
  cliff(-1);cliff(1);
  /* ---- chão do cânion (terra, caminho sinuoso, grama) ---- */
  {const P=[],C=[],U=[],I=[],nx=70,nz=180,X0=-240,X1=240,Z0=-6,Z1=-1100;
    for(let j=0;j<=nz;j++){const t=j/nz,z=Z0+(Z1-Z0)*Math.pow(t,1.35);for(let i=0;i<=nx;i++){const x=X0+(X1-X0)*i/nx,y=groundY(x,z);P.push(x,y,z);U.push(x/22,z/22);
        const dp=Math.abs(x-pathX(z)),path=1-sm(3,7,dp),gr=.7*sm(.56,.72,fbm(x*.025+3,z*.025,3))*(1-path),edge=sm(halfW(z)-20,halfW(z)+4,Math.abs(x-cx(z)));
        let r=.98,g=.95,b=.9;r=r*(1-gr)+.62*gr;g=g*(1-gr)+.72*gr;b=b*(1-gr)+.42*gr;r+=path*.12;g+=path*.1;b+=path*.07;r*=1-edge*.25;g*=1-edge*.27;b*=1-edge*.3;C.push(r,g,b);}}
    const W1=nx+1;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*W1+i,b=a+1,c=a+W1,d=c+1;I.push(a,c,b,b,c,d);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    if(g.attributes.normal.getY(10)<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}g.setIndex(I);g.computeVertexNormals();}
    const m=new T.Mesh(g,MAT.dirt);m.receiveShadow=true;scene.add(m);}
  /* ---- planalto atrás da muralha (onde fica a vila) ---- */
  {const P=[],C=[],U=[],I=[],nx=40,nz=40;for(let j=0;j<=nz;j++){const z=9+j/nz*800;for(let i=0;i<=nx;i++){const x=-800+1600*i/nx,far=Math.max(0,z-160)+Math.max(0,Math.abs(x)-260);
        const y=58.2+(fbm(x*.01,z*.01,3)-.5)*3*sm(30,100,z)+far*.12*fbm(x*.004+2,z*.004,3);P.push(x,y,z);U.push(x/18,z/18);const n=fbm(x*.02,z*.02,3),road=1-sm(4,8,Math.abs(x-6*Math.sin(z*.03)));
        C.push(.56+.2*n+road*.4,.64+.16*n+road*.28,.36+.1*n+road*.3);}}
    const W1=nx+1;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*W1+i,b=a+1,c=a+W1,d=c+1;I.push(a,c,b,b,c,d);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    if(g.attributes.normal.getY(10)<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}g.setIndex(I);g.computeVertexNormals();}
    const m=new T.Mesh(g,MAT.grass);m.receiveShadow=true;scene.add(m);}
  /* ---- A MURALHA (3 terraços em degraus, contrafortes, ameias, torres) ---- */
  const stoneC='#ece7dc',stoneO={wuv:24,jit:.05};
  const breachB=new Batch();       // parte do meio: desaba quando a muralha cai
  function wallBlock(x0,x1,y1,z0,z1){const bb=(x0>-W.breach&&x1<W.breach)?breachB:B.stone;boxMM(bb,x0,-2,z0,x1,y1,z1,stoneC,stoneO);}
  for(const [a,b] of [[-W.xMax,-W.breach],[-W.breach,W.breach],[W.breach,W.xMax]]){wallBlock(a,b,W.top,W.zTopF,W.zTopB);wallBlock(a,b,W.t2,W.zT2,W.zTopF);wallBlock(a,b,W.t1,W.zT1,W.zT2);}
  // faixas de concreto (rodapé de cada degrau)
  for(const [y,z] of [[W.t1,W.zT1],[W.t2,W.zT2],[W.top,W.zTopF]]){boxMM(B.stone,-W.xMax,y-1.4,z-.6,W.xMax,y,z+1,'#cfc7b6',stoneO);}
  // contrafortes inclinados no degrau de baixo + pilastras nos de cima
  const BX=[-70,-48,-26,26,48,70];
  for(const x of BX){B.stone.add(wedgeG(7,W.t1-1,13),M4(x,0,W.zT1),stoneC,stoneO);boxMM(B.stone,x-3.2,0,W.zT1-1.6,x+3.2,W.t1-1,W.zT1,stoneC,stoneO);
    boxMM(B.stone,x-2.8,W.t1,W.zT2-2.2,x+2.8,W.t2-1,W.zT2,'#ddd5c6',stoneO);B.stone.add(wedgeG(5.6,6,4),M4(x,W.t1,W.zT2-2.2),stoneC,stoneO);}
  for(const x of [-8,8]){breachB.add(wedgeG(6,W.t1-1,11),M4(x,0,W.zT1),stoneC,stoneO);}
  // torres quadradas no topo (avançam sobre o degrau 2)
  const TOWX=[-58,-22,22,58];
  for(const x of TOWX){boxMM(B.stone,x-5.5,W.t2,W.zTopF-5,x+5.5,W.top+9,W.zTopF+6,'#e8e1d3',stoneO);
    for(let i=-2;i<=2;i++)for(const zz of [W.zTopF-5,W.zTopF+6]){boxMM(B.stone,x+i*2.3-.8,W.top+9,zz-.7,x+i*2.3+.8,W.top+11,zz+.7,'#e8e1d3',stoneO);}
    for(const sx of [-1,1])for(let i=-1;i<=1;i++){const xx=x+sx*5.5,zz=W.zTopF+.5+i*3.3;boxMM(B.stone,xx-.7,W.top+9,zz-.8,xx+.7,W.top+11,zz+.8,'#e8e1d3',stoneO);}
    for(const yy of [W.t2+6,W.top+3])boxMM(B.plain,x-1.1,yy,W.zTopF-5.3,x+1.1,yy+3,W.zTopF-5,'#2b2520');}
  // porta no degrau 2 e janelas pequenas
  boxMM(B.plain,-3,W.t1,W.zT2-.3,3,W.t1+7,W.zT2,'#2a231c');
  for(const x of [-74,-38,-12,12,38,74])boxMM(B.plain,x-1,W.t1+9,W.zT2-.25,x+1,W.t1+12,W.zT2,'#3a3128');
  for(const x of [-60,-36,36,60])boxMM(B.plain,x-1,9,W.zT1-.25,x+1,12,W.zT1,'#3a3128');
  // ameias (merlões) ao longo das bordas — guardadas para quebrar com o dano
  const merlons=[];function merlonRow(y,z,x0,x1,dir){boxMM(B.stone,x0,y,z-.8,x1,y+1.3,z+.8,'#ddd5c5',stoneO);
    for(let x=x0+1.6;x<x1-1;x+=4.4){if(TOWX.some(t=>Math.abs(t-x)<6.5)&&z===W.zTopF)continue;merlons.push({x,y:y+1.3,z,dir});}}
  merlonRow(W.top,W.zTopF+.8,-W.xMax+4,W.xMax-4);merlonRow(W.top,W.zTopB-.8,-W.xMax+4,W.xMax-4);merlonRow(W.t2,W.zT2+.8,-W.xMax+4,W.xMax-4);merlonRow(W.t1,W.zT1+.8,-W.xMax+4,W.xMax-4);
  const merG=box(2.6,2.4,1.7);const merM=new T.InstancedMesh(merG,MAT.stone,merlons.length);
  merlons.forEach((m,i)=>{merM.setMatrixAt(i,M4(m.x,m.y+1.2,m.z));});merM.castShadow=true;merM.receiveShadow=true;
  // ameias usam a mesma textura mas sem cor de vértice: material próprio
  merM.material=new T.MeshLambertMaterial({map:TX.stone,color:'#e2dbcc'});scene.add(merM);
  // escadas de mão (madeira), andaimes, guarda-corpos
  function ladder(x,y0,y1,z){const h=y1-y0;for(const dx of [-.7,.7])boxMM(B.wood,x+dx-.15,y0,z-.15,x+dx+.15,y1+1.5,z+.15,'#8a6038');for(let y=y0+1;y<y1;y+=1.4)boxMM(B.wood,x-.7,y,z-.12,x+.7,y+.22,z+.12,'#9a6c40');}
  ladder(-44,W.t1,W.t2,W.zT2-.5);ladder(32,W.t1,W.t2,W.zT2-.5);ladder(-30,W.t2,W.top,W.zTopF-.5);ladder(44,W.t2,W.top,W.zTopF-.5);ladder(-56,0,W.t1,W.zT1-.6);ladder(58,0,W.t1,W.zT1-.6);
  function scaffold(x0,x1,y0,y1,z){const nx=Math.round((x1-x0)/5),ny=Math.round((y1-y0)/5);for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx;boxMM(B.wood,x-.25,y0,z-.25,x+.25,y1,z+.25,'#7d5532');}
    for(let j=0;j<=ny;j++){const y=y0+(y1-y0)*j/ny;boxMM(B.wood,x0,y-.2,z-.3,x1,y+.2,z+.3,'#8a6038');boxMM(B.wood,x0,y,z-1.6,x1,y+.25,z+.2,'#946840');}
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const xa=x0+(x1-x0)*i/nx,xb=x0+(x1-x0)*(i+1)/nx,ya=y0+(y1-y0)*j/ny,yb=y0+(y1-y0)*(j+1)/ny;const L=Math.hypot(xb-xa,yb-ya),a=Math.atan2(yb-ya,xb-xa);
      B.wood.add(box(L,.22,.22),M4((xa+xb)/2,(ya+yb)/2,z-.2,0,0,(i+j)%2?a:-a),'#6e4a2a');}}
  scaffold(-40,-30,0,W.t1,W.zT1-2);scaffold(30,40,0,W.t1,W.zT1-2);scaffold(-70,-62,W.t1,W.t2,W.zT2-2.6);scaffold(10,18,W.t1,W.t2,W.zT2-2.6);
  for(const [y,z] of [[W.t1,W.zT2-1.2],[W.t2,W.zTopF-1.2]]){for(let x=-W.xMax+6;x<W.xMax-6;x+=6)boxMM(B.wood,x-.15,y,z-.15,x+.15,y+2.2,z+.15,'#7d5532');boxMM(B.wood,-W.xMax+6,y+2,z-.12,W.xMax-6,y+2.3,z+.12,'#8a6038');}
  /* ---- objetos pequenos (caixotes, barris, sacos de areia) ---- */
  function crate(b,x,y,z,s,r){b.add(box(s,s,s),M4(x,y+s/2,z,0,r||0,0),'#a87a48',{jit:.15});boxMM(B.plain,x-s*.52,y+s*.45,z-s*.52,x+s*.52,y+s*.55,z+s*.52,'#6e5030');}
  function barrel(x,y,z,c){B.plain.add(new T.CylinderGeometry(.75,.75,1.9,10),M4(x,y+.95,z),c||(R()<.5?'#7a5a3a':'#5a6a48'),{jit:.15});B.plain.add(new T.CylinderGeometry(.8,.8,.15,10),M4(x,y+1.4,z),'#3a3530');}
  const SB=new T.SphereGeometry(1,8,5);function sandbag(x,y,z,r){B.plain.add(SB.clone(),M4(x,y+.35,z,0,r||0,0,1.05,.38,.55),'#c8b088',{jit:.16});}
  function sandWall(x0,z0,x1,z1,y,rows){const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(z1-z0,x1-x0),n=Math.max(1,Math.round(L/1.9));for(let r=0;r<(rows||3);r++)for(let i=0;i<n;i++){const t=(i+(r%2?.5:0))/n;if(t>1)continue;
      sandbag(x0+(x1-x0)*t,y+r*.66,z0+(z1-z0)*t,-a);}}
  for(const [y,z0,z1] of [[W.t1,W.zT1+2,W.zT2-2],[W.t2,W.zT2+2,W.zTopF-2],[W.top,W.zTopF+2,W.zTopB-2]]){for(let i=0;i<10;i++){const x=RR(-78,78);if(Math.abs(x)<4)continue;const z=RR(z0,z1);
      const k=R();if(k<.4)crate(B.wood,x,y,z,RR(1.4,2.2),RR(0,1));else if(k<.7){barrel(x,y,z);if(R()<.5)barrel(x+1.7,y,z+.3);}else sandWall(x-3,z,x+3,z,y,2);}}
  /* ---- torres de vigia de treliça (madeira) ---- */
  function watchtower(x,y,z,h,s,roof){s=s||1;const w=3.4*s,hw=w/2;for(const dx of [-hw,hw])for(const dz of [-hw,hw])B.wood.add(box(.45*s,h,.45*s),M4(x+dx*.9,y+h/2,z+dz*.9),'#7a5230');
    for(let yy=y+2;yy<y+h-1;yy+=4*s){for(const [ax,az,rot] of [[0,-hw,0],[0,hw,0],[-hw,0,Math.PI/2],[hw,0,Math.PI/2]]){B.wood.add(box(Math.hypot(w,4*s),.25*s,.25*s),M4(x+ax*.9,yy+2*s,z+az*.9,0,rot,(yy/4|0)%2?.85:-.85),'#6a4628');}
      boxMM(B.wood,x-hw,yy,z-hw*.95,x+hw,yy+.25*s,z-hw*.85,'#7a5230');}
    boxMM(B.wood,x-hw-.6*s,y+h,z-hw-.6*s,x+hw+.6*s,y+h+.4*s,z+hw+.6*s,'#8a6038');
    for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]])boxMM(B.wood,x+a*(hw+.4*s)-(b?hw:.15*s),y+h+.4,z+b*(hw+.4*s)-(a?hw:.15*s),x+a*(hw+.4*s)+(b?hw:.15*s),y+h+1.6*s,z+b*(hw+.4*s)+(a?hw:.15*s),'#946840');
    for(const dx of [-hw,hw])for(const dz of [-hw,hw])boxMM(B.wood,x+dx-.15,y+h,z+dz-.15,x+dx+.15,y+h+3.4*s,z+dz+.15,'#7a5230');
    if(roof!==false)B.plain.add(new T.ConeGeometry(w*.95,1.8*s,4),M4(x,y+h+4.2*s,z,0,Math.PI/4,0),'#6e5a44',{jit:.1});
    if(R()<.6)ladder(x+hw+.3,y,y+h,z);}
  watchtower(-76,W.t2,-17,8,.9);watchtower(76,W.t2,-17,8,.9);watchtower(-80,W.top,0,10,1);watchtower(14,W.t1,-31,7,.8);
  /* ---- holofotes e radar no topo ---- */
  const spots=[];function spotTower(x,z){const y=W.top;for(const dx of [-1,1])for(const dz of [-1,1])B.plain.add(box(.3,11,.3),M4(x+dx*1.2,y+5.5,z+dz*1.2,0,0,dx*.06),'#4a4a46');
    for(let yy=y+2;yy<y+11;yy+=3)boxMM(B.plain,x-1.3,yy,z-1.3,x+1.3,yy+.2,z+1.3,'#55554f');boxMM(B.plain,x-1.8,y+11,z-1.8,x+1.8,y+11.4,z+1.8,'#4a4a46');
    const lamp=new T.Group();lamp.position.set(x,y+12.2,z);lamp.scale.setScalar(.6);const lb=new T.Mesh(new T.CylinderGeometry(1,1.2,1.6,12),new T.MeshLambertMaterial({color:'#3d3f3c'}));lb.rotation.x=Math.PI/2;lamp.add(lb);
    const lens=new T.Mesh(new T.CircleGeometry(.95,14),new T.MeshBasicMaterial({color:'#fff6d0'}));lens.position.z=-.82;lens.rotation.y=Math.PI;lamp.add(lens);
    const cone=new T.Mesh(new T.ConeGeometry(14,90,20,1,true),new T.MeshBasicMaterial({color:'#fff2c0',transparent:true,opacity:.0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
    cone.geometry.translate(0,-45,0);cone.rotation.x=-Math.PI/2;cone.visible=false;lamp.add(cone);lamp.rotation.x=-.45;scene.add(lamp);spots.push({lamp,cone});}
  spotTower(-34,6);spotTower(34,6);spotTower(-70,-30+30);
  {const x=58,y=W.top+11,z=W.zTopF+.5;B.plain.add(new T.CylinderGeometry(.25,.35,3,8),M4(x,y+1.5,z),'#555');const dish=new T.Mesh(new T.SphereGeometry(2.6,16,8,0,Math.PI*2,0,Math.PI/2.6),new T.MeshLambertMaterial({color:'#d8d8d2',side:T.DoubleSide}));
    dish.position.set(x,y+3.5,z);dish.rotation.x=-1.1;scene.add(dish);var radar=dish;}
  /* ---- muralha continuando pela borda dos penhascos, com torres quadradas ---- */
  for(const s of [-1,1]){let x=s*(W.xMax-2);const y0=topH(0);const xe=s*360;const n=Math.abs(xe-x)/4.4;
    boxMM(B.stone,Math.min(x,xe),y0-4,-3,Math.max(x,xe),y0+6,3,'#ddd6c8',stoneO);
    for(let i=0;i<n;i++){const xx=x+s*i*4.4;boxMM(B.stone,xx-1,y0+6,-3.2,xx+1,y0+8,-1.8,'#ddd6c8',stoneO);boxMM(B.stone,xx-1,y0+6,1.8,xx+1,y0+8,3.2,'#ddd6c8',stoneO);}
    for(let k=0;k<5;k++){const tx=s*(110+k*55);boxMM(B.stone,tx-5,y0-4,-5,tx+5,y0+15,5,'#e6dfd1',stoneO);for(let i=-1;i<=1;i++)for(const zz of [-5,5])boxMM(B.stone,tx+i*3.3-1,y0+15,zz-.8,tx+i*3.3+1,y0+17,zz+.8,'#e6dfd1',stoneO);
      boxMM(B.plain,tx-1,y0+8,-5.3,tx+1,y0+11,-5,'#2e2822');}}
  /* ---- vila (casas de reboco com telhados) ---- */
  function house(x,z,y,s,rot,roofC){s=s||1;const w=RR(6,9)*s,d=RR(5,7)*s,h=RR(4,6)*s;y=y==null?58:y;B.plain.add(box(w,h,d),M4(x,y+h/2,z,0,rot||0,0),R()<.5?'#e6dcc6':'#d8c9ab',{jit:.08});
    B.plain.add(prismRoof(w+1.2*s,h*.55,d+1.2*s),M4(x,y+h,z,0,rot||0,0),roofC||(R()<.55?'#53607a':'#9a5a3e'),{jit:.12});
    for(let i=0;i<2;i++){const ox=(i?1:-1)*w*.25;const c=Math.cos(rot||0),sn=Math.sin(rot||0);B.plain.add(box(1*s,1.3*s,.2),M4(x+ox*c+(d/2+.05)*sn,y+h*.55,z-ox*sn+(d/2+.05)*c,0,rot||0,0),'#3b4250');}}
  const villageL=[],villageB=[];
  for(let i=0;i<26;i++){const x=RR(-250,-105),z=RR(-60,70);const y=topH(z)+.2;house(x,z,y,1,RR(0,3),null);villageL.push([x,z]);}
  for(let i=0;i<14;i++){const x=RR(110,240),z=RR(-50,60);house(x,z,topH(z)+.2,1,RR(0,3));}
  for(let i=0;i<34;i++){const x=RR(-120,120),z=RR(40,260);if(Math.abs(x-6*Math.sin(z*.03))<10)continue;house(x,z,58.2,RR(.9,1.3),RR(0,3));villageB.push([x,z]);}
  for(let i=0;i<22;i++){const z=RR(-560,-680),x=cx(z)-halfW(z)-RR(30,110);house(x,z,topH(z)+.2,1.3,RR(0,3),'#9a5a3e');}
  for(let i=0;i<10;i++){const z=RR(-380,-460),x=cx(z)+halfW(z)+RR(30,90);house(x,z,topH(z)+.2,1.2,RR(0,3));}
  /* ---- penhascos: escadas em zigue-zague, cabanas, torres, casamatas, pontes de corda ---- */
  function stairs(s,z0,flights,y0,dy,dz){let z=z0,y=y0,dir=-1;for(let f=0;f<flights;f++){const z1=z+dir*dz,y1=y+dy;const xm=faceX(s,(z+z1)/2,(y+y1)/2)-s*2.2;
      const L=Math.hypot(dz,dy),a=Math.atan2(dy,dz);B.wood.add(box(2.6,.35,L),M4(xm,(y+y1)/2,(z+z1)/2,dir<0?a:-a,0,0),'#8a6038');
      for(const rx of [-1.2,1.2]){B.wood.add(box(.15,.15,L),M4(xm+rx,(y+y1)/2+1.1,(z+z1)/2,dir<0?a:-a,0,0),'#6e4a2a');}
      for(let k=0;k<=3;k++){const t=k/3;B.wood.add(box(.18,1.2,.18),M4(xm-s*1.2,y+(y1-y)*t+.6,z+(z1-z)*t),'#6e4a2a');}
      const lx=faceX(s,z1,y1)-s*2.2;boxMM(B.wood,lx-1.8,y1-.3,z1-2,lx+1.8,y1+.05,z1+2,'#946840');for(let k=0;k<3;k++)B.wood.add(box(.3,y1+2,.3),M4(lx-s*1.4,(y1-2)/2,z1-1.5+k*1.5),'#6e4a2a');
      z=z1;y=y1;dir=-dir;}}
  stairs(-1,-52,7,1,8.4,15);stairs(1,-64,7,1,8.4,15);stairs(-1,-205,6,4,9,16);stairs(1,-245,6,4,9.5,16);
  function hut(s,z,y){const x=faceX(s,z,y)-s*3.5;boxMM(B.wood,x-2.5,y,z-2.5,x+2.5,y+3.5,z+2.5,'#8a6038');B.plain.add(new T.ConeGeometry(4,1.8,4),M4(x,y+4.4,z,0,Math.PI/4,0),'#6e5a44');
    for(const dx of [-2,2])for(const dz of [-2,2])B.wood.add(box(.3,y+1,.3),M4(x+dx,(y-1)/2,z+dz),'#6e4a2a');}
  hut(-1,-30,26);hut(1,-36,32);hut(-1,-140,40);hut(1,-150,30);hut(-1,-300,46);hut(1,-330,36);
  function pill(s,z,y){const x=faceX(s,z,y)-s*2.5;boxMM(B.stone,x-3,y,z-3,x+3,y+3.4,z+3,'#cfc8b8',{wuv:6});boxMM(B.plain,x-s*3-.1,y+1.6,z-1.8,x-s*3+.1,y+2.3,z+1.8,'#1e1a16');boxMM(B.stone,x-3.4,y+3.4,z-3.4,x+3.4,y+4,z+3.4,'#d8d1c1',{wuv:6});}
  pill(-1,-95,16);pill(1,-112,20);pill(-1,-170,24);pill(1,-200,14);pill(-1,-260,30);
  for(const [s,z] of [[-1,-26],[1,-30],[-1,-180],[1,-190],[-1,-360],[1,-420],[-1,-520],[1,-560]]){const y=topH(z),x=faceX(s,z,y)+s*7;watchtower(x,y,z,RR(9,13),1.05);}
  for(const [s,z,y] of [[-1,-120,30],[1,-270,24]]){const x=faceX(s,z,y)-s*4;boxMM(B.wood,x-2.6,y,z-2.6,x+2.6,y+.4,z+2.6,'#946840');watchtower(x,y,z,7,.8);}
  function ropeBridge(z,y){const xa=faceX(-1,z,y)+2,xb=faceX(1,z,y)-2,n=Math.round((xb-xa)/1.25);for(let i=0;i<=n;i++){const t=i/n,x=xa+(xb-xa)*t,yy=y-9*Math.sin(Math.PI*t);
      B.wood.add(box(1,.2,3.2),M4(x,yy,z,0,0,Math.cos(Math.PI*t)*-.35),'#8a6038',{jit:.2});
      if(i<n){const t2=(i+1)/n,x2=xa+(xb-xa)*t2,y2=y-9*Math.sin(Math.PI*t2)+2.2,y1=yy+2.2;for(const dz of [-1.6,1.6])B.plain.add(box(Math.hypot(x2-x,y2-y1),.12,.12),M4((x+x2)/2,(y1+y2)/2,z+dz,0,0,Math.atan2(y2-y1,x2-x)),'#5a4a36');}
      if(i%3===0)for(const dz of [-1.6,1.6])B.plain.add(box(.08,2.2,.08),M4(x,yy+1.1,z+dz),'#5a4a36');}
    for(const x of [xa,xb])for(const dz of [-1.8,1.8])B.wood.add(box(.6,6,.6),M4(x,y+1,z+dz),'#6e4a2a');}
  ropeBridge(-160,58);ropeBridge(-300,64);ropeBridge(-470,70);
  /* ---- chão: trincheiras, casamatas, torres, pedras ---- */
  // trincheira em zigue-zague junto da muralha (os soldados do chão recuam para cá)
  const TRZ=-60;for(let x=-64;x<64;x+=8){const z1=TRZ+((x/8)%2?1.5:-1.5),z2=TRZ+(((x+8)/8)%2?1.5:-1.5);
    B.plain.add(box(8.4,.25,3.2),M4(x+4,.08,(z1+z2)/2,0,-Math.atan2(z2-z1,8),0),'#4a3a2a');sandWall(x,z1-2.2,x+8,z2-2.2,0,2);sandWall(x,z1+2.2,x+8,z2+2.2,0,1);}
  function bunker(x,z,s,r){s=s||1;B.stone.add(box(9*s,4*s,7*s),M4(x,2*s,z,0,r||0,0),'#cdc5b4',{wuv:6,jit:.05});B.stone.add(box(10*s,.8*s,8*s),M4(x,4.3*s,z,0,r||0,0),'#d6cfbf',{wuv:6});
    B.plain.add(box(6*s,.7*s,.2),M4(x-Math.sin(r||0)*3.6*s,2.6*s,z-Math.cos(r||0)*3.6*s,0,r||0,0),'#1d1915');sandWall(x-5*s,z-4.6*s,x+5*s,z-4.6*s,0,2);}
  bunker(-46,-74,1,.1);bunker(44,-78,1,-.15);bunker(-20,-170,.9,.2);bunker(36,-210,.9,-.1);bunker(-34,-260,.8,0);bunker(30,-330,.8,.3);bunker(-10,-420,.8,0);
  B.stone.add(new T.CylinderGeometry(4,4.4,3.6,14),M4(18,1.8,-128),'#cdc5b4',{wuv:6});B.stone.add(new T.CylinderGeometry(4.6,4.6,.7,14),M4(18,3.9,-128),'#d6cfbf',{wuv:6});boxMM(B.plain,15,2.2,-132.6,21,2.8,-132.3,'#1d1915');
  watchtower(-58,0,-100,12,1.1);watchtower(60,0,-118,12,1.1);watchtower(-50,0,-300,11,1);watchtower(55,0,-380,11,1);watchtower(-30,0,-520,10,1);
  const IC=new T.DodecahedronGeometry(1,0);
  for(let i=0;i<220;i++){const z=RR(-60,-900),edge=R()<.7;const side=R()<.5?-1:1;const x=edge?faceX(side,z,0)-side*RR(1,14):cx(z)+RR(-.8,.8)*halfW(z);if(Math.abs(x-pathX(z))<6)continue;
    const s=edge?RR(1.2,4.5):RR(.6,2.2);B.rock.add(IC.clone(),M4(x,s*.4,z,RR(0,3),RR(0,3),RR(0,3),s*RR(.8,1.3),s*RR(.6,1),s*RR(.8,1.3)),'#d8c4a8',{wuv:6,jit:.2});}
  // linhas extras de arame e ouriços mais longe no cânion (decoração, como nas referências)
  const deco={wire:[],hog:[]};for(const z of [-185,-235,-290,-350,-420,-500]){const hw=halfW(z)-8,c=cx(z);for(let x=c-hw;x<c+hw;x+=7.5){if(R()<.25)continue;if(z%2)deco.wire.push([x,z+RR(-2,2),RR(-.3,.3)]);else deco.hog.push([x,z+RR(-3,3)]);}}
  /* ---- montagem dos lotes ---- */
  const shadowsOK=quality.shadows;
  const meshes={};for(const k in B){const m=B[k].mesh(MAT[k],k!=='rock'&&k!=='dirt',true);if(m){scene.add(m);meshes[k]=m;}}
  const breach=breachB.mesh(MAT.stone,true,true);scene.add(breach);
  /* ---- barricadas com vida (instanciadas para sumirem aos poucos) ---- */
  const hogG=(()=>{const b=new Batch();for(const [rx,rz] of [[0,0],[0,Math.PI/2],[Math.PI/2,0]]){b.add(box(.45,4.2,.45),M4(0,1.4,0,rx+.6,rz+.4,.6),'#3b3a36');}return b.geo();})();
  const sbG=(()=>{const b=new Batch();for(let r=0;r<3;r++)for(let i=0;i<3-(r===2?1:0);i++)b.add(SB.clone(),M4(-1.9+i*1.9+(r%2?.95:0),.35+r*.62,0,0,R()*.3,0,1.05,.38,.6),'#c8b088',{jit:.16});return b.geo();})();
  const wireG=(()=>{const g=new T.CylinderGeometry(1.1,1.1,7,12,1,true);g.rotateZ(Math.PI/2);g.translate(0,1.05,0);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2,uv.getY(i)*3.5);return g;})();
  const postG=(()=>{const b=new Batch();for(const x of [-3.5,3.5])b.add(box(.25,2.6,.25),M4(x,1.3,0),'#5a4632');return b.geo();})();
  function instLine(geo,mat,items,cast){const m=new T.InstancedMesh(geo,mat,items.length);items.forEach((it,i)=>m.setMatrixAt(i,M4(it[0],0,it[1],0,it[2]||0,0)));m.castShadow=!!cast;m.receiveShadow=true;scene.add(m);return m;}
  const BAR=[];function barLine(kind,z,step){const items=[];for(let x=-64;x<=64;x+=step)items.push([x+RR(-.8,.8),z+RR(-1.5,1.5),RR(-.25,.25)]);
    let mesh,extra=null;if(kind==='wire'){mesh=instLine(wireG,MAT.wire,items,false);extra=instLine(postG,MAT.plain,items,false);}else if(kind==='hog')mesh=instLine(hogG,MAT.plain,items,true);else mesh=instLine(sbG,MAT.plain,items,true);
    BAR.push({kind,z,items,mesh,extra,order:items.map((_,i)=>i).sort(()=>R()-.5),shown:items.length});}
  barLine('wire',-136,7.2);barLine('hog',-111,6.4);barLine('sand',-86,5.6);
  instLine(wireG,MAT.wire,deco.wire,false);instLine(postG,MAT.plain,deco.wire,false);instLine(hogG,MAT.plain,deco.hog,true);
  // minas (aparecem como pontinhos escuros; explodem no presente grande)
  const mines=[];for(let i=0;i<46;i++)mines.push([RR(-60,60),RR(-150,-205)]);
  const mineM=new T.InstancedMesh(new T.CylinderGeometry(.6,.7,.25,8),new T.MeshLambertMaterial({color:'#2e2b25'}),mines.length);mines.forEach((m,i)=>mineM.setMatrixAt(i,M4(m[0],.1,m[1])));scene.add(mineM);
  /* ---- rachaduras da muralha (aparecem com 75/50/25%) ---- */
  const cracks=[];const crG=new T.PlaneGeometry(1,1);
  function crack(x,y,z,s,rx,ry,stage){const m=new T.Mesh(crG,MAT.crack.clone());m.position.set(x,y,z);m.scale.set(s,s,1);m.rotation.set(rx,ry,R()*6);m.visible=false;scene.add(m);cracks.push({m,stage});}
  const faces=[[W.t1,W.zT1],[W.t2,W.zT2],[W.top,W.zTopF]];
  for(let st=1;st<=3;st++)for(let i=0;i<3+st*2;i++){const f=faces[(R()*3)|0];const x=RR(-75,75);if(R()<.5)crack(x,RR(f[0]*.3,f[0]-3),f[1]-.06,RR(9,18),0,Math.PI,st);else crack(x,f[0]+.06,f[1]+RR(3,8),RR(7,13),-Math.PI/2,0,st);}
  /* ---- névoa baixa (sprites suaves) ---- */
  const mistMat=new T.SpriteMaterial({map:TX.soft,color:'#efe6d2',transparent:true,opacity:.32,depthWrite:false,fog:true});const mists=[];
  for(let i=0;i<22;i++){const z=RR(-70,-700),s=R()<.5?-1:1,x=faceX(s,z,0)-s*RR(0,25);const sp=new T.Sprite(mistMat);sp.position.set(x,RR(3,12),z);const k=RR(40,90);sp.scale.set(k,k*.35,1);scene.add(sp);mists.push(sp);}
  // armas fixas e pontos-chave são montados pelo game.js (precisa animar)
  return {scene,sun,hemi,sky,TX,MAT,B,meshes,breach,BAR,mines,mineM,cracks,merlons,merM,spots,radar,villageL,villageB,TRZ,mists,shadowsOK,
    helpers:{Batch,M4,box,boxMM,wedgeG,prismRoof,R,RR,fbm,sm,cx,halfW,topH,faceX,pathX,groundY}};}
window.SCN={build,WALL,cx,halfW,topH,faceX,pathX,groundY,fbm,sm};
};
