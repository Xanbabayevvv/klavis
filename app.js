/* ================= ÇALMA MÜHƏRRİKİ ================= */
const held=new Map();           // basılı klavişlər: p -> {src,voice}
let pedal=false,sus=new Map(),view='home';
const keys=new Keys($('#keys')),fall=$('#fall').getContext('2d',{alpha:false,desynchronized:true});
const NS=48;
const P={sg:null,on:false,pos:0,last:0,rate:1,mode:'wait',hand:0,loop:null,metro:false,auto:true,skip:0,
  mine(n){return P.hand===0||P.hand===1&&!n.h||P.hand===2&&n.h},
  open(m,o={}){this.sg=openSong(m);const r=store.song(m.i)||{};this.mode=o.mode||P.mode;this.hand=o.hand??(r.hand||0);this.rate=o.rate||r.rate||1;this.loop=null;this.build();
    const sg=this.sg;const ph=Math.min(innerWidth,innerHeight)<560,mn=ph?(innerWidth<560?23:35):47;let lo=ph?sg.lo:Math.min(sg.lo,55),hi=ph?sg.hi:Math.max(sg.hi,79);while(hi-lo<mn){if(lo>21)lo--;if(hi<108)hi++}if(S.full){lo=21;hi=108}keys.lo=Math.max(21,lo);keys.hi=Math.min(108,hi);
    this.seek(-this.lead())},
  lead(){const b=this.sg.beats;const q=b.length>1?b[1].t-b[0].t:.6;return clamp(q*3,.9,2.2)},
  build(){const G=[];let l=null;for(const n of this.sg.N){if(!this.mine(n)||n.g)continue;if(l&&n.k-l.k<4){l.n.push(n)}else G.push(l={k:n.k,t:n.t,n:[n],left:0})}this.G=G;this.mxd=this.sg.N.reduce((a,n)=>Math.max(a,n.e-n.t),0)},
  seek(t,keep){const sg=this.sg;this.pos=t;this.skip=0;AU.hush('a');this.appKeys&&this.appKeys.clear();
    for(const n of sg.N)if(n.t>=t-.001){n.s=0}
    this.ptr=sg.N.findIndex(n=>n.t>=t-.001);if(this.ptr<0)this.ptr=sg.N.length;
    this.gi=this.G.findIndex(g=>g.t>=t-.001);if(this.gi<0)this.gi=this.G.length;for(let i=this.gi;i<this.G.length;i++)this.G[i].left=this.G[i].n.length;
    this.bp=sg.beats.findIndex(b=>b.t>=t-.001);if(this.bp<0)this.bp=sg.beats.length;this.mp=this.ptr;this.last=now();this.wait0=0;this.vf=1;this.pass0=(this.pass0||0)+1;
    if(!keep)this.reset();dirty=true},
  reset(){this.hit=this.miss=this.wrong=this.streak=0;this.dts=[];this.tot=new Float32Array(NS);this.bad=new Float32Array(NS);this.bt=new Float32Array(this.sg.bars.length+1);this.bb=new Float32Array(this.sg.bars.length+1);this.ps={h:0,w:0}},
  mark(t,ok,w=1){const s=clamp((t/(this.sg.end+.01)*NS)|0,0,NS-1);if(ok)this.tot[s]+=1;this.bad[s]+=ok?0:w;if(!ok&&w===1)this.tot[s]+=1;const b=this.barAt(t);if(ok||w===1)this.bt[b]+=1;if(!ok)this.bb[b]+=w},
  barAt(t){const B=this.sg.bars;let a=0,b=B.length-1;while(a<b){const m=(a+b+1)>>1;if(B[m]<=t+.004)a=m;else b=m-1}return a},
  start(){AU.wake();MIC.need();if(this.pos>=this.sg.end)this.seek(this.loop?this.loop[0]-this.lead()*.6:-this.lead());this.on=true;this.last=now();lockScreen();ui()},
  stop(){this.on=false;AU.hush('a');this.appKeys.clear();ui()},
  posAt(ts){return this.on&&!this.blocked?this.pos+clamp((ts-this.last)/1000,-.05,.05)*this.rate:this.pos},
  end(){return this.loop?this.loop[1]:Infinity},
  tick(t){const sg=this.sg;if(!this.on){this.last=t;return}
    let dt=clamp((t-this.last)/1000,0,.1);this.last=t;const p0=this.pos;this.vf+=(1-this.vf)*(1-Math.exp(-dt/.06));let np=p0+dt*this.rate*this.vf;
    if(this.skip>0){const s=Math.min(this.skip,Math.max(dt*.25,this.skip*(1-Math.exp(-dt/.085))));np+=s;this.skip-=s}
    this.blocked=false;let gate=Infinity;
    if(this.mode==='wait'){while(this.gi<this.G.length&&this.G[this.gi].left<=0)this.gi++;const g=this.G[this.gi];if(g&&g.t<this.end()-.002){gate=g.t;if(np>=g.t){/* sərt dayanma yox: notun üstündən yumşaq yavaşıyır, düzgün not gələndə axın qırılmır */
          const h=this.G[this.gi+1],L=Math.min((MIC.on?.17:.05)*this.rate,h?Math.max(.02,(h.t-g.t)*.6):1),x=np-Math.max(p0,g.t),y=Math.max(0,p0-g.t);np=y>=L?Math.max(p0,g.t):g.t+L-(L-y)*Math.exp(-x/L);if(dt>0)this.vf=clamp((np-p0)/(dt*this.rate),0,1);this.blocked=true;this.skip=0;if(!this.wait0)this.wait0=t}else this.wait0=0}else this.wait0=0}
    this.pos=np;if(this.mode!=='listen')addTime(dt);
    /* proqramın çaldığı notlar */
    const hz=np+(this.mode==='listen'?.22:.12)*this.rate,A=AU.ctx?AU.ctx.currentTime:0,lim=Math.min(hz,gate-.0005,this.end()-.002);
    while(this.ptr<sg.N.length&&sg.N[this.ptr].t<=lim){const n=sg.N[this.ptr++],my=this.mine(n);const snd=this.mode==='listen'?my:(!my&&S.accomp&&!MIC.on);
      if(snd){n.s=3;const wh=(n.t-np)/this.rate,du=Math.max(.05,(n.e-n.t)/this.rate-.02);if(S.toPiano&&IN.canSend){setTimeout(()=>{if(!P.on)return;IN.send([144,n.p,n.v]);setTimeout(()=>IN.send([128,n.p,0]),du*1000)},Math.max(0,wh*1000))}else AU.play(n.p,n.v*(this.mode==='listen'?1:.8),A+Math.max(0,wh),du,'a')}}
    if(this.metro&&!MIC.on)while(this.bp<sg.beats.length&&sg.beats[this.bp].t<=Math.min(hz,gate+.0005,this.end()-.002)){const b=sg.beats[this.bp++];AU.click(A+Math.max(0,(b.t-np)/this.rate),b.a)}
    /* ritm: buraxılan notlar */
    if(this.mode==='flow'){const W=(MIC.on?.27:.18)*Math.max(.7,this.rate);while(this.mp<sg.N.length&&sg.N[this.mp].t<np-W){const n=sg.N[this.mp++];if(this.mine(n)&&!n.g&&!n.s&&n.t<this.end()-.002){n.s=2;this.miss++;this.streak=0;this.ps.w++;this.mark(n.t,false)}}}
    if(this.loop&&np>=this.loop[1]-.001&&(this.mode!=='wait'||gate===Infinity)){this.pass();return}
    if(np>sg.end+.45&&gate===Infinity)this.finish()},
  pass(){const q=this.ps.h+this.ps.w,acc=q?this.ps.h/q:0;if(this.auto&&this.mode!=='listen'&&q&&this.rate<1){if(acc>=.92){setRate(Math.min(1,this.rate+.05));tip('Əla! Temp '+Math.round(this.rate*100)+'%',1600)}}
    this.ps={h:0,w:0};this.seek(this.loop[0]-this.lead()*.6,true)},
  down(p,v,ts,src){this.soft=src==='mic';if(!this.on||this.mode==='listen')return null;const at=this.posAt(ts);
    if(this.soft&&MIC.kind===1){const g=this.G[this.gi],a=at-.075*this.rate;if(this.near(p,at,.5)||this.G.slice(this.mode==='wait'?this.gi:Math.max(0,this.gi-1),this.gi+3).some(q=>Math.abs(q.t-at)<.5&&q.n.some(n=>n.p===p)))return'grace';if(this.mode==='wait'?!g||g.t-this.pos>1.2:a<-.4||a>this.sg.end)return null;this.fail(p,this.mode==='wait'?g.t:Math.max(0,a));return'bad'}
    if(this.mode==='wait'){for(let k=0;k<2;k++){const g=this.G[this.gi+k];if(!g||g.t>=this.end()-.002)break;if(g.t-this.pos>(k?.45:2.6))break;const n=g.n.find(n=>n.p===p&&n.s!==1);
          if(n){n.s=1;g.left--;this.hit++;this.streak++;this.ps.h++;this.mark(n.t,true);if(g.left<=0&&k===0){if(g.t>this.pos)this.skip=g.t-this.pos;this.wait0=0;this.gi++;while(this.gi<this.G.length&&this.G[this.gi].left<=0)this.gi++}return n}}
      const g=this.G[this.gi];if(this.near(p,at,.5))return'grace';if(!g||g.t-this.pos>1.2)return null;this.fail(p,g.t);return'bad'}
    const a=at-(S.offset/1000+(this.soft?.075:0))*this.rate,W=(this.soft?.27:.18)*Math.max(.7,this.rate);let b=null,bd=W;
    for(let i=this.mp;i<this.sg.N.length;i++){const n=this.sg.N[i];if(n.t>a+W)break;if(n.p===p&&!n.s&&this.mine(n)&&!n.g){const d=Math.abs(n.t-a);if(d<=bd){bd=d;b=n}}}
    if(b){b.s=1;this.hit++;this.streak++;this.ps.h++;this.dts.push((a-b.t)/this.rate);this.mark(b.t,true);return b}
    if(this.near(p,a,.3))return'grace';if(a<-.4||a>this.sg.end)return null;this.fail(p,Math.max(0,a));return'bad'},
  near(p,a,w){return this.sg.N.some(n=>n.p===p&&n.g&&Math.abs(n.t-a)<w)},
  fail(p,t){if(this.soft){const n=now();if(n-(this.lf||0)<300)return;this.lf=n}this.wrong++;this.streak=0;this.ps.w++;this.mark(t,false,.5);keys.err.set(p,now()+320);setTimeout(()=>keys.draw(),330)},
  acc(){const q=this.hit+this.miss+this.wrong*.5;return q?this.hit/q:0},
  finish(){this.on=false;ui();if(this.mode==='listen'){this.seek(-this.lead());return}showResult()},
  appKeys:new Map()};
