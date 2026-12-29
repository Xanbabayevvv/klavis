/* ---------- şəbəkə pəncərəsi ---------- */
const GL=['#C2183F','#2A8FD0','#FFB224','#5A3FC0','#8FBF3A','#D43C8C','#17B3A6','#EC5A2A','#2F57C9','#F7D354','#8F3FB0','#23996A'];
const mix=(a,b,k)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=h(a),B=h(b);return'#'+A.map((x,i)=>Math.round(x+(B[i]-x)*k).toString(16).padStart(2,'0')).join('')};
const foldOf=M=>{const[,n,d]=M;return n===3?[12,4]:n===2&&d===4?[8,3]:d===8||d===16?[12,5]:n===4||n===2?[10,4]:[14,5]};
function rosette(x,cx,cy,R,n,J,fill,lead,lw){
  const r=[];for(let j=0;j<=J+1;j++)r.push(Math.sin(j*Math.PI/n)/Math.sin(Math.PI/n));const k=R/r[J+1],A=Math.PI/n;
  const P=(j,a)=>[cx+Math.sin(a)*r[j]*k,cy-Math.cos(a)*r[j]*k];x.lineJoin='round';x.lineWidth=lw;x.strokeStyle=lead;let c=0;
  for(let j=1;j<=J;j++)for(let i=0;i<n;i++){const f=(2*i+j)*A;x.beginPath();x.moveTo(...P(j-1,f));x.lineTo(...P(j,f+A));x.lineTo(...P(j+1,f));x.lineTo(...P(j,f-A));x.closePath();x.fillStyle=fill(c++);x.fill();x.stroke()}}
function slicePcs(m,cells){if(m._pc)return m._pc;const N=rawNotes(m),end=N.reduce((a,n)=>Math.max(a,n[0]),1)+1,a=Array.from({length:cells},()=>new Float32Array(12));
  for(const n of N)a[Math.min(cells-1,(n[0]/end*cells)|0)][n[2]%12]+=Math.min(n[1],200)*(n[3]?0.8:1);
  let last=0;return m._pc=a.map(b=>{let k=0;for(let i=1;i<12;i++)if(b[i]>b[k])k=i;if(!b[k])return last;return last=k})}
function drawWindow(cv,m,cells,dark){const x=cv.getContext('2d'),W=cv.width,[n,J]=foldOf(m.M),c=n*J,pc=slicePcs(m,c);x.clearRect(0,0,W,W);
  const lit=i=>cells?cells[Math.min(cells.length-1,(i/c*cells.length)|0)]:0;const base=dark?'#262B70':'#EDF0F8';
  rosette(x,W/2,W/2,W/2-W/60,n,J,i=>mix(base,GL[pc[i]],cells?.16+.84*lit(i):.5),dark?'#171A49':cells?'#191D4F':'#6169A8',Math.max(1,W/(cells?85:130)))}
/* ---------- klaviatura ---------- */
const BAD='#E3173E';
const RC=['#FFB224','#F09A00','#FFDD94'],LC=['#2CC7C0','#0FA39F','#A4F2EE'];
function geo(lo,hi,W){while(isB(lo))lo--;while(isB(hi))hi++;let wn=0;for(let p=lo;p<=hi;p++)if(!isB(p))wn++;const w=W/wn,g={lo,hi,w,x:{},ww:{}};let i=0;
  for(let p=lo;p<=hi;p++){if(!isB(p)){g.x[p]=i*w;g.ww[p]=w;i++}else{const o={1:-.62,3:-.42,6:-.66,8:-.52,10:-.38}[p%12],bw=w*.6;g.x[p]=i*w+o*bw;g.ww[p]=bw}}return g}
