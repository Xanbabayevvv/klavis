/* Mikrofonla not tanıma: log-tezlik spektri + piano şablonları ilə NMF */
class Ear{
  constructor(sr){this.sr=sr;this.N1=4096;this.N2=8192;this.P0=33;this.P1=100;this.B0=33*3-1;this.B=(112-33)*3+3;this.K=this.P1-this.P0+1;
    this.w1=Ear.win(this.N1);this.w2=Ear.win(this.N2);this.f0=new FFT(1024);this.w0=Ear.win(1024);this.N3=2048;this.w3=Ear.win(2048);this.f3=new FFT(2048);this.f1=new FFT(this.N1);this.f2=new FFT(this.N2);
    const mk=(N)=>{const o=[];for(let b=0;b<this.B;b++){const m=(this.B0+b)/3,f=440*Math.pow(2,(m-69)/12),lo=f*Math.pow(2,-1/36),hi=f*Math.pow(2,1/36);let a=lo*N/sr,z=hi*N/sr;o.push([a,z,f*N/sr])}return o};
    this.m1=mk(this.N1);this.m2=mk(this.N2);this.m3=mk(this.N3);this.v=new Float32Array(this.B);this.h=new Float32Array(this.K).fill(.01);this.reset()}
  static win(N){const w=new Float32Array(N),r=Math.round(N*.8);let s=0;for(let i=0;i<N;i++){w[i]=i<r?.5-.5*Math.cos(Math.PI*i/r):.5+.5*Math.cos(Math.PI*(i-r)/(N-r));s+=w[i]}for(let i=0;i<N;i++)w[i]/=s;return w}
  reset(){this.pt=undefined;this.ot=-9;this.os=-9;this.gs=-9;this.pg=null;this.eh=[];this.at=-9;this.as=-9;this.pm=[];this.hot=new Float64Array(this.K).fill(-9);this.first=0;this.c=new Uint8Array(this.K);this.cl=-1;this.dec=0;this.got=[];this.hist=[];this.ref=0;this.last=new Float64Array(this.K).fill(-9);if(this.H)this.H.fill(.01)}
  /* x: son N2 nümunə */
  spec(x,out){const N2=this.N2,N1=this.N1;const A=this.f2.mag(x,0,this.w2),B=this.f1.mag(x,N2-N1,this.w1),C=this.f3.mag(x,N2-this.N3,this.w3);
    for(let b=0;b<this.B;b++){const m=(this.B0+b)/3,lo=m<Ear.M1,up=m>=Ear.M2,M=lo?A:up?C:B,[a,z,c]=lo?this.m2[b]:up?this.m3[b]:this.m1[b];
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
  strike(x,t){const m=Float32Array.from(this.f0.mag(x,this.N2-1024,this.w0).subarray(3,130),v=>Math.sqrt(v)),q=this.pm;q.push({t,m});while(q.length>2&&t-q[1].t>=.045)q.shift();if(t-q[0].t<.03)return;const o=q[0].m;let a=0,b=0;for(let i=0;i<m.length;i++){const d=m[i]-o[i];if(d>0)a+=d;b+=m[i]+o[i]}this.sf=a/b;if(a/b>Ear.SK){if(t-this.ot>.12)this.os=t;this.ot=t}}
  /* son kadrlarda ən aşağı səviyyə; artıq səslənən notda yalnız vuruş tam açılandan sonrakı kadrlar sayılır */
  low(k,t){let m=1e9,l=this.last[k],g=l<0||t-l>.6?-9:l+(k+this.P0<62?.17:Ear.RG);
    /* əvvəlki qrupun obertonu və ya qonşusu yeni not sayılmasın */
    for(const i of REL){const x=this.last[k-i];if(x>0&&x<=this.gs+.03&&t-x<.5)g=Math.max(g,x+Ear.RL)}
    for(const q of this.hist)if(t-q.t>.025&&t-q.t<.19&&q.t>g)m=Math.min(m,q.h[k]);return m}
  /* t saniyə, want: gözlənilən notlar (Set) və ya null. Yeni başlayan notları qaytarır */
  step(x,t,want,grp,extra){this.strike(x,t);const h=this.nmf(this.spec(x,this.v),Ear.IT),K=this.K;let mx=0;for(let k=0;k<K;k++)if(h[k]>mx)mx=h[k];
    const dt=this.pt!==undefined?t-this.pt:.016;this.pt=t;this.ref=Math.max(mx,this.ref*Math.pow(.6,dt));const ref=this.ref,out=[];
    const push=()=>{this.hist.push({t,h:Float32Array.from(h)});while(this.hist.length>1&&t-this.hist[0].t>.2)this.hist.shift()};
    /* fon səsi: bufer dolandan sonra 0.35 s ölçülür, sonra yavaş izlənir */
    if(x[0]===0&&x[9]===0&&x[99]===0&&!this.cal)return out;
    this.em=this.em?this.em+(mx-this.em)*Math.min(1,dt*7):mx;
    /* spektr yastıdırsa bu piano deyil, səs-küydür: onun səviyyəsi yadda saxlanır */
    let lg=0,sm=0;const v=this.v;/* ümumi enerjinin artması: yeni vuruşun ən etibarlı əlaməti */let en=0;for(const y of v)en+=y;const eh=this.eh;eh.push([t,en]);while(t-eh[0][0]>.13)eh.shift();let em=1e9;for(const[q,y]of eh)if(t-q>.02&&y<em)em=y;if(em<1e8&&en>em*Ear.ER){if(t-this.at>.05)this.as=t;this.at=t}const fresh=t-this.at<Ear.EW;
    for(let b=20;b<200;b++){lg+=Math.log(v[b]+1e-9);sm+=v[b]}const fl=Math.exp(lg/180)/(sm/180+1e-9);
    this.ft=fl>.88?(this.ft||0)+dt:0;const flat=this.ft>.7;if(flat)this.nz=this.em;const nc=Math.max(Ear.NC,this.nz||0);
    if(!(this.cal>=.35)){this.cal=(this.cal||0)+Math.min(.05,dt)+1e-6;this.nf=Math.min(nc,this.em);push();return out}
    this.nf=flat?this.em:Math.min(nc,this.em,this.nf*Math.pow(1.015,dt));if(mx<Ear.FLOOR||mx<this.nf*Ear.NF){push();return out}
    if(want){if(grp&&grp!==this.pg){this.pg=grp;this.gs=t}else if(!grp)this.gs=t-.05;const D=this.D||(this.D=new Float32Array(K));let dm=0;for(let k=0;k<K;k++){const d=D[k]=Math.max(0,h[k]-this.lw(k,t,Ear.CS));if(d>dm)dm=d}
      for(const p of want){const k=p-this.P0;if(k<0||k>=K)continue;const m=this.low(k,t);let ok=m<1e8;if(ok){const d=h[k]-m,x=i=>(k+i>=0&&k+i<K&&!want.has(p+i)&&t-this.last[k+i]>.3)?D[k+i]:0;
          ok=d>Ear.TW*ref&&d>Ear.TD*dm&&h[k]>m*Ear.RW&&d>Ear.N1*Math.max(x(1),x(-1))&&d>Ear.N2*Math.max(x(2),x(-2))&&d>Ear.N3*x(-12)&&d>Ear.N4*Math.max(x(12),x(19),x(24))}
        /* artıq səslənən notun təkrar vurulması */
        if(!ok&&(t-this.ot<.1&&t-this.ot>.015&&this.os>this.gs-.02||fresh&&t-this.as>.035&&this.as>this.gs+.02)&&t-this.last[k]>.2&&h[k]>Ear.RS*ref){let o=0;for(let i=0;i<K;i++)if(!want.has(i+this.P0)&&t-this.last[i]>.3&&D[i]>o)o=D[i];if(o<h[k]*.45)ok=true}
/* tembr fərqi: gözlənilən notun enerjisi yalnız öz yuxarı obertonlarında görünür */
        if(!ok&&fresh&&grp&&grp.size===1&&t-this.as>.04&&this.as>this.gs+.02&&t-this.last[k]>.25&&D[k]>Ear.HK*ref){let S=D[k],O=0;for(const i of[19,24,28,31,36])if(k+i<K)S+=D[k+i];for(let i=0;i<K;i++)if(i!==k&&!HM[i-k]&&D[i]>O)O=D[i];if(S>.3*ref&&O<S*.3)ok=true}
        if(!fresh)ok=false;this.c[k]=ok?this.c[k]+(m<1e8&&h[k]-m>Ear.QK*ref&&h[k]-m>Ear.QD*dm?2:1):0;if(this.c[k]>=Ear.PF){this.c[k]=0;this.last[k]=this.hot[k]=t;out.push([p,Math.min(1,h[k]/ref)])}}
      /* akkord: əksəriyyəti eşidilibsə, üst-üstə düşən qalan səslər də sayılır */
      if(grp&&grp.size>1){const left=[...want].filter(p=>grp.has(p)&&!out.some(o=>o[0]===p));const got=grp.size-left.length;if(out.length&&got===out.reduce((a,o)=>a+(grp.has(o[0])?1:0),0))this.first=t;
        if(got&&left.length&&t-this.first>Ear.LT)for(const p of left){const k=p-this.P0;if(k<0||k>=K||got/grp.size>=.5&&(got>1||h[k]>.03*ref)||h[k]>.06*ref&&h[k]-this.lw(k,t,.15)>Ear.LR*ref){if(k>=0&&k<K)this.last[k]=this.hot[k]=t;out.push([p,.6])}}}
      if(extra)this.extra(t,h,ref,want,grp,out,fresh);push();return out}
    let rise=0,dm=0;const D=this.D||(this.D=new Float32Array(K));for(let k=0;k<K;k++){const m=this.low(k,t);D[k]=m>1e8||h[k]<m*Ear.RF?0:h[k]-m;if(D[k]>dm)dm=D[k]}
    if(this.cl<0&&fresh&&dm>Ear.OP*ref){this.cl=t;this.got=[];this.dec=0}
    if(this.cl>=0){const age=t-this.cl;if(this.dec===0&&age>=Ear.WT||this.dec===1&&age>=Ear.WT+.045){this.dec++;const c=[];for(let k=0;k<K;k++)if(D[k]>Ear.TF*Math.max(dm,this.got.reduce((a,g)=>Math.max(a,g[1]),0))&&D[k]>.06*ref&&h[k]>=(h[k-1]||0)&&h[k]>=(h[k+1]||0))c.push([k+this.P0,D[k]]);
        c.sort((a,b)=>b[1]-a[1]);for(const[p,d]of c){if(this.got.length>7)break;let bad=false;for(const[z,w]of this.got){const i=p-z;if(i===0||(i===12||i===19||i===24||i===28||i===31||i===36)&&d<w*Ear.HA||i===-12&&d<w*.7||Math.abs(i)===1&&d<w*.6)bad=true}
          if(!bad){this.got.push([p,d]);this.last[p-this.P0]=t;out.push([p,Math.min(1,h[p-this.P0]/ref)])}}}
      if(age>.12)this.cl=-1}
    push();return out}
  /* gözlənilməyən klavişlər: yalnız aydın eşidilən, başqa notun obertonu olmayan səs */
  extra(t,h,ref,want,grp,out,fresh){const fr=this.free,XT=fr?.4:Ear.XT,XN=fr?.6:Ear.XN,K=this.K,P0=this.P0,D=this.X||(this.X=new Float32Array(K));let dm=0;for(let k=0;k<K;k++){const m=this.low(k,t);D[k]=m>1e8||h[k]<m*Ear.XR?0:h[k]-m;if(D[k]>dm)dm=D[k]}
    if(this.xl===undefined||this.xl<0){if(fresh&&dm>Ear.XO*ref){this.xl=t;this.xg=[]}else return}
    const age=t-this.xl;if(age>.2){this.xl=-1;return}if(age<Ear.XW)return;
    for(const g of this.xg)dm=Math.max(dm,g[1]);const mine=k=>want.has(k+P0)||(grp&&grp.has(k+P0))||t-this.hot[k]<Ear.XH,c=[];
    for(let k=0;k<K;k++)if(D[k]>XT*dm&&D[k]>Ear.XA*ref&&h[k]>=(h[k-1]||0)&&h[k]>=(h[k+1]||0))c.push(k);c.sort((a,b)=>D[b]-D[a]);
    for(const k of c){if(mine(k)||this.xg.some(g=>g[0]===k)||t-this.last[k]<.18)continue;let bad=(k+P0>84||k+P0<48)&&D[k]<Ear.XE*ref||!fr&&t-this.last[k]<1.6&&D[k]<Ear.XL*(h[k]-D[k])||grp&&grp.size>1&&k<27&&(want.has(k+P0+1)||want.has(k+P0-1))&&out.length+[...grp].filter(p=>t-this.hot[p-P0]<.2).length>0;
      for(let j=0;j<K&&!bad;j++){if(j===k)continue;const i=k-j,m=mine(j);let w=Math.max(D[j],m&&t-this.hot[j]<.35?h[j]:0);
        if(HM[i]){if(m)w=Math.max(w,Ear.XS*ref);const g=this.xg.some(z=>z[0]===j);if(D[k]<w*(m?Ear.XM:i>12?(fr?1:Ear.XU):g?1.5:XN))bad=true}
        else if(w&&((i===-12||i===-19||i===-24)&&D[k]<w*XN||(i===1||i===-1)&&D[k]<w*(m?1.2:.8)||(i===7||i===-5||i===5||i===-7||i===2||i===-2)&&D[k]<w*.35))bad=true}
      this.xc=this.xc||new Uint8Array(K);if(bad){this.xc[k]=0;continue}if(++this.xc[k]<Ear.XP)continue;this.xc[k]=0;this.xg.push([k,D[k]]);this.last[k]=t;out.push([k+P0,Math.min(1,h[k]/ref),1]);if(this.xg.length>(fr?6:3))return}}
  lw(k,t,w=.19){let m=1e9;for(const q of this.hist)if(t-q.t<w&&q.h[k]<m)m=q.h[k];return m>1e8?0:m}
  /* şablonları piano sempllərindən hazırla: get(p) -> Float32Array (sr tezliyində) */
  learn(get){const T=[],b=new Float32Array(this.N2);for(let k=0;k<this.K;k++){const xs=get(k+this.P0),rows=[];for(const x of xs)for(const ms of Ear.AT){const e=Math.round(ms/1000*this.sr);b.fill(0);for(let i=0;i<this.N2;i++){const j=e-this.N2+i;if(j>=0&&j<x.length)b[i]=x[j]}rows.push(this.spec(b,new Float32Array(this.B)))}T.push(rows)}this.setTemplates(T)}
}
Object.assign(Ear,{IT:12,TW:.12,TD:.18,TF:.4,RW:1.3,RF:1.35,FLOOR:.004,AT:[60,350],OP:.3,WT:.065,HA:.8,N1:1.3,N2:1,N3:.4,N4:1.3,CS:.1,PF:2,NF:3,NC:.017,M1:59,M2:74,SG:0,XR:1.5,XO:.2,XW:.04,XT:.5,XA:.15,XH:.45,XM:2,XN:.8,XP:2,XS:.5,XU:4,HK:.015,XL:2,ER:1.12,EW:.1,RG:.13,RL:.09,LR:.03,LT:.05,QK:.25,QD:.6,XE:.45,SK:.3,RS:.3});
const REL=[12,19,24,-12,1,-1];
const HM={12:1,19:1,24:1,28:1,31:1,34:1,36:1,38:1,40:1};
class FFT{constructor(n){this.n=n;const h=this.h=n/2;this.c=new Float32Array(h);this.s=new Float32Array(h);for(let i=0;i<h;i++){this.c[i]=Math.cos(2*Math.PI*i/n);this.s[i]=Math.sin(2*Math.PI*i/n)}const L=Math.log2(n);this.r=new Uint32Array(n);for(let i=0;i<n;i++){let x=0;for(let j=0;j<L;j++)x|=((i>>j)&1)<<(L-1-j);this.r[i]=x}this.a=new Float32Array(n);this.b=new Float32Array(n);this.m=new Float32Array(h+1)}
  mag(x,o,w){const{n,a,b,r,c,s}=this;for(let i=0;i<n;i++){a[r[i]]=x[o+i]*w[i]}b.fill(0);for(let z=2;z<=n;z<<=1){const h=z>>1,q=n/z;for(let i=0;i<n;i+=z)for(let j=0,k=0;j<h;j++,k+=q){const u=i+j,v=u+h,tr=a[v]*c[k]+b[v]*s[k],ti=b[v]*c[k]-a[v]*s[k];a[v]=a[u]-tr;b[v]=b[u]-ti;a[u]+=tr;b[u]+=ti}}
    for(let i=0;i<=n/2;i++){const k=i%n;this.m[i]=Math.hypot(a[k],b[k])*2}return this.m}}
/* Analiz ayrıca axında (Worker) işləyir ki, ekran və səs heç vaxt onu gözləməsin */
function earHost(post,go){let E=null,sr=48000,n=0,x=new Float32Array(8192),mode='off',want=new Set(),grp=null,id=0,dirty=false,heard=false;const held=new Map(),gs=new Map();
  const rel=()=>{for(const p of held.keys())post({k:'off',p});held.clear()};
  const block=b=>{const l=b.length;if(l>=8192)x.set(b.subarray(l-8192));else{x.copyWithin(0,l);x.set(b,8192-l)}n+=l;if(!heard){heard=true;post({k:'audio'})}if(!dirty){dirty=true;go(step)}};
  const step=()=>{dirty=false;if(!E||mode==='off'||n<8192)return;const t=n/sr;E.free=mode==='free';
    for(const[p,v,w]of E.step(x,t,want,grp,true)){const e=E.free?2:w?1:0;if(!e&&!want.delete(p))continue;held.set(p,{t,k:E.h[p-E.P0]||0,m:e===1?.35:.2});post({k:'hit',p,v,e,id})}
    for(const[p,q]of held){const a=E.h[p-E.P0]||0;q.k=Math.max(q.k,a);if(t-q.t>q.m&&(a<q.k*.16||t-q.t>7)){held.delete(p);post({k:'off',p})}}};
  return m=>{if(m.k==='a')block(m.b);
    else if(m.k==='set'){if(m.mode!==mode&&(m.mode==='off'||mode==='off')){rel();if(E)E.reset()}mode=m.mode;want=new Set(m.want);id=m.id;
      if(!m.grp)grp=null;else{const s=m.grp.join();if(gs.s!==m.g){gs.s=m.g;grp=new Set(m.grp)}}}
    else if(m.k==='init'){sr=m.sr;E=new Ear(sr);E.learn(p=>m.T[p-E.P0]);post({k:'ready'})}
    else if(m.k==='new'){n=0;x.fill(0);heard=false;rel();if(E){E.reset();E.cal=0;E.em=0;E.nz=0}}
    else if(m.k==='port')m.port.onmessage=e=>block(e.data)}}