/* ---------- giriş ---------- */
IN.on=(p,v,ts,src)=>{
  if(held.has(p)&&held.get(p).src!==src)return;
  let col=null;
  if(view==='play'&&P.sg&&!free){const r=P.down(p,v,ts,src);col=r==='bad'?BAD:r&&r.p?(r.h?LC[0]:RC[0]):'#9AA3E8'}else col=GL[p%12];
  const own=!src.startsWith('bt:')&&!src.startsWith('us:')&&src!=='mic',snd=S.echo==='on'&&src!=='mic'||S.echo==='auto'&&own;
  if(snd)AU.wake();const old=held.get(p);if(old)AU.stop(old.voice);const w=sus.get(p);if(w){AU.stop(w);sus.delete(p)}
  held.set(p,{src,voice:snd?AU.play(p,v):null});
  const K=view==='play'?keys:liveK;K.st.set(p,col);K.draw();
  if(view==='home'||free){(free?riseP:riseL).on(p,v,ts);showNow();if(free&&REC.on)REC.ev(p,v,ts)}
  if(src!=='kb'&&src!=='ptr'){const t0=ts;requestAnimationFrame(()=>{const c=new MessageChannel();c.port1.onmessage=()=>{IN.lat=now()-t0};c.port2.postMessage(0)})}
  if(view==='home'||free)addPress();dirty=true};
IN.off=(p,ts,src)=>{const h=held.get(p);if(!h||h.src!==src)return;held.delete(p);if(h.voice){if(pedal)sus.set(p,h.voice);else AU.stop(h.voice)}
  const K=view==='play'?keys:liveK;K.st.delete(p);K.draw();riseL.off(p,ts);riseP.off(p,ts);if(free&&REC.on)REC.up(p,ts);if(view==='home'||free)showNow();dirty=true};
IN.ped=d=>{pedal=d;if(!d){for(const v of sus.values())AU.stop(v);sus.clear()}};
function releaseAll(src){for(const[p,h]of[...held])if(h.src===src)IN.off(p,now(),src)}
/* kompüter klaviaturası */
const KB={KeyA:60,KeyW:61,KeyS:62,KeyE:63,KeyD:64,KeyF:65,KeyT:66,KeyG:67,KeyY:68,KeyH:69,KeyU:70,KeyJ:71,KeyK:72,KeyO:73,KeyL:74,KeyP:75,Semicolon:76};
addEventListener('keydown',e=>{if(e.repeat&&KB[e.code]){e.preventDefault();return}const f=document.activeElement;if(/INPUT|SELECT|TEXTAREA/.test(f.tagName)&&f.type!=='checkbox'&&f.type!=='range'||e.ctrlKey||e.metaKey||e.altKey)return;if($('dialog[open]'))return;
  if(KB[e.code]){IN.on(KB[e.code],84,e.timeStamp,'kb');e.preventDefault();return}
  if(view!=='play')return;
  if(e.code==='Escape'){goHome();return}if(free)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)P.on?P.stop():P.start()}
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();const b=P.barAt(Math.max(0,P.pos));const t=P.sg.bars[clamp(b+(e.code==='ArrowLeft'?(P.pos-P.sg.bars[b]>.5?0:-1):1),0,P.sg.bars.length-2)];P.seek(t,true)}
  else if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();setRate(P.rate+(e.code==='ArrowUp'?.05:-.05))}
  else if(e.code==='Home')restart();else if(e.code==='KeyM')$('#metro').click();else if(e.code==='KeyN')$('#staffB').click()});