class Keys{
  constructor(cv,o={}){this.cv=cv;this.o=o;this.x=cv.getContext('2d',{desynchronized:true,alpha:false});this.st=new Map();this.hint=new Map();this.err=new Map();this.lo=21;this.hi=108}
  size(W,H){const d=Math.min(2,devicePixelRatio||1);this.W=W;this.H=H;this.cv.width=W*d;this.cv.height=H*d;this.cv.style.height=H+'px';this.x.setTransform(d,0,0,d,0,0);this.g=geo(this.lo,this.hi,W);this.draw()}
  at(px,py){const g=this.g;let r=null;for(let p=g.lo;p<=g.hi;p++){if(px>=g.x[p]&&px<g.x[p]+g.ww[p]){if(isB(p)){if(py<this.H*.63)return p}else r=p}}return r}
  draw(){const{x,W,H,g}=this;if(!g)return;const cross=(a,b,r)=>{x.strokeStyle='#fff';x.lineWidth=2.4;x.lineCap='round';x.beginPath();x.moveTo(a-r,b-r);x.lineTo(a+r,b+r);x.moveTo(a+r,b-r);x.lineTo(a-r,b+r);x.stroke();x.lineCap='butt'};const F=8,t=now();x.fillStyle='#0C0E33';x.fillRect(0,0,W,H);
    const lab=g.w>=20&&S.names!=='none',key=p=>{const e=this.err.get(p);if(e){if(e>t)return BAD;this.err.delete(p)}return this.st.get(p)};
    for(let p=g.lo;p<=g.hi;p++){if(isB(p))continue;const c=key(p),h=this.hint.get(p),X=g.x[p],w=g.w-1.2;x.fillStyle=c||'#F6F7FC';x.beginPath();x.roundRect(X+.6,F,w,H-F-(c?1:4),[0,0,5,5]);x.fill();
      if(!c){x.fillStyle='#C9CFE6';x.fillRect(X+3,H-8,w-6,3)}
      if(h&&c!==BAD){if(!c){x.fillStyle=h+'88';x.beginPath();x.roundRect(X+.6,F,w,H-F-4,[0,0,5,5]);x.fill()}x.strokeStyle=c?'#191D4F':h;x.lineWidth=3;x.beginPath();x.roundRect(X+2,F+1,w-3,H-F-7,[0,0,4,4]);x.stroke()}
      if(p%12===0||lab){const s=nm(p,S.names==='none'?'cde':S.names),z=p%12===0;x.fillStyle=c===BAD?'#fff':c||z?'#191D4F':'#7C83AE';x.font=(z?650:500)+' '+clamp(g.w*.42,10,16)+'px Onest';x.textAlign='center';x.fillText(z&&g.w>26?s+(p/12-1|0):z&&!lab&&g.w<20?(p/12-1|0):s,X+g.w/2,H-(c?13:17))}if(c===BAD)cross(X+g.w/2,H-(H-F)*.27-4,Math.min(7,g.w*.22))}
    for(let p=g.lo;p<=g.hi;p++){if(!isB(p))continue;const c=key(p),h=this.hint.get(p),X=g.x[p],w=g.ww[p],hh=(H-F)*.62;x.fillStyle='#0C0E33';x.beginPath();x.roundRect(X-1,F,w+2,hh+(c?0:2),[0,0,4,4]);x.fill();
      x.fillStyle=c||'#1B1E48';x.beginPath();x.roundRect(X,F,w,hh-(c?1:0),[0,0,3,3]);x.fill();if(!c){x.fillStyle='#363B7C';x.fillRect(X+2.5,F,w-5,hh-7)}
      if(h&&!c){x.fillStyle=h;x.beginPath();x.roundRect(X+1,F,w-2,hh-2,[0,0,3,3]);x.fill()}if(c===BAD)cross(X+w/2,F+hh-14,Math.min(6,w*.26))}
    x.fillStyle='#B8143C';x.fillRect(0,0,W,F-1);x.fillStyle='#7E0A28';x.fillRect(0,F-2,W,2);
    for(const[p,c]of this.st){if(g.x[p]===undefined){/* ekrandakı hissədən kənar klaviş */const s=(p<g.lo?'‹ ':'')+nm(p,S.names==='none'?'do':S.names)+(p/12-1|0)+(p>g.hi?' ›':'');x.font='650 13px Onest';const bw=x.measureText(s).width+16,bx=p<g.lo?3:W-bw-3;x.fillStyle=c;x.beginPath();x.roundRect(bx,F+5,bw,24,6);x.fill();x.fillStyle=c===BAD?'#fff':'#191D4F';x.textAlign='center';x.fillText(s,bx+bw/2,F+22);continue}x.fillStyle='#fff';x.globalAlpha=.85;x.fillRect(g.x[p]+1,0,g.ww[p]-2,F-2);x.globalAlpha=1}}
}
/* ---------- sərbəst çalma izləri ---------- */
class Rise{
  constructor(cv){this.cv=cv;this.x=cv.getContext('2d',{alpha:false,desynchronized:true});this.t=[]}
  size(W,H){const d=Math.min(2,devicePixelRatio||1);this.W=W;this.H=H;this.cv.width=W*d;this.cv.height=H*d;this.x.setTransform(d,0,0,d,0,0)}
  on(p,v,t){this.t.push({p,v,a:t,b:0});if(this.t.length>600)this.t.shift()}
  off(p,t){for(let i=this.t.length-1;i>=0;i--)if(this.t[i].p===p&&!this.t[i].b){this.t[i].b=t;break}}
  draw(g,H,sp=.13){const x=this.x,t=now(),W=this.W;x.fillStyle='#171A49';x.fillRect(0,0,W,this.H);
    x.fillStyle='#20246022';x.strokeStyle='#22275F';x.lineWidth=1;x.beginPath();for(let p=g.lo;p<=g.hi;p++)if(p%12===0||p%12===5){x.moveTo(g.x[p]+.5,0);x.lineTo(g.x[p]+.5,H)}x.stroke();
    let live=false;this.t=this.t.filter(n=>!n.b||(t-n.b)*sp<H+40);
    for(const n of this.t){if(g.x[n.p]===undefined)continue;live=true;const y1=H-(n.b?(t-n.b)*sp:0),y0=H-(t-n.a)*sp-4,X=g.x[n.p]+1,w=g.ww[n.p]-2;const c=GL[n.p%12];
      if(!n.b){const q=x.createLinearGradient(0,H-220,0,H);q.addColorStop(0,c+'00');q.addColorStop(1,c+'66');x.fillStyle=q;x.fillRect(X,H-220,w,220)}
      x.fillStyle=c;x.beginPath();x.roundRect(X,y0,w,Math.max(4,y1-y0),3);x.fill();x.fillStyle='#ffffff55';x.fillRect(X+2,y0+3,Math.min(3,w*.2),Math.max(0,y1-y0-6))}
    return live}
}
/* ---------- not sətri ---------- */
const LOF=[0,2,4,-1,1,3,5]; // C D E F G A B -> kvintalar
function spell(p,key){let best=0,bd=99;for(let k=key-5;k<=key+9;k++){if(((k*7)%12+12)%12!==p%12)continue;const d=Math.abs(k-(key+2.2));if(d<bd){bd=d;best=k}}
  const q=((best+1)%7+7)%7,st=[3,0,4,1,5,2,6][q],al=Math.floor((best+1)/7),nat=[0,2,4,5,7,9,11][st];return{d:Math.round((p-al-nat)/12-1)*7+st,al}}
