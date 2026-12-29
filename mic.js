/* Mikrofonla not tanıma: log-tezlik spektri + piano şablonları ilə NMF */
class Ear{
  constructor(sr){this.sr=sr;this.N1=4096;this.N2=8192;this.P0=33;this.P1=100;this.B0=33*3-1;this.B=(112-33)*3+3;this.K=this.P1-this.P0+1;
    this.w1=Ear.win(this.N1);this.w2=Ear.win(this.N2);this.f0=new FFT(1024);this.w0=Ear.win(1024);this.f1=new FFT(this.N1);this.f2=new FFT(this.N2);
    const mk=(N)=>{const o=[];for(let b=0;b<this.B;b++){const m=(this.B0+b)/3,f=440*Math.pow(2,(m-69)/12),lo=f*Math.pow(2,-1/36),hi=f*Math.pow(2,1/36);let a=lo*N/sr,z=hi*N/sr;o.push([a,z,f*N/sr])}return o};
    this.m1=mk(this.N1);this.m2=mk(this.N2);this.v=new Float32Array(this.B);this.h=new Float32Array(this.K).fill(.01);this.reset()}
  static win(N){const w=new Float32Array(N),r=Math.round(N*.8);let s=0;for(let i=0;i<N;i++){w[i]=i<r?.5-.5*Math.cos(Math.PI*i/r):.5+.5*Math.cos(Math.PI*(i-r)/(N-r));s+=w[i]}for(let i=0;i<N;i++)w[i]/=s;return w}
  reset(){this.pt=undefined;this.ot=-9;this.pm=[];this.first=0;this.c=new Uint8Array(this.K);this.cl=-1;this.dec=0;this.got=[];this.hist=[];this.ref=0;this.last=new Float64Array(this.K).fill(-9);if(this.H)this.H.fill(.01)}
  /* x: son N2 nümunə */
  spec(x,out){const N2=this.N2,N1=this.N1;const A=this.f2.mag(x,0,this.w2),B=this.f1.mag(x,N2-N1,this.w1);
    for(let b=0;b<this.B;b++){const m=(this.B0+b)/3,lo=m<62,M=lo?A:B,[a,z,c]=lo?this.m2[b]:this.m1[b];
      let y=0;if(z-a<1.6){const i=Math.floor(c),t=c-i;y=M[i]*(1-t)+M[i+1]*t}else{const i0=Math.ceil(a),i1=Math.floor(z);for(let i=i0;i<=i1;i++)if(M[i]>y)y=M[i]}
      out[b]=Math.pow(y,.7)}return out}
  setTemplates(T){/* K x R x B */this.R=T[0].length;const K=this.K,R=this.R,B=this.B;const Z=this.Z=7;this.W=new Float32Array((K*R+Z)*B);for(let z=0;z<Z;z++){let q=0;const c=B*(z+.5)/Z,o=(K*R+z)*B;for(let b=0;b<B;b++){const g=Math.exp(-((b-c)**2)/(2*(B/Z*.55)**2));this.W[o+b]=g<1e-3?0:g;q+=g}for(let b=0;b<B;b++)this.W[o+b]/=q}for(let k=0;k<K;k++)for(let r=0;r<R;r++){const t=T[k][r];let s=0;for(let b=0;b<B;b++)s+=t[b];for(let b=0;b<B;b++)this.W[(k*R+r)*B+b]=t[b]/(s||1)}this.span();this.H=new Float32Array(K*R+Z).fill(.01)}
  span(){const B=this.B,M=this.W.length/B;this.lo=new Uint16Array(M);this.hi=new Uint16Array(M);for(let m=0;m<M;m++){let mx=0,a=0,z=B;const o=m*B;for(let b=0;b<B;b++)mx=Math.max(mx,this.W[o+b]);while(a<B&&this.W[o+a]<mx*.012){this.W[o+a]=0;a++}while(z>a+1&&this.W[o+z-1]<mx*.012){z--;this.W[o+z]=0}this.lo[m]=a;this.hi[m]=z}}
  nmf(v,it){const M=this.K*this.R+this.Z,B=this.B,W=this.W,H=this.H,y=this._y||(this._y=new Float32Array(B)),q=this._q||(this._q=new Float32Array(B));let s=0;for(let b=0;b<B;b++)s+=v[b];
    for(let m=0;m<M;m++)H[m]=H[m]*.6+s*.004+1e-7;
    const th=s*2e-4+1e-7,lo=this.lo,hi=this.hi;for(let n=0;n<it;n++){y.fill(1e-7);for(let m=0;m<M;m++){const h=H[m];if(h<th)continue;const o=m*B,a=lo[m],z=hi[m];for(let b=a;b<z;b++)y[b]+=h*W[o+b]}
      for(let b=0;b<B;b++)q[b]=v[b]/y[b];
      for(let m=0;m<M;m++){if(H[m]<th)continue;let u=0;const o=m*B,a=lo[m],z=hi[m];for(let b=a;b<z;b++)u+=W[o+b]*q[b];H[m]*=u}}
    const h=this.h;for(let k=0;k<this.K;k++){let z=0;for(let r=0;r<this.R;r++)z+=H[k*this.R+r];h[k]=z}return h}
  /* vuruş: qısa pəncərədə enerjinin qəfil artması */
  strike(x,t){const m=Float32Array.from(this.f0.mag(x,this.N2-1024,this.w0).subarray(3,130),v=>Math.sqrt(v)),q=this.pm;q.push(m);if(q.length>4)q.shift();if(q.length<4)return;const o=q[0];let a=0,b=0;for(let i=0;i<m.length;i++){const d=m[i]-o[i];if(d>0)a+=d;b+=m[i]+o[i]}if(a/b>Ear.SK)this.ot=t}
  /* son kadrlarda ən aşağı səviyyə; artıq səslənən notda yalnız vuruş tam açılandan sonrakı kadrlar sayılır */
  low(k,t){let m=1e9;const g=this.last[k]+(k+this.P0<62?.17:.1);for(const q of this.hist)if(t-q.t>.025&&t-q.t<.19&&(q.t>g||this.last[k]<0||t-this.last[k]>.6))m=Math.min(m,q.h[k]);return m}
  /* t saniyə, want: gözlənilən notlar (Set) və ya null. Yeni başlayan notları qaytarır */
  step(x,t,want,grp){this.strike(x,t);const h=this.nmf(this.spec(x,this.v),Ear.IT),K=this.K;let mx=0;for(let k=0;k<K;k++)if(h[k]>mx)mx=h[k];
    const dt=this.pt!==undefined?t-this.pt:.016;this.pt=t;this.ref=Math.max(mx,this.ref*Math.pow(.6,dt));const ref=this.ref,out=[];
    const push=()=>{this.hist.push({t,h:Float32Array.from(h)});while(this.hist.length>1&&t-this.hist[0].t>.2)this.hist.shift()};
    /* fon səsi: bufer dolandan sonra 0.35 s ölçülür, sonra yavaş izlənir */
    if(x[0]===0&&x[9]===0&&x[99]===0&&!this.cal)return out;
    this.em=this.em?this.em+(mx-this.em)*Math.min(1,dt*7):mx;
    /* spektr yastıdırsa bu piano deyil, səs-küydür: onun səviyyəsi yadda saxlanır */
    let lg=0,sm=0;const v=this.v;for(let b=20;b<200;b++){lg+=Math.log(v[b]+1e-9);sm+=v[b]}const fl=Math.exp(lg/180)/(sm/180+1e-9);
    this.ft=fl>.88?(this.ft||0)+dt:0;const flat=this.ft>.7;if(flat)this.nz=this.em;const nc=Math.max(Ear.NC,this.nz||0);
    if(!(this.cal>=.35)){this.cal=(this.cal||0)+Math.min(.05,dt)+1e-6;this.nf=Math.min(nc,this.em);push();return out}
    this.nf=flat?this.em:Math.min(nc,this.em,this.nf*Math.pow(1.015,dt));if(mx<Ear.FLOOR||mx<this.nf*Ear.NF){push();return out}
    if(want){const D=this.D||(this.D=new Float32Array(K));let dm=0;for(let k=0;k<K;k++){const d=D[k]=Math.max(0,h[k]-this.lw(k,t,Ear.CS));if(d>dm)dm=d}
      for(const p of want){const k=p-this.P0;if(k<0||k>=K)continue;const m=this.low(k,t);let ok=m<1e8;if(ok){const d=h[k]-m,x=i=>(k+i>=0&&k+i<K&&!want.has(p+i)&&t-this.last[k+i]>.3)?D[k+i]:0;
          ok=d>Ear.TW*ref&&d>Ear.TD*dm&&h[k]>m*Ear.RW&&d>Ear.N1*Math.max(x(1),x(-1))&&d>Ear.N2*Math.max(x(2),x(-2))&&d>Ear.N3*x(-12)&&d>Ear.N4*Math.max(x(12),x(19),x(24))}
        /* artıq səslənən notun təkrar vurulması */
        if(!ok&&t-this.ot<.1&&t-this.ot>.015&&t-this.last[k]>.2&&h[k]>Ear.RS*ref){let o=0;for(let i=0;i<K;i++)if(!want.has(i+this.P0)&&t-this.last[i]>.3&&D[i]>o)o=D[i];if(o<h[k]*.45)ok=true}
        this.c[k]=ok?this.c[k]+1:0;if(this.c[k]>=Ear.PF){this.c[k]=0;this.last[k]=t;out.push([p,Math.min(1,h[k]/ref)])}}
      /* akkord: əksəriyyəti eşidilibsə, üst-üstə düşən qalan səslər də sayılır */
      if(grp&&grp.size>1){const left=[...want].filter(p=>!out.some(o=>o[0]===p));const got=grp.size-left.length;if(out.length&&got===out.length)this.first=t;
        if(got&&left.length&&t-this.first>.1)for(const p of left){const k=p-this.P0;if(k<0||k>=K||got/grp.size>=.5&&(got>1||h[k]>.03*ref)||h[k]>.06*ref){if(k>=0&&k<K)this.last[k]=t;out.push([p,.6])}}}
      push();return out}
    let rise=0,dm=0;const D=this.D||(this.D=new Float32Array(K));for(let k=0;k<K;k++){const m=this.low(k,t);D[k]=m>1e8||h[k]<m*Ear.RF?0:h[k]-m;if(D[k]>dm)dm=D[k]}
    if(this.cl<0&&dm>Ear.OP*ref){this.cl=t;this.got=[];this.dec=0}
    if(this.cl>=0){const age=t-this.cl;if(this.dec===0&&age>=Ear.WT||this.dec===1&&age>=Ear.WT+.045){this.dec++;const c=[];for(let k=0;k<K;k++)if(D[k]>Ear.TF*Math.max(dm,this.got.reduce((a,g)=>Math.max(a,g[1]),0))&&D[k]>.06*ref&&h[k]>=(h[k-1]||0)&&h[k]>=(h[k+1]||0))c.push([k+this.P0,D[k]]);
        c.sort((a,b)=>b[1]-a[1]);for(const[p,d]of c){if(this.got.length>7)break;let bad=false;for(const[z,w]of this.got){const i=p-z;if(i===0||(i===12||i===19||i===24||i===28||i===31||i===36)&&d<w*Ear.HA||i===-12&&d<w*.7||Math.abs(i)===1&&d<w*.6)bad=true}
          if(!bad){this.got.push([p,d]);this.last[p-this.P0]=t;out.push([p,Math.min(1,h[p-this.P0]/ref)])}}}
      if(age>.12)this.cl=-1}
    push();return out}
  lw(k,t,w=.19){let m=1e9;for(const q of this.hist)if(t-q.t<w&&q.h[k]<m)m=q.h[k];return m>1e8?0:m}
  /* şablonları piano sempllərindən hazırla: get(p) -> Float32Array (sr tezliyində) */
  learn(get){const T=[],b=new Float32Array(this.N2);for(let k=0;k<this.K;k++){const xs=get(k+this.P0),rows=[];for(const x of xs)for(const ms of Ear.AT){const e=Math.round(ms/1000*this.sr);b.fill(0);for(let i=0;i<this.N2;i++){const j=e-this.N2+i;if(j>=0&&j<x.length)b[i]=x[j]}rows.push(this.spec(b,new Float32Array(this.B)))}T.push(rows)}this.setTemplates(T)}
}
Object.assign(Ear,{IT:12,TW:.12,TD:.18,TF:.4,RW:1.3,RF:1.35,FLOOR:.004,AT:[60,350],OP:.3,WT:.065,HA:.8,N1:1.3,N2:1,N3:.4,N4:1.3,CS:.1,PF:2,NF:3,NC:.017,SK:.3,RS:.3});
class FFT{constructor(n){this.n=n;const h=this.h=n/2;this.c=new Float32Array(h);this.s=new Float32Array(h);for(let i=0;i<h;i++){this.c[i]=Math.cos(2*Math.PI*i/n);this.s[i]=Math.sin(2*Math.PI*i/n)}const L=Math.log2(n);this.r=new Uint32Array(n);for(let i=0;i<n;i++){let x=0;for(let j=0;j<L;j++)x|=((i>>j)&1)<<(L-1-j);this.r[i]=x}this.a=new Float32Array(n);this.b=new Float32Array(n);this.m=new Float32Array(h+1)}
  mag(x,o,w){const{n,a,b,r,c,s}=this;for(let i=0;i<n;i++){a[r[i]]=x[o+i]*w[i]}b.fill(0);for(let z=2;z<=n;z<<=1){const h=z>>1,q=n/z;for(let i=0;i<n;i+=z)for(let j=0,k=0;j<h;j++,k+=q){const u=i+j,v=u+h,tr=a[v]*c[k]+b[v]*s[k],ti=b[v]*c[k]-a[v]*s[k];a[v]=a[u]-tr;b[v]=b[u]-ti;a[u]+=tr;b[u]+=ti}}
    for(let i=0;i<=n/2;i++){const k=i%n;this.m[i]=Math.hypot(a[k],b[k])*2}return this.m}}