addEventListener('keyup',e=>{if(KB[e.code])IN.off(KB[e.code],e.timeStamp,'kb')});
addEventListener('blur',()=>releaseAll('kb'));
function touchKeys(cv,K,yo=()=>0){const m=new Map();const pos=e=>{const r=cv.getBoundingClientRect();return K().at(e.clientX-r.left,e.clientY-r.top-yo())};
  cv.addEventListener('pointerdown',e=>{if(e.offsetY<yo())return;const p=pos(e);if(p===null)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}m.set(e.pointerId,p);IN.on(p,88,e.timeStamp,'ptr')});
  cv.addEventListener('pointermove',e=>{if(!m.has(e.pointerId))return;const p=pos(e),o=m.get(e.pointerId);if(p!==null&&p!==o){IN.off(o,e.timeStamp,'ptr');m.set(e.pointerId,p);IN.on(p,88,e.timeStamp,'ptr')}});
  for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(m.has(e.pointerId)){IN.off(m.get(e.pointerId),e.timeStamp,'ptr');m.delete(e.pointerId)}})}
/* ================= EKRAN ================= */
let dirty=true,free=false;
const liveCv=$('#live'),liveKc=document.createElement('canvas');liveKc.style.cssText='top:auto;bottom:0;height:auto';liveCv.after(liveKc);
const liveK=new Keys(liveKc),riseL=new Rise(liveCv),riseP=new Rise(document.createElement('canvas'));riseP.x=fall;riseP.size=function(W,H){this.W=W;this.H=H};
touchKeys(liveKc,()=>liveK);touchKeys($('#keys'),()=>keys);
let FW=0,FH=0;
function layout(){
  if(view==='home'){const r=liveCv.parentElement.getBoundingClientRect(),W=Math.round(r.width),H=Math.round(r.height),h=clamp(W/52*4.6,84,132);liveK.lo=W<700?48:21;liveK.hi=W<700?84:108;riseL.size(W,H);liveK.size(W,h);riseL.base=H-h}
  else{const W=innerWidth;keys.size(W,clamp(innerHeight*.19,innerHeight<520?74:96,innerWidth<560?130:200));const r=$('#stage').getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);FW=Math.round(r.width);FH=Math.round(r.height);const c=$('#fall');c.width=FW*d;c.height=FH*d;fall.setTransform(d,0,0,d,0,0);riseP.size(FW,FH);
    const t=$('#time');TH=innerHeight<520?28:46;t.style.height=TH+'px';TW=t.clientWidth||W-32;t.width=TW*d;t.height=TH*d;tx.setTransform(d,0,0,d,0,0);tcache=null}
  dirty=true}
const tx=$('#time').getContext('2d');const t0d=()=>Math.min(2,devicePixelRatio||1);let TW=0,TH=46,tcache=null,drag=null;
function drawTime(){const sg=P.sg,x=tx,H=TH,U=H/2-5,E=sg.end||1;if(!tcache){const n=Math.max(40,TW/4|0),a=new Float32Array(n),b=new Float32Array(n);for(const q of sg.N){const i=clamp(q.t/E*n|0,0,n-1);(q.h?b:a)[i]++}const mx=Math.max(...a,...b,1);tcache={n,a:a.map(v=>Math.sqrt(v/mx)),b:b.map(v=>Math.sqrt(v/mx))}}
  x.clearRect(0,0,TW,H);const X=t=>clamp(t/E,0,1)*TW,px=X(P.pos),L=drag&&drag.m?[Math.min(drag.a,drag.b),Math.max(drag.a,drag.b)]:P.loop;
  x.fillStyle='#0F1138';x.beginPath();x.roundRect(0,2,TW,H-4,6);x.fill();if(L){x.fillStyle='#3A41A0';x.beginPath();x.roundRect(X(L[0]),2,X(L[1])-X(L[0]),H-4,4);x.fill()}
  if(!tcache.im||tcache.d!==t0d()){const d=tcache.d=t0d(),c=tcache.im=document.createElement('canvas');c.width=Math.max(1,TW*d);c.height=H*d;const y=c.getContext('2d');y.scale(d,d);const w=TW/tcache.n;for(let i=0;i<tcache.n;i++){y.fillStyle=RC[0];const u=tcache.a[i]*U;y.fillRect(i*w,H/2-u,w-1,u);y.fillStyle=LC[0];const v=tcache.b[i]*U;y.fillRect(i*w,H/2+1,w-1,v)}}
  const part=(a,b,o)=>{a=Math.max(0,a);b=Math.min(TW,b);if(b-a<.5)return;const d=tcache.d;x.globalAlpha=o;x.drawImage(tcache.im,a*d,0,(b-a)*d,H*d,a,0,b-a,H)},l0=L?X(L[0]):0,l1=L?X(L[1]):TW;
  for(const[a,b,k]of L?[[0,l0,.45],[l0,l1,1],[l1,TW,.45]]:[[0,TW,1]]){part(a,Math.min(b,px),.95*k);part(Math.max(a,px),b,.42*k)}
  x.globalAlpha=1;x.fillStyle='#fff';x.fillRect(px-1,0,2.5,H)}
(()=>{const c=$('#time'),T=e=>clamp((e.clientX-c.getBoundingClientRect().left)/TW,0,1)*P.sg.end;const snap=(t,up)=>{const B=P.sg.bars,i=P.barAt(t);return up?B[Math.min(i+(t-B[i]>.02?1:0),B.length-1)]:B[i]};
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);drag={a:T(e),b:T(e),x:e.clientX,m:false};dirty=true});
  c.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientX-drag.x)>8)drag.m=true;drag.b=T(e);dirty=true});
  c.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;if(d.m)setLoop(snap(Math.min(d.a,d.b)),snap(Math.max(d.a,d.b),true));else{const t=snap(d.a);if(P.loop&&(t<P.loop[0]-.01||t>=P.loop[1]))setLoop(null);P.seek(t-(P.on?P.lead()*.5:0),true)}dirty=true})})();