function staffInit(sg){if(sg.st)return;sg.st=true;let bi=0,mem={};const DUR=[[384,0,0],[288,1,1],[192,1,0],[144,2,1],[96,2,0],[72,3,1],[48,3,0],[36,4,1],[24,4,0],[12,5,0]];
  for(const n of sg.N){while(bi+1<sg.bars.length&&sg.bars[bi+1]<=n.t+.004){bi++;mem={}}const key=sg.keyAt(n.k),s=spell(n.p,key);n.d=s.d;const stp=((s.d%7)+7)%7;
    const lof=LOF[stp];let ka=0;if(key>0&&lof+1<key)ka=1;if(key<0&&5-lof< -key)ka=-1;const cur=mem[s.d]===undefined?ka:mem[s.d];n.ac=cur===s.al?null:s.al;mem[s.d]=s.al;
    n.sf=n.h?(n.p>69?0:1):(n.p<53?1:0);let b=DUR[0],bd=1e9;for(const q of DUR){const e=Math.abs(Math.log(n.q/q[0])*1);if(e<bd-.05){bd=e;b=q}}n.du=b}
  const M=new Map();for(const n of sg.N){if(n.g)continue;const k=n.k+'_'+n.sf+'_'+n.h+'_'+n.du[0];(M.get(k)||M.set(k,[]).get(k)).push(n)}
  const gp=[];let pt=-1;for(const n of sg.N){if(n.g||n.t-pt<.01)continue;if(pt>=0)gp.push(n.t-pt);pt=n.t}gp.sort((a,b)=>a-b);sg.vq=clamp(2.5/(gp[gp.length*.15|0]||.5),5,24);
  sg.ch=[...M.values()].map(a=>{a.sort((p,q)=>p.d-q.d);const md=a[0].sf?22:34,av=(a[0].d+a[a.length-1].d)/2;return{t:a[0].t,n:a,up:av<md,sf:a[0].sf,du:a[0].du}}).sort((a,b)=>a.t-b.t)}