/* ---------- mikrofon rejimi ---------- */
const MIC={on:false,busy:false,held:new Map(),can:!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&!LINKED,
  async start(){if(this.on||this.busy)return this.on;this.busy=true;
    try{AU.wake();try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
      try{this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
      catch(e){throw Error(e.name==='NotAllowedError'?'Mikrofona icazə verilmədi. Brauzerin ayarlarında bu sayt üçün mikrofonu aç və səhifəni yenilə.':'Mikrofon tapılmadı və ya başqa proqram onu istifadə edir.')}
      const c=AU.ctx;await c.resume();for(let i=0;i<150&&!AU.ready;i++)await new Promise(r=>setTimeout(r,100));
      if(!this.ear||this.ear.sr!==c.sampleRate){await new Promise(r=>setTimeout(r,30));this.ear=new Ear(c.sampleRate);this.ear.learn(p=>[5,12].map(l=>this.tone(l,p)))}
      this.ear.reset();this.ear.cal=0;this.ear.em=0;this.ear.nz=0;this.src=c.createMediaStreamSource(this.stream);this.an=c.createAnalyser();this.an.fftSize=8192;this.z=c.createGain();this.z.gain.value=0;this.src.connect(this.an).connect(this.z).connect(c.destination);
      this.x=new Float32Array(8192);this.on=true;S.mic=true;this.stream.getAudioTracks()[0].onended=()=>this.stop();IN.change();return true}
    catch(e){this.sess();throw e}finally{this.busy=false}},
  sess(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}},
  stop(){if(!this.on)return;this.on=false;for(const p of[...this.held.keys()])this.up(p);try{this.src.disconnect();this.an.disconnect();this.stream.getTracks().forEach(t=>t.stop())}catch(e){}this.sess();IN.change()},
  tone(l,p){const r=AU.near(l,p),b=AU.buf[l][r],x=b.getChannelData(0),q=Math.pow(2,(p-r)/12)*b.sampleRate/AU.ctx.sampleRate,o=(b.off||0)*b.sampleRate|0,n=Math.min(AU.ctx.sampleRate*.45|0,(x.length-o-2)/q|0),y=new Float32Array(n);for(let i=0;i<n;i++){const j=o+i*q,a=j|0;y[i]=x[a]+(x[a+1]-x[a])*(j-a)}return y},
  up(p){const h=this.held.get(p);if(!h)return;this.held.delete(p);IN.off(p,now(),'mic')},
  hit(p,v,t){IN.on(p,Math.round(50+v*50),t,'mic');this.held.set(p,{t,k:this.ear.h[p-this.ear.P0]})},
  tick(){if(!this.on||this.an.context.state!=='running')return;const t=now(),E=this.ear;
    if(AU.all.size||view==='play'&&!free&&P.sg&&(!P.on||P.mode==='listen')){if(!this.mute){this.mute=true;E.reset()}for(const p of[...this.held.keys()])this.up(p);return}
    this.mute=false;this.an.getFloatTimeDomainData(this.x);let want=null,grp=null;
    if(view==='play'&&!free&&P.sg){want=new Set();if(P.mode==='wait'){const g=P.G[P.gi];if(g&&g.t<P.end()-.002&&g.t-P.pos<2){grp=new Set(g.n.map(n=>n.p));for(const n of g.n)if(n.s!==1)want.add(n.p)}}
      else for(let i=P.mp;i<P.sg.N.length;i++){const n=P.sg.N[i];if(n.t>P.pos+.12*P.rate)break;if(!n.s&&!n.g&&P.mine(n))want.add(n.p)}}
    for(const[p,v]of E.step(this.x,t/1000,want,grp))this.hit(p,v,t);
    for(const[p,h]of[...this.held]){const a=E.h[p-E.P0];h.k=Math.max(h.k,a);if(t-h.t>170&&(want||a<h.k*.16||t-h.t>7000))this.up(p)}}
};