function setLoop(a,b,q){if(a===null){P.loop=null;tip('Təkrar söndürüldü',1500)}else{if(b-a<.1)return;P.loop=[a,b];P.ps={h:0,w:0};P.seek(a-(P.on?P.lead()*.6:.35),true);const i=P.barAt(a)+1,j=P.barAt(b-.05)+1;if(!q)tip((i===j?i+'-ci xanə':i+'–'+j+' xanələr')+' təkrarlanır. Ləğv etmək üçün kənarına kliklə',3800)}dirty=true}
let tipT=0,tipOn=false;function tip(s,ms){const t=$('#tip');t.textContent=s;t.hidden=!s;tipOn=!!s;clearTimeout(tipT);if(ms)tipT=setTimeout(()=>{t.hidden=true;tipOn=false},ms)}
const mW=new Map(),tw=(x,s,f)=>{const k=f+s;let w=mW.get(k);if(w===undefined){w=x.measureText(s).width;if(mW.size>900)mW.clear();mW.set(k,w)}return w};let cF='';const beamG={};function beam(c,H){const k=c+H;return beamG[k]||(beamG[k]=(()=>{const g=fall.createLinearGradient(0,H-170,0,H);g.addColorStop(0,c+'00');g.addColorStop(1,c+'77');return g})())}
function drawFall(){
  const x=fall,W=FW,g=keys.g,sg=P.sg,SH=S.staff?clamp(FH*.36,130,190):0,H=FH,pos=P.pos,win=clamp(3.1*Math.sqrt(P.rate)*(H-SH)/430,1.6,4.6),V=(H-SH)/win;
  x.fillStyle='#171A49';x.fillRect(0,SH,W,H-SH);
  x.strokeStyle='#23285F';x.lineWidth=1;x.beginPath();for(let p=g.lo;p<=g.hi;p++){if(p%12===0||p%12===5){x.moveTo(g.x[p]+.5,SH);x.lineTo(g.x[p]+.5,H)}}x.stroke();
  if(P.loop){x.fillStyle='#3A41A033';const a=H-(P.loop[1]-pos)*V,b=H-(P.loop[0]-pos)*V;x.fillRect(0,Math.max(SH,a),W,b-Math.max(SH,a))}
  x.strokeStyle='#343A85';x.fillStyle='#7F86C6';x.font='500 12px Onest';x.textAlign='left';x.beginPath();const b0=P.barAt(Math.max(0,pos));for(let i=b0;i<sg.bars.length-1;i++){const y=H-(sg.bars[i]-pos)*V;if(y<SH)break;if(y<=H){x.moveTo(0,y+.5);x.lineTo(W,y+.5);x.fillText(i+1,6,y-5)}}x.stroke();
  cF='';const N=sg.N;let a=0,b=N.length;const tl=pos-P.mxd-.01;while(a<b){const m=(a+b)>>1;if(N[m].t<tl)a=m+1;else b=m}
  P.appKeys.clear();const hint=keys.hint;hint.clear();const blackQ=[];const nmOn=S.names!=='none';
  const one=n=>{const my=P.mine(n),C=n.h?LC:RC,bk=isB(n.p),y1=H-(n.t-pos)*V,h=Math.max(n.g?7:10,(n.e-n.t)*V-3),X=g.x[n.p]+1,w=g.ww[n.p]-2,y0=y1-h;if(y0>H||y1<SH-4)return;
    const live=n.t<=pos+.001&&n.e>pos&&(n.s===3&&P.on||n.s===1&&held.has(n.p));
    let col=bk?C[1]:C[0];x.globalAlpha=1;if(n.s===2)col='#565C9C';else if(!my&&P.mode!=='listen'||P.mode==='listen'&&!my)x.globalAlpha=.32;else if(n.s===1)col=C[2];
    if(live){{const ga=x.globalAlpha;x.globalAlpha=1;x.fillStyle=beam(C[0],H);x.fillRect(X-1,H-170,w+2,170);x.globalAlpha=ga}if(n.s===3)P.appKeys.set(n.p,my?C[0]:C[0]+'99')}
    x.fillStyle=col;const top=Math.max(SH-6,y0),hh=Math.min(y1,H+8)-top;if(hh<=0)return;x.beginPath();x.roundRect(X,top,w,hh,Math.min(5,w/3));x.fill();
    if(my||P.mode==='listen'){x.fillStyle='#ffffff50';x.fillRect(X+2,top+3,Math.min(3,w*.16),Math.max(0,hh-6));
      const hv=Math.min(y1,H)-top,fs=Math.min(clamp(w*.46,9,17),hv-3);if(!n.g&&n.s!==2&&fs>=9){x.fillStyle='#191D4F';x.textAlign='center';const ft='650 '+(Math.round(fs*2)/2)+'px Onest';if(ft!==cF)x.font=cF=ft;const yb=Math.min(y1,H)-(hv<fs+9?Math.max(2,(hv-fs*.72)/2):6);let u=0;if(S.finger&&n.f){x.fillText(n.f,X+w/2,yb);u=fs+3}if(nmOn&&hv>fs+u+1&&w>13){let s=nm(n.p);if(tw(x,s,ft)>w)s=s.replace(/[♯♭]/,'');if(tw(x,s,ft)<=w+1)x.fillText(s,X+w/2,yb-u)}}}
    x.globalAlpha=1};
  for(let i=a;i<N.length;i++){const n=N[i];if((n.t-pos)*V>H-SH+4)break;if(isB(n.p))blackQ.push(n);else one(n)}blackQ.forEach(one);
  const gg=P.mode!=='listen'?P.G[P.gi]:null;
  if(P.mode==='wait'&&gg)for(const n of gg.n)if(n.s!==1)hint.set(n.p,n.h?LC[0]:RC[0]);
  if(S.staff)drawStaff(x,sg,Math.max(0,pos),W,SH,n=>P.mode==='listen'?P.mine(n):P.mine(n));
  if(P.mode==='wait'&&P.blocked&&P.on&&P.wait0&&now()-P.wait0>2600&&gg&&!tipT0){tipT0=gg;tip('Bas: '+gg.n.filter(n=>n.s!==1).map(n=>nm(n.p,S.names==='none'?'do':S.names)).join(' + '))}
  else if(tipT0&&tipT0!==gg){tipT0=null;tip('')}
}
let tipT0=null,hudT='',ksig='';
function frame(ts){requestAnimationFrame(frame);const t=Math.min(now(),ts||now());
  if(view==='home'||free)MIC.sync();if(view==='home'){if(dirty||riseL.t.length){riseL.draw(liveK.g,riseL.base);dirty=false}return}
  if(free){if(dirty||riseP.t.length){riseP.draw(keys.g,FH,.16);dirty=false}if(REC.on)$('#rec').textContent='Saxla  '+fmt((t-REC.t0)/1000);return}
  if(!P.sg)return;P.tick(t);MIC.sync();if(!P.on&&!dirty)return;if(!P.on)dirty=false;
  drawFall();drawTime();
  let s='';for(const[p,c]of P.appKeys)s+=p+c;for(const p of keys.hint.keys())s+='h'+p;
  if(s!==ksig){ksig=s;for(const p of[...keys.st.keys()])if(!held.has(p))keys.st.delete(p);for(const[p,c]of P.appKeys)if(!held.has(p))keys.st.set(p,c);keys.draw()}
  const q=P.hit+P.miss+P.wrong,h=P.mode==='listen'||!q?'':Math.round(P.acc()*100)+'%|'+(P.streak>=5?P.streak+' ardıcıl düzgün':P.wrong+P.miss?(P.wrong+P.miss)+' səhv':MIC.on?'Dinləyirəm':'Səhvsiz');if(h!==hudT){hudT=h;const[a,b]=h.split('|');$('#hud b').textContent=a||'';$('#hud span').textContent=b||''}}
/* ================= SƏRBƏST ÇALMA ================= */
function showNow(){const ps=[...held.keys()].sort((a,b)=>a-b),m=S.names==='none'?'do':S.names,one=p=>nm(p,m)+' '+((p/12|0)-1),c=chordName(ps);
  const big=c||(ps.length===1?one(ps[0]):ps.length?ps.map(p=>nm(p,m)).join(' '):''),sm=ps.length>1&&c?ps.map(p=>nm(p,m)).join('  '):ps.length===1?CD[ps[0]%12]+((ps[0]/12|0)-1):'';
  const a=free?$('#chord b'):$('#nowNote'),b=free?$('#chord span'):$('#nowSub');a.textContent=big;b.textContent=sm;a.style.fontSize=big.length>12?'34px':''}