function drawStaff(x,sg,pos,W,SH,mine){staffInit(sg);const hs=SH/40,sp=hs*2,yT=sp*4.4,yB=yT+sp*7.2,L=sp*9.5+Math.abs(sg.keyAt(0))*sp*.9,X0=L+sp*3.2,V=sp*sg.vq;
  const Y=n=>n.sf?yB+(26-n.d)*hs:yT+(38-n.d)*hs;
  x.fillStyle='#F3F5FC';x.fillRect(0,0,W,SH);x.strokeStyle='#6E76A6';x.lineWidth=1;x.beginPath();for(const y of[yT,yB])for(let i=0;i<5;i++){const q=Math.round(y+i*sp)+.5;x.moveTo(0,q);x.lineTo(W,q)}x.stroke();
  x.fillStyle='#B8143C22';x.fillRect(X0-sp*.9,0,sp*1.8,SH);
  x.textAlign='left';x.textBaseline='alphabetic';const F=k=>x.font=sp*4*k+'px Bravura';
  x.beginPath();x.strokeStyle='#565B88';for(const b of sg.bars){const X=X0+(b-pos)*V-sp*.9;if(X>L&&X<W){x.moveTo(X,yT);x.lineTo(X,yB+4*sp)}}x.stroke();
  const t0=pos-(X0-L+30)/V,t1=pos+(W-X0+20)/V;
  for(const c of sg.ch){if(c.t<t0)continue;if(c.t>t1)break;const X=X0+(c.t-pos)*V-sp*.59,on=mine(c.n[0]);x.globalAlpha=on?1:.38;
    const col=c.n.every(n=>n.s===1)?(c.n[0].h?'#0B8B87':'#B86E00'):c.n.some(n=>n.s===2)?'#B8143C':'#191D4F';x.fillStyle=x.strokeStyle=col;F(1);
    let yl=-1e9,yh=1e9;for(const n of c.n){const y=Y(n);x.fillText(c.du[1]!==undefined&&c.du[0]>=384?'\uE0A2':c.du[0]>=192?'\uE0A3':'\uE0A4',X,y);yl=Math.max(yl,y);yh=Math.min(yh,y);
      if(c.du[2]){x.beginPath();x.arc(X+sp*1.75,y-(((n.d%2)+2)%2===(n.sf?0:0)?hs*.9:0),sp*.2,0,7);x.fill()}
      if(n.ac!==null)x.fillText(n.ac>1?'\uE263':n.ac===1?'\uE262':n.ac===0?'\uE261':n.ac<-1?'\uE264':'\uE260',X-sp*(n.ac===0?.95:1.2),y);
      const top=n.sf?yB:yT;x.lineWidth=1.3;x.beginPath();for(let q=top-sp;q>=y-1;q-=sp){x.moveTo(X-sp*.35,q);x.lineTo(X+sp*1.5,q)}for(let q=top+5*sp;q<=y+1;q+=sp){x.moveTo(X-sp*.35,q);x.lineTo(X+sp*1.5,q)}x.stroke()}
    if(c.du[0]<384){const u=c.up,xs=u?X+sp*1.13:X+sp*.06,ye=u?yh-sp*3.4:yl+sp*3.4;x.lineWidth=sp*.12;x.beginPath();x.moveTo(xs,u?yl:yh);x.lineTo(xs,ye);x.stroke();
      const f=c.du[0]<=72&&c.du[0]>=48?0:c.du[0]<=36&&c.du[0]>=24?1:c.du[0]<24?2:-1;if(f>=0)x.fillText(String.fromCharCode((u?0xE240:0xE241)+f*2),xs-sp*.06,ye)}
    x.globalAlpha=1}
  x.fillStyle='#F3F5FC';x.fillRect(0,0,L,SH);const gr=x.createLinearGradient(L,0,L+sp*2,0);gr.addColorStop(0,'#F3F5FC');gr.addColorStop(1,'#F3F5FC00');x.fillStyle=gr;x.fillRect(L,0,sp*2,SH);
  x.strokeStyle='#6E76A6';x.lineWidth=1;x.beginPath();for(const y of[yT,yB])for(let i=0;i<5;i++){const q=Math.round(y+i*sp)+.5;x.moveTo(0,q);x.lineTo(L+sp*2,q)}x.stroke();
  x.fillStyle='#191D4F';F(1);x.fillText('\uE050',sp*.8,yT+3*sp);x.fillText('\uE062',sp*.8,yB+sp);
  const kt=sg.sec?sg.N.length:0;let tk=0;for(const k of sg.K)if(sg.sec(k[0])<=pos+.01)tk=k[1];
  const sh=[38,35,39,36,33,37,34],fl=[34,37,33,36,32,35,31];for(let i=0;i<Math.abs(tk);i++){const d=tk>0?sh[i]:fl[i],g=tk>0?'\uE262':'\uE260',X=sp*(4+i*.95);x.fillText(g,X,yT+(38-d)*hs);x.fillText(g,X,yB+(38-d+2)*hs)}
  let M=sg.ts[0];for(const m of sg.ts)if(sg.sec(m[0])<=pos+.01)M=m;const dg=(n,X,y)=>{const s=[...String(n)].map(c=>String.fromCharCode(0xE080+ +c)).join('');x.textAlign='center';x.fillText(s,X,y);x.textAlign='left'};
  const tx=sp*(5.4+Math.abs(tk)*.95);for(const y of[yT,yB]){dg(M[1],tx,y+sp);dg(M[2],tx,y+3*sp)}
  x.strokeStyle='#B8143C';x.lineWidth=2;x.beginPath();x.moveTo(0,SH-1);x.lineTo(W,SH-1);x.stroke()}