const REC={on:false,ev(p,v,ts){this.o.set(p,[ts,v])},up(p,ts){const s=this.o.get(p);if(!s)return;this.o.delete(p);const k=.192;this.n.push([Math.round((s[0]-this.t0)*k),Math.max(4,Math.round((ts-s[0])*k)),p,p>=60?0:1,s[1],0])},
  start(){this.on=true;this.t0=now();this.o=new Map();this.n=[];$('#rec').classList.remove('sec')},
  async end(){this.on=false;for(const p of[...this.o.keys()])this.up(p,now());$('#rec').textContent='Yazmağa başla';if(!this.n.length){toast('Heç bir not yazılmadı');return}
    this.n.sort((a,b)=>a[0]-b[0]);const f=Math.max(0,this.n[0][0]-48);this.n.forEach(n=>n[0]-=f);const d=new Date(),m=mkSong(this.n,'Yazım, '+d.getDate()+' '+['yanvar','fevral','mart','aprel','may','iyun','iyul','avqust','sentyabr','oktyabr','noyabr','dekabr'][d.getMonth()]+' '+d.toTimeString().slice(0,5),store.d.profiles.find(p=>p.id===store.d.cur).name,[[0,120]],[[0,4,4]],[[0,0]]);
    MINE.unshift(m);await idb.put(m).catch(()=>{});toast('Saxlandı: “Mənim mahnılarım” bölməsində')}};
/* ================= GÖRÜNÜŞLƏR ================= */
const fmt=s=>{s=Math.max(0,Math.round(s));return(s/60|0)+':'+String(s%60).padStart(2,'0')};
let toT;function toast(s,ms=3600){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toT);toT=setTimeout(()=>t.hidden=true,ms)}
function show(v){view=v;$('#home').hidden=v!=='home';$('header').hidden=v!=='home';$('#play').hidden=v!=='play';document.body.style.overflow=v==='play'?'hidden':'';for(const p of[...held.keys()])IN.off(p,now(),held.get(p).src);keys.st.clear();liveK.st.clear();layout()}
let scroll=0;
function openPlay(m,o={}){scroll=scrollY;free=false;AU.wake();P.open(m,o);if(S.finger)fingers(P.sg);const e=store.edit(m.i);e.last=Date.now();store.save();
  $('#pT').textContent=m.t;$('#pC').textContent=m.c;$('#ctl').style.display='contents';$('#rec').hidden=true;$('#timewrap').hidden=false;$('#hud').hidden=false;$('#chord').hidden=true;$('#staffB').hidden=false;tip('');hudT='x';ksig='x';show('play');MIC.need();ui();
  if(!store.d.seen){store.d.seen=1;store.save();tip((matchMedia('(pointer:coarse)').matches?'Sarı düymə ilə başla.':'Boşluq düyməsi ilə başla.')+' Üstdəki zolaqda bir hissəni sürüşdürüb seçsən, təkrarlanacaq.',7000)}}
function openFree(){scroll=scrollY;free=true;P.sg=null;AU.wake();$('#pT').textContent='Sərbəst çalma';$('#pC').textContent='Basdığın notlar və akkordlar';$('#ctl').style.display='none';$('#rec').hidden=false;$('#timewrap').hidden=true;$('#hud').hidden=true;$('#chord').hidden=false;$('#staffB').hidden=true;tip('');keys.lo=innerWidth<700?48:21;keys.hi=innerWidth<700?84:108;keys.hint.clear();riseP.t=[];show('play');MIC.need();showNow()}
function goHome(){if(REC.on)REC.end();if(P.on)P.stop();if(P.sg){const e=store.edit(P.sg.m.i);e.rate=P.rate;e.hand=P.hand;store.save()}free=false;P.sg=null;show('home');MIC.need();render();scrollTo(0,scroll)}
const IC={play:'<svg class="ic" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',pause:'<svg class="ic" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',heart:'<svg class="ic" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20z"/></svg>'};
function ui(){if(!P.sg)return;$('#go').innerHTML=P.on?IC.pause:IC.play;$$('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===P.mode));$$('#hand button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===P.hand));
  $('#to').innerHTML=Math.round(P.rate*100)+'%<small>temp</small>';$('#metro').setAttribute('aria-pressed',P.metro);$('#staffB').setAttribute('aria-pressed',S.staff);dirty=true}
function setRate(r){P.rate=clamp(Math.round(r*20)/20,.2,1.5);P.last=now();ui()}
function restart(){const w=P.on;P.stop();P.seek(P.loop?P.loop[0]-P.lead()*.6:-P.lead());if(w)P.start();ui()}
$('#back').onclick=goHome;$('#go').onclick=e=>{P.on?P.stop():P.start();e.currentTarget.blur()};$('#rew').onclick=restart;$('#tm').onclick=()=>setRate(P.rate-.05);$('#tp').onclick=()=>setRate(P.rate+.05);
$('#metro').onclick=()=>{P.metro=!P.metro;AU.wake();P.bp=P.sg.beats.findIndex(b=>b.t>=P.pos);if(P.bp<0)P.bp=1e9;ui()};$('#staffB').onclick=()=>{S.staff=!S.staff;ui()};
$('#mode').onclick=e=>{const v=e.target.dataset.v;if(!v)return;P.stop();P.mode=v;MIC.need();P.seek(P.loop?P.loop[0]-.35:P.pos>0?P.sg.bars[P.barAt(P.pos)]:-P.lead());ui();e.target.blur()};
$('#hand').onclick=e=>{const t=e.target.closest('button'),v=t&&t.dataset.v;if(v===undefined||v===null)return;P.stop();P.hand=+v;P.build();P.seek(P.pos>0?P.sg.bars[P.barAt(P.pos)]:-P.lead());ui();t.blur()};
$('#rec').onclick=()=>REC.on?REC.end():REC.start();
let lock=null;async function lockScreen(){try{if(!lock||lock.released)lock=await navigator.wakeLock.request('screen')}catch(e){}}
/* ---------- nəticə ---------- */
function starOf(a){return a>=.95?3:a>=.82?2:a>=.6?1:0}
function showResult(){const m=P.sg.m,a=P.acc(),st=starOf(a),e=store.edit(m.i),cells=[...P.tot].map((t,i)=>t?clamp(1-P.bad[i]/t,0,1):-1);let l=1;for(let i=0;i<cells.length;i++)cells[i]=cells[i]<0?l:(l=cells[i]);
  const full=P.hand===0,best=full&&(!e.acc||a>e.acc);if(full){if(best){e.acc=+a.toFixed(3);e.stars=Math.max(e.stars||0,st)}const o=e.cells;e.cells=cells.map((c,i)=>+Math.max(c,o?o[i]:0).toFixed(2))}else{const k=P.hand===1?'aR':'aL';e[k]=Math.max(e[k]||0,+a.toFixed(3))}e.plays=(e.plays||0)+1;store.save();
  $('#rT').textContent=m.t;$('#rP').textContent=Math.round(a*100)+'%';$('#rS').innerHTML=[0,1,2].map(i=>`<i class="${i<st?'on':''}"></i>`).join('');drawWindow($('#rWin'),m,cells);
  const L=[`<b>${P.hit}</b> düzgün not, <b>${P.wrong}</b> səhv klaviş`+(P.miss?`, <b>${P.miss}</b> buraxılmış`:'')];
  if(P.dts.length>5){const d=P.dts.reduce((x,y)=>x+y,0)/P.dts.length*1000;L.push(Math.abs(d)<18?'Ritmin dəqiqdir':`Orta hesabla <b>${Math.abs(d)|0} ms</b> ${d<0?'tez':'gec'} basırsan`)}
  if(!full)L.push(P.hand===1?'Yalnız sağ əl çalındı':'Yalnız sol əl çalındı');else if(best&&e.plays>1)L.push('Bu mahnıda ən yaxşı nəticən');
  /* ən zəif 4 xanə */
  const nb=P.sg.bars.length-1,w=Math.min(4,nb);let bi=-1,bv=0;for(let i=0;i+w<=nb;i++){let t=0,b=0;for(let k=0;k<w;k++){t+=P.bt[i+k];b+=P.bb[i+k]}const v=t?b/t*Math.min(1,t/4):0;if(v>bv+.001){bv=v;bi=i}}
  if(a<.999)L.push('Pəncərənin solğun hissələri səhv etdiyin yerlərdir');
  $('#rL').innerHTML=L.map(x=>`<li>${x}</li>`).join('');const A=$('#rA');A.innerHTML='';const btn=(t,c,f)=>{const b=document.createElement('button');b.className='btn'+(c?' sec':'');b.textContent=t;b.onclick=()=>{$('#res').close();f()};A.append(b)};
  const nx=nextOf(m);if(bi>=0&&bv>.12&&nb>4){btn(`${bi+1}–${bi+w} xanələri təkrarla`,0,()=>{setRate(Math.max(.4,Math.min(P.rate,.65)));P.reset();setLoop(P.sg.bars[bi],P.sg.bars[bi+w]);P.start()});btn('Yenidən çal',1,()=>{P.loop=null;P.seek(-P.lead());P.start()})}
  else{btn('Yenidən çal',st>=2&&nx?1:0,()=>{P.loop=null;P.seek(-P.lead());P.start()});if(st>=2&&nx)btn('Növbəti: '+nx.t.slice(0,26)+(nx.t.length>26?'…':''),0,()=>openPlay(nx,{mode:P.mode,hand:0,rate:1}))}
  P.seek(-P.lead(),true);$('#res').showModal()}
function nextOf(m){const l=LIB.filter(x=>x.k===m.k&&x.d>m.d&&!((store.song(x.i)||{}).stars>=2));return l[0]||LIB.find(x=>x.d>m.d&&!store.song(x.i))}
$('#res').addEventListener('close',()=>ui());
/* ---------- vaxt və həftəlik hədəf ---------- */
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let accT=0,lastPress=0;function addTime(s){accT+=s;if(accT>4){const D=store.me.days,k=day();D[k]=Math.round((D[k]||0)+accT);accT=0;store.save()}}
function addPress(){const t=now();if(t-lastPress<6000)addTime((t-lastPress)/1000);lastPress=t}
function drawGoal(){const D=store.me.days,n=new Date(),w=(n.getDay()+6)%7;let done=0,h='';for(let i=0;i<7;i++){const d=new Date(n);d.setDate(n.getDate()-w+i);const s=D[day(d)]||0;if(s>=600)done++;h+=`<i class="${s>=600?'full':s>30?'half':''}" title="${['B.e.','Ç.a.','Ç.','C.a.','C.','Ş.','B.'][i]} ${Math.round(s/60)} dəq"></i>`}
  $('#days').innerHTML=h;const t=Math.round((D[day()]||0)/60);$('#goalTxt').innerHTML=done>=3?`<strong>Hədəf tamamdır:</strong> bu həftə ${done} gün çalmısan.`:`Hədəf: həftədə 3 gün, gündə 10 dəqiqə. <strong>Bu gün ${t} dəq</strong>, tamamlanan gün: ${done}.`}
/* ================= KİTABXANA ================= */
let MINE=[],F={q:'',lv:-1,cat:'*'};
const norm=s=>s.toLowerCase().replace(/[əäáàâ]/g,'a').replace(/e/g,'a').replace(/[ıİîí]/g,'i').replace(/i̇/g,'i').replace(/[öóô]/g,'o').replace(/[üúû]/g,'u').replace(/[şś]/g,'s').replace(/[çć]/g,'c').replace(/ğ/g,'g').replace(/é/g,'a').replace(/(.)\1/g,'$1');
const stars=n=>`<span class="stars" title="${n||0} / 3">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){IO.unobserve(e.target);const c=e.target,m=byId(c.dataset.i);if(m){const d=Math.min(2,devicePixelRatio||1);c.width=c.height=c.clientWidth*d;const r=store.song(m.i);drawWindow(c,m,r&&r.cells)}}}),{rootMargin:'300px'});
const byId=i=>LIB.find(m=>m.i===i)||MINE.find(m=>m.i===i);
function pick(){const q=norm(F.q.trim());let l=F.cat==='mine'?MINE:F.cat==='fav'?[...MINE,...LIB].filter(m=>(store.song(m.i)||{}).fav):F.cat==='*'?[...LIB,...(q?MINE:[])]:LIB.filter(m=>m.k===F.cat);
  if(F.lv>=0)l=l.filter(m=>m.l===F.lv);if(q){const w=q.split(/\s+/);l=l.filter(m=>{const t=m._s||(m._s=norm(m.t+' '+m.c));return w.every(x=>t.includes(x))})}return l}
function renderCats(){$('#cats').innerHTML=CATS.map(([k,t])=>{const n=k==='*'?LIB.length:k==='mine'?MINE.length:k==='fav'?Object.values(store.me.songs).filter(s=>s.fav).length:LIB.filter(m=>m.k===k).length;return`<button data-k="${k}" aria-pressed="${F.cat===k}">${t}<sup>${n}</sup></button>`}).join('')}
function renderList(){const l=pick(),b=$('#list');if(!l.length){b.innerHTML=`<div class="none">${F.cat==='mine'&&!F.q?'<b>Hələ öz mahnın yoxdur</b>İstədiyin mahnının MIDI faylını (.mid) bu pəncərəyə burax və ya yuxarıdakı “MIDI fayl əlavə et” düyməsini bas. Sərbəst çalmada yazdıqların da burada olacaq.':F.cat==='fav'&&!F.q?'<b>Sevimli mahnı seçilməyib</b>Mahnının yanındakı ürək işarəsini bas, burada görünsün.':'<b>Uyğun mahnı tapılmadı</b>Başqa söz yaz və ya çətinlik filtrini “Hamısı” et. Olmayan mahnını MIDI faylı kimi əlavə edə bilərsən.'}</div>`;return}
  b.innerHTML=l.map(m=>{const r=store.song(m.i)||{};return`<div class="row"><canvas data-i="${m.i}" aria-hidden="true"></canvas><button class="open" data-o="${m.i}"><span class="tt">${esc(m.t)}</span><small>${esc(m.c)}</small></button><div class="meta"><b>${LEVEL[m.l]}</b> ${fmt(m.s)}<br>${r.acc?stars(r.stars):r.last?'Başlanıb':'&nbsp;'}</div>${m.k==='mine'?`<button class="fav" data-del="${m.i}" aria-label="Sil" title="Sil"><svg class="ic" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>`:`<button class="fav" data-f="${m.i}" aria-pressed="${!!r.fav}" aria-label="Sevimli">${IC.heart}</button>`}</div>`}).join('');
  $$('canvas',b).forEach(c=>IO.observe(c))}
function renderTop(){const rs=Object.entries(store.me.songs).filter(([i,r])=>r.last&&byId(i)).sort((a,b)=>b[1].last-a[1].last).slice(0,3).map(([i])=>byId(i));const st=['e-ode','a-sari_gelin','x-five'].map(byId).filter(Boolean);
  const l=[...rs,...st.filter(x=>!rs.includes(x))].slice(0,3);$('#contH').textContent=rs.length?'Davam et':'Buradan başla';
  $('#cont').innerHTML=l.map(m=>{const r=store.song(m.i)||{};return`<button class="big" data-o="${m.i}"><canvas data-i="${m.i}" aria-hidden="true"></canvas><span><span class="tt">${esc(m.t)}</span><small>${esc(m.c)}, ${LEVEL[m.l].toLowerCase()}</small><small>${r.acc?stars(r.stars)+' '+Math.round(r.acc*100)+'%':fmt(m.s)}</small></span></button>`}).join('');$$('#cont canvas').forEach(c=>IO.observe(c));drawGoal()}
function render(){renderTop();renderCats();renderList();$('#btnProf span').textContent=store.d.profiles.find(p=>p.id===store.d.cur).name}
$('#q').oninput=e=>{F.q=e.target.value;renderList()};
$('#lv').onclick=e=>{const v=e.target.dataset.v;if(v===undefined)return;F.lv=+v;$$('#lv button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===F.lv));renderList()};
$('#cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;F.cat=b.dataset.k;renderCats();renderList()};
$('main').addEventListener('click',e=>{const o=e.target.closest('[data-o]'),f=e.target.closest('[data-f]'),d=e.target.closest('[data-del]');if(o)openPlay(byId(o.dataset.o));
  else if(f){const r=store.edit(f.dataset.f);r.fav=!r.fav;store.save();f.setAttribute('aria-pressed',r.fav);renderCats();if(F.cat==='fav')renderList()}
  else if(d){const m=byId(d.dataset.del);if(!d.dataset.sure){d.dataset.sure=1;const h=d.innerHTML;d.innerHTML='<b>Sil?</b>';setTimeout(()=>{delete d.dataset.sure;d.innerHTML=h},2600)}else{MINE=MINE.filter(x=>x!==m);idb.del(m.i);render()}}});
$('#navFree').onclick=openFree;$('#navLib').onclick=()=>$('main').scrollIntoView();
/* ---------- idxal ---------- */
async function addFiles(fs){let ok=0,er='';for(const f of fs){try{const m=readMidi(await f.arrayBuffer(),f.name);MINE.unshift(m);await idb.put(m).catch(()=>{});ok++}catch(e){er=f.name+': '+e.message}}
  if(ok){F.cat='mine';F.q='';F.lv=-1;$('#q').value='';$$('#lv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='-1'));render();$('#cats').scrollIntoView({block:'start'});toast(ok===1?'“'+MINE[0].t+'” əlavə edildi':ok+' mahnı əlavə edildi')}if(er)toast(er,6000)}
$('#imp').onclick=()=>$('#file').click();$('#file').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
let dc=0;addEventListener('dragenter',e=>{if(view==='home'&&[...e.dataTransfer.types].includes('Files')){dc++;$('#drop').hidden=false}});addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('#drop').hidden=true}});addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();dc=0;$('#drop').hidden=true;if(view==='home')addFiles([...e.dataTransfer.files])});
/* ================= BAĞLANTI ================= */
const NOPIANO=LINKED||!HASBT&&!HASMIDI;
IN.change=()=>{const L=[...IN.src.values()],on=IN.live[0]||(MIC.on?{name:'Mikrofon'}:null),w=L.find(s=>s.st==='wait');const c=on?'dot on':w?'dot wait':'dot';$$('#btnConn .dot,#connB .dot').forEach(d=>d.className=c);$('#btnConn span').textContent=on?on.name:w?'Qoşulur…':'Pianonu qoş';
  const h=$('#say h1'),p=$('#say p');h.textContent=on?MIC.on?'Çal, səni eşidirəm':'Çal, hər notu görəcəksən':NOPIANO?'Klavişə toxun, notu gör':'Pianonu qoş, klavişi bas';$('#say .acts').hidden=!!on||LINKED;p.hidden=!!on;
  p.textContent=LINKED?'Kitabxana, dinləmə və məşq bu linkdə işləyir. Pianonu qoşmaq isə olmur, çünki brauzer linkin içindən Bluetooth və USB-yə icazə vermir.':IOS&&NOPIANO?'Heç nə qoşmaq lazım deyil. Telefonu pianonun üstünə qoy, tətbiq mikrofonla dinləyib basdığın notları tanıyacaq.':IOS?'Pianonu MIDIWeb-in Bluetooth düyməsindən seç, sonra aşağıdakı düyməni bas. Basdığın hər not burada görünəcək.':'Basdığın hər not elə o anda burada görünəcək. Pianosuz da yoxlaya bilərsən: ekrandakı klavişlərə toxun və ya kompüterin A S D F G H J düymələrini bas.';
  if(matchMedia('(pointer:coarse)').matches&&!IOS&&!NOPIANO)p.textContent='Basdığın hər not elə o anda burada görünəcək. Pianosuz da yoxlaya bilərsən: ekrandakı klavişlərə toxun.';drawConn()};
function drawConn(){$('#cMic').textContent=MIC.on?'Mikrofonu söndür':'Mikrofonla dinlə';const L=[...IN.src];$('#cState').textContent=L.some(([,s])=>!s.virt)?'':LINKED?'Bu link versiyasında piano qoşulmur: brauzer buna icazə vermir. Kompüterdə Klavis.bat və ya Klavis.html faylını aç, Bluetooth və USB orada işləyir.':MIC.on?'Mikrofon işləyir, piano səslə dinlənilir.':'Hazırda qoşulu piano yoxdur.';$('#cState').hidden=L.some(([,s])=>!s.virt);
  $('#cList').innerHTML=L.filter(([,s])=>!s.virt).map(([i,s])=>`<div class="conn"><i class="dot ${s.st==='on'?'on':'wait'}"></i><b>${esc(s.name)}</b><span>${s.st==='on'?s.kind:'Qoşulur…'}</span>${s.d?`<button class="link" data-x="${esc(i)}">Ayır</button>`:''}</div>`).join('')+(IN.live.length?`<p style="margin-top:12px">${IN.lat!==null?'Son notun proqramda ekrana çıxma müddəti: <strong>'+Math.max(1,Math.round(IN.lat))+' ms</strong>.':'Yoxlamaq üçün pianoda bir klaviş bas.'}</p>`:'');
  const u=L.some(([i])=>i.startsWith('us:'));$('#cUsb').hidden=u&&IN.live.length>0;$('#cUsbT').textContent=u&&IN.live.length?'Piano tanındı və işləyir.':IOS?'Pianonu əvvəlcə MIDIWeb-in Bluetooth pəncərəsindən qoş. Sonra bu düyməni bas.':IN.ma?'İcazə var, amma kabellə qoşulmuş piano görünmür. Kabeli yoxla və pianonu yandır.':'Kabeli tax və icazə ver. Sonra piano avtomatik tanınacaq.'}
$('#cList').onclick=e=>{const i=e.target.dataset.x;if(i)IN.drop(i)};
async function conn(f){if(LINKED)return;const er=$('#cErr');er.hidden=true;$$('#dConn .btn').forEach(b=>b.disabled=true);AU.wake();try{if(await f()&&(IN.live.length||MIC.on)){$('#dConn').close();if(MIC.on&&!IN.live.length)toast('Mikrofon açıldı. Telefonu pianoya yaxın qoy.');else{MIC.stop();S.mic=false;toast('Piano qoşuldu: '+IN.live[0].name)}}}catch(e){if(!$('#dConn').open)$('#dConn').showModal();er.textContent=e.message;er.hidden=false}$$('#dConn .btn').forEach(b=>b.disabled=false);drawConn()}
const openConn=()=>{$('#cErr').hidden=true;drawConn();$('#dConn').showModal()};
$('#btnConn').onclick=$('#connB').onclick=openConn;$('#cBt').onclick=$('#heroBt').onclick=()=>conn(()=>IN.bt(false));$('#cAll').onclick=()=>conn(()=>IN.bt(true));$('#cUsb').onclick=()=>conn(()=>IN.usb());$('#heroUsb').onclick=()=>{openConn();conn(()=>IN.usb())};
/* cihaza görə bağlantı seçimləri */
const micOn=()=>conn(()=>MIC.start());$('#cMic').onclick=()=>{if(MIC.on){S.mic=false;MIC.stop();drawConn()}else micOn()};$('#gMic').hidden=!MIC.can;
$('#gBt').hidden=NOPIANO||!HASBT;$('#gUsb').hidden=NOPIANO||!HASMIDI;$('#gHelp').hidden=NOPIANO||IOS;$('#gIos').hidden=LINKED||!IOS||HASMIDI||HASBT;
if(!HASBT){$('#heroUsb').hidden=true;$('#heroBt').textContent=NOPIANO?'Mikrofonla başla':'Pianonu qoş';$('#heroBt').onclick=()=>NOPIANO?micOn():conn(()=>IN.usb().then(r=>{if(!r)openConn();return r}));if(NOPIANO&&!MIC.can)$('#heroBt').hidden=true}
if(IOS&&HASMIDI&&!HASBT){$('#gUsb h3').textContent='Piano';$('#cUsb').textContent='Pianonu tap'}
$('#cCopy').onclick=async()=>{const u=location.href.split('#')[0];try{await navigator.clipboard.writeText(u);toast('Link kopyalandı')}catch(e){toast(u,9000)}};
setInterval(()=>{if($('#dConn').open&&IN.live.length)drawConn()},500);
/* ================= TƏNZİMLƏMƏLƏR, PROFİL ================= */
function openSet(){const row=(l,h,c)=>`<div class="set"><div><span class="lb">${l}</span>${h?`<small>${h}</small>`:''}</div>${c}</div>`,sg=(k,o)=>`<div class="seg" data-k="${k}">${o.map(([v,t])=>`<button data-v="${v}" aria-pressed="${String(S[k])===v}">${t}</button>`).join('')}</div>`,ck=(k)=>`<input type="checkbox" data-c="${k}" ${S[k]?'checked':''} aria-label="${k}">`;
  $('#setBody').innerHTML=row('Not adları','',sg('names',[['do','Do Re Mi'],['cde','C D E'],['none','Yox']]))+row('Barmaq nömrələri','Təxmini hesablanır, müəllim məsləhətini əvəz etmir',ck('finger'))+row('88 klavişi göstər','Söndürüləndə yalnız mahnıya lazım olan hissə görünür',ck('full'))
   +row('Proqramın səsi','',`<input type="range" min="0" max="100" value="${S.vol}" data-r="vol" aria-label="Səs">`)+row('Basdığım notları səsləndir','Avto: piano öz səsini verirsə, proqram susur və gecikmə yaranmır',sg('echo',[['auto','Avto'],['on','Hə'],['off','Yox']]))
   +row('Digər əli proqram çalsın','Yalnız bir əl məşq edəndə',ck('accomp'))+row('Səsi pianoda çal','Proqramın çaldığı notlar pianonun öz səsi ilə gəlir',ck('toPiano'))+row('Ritm düzəlişi','Dəqiq bassan da “gec” yazırsa, artır',`<span><input type="range" min="-60" max="120" step="5" value="${S.offset}" data-r="offset" aria-label="Ritm düzəlişi"> <output>${S.offset} ms</output></span>`);
  if(!$('#dSet').open)$('#dSet').showModal()}
$('#setB').onclick=()=>{if(P.on)P.stop();openSet()};
$('#setBody').addEventListener('click',e=>{const g=e.target.closest('.seg');if(g&&e.target.dataset.v){S[g.dataset.k]=e.target.dataset.v;openSet();keys.draw();dirty=true}});
$('#setBody').addEventListener('input',e=>{const c=e.target.dataset;if(c.c){S[c.c]=e.target.checked;if(c.c==='finger'&&P.sg&&S.finger)fingers(P.sg);if(c.c==='full'&&P.sg){const p=P.pos;P.open(P.sg.m,{mode:P.mode,hand:P.hand,rate:P.rate});P.seek(p);if(S.finger)fingers(P.sg);layout()}}if(c.r){S[c.r]=+e.target.value;AU.vol();const o=e.target.parentElement.querySelector('output');if(o)o.textContent=S.offset+' ms'}dirty=true});
function drawProf(){$('#plist').innerHTML=store.d.profiles.map(p=>{const s=store.d.data[p.id];const n=s?Object.values(s.songs).filter(x=>x.acc).length:0;return`<button data-p="${p.id}" aria-pressed="${p.id===store.d.cur}">${esc(p.name)}<small>${n?n+' mahnı çalınıb':'yeni'}</small></button>`}).join('')}
$('#btnProf').onclick=()=>{drawProf();$('#dProf').showModal()};$('#plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;store.d.cur=b.dataset.p;store.save();$('#dProf').close();render()};
$('#addp').onsubmit=e=>{e.preventDefault();const n=$('#pname').value.trim();if(!n)return;const me=store.d.profiles[0];if(store.d.profiles.length===1&&me.name==='Mən'&&!Object.keys(store.me.songs).length)me.name=n;else{const id='p'+Date.now().toString(36);store.d.profiles.push({id,name:n});store.d.cur=id}$('#pname').value='';store.save();$('#dProf').close();render()};
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
/* ================= BAŞLANĞIC ================= */
addEventListener('resize',()=>layout());document.addEventListener('visibilitychange',()=>{if(document.hidden){if(P.on)P.stop();MIC.stop()}});
for(const t of['pointerdown','touchend','click'])addEventListener(t,()=>{if(!AU.ctx||AU.ctx.state!=='running')AU.wake()},{capture:true,passive:true});addEventListener('keydown',()=>AU.wake(),{once:true,capture:true});
(async()=>{const mk=$('#mark').getContext('2d'),mc=['#FFB224','#2CC7C0','#D7204D','#5B8DEF'];rosette(mk,51,51,49,8,3,i=>mc[(i/8|0)===1?(i%2?1:3):(i/8|0)===0?0:2],'#171A49',3);
  layout();requestAnimationFrame(frame);IN.change();await loadLib();await idb.open();MINE=(await idb.all()).sort((a,b)=>b.at-a.at);render();document.fonts.ready.then(()=>{layout();render()});AU.init();
  IN.again();if(HASMIDI&&(S.midi||IOS))IN.usb().catch(()=>{});else try{const p=await navigator.permissions.query({name:'midi'});if(p.state==='granted')IN.usb().catch(()=>{})}catch(e){}
  window.READY=true})();
