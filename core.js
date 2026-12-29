'use strict';
const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(x,a,b)=>x<a?a:x>b?b:x, now=()=>performance.now();
/* link versiyası: çərçivə içində Bluetooth və MIDI bağlıdır */
const LINKED=(()=>{if(self===top)return false;const f=document.featurePolicy;return!(f&&(f.allowsFeature('bluetooth')||f.allowsFeature('midi')))})();
const UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1,HASBT=!!navigator.bluetooth,HASMIDI=!!navigator.requestMIDIAccess;
/* bəzi mühitlərdə hadisə vaxtı başqa saatla gəlir */
const evt=e=>{const t=e.timeStamp,n=performance.now();return t>0&&Math.abs(n-t)<1000?t:n};
/* verilənlər: səhifənin içindən və ya yanındakı fayldan */
const grab=async id=>{const e=document.getElementById(id);if(e){const t=e.textContent;e.textContent='';return t}return(await fetch(id+'.json')).text()};
/* ---------- saxlama ---------- */
const store={d:{profiles:[{id:'p1',name:'Mən'}],cur:'p1',data:{},set:{}},
  load(){try{const j=JSON.parse(localStorage.getItem('klavis.v1'));if(j&&j.profiles&&j.profiles.length)this.d=Object.assign(this.d,j)}catch(e){}},
  save(){clearTimeout(this.t);this.t=setTimeout(()=>{try{localStorage.setItem('klavis.v1',JSON.stringify(this.d))}catch(e){}},150)},
  get me(){const d=this.d;if(!d.data[d.cur])d.data[d.cur]={songs:{},days:{}};return d.data[d.cur]},
  song(id){return this.me.songs[id]},
  edit(id){const s=this.me.songs;return s[id]||(s[id]={})}};
store.load();
const DEF={names:'do',staff:false,full:false,echo:'auto',vol:70,accomp:true,toPiano:false,offset:0,finger:false,midi:false,mic:false};
const S=new Proxy(store.d.set,{get:(t,k)=>k in t?t[k]:DEF[k],set:(t,k,v)=>{t[k]=v;store.save();return true}});
/* istifadəçi mahnıları: IndexedDB */
const idb={db:null,open(){return new Promise(r=>{try{const q=indexedDB.open('klavis',1);q.onupgradeneeded=()=>q.result.createObjectStore('songs',{keyPath:'i'});q.onsuccess=()=>{this.db=q.result;r()};q.onerror=()=>r()}catch(e){r()}})},
  all(){return new Promise(r=>{if(!this.db)return r([]);const q=this.db.transaction('songs').objectStore('songs').getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>r([])})},
  put(o){return new Promise((r,j)=>{if(!this.db)return r();const t=this.db.transaction('songs','readwrite');t.objectStore('songs').put(o);t.oncomplete=r;t.onerror=()=>j(t.error)})},
  del(i){if(this.db)this.db.transaction('songs','readwrite').objectStore('songs').delete(i)}};
/* ---------- not adları ---------- */
const DO=['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','Lya♭','Lya','Si♭','Si'], CD=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const isB=p=>(0x54A>>(p%12))&1;           // qara klaviş
const nm=(p,m=S.names)=>m==='cde'?CD[p%12]:DO[p%12];
const LEVEL=['Asan','Orta','Çətin'];
const CATS=[['*','Hamısı'],['ilk','İlk addımlar'],['melodiya','Tanış melodiyalar'],['az','Azərbaycan və türk'],['xalq','Xalq mahnıları'],['bayram','Bayram'],['klassik','Klassik'],['reqtaym','Reqtaym'],['mesq','Məşqlər'],['mine','Mənim mahnılarım'],['fav','Sevimlilər']];
/* ---------- mahnı bazası ---------- */
let LIB=[],BLOB=null;
async function loadLib(){
  let g=await grab('songs');if(g[0]==='[')g=JSON.parse(g)[0];const b=Uint8Array.from(atob(g),c=>c.charCodeAt(0));
  const buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(buf).getUint32(0,true);
  LIB=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));BLOB=new Uint8Array(buf,4+n);
}
function rawNotes(m){ // [tick,dur,pitch,hand,vel,grace]
  if(m.notes)return m.notes;
  const o=[],u=BLOB;let i=m.o,e=m.o+m.z,t=0;
  const v=()=>{let x=0,s=0,b;do{b=u[i++];x|=(b&127)<<s;s+=7}while(b&128);return x};
  while(i<e){t+=v();const d=v(),p=u[i++],w=u[i++];o.push([t,d,p&127,p>>7,w&127,w>>7])}
  return o}
const grp=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
function openSong(m){
  const T=grp(m.T,2),seg=[];let s=0;
  T.forEach(([t,b],i)=>{if(i)s+=(t-T[i-1][0])/96*60/T[i-1][1];seg.push([t,s,60/96/b])});
  const sec=t=>{let k=seg.length-1;while(k&&seg[k][0]>t)k--;return seg[k][1]+(t-seg[k][0])*seg[k][2]};
  const N=rawNotes(m).map((r,i)=>{const a=sec(r[0]);return{i,k:r[0],t:a,e:sec(r[0]+r[1]),p:r[2],h:r[3],v:r[4],g:r[5],q:r[1],s:0,f:0}});
  const bars=[0];let bt=0;grp(m.b,2).forEach(([l,n])=>{for(let i=0;i<n;i++){bt+=l;bars.push(bt)}});
  const M=grp(m.M,3),K=grp(m.K,2);
  const at=(A,t)=>{let r=A[0];for(const x of A)if(x[0]<=t+2)r=x;return r};
  const beats=[];for(let i=0;i+1<bars.length;i++){const x=at(M,bars[i]),u=384/x[2]*(x[2]===8&&x[1]%3===0?3:1);
    const len=bars[i+1]-bars[i],full=384*x[1]/x[2];let off=i===0&&len<full?((full-len)%u):0;
    let first=!(i===0&&len<full);for(let b=bars[i]+(off?u-off:0);b<bars[i+1]-2;b+=u){beats.push({t:sec(b),a:first});first=false}}
  const end=N.reduce((a,n)=>Math.max(a,n.e),0);
  return{m,N,bars:bars.map(sec),beats,sec,end,ts:M,K,keyAt:t=>at(K,t)[1],
    lo:Math.min(...N.map(n=>n.p)),hi:Math.max(...N.map(n=>n.p))}}
/* ---------- MIDI fayl oxuyucu ---------- */
function readMidi(buf,name){
  const d=new DataView(buf),u=new Uint8Array(buf);let i=0;
  const str=n=>{let s='';for(let k=0;k<n;k++)s+=String.fromCharCode(u[i+k]);i+=n;return s};
  const u32=()=>{const x=d.getUint32(i);i+=4;return x},u16=()=>{const x=d.getUint16(i);i+=2;return x};
  const v=()=>{let x=0,b;do{b=u[i++];x=x*128+(b&127)}while(b&128);return x};
  if(str(4)!=='MThd')throw Error('Bu, MIDI fayl deyil');
  const hl=u32();u16();const nt=u16(),dv=u16();i=8+hl;if(dv&0x8000)throw Error('Bu MIDI formatı dəstəklənmir');
  const k=96/dv,tr=[],tempo=[],ts=[],key=[];
  for(let t=0;t<nt&&i<u.length-8;t++){
    const id=str(4),len=u32(),e=i+len;if(id!=='MTrk'){i=e;t--;continue}
    let a=0,st=0;const on=new Map(),prog={},tk={};
    while(i<e){a+=v();let b=u[i];if(b&128){i++;if(b<240)st=b}else b=st;
      if(b===255){const y=u[i++],l=v();
        if(y===81)tempo.push([Math.round(a*k),Math.round(6e8/((u[i]<<16)|(u[i+1]<<8)|u[i+2]))/10]);
        if(y===88)ts.push([Math.round(a*k),u[i],1<<u[i+1]]);
        if(y===89)key.push([Math.round(a*k),d.getInt8(i)]);i+=l;continue}
      if(b===240||b===247){i+=v();continue}
      const h=b&240,c=b&15,x=u[i++],y=(h===192||h===208)?0:u[i++];
      if(h===192)prog[c]=x;
      if(h===144&&y&&c!==9){const q=c*128+x;if(on.has(q))fin(q,a);on.set(q,[a,y])}
      else if(h===128||h===144){const q=c*128+x;if(on.has(q))fin(q,a)}
      function fin(q,a2){const[s,w]=on.get(q);on.delete(q);const c2=q>>7;(tk[c2]=tk[c2]||{pr:prog[c2]||0,n:[]}).n.push([Math.round(s*k),Math.max(3,Math.round((a2-s)*k)),q&127,0,w,0])}
    }
    i=e;for(const c in tk)tr.push(tk[c])}
  if(!tr.length)throw Error('Faylda not tapılmadı');
  let use=tr;const pi=tr.filter(x=>x.pr<8);if(pi.length&&tr.length>2)use=pi;
  const mean=x=>x.n.reduce((a,n)=>a+n[2],0)/x.n.length;
  if(use.length===2){use.sort((a,b)=>mean(b)-mean(a));use[1].n.forEach(n=>n[3]=1)}
  else{const all=use.flatMap(x=>x.n).sort((a,b)=>a[0]-b[0]);let c=60;
    for(let a=0;a<all.length;){let b=a;while(b<all.length&&all[b][0]-all[a][0]<6)b++;const g=all.slice(a,b);
      g.forEach(n=>n[3]=n[2]>=c?0:1);const L=g.filter(n=>n[3]),R=g.filter(n=>!n[3]);
      if(L.length&&R.length)c=c*.8+.2*clamp((Math.max(...L.map(n=>n[2]))+Math.min(...R.map(n=>n[2])))/2,53,67);a=b}}
  const seen={},N=use.flatMap(x=>x.n).filter(n=>n[2]>=21&&n[2]<=108).sort((a,b)=>a[0]-b[0]||a[2]-b[2]).filter(n=>{const q=n[0]+'_'+n[2];return seen[q]?false:seen[q]=true});
  const t0=N[0][0]-N[0][0]%384;
  return mkSong(N.map(n=>[n[0]-t0,...n.slice(1)]),name.replace(/\.midi?$/i,'').replace(/[_]+/g,' '),'MIDI fayl',
    fix(tempo,t0,[0,120]),fix(ts,t0,[0,4,4]),fix(key,t0,[0,0]));
  function fix(A,t0,df){let base=df;const o=[];A.sort((a,b)=>a[0]-b[0]).forEach(x=>{if(x[0]<=t0)base=[0,...x.slice(1)];else o.push([x[0]-t0,...x.slice(1)])});return[base,...o]}
}
function mkSong(notes,t,c,T,M,K){
  const end=notes.reduce((a,n)=>Math.max(a,n[0]+n[1]),0),b=[];let x=0,mi=0;
  while(x<end){while(mi+1<M.length&&M[mi+1][0]<=x+2)mi++;const l=Math.round(384*M[mi][1]/M[mi][2]);x+=l;const q=b.length;if(q&&b[q-2]===l)b[q-1]++;else b.push(l,1)}
  const m={i:'u-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t,c,k:'mine',l:0,d:0,s:0,n:notes.length,notes,b,T:T.flat(),M:M.flat(),K:K.flat(),r:'user',at:Date.now()};
  const s=openSong(m);m.s=Math.round(s.end);
  const nps=notes.length/Math.max(4,s.end);m.d=nps*2+2;m.l=nps<2.6?0:nps<6?1:2;return m}
/* ---------- barmaqlar (təxmini) ---------- */
function fingers(sg){
  if(sg.fing)return;sg.fing=true;const OFF=[0,2,4,5,7],ST=d=>{d=Math.abs(d);return d*.06+Math.max(0,d-1)*.5};
  for(const h of[0,1]){const G=[];for(const n of sg.N){if(n.h!==h||n.g)continue;const l=G[G.length-1];if(l&&Math.abs(l[0].k-n.k)<4)l.push(n);else G.push([n])}
    if(!G.length)continue;G.forEach(g=>g.sort((a,b)=>h?b.p-a.p:a.p-b.p));
    const X=n=>h?-n.p:n.p;
    const combos=n=>{const o=[],r=(s,c)=>{if(c.length===n){o.push(c);return}for(let f=s;f<=5;f++)r(f+1,[...c,f])};r(1,[]);return o};
    const C={};let prev=null;const back=[];
    for(const g0 of G){const g=g0.slice(0,5),cs=C[g.length]||(C[g.length]=combos(g.length));
      const cur=cs.map(c=>{let z=0;for(let i=0;i<g.length;i++){if(isB(g[i].p))z+=c[i]===1?1.4:c[i]===5?.8:0;if(c[i]===4)z+=.15;if(c[i]===5)z+=.12;
          if(i)z+=ST((X(g[i])-X(g[i-1]))-(OFF[c[i]-1]-OFF[c[i-1]-1]))*1.1}return z});
      const bk=[];const tot=cur.map((z,ci)=>{if(!prev)return z;let best=1e9,bj=0;
        for(let j=0;j<prev.cs.length;j++){let w=prev.tot[j];const pc=prev.cs[j],c=cs[ci];
          const a=prev.g[0],b=g[0],fa=pc[0],fb=c[0],dx=X(b)-X(a),df=OFF[fb-1]-OFF[fa-1];
          if(dx===0)w+=fa===fb?0:.9;
          else if(fa===fb)w+=2.2+Math.min(3,Math.abs(dx)*.12);
          else if(Math.sign(dx)===Math.sign(df))w+=ST(dx-df);
          else if(dx>0&&fb===1&&fa<=4&&dx<=4)w+=1.1+(isB(b.p)?2:0)+(fa===4?.5:0)+(fa===2?.35:0)+(dx-1)*.15;
          else if(dx<0&&fa===1&&fb<=4&&fb>1&&dx>=-4)w+=1.1+(isB(a.p)?2:0)+(fb===4?.5:0)+(fb===2?.35:0)+(-dx-1)*.15;
          else w+=3+Math.min(3,Math.abs(dx)*.15);
          if(w<best){best=w;bj=j}}
        bk[ci]=bj;return best+z});
      back.push(bk);prev={tot,cs,g}}
    let ci=prev.tot.indexOf(Math.min(...prev.tot));
    for(let q=G.length-1;q>=0;q--){const g=G[q].slice(0,5),c=C[g.length][ci];g.forEach((n,i)=>n.f=c[i]);if(q)ci=back[q][ci]}}}
/* ---------- akkord adı ---------- */
const CH=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['m7',[0,3,7,10]],['maj7',[0,4,7,11]],['dim',[0,3,6]],['dim7',[0,3,6,9]],['m7♭5',[0,3,6,10]],['aug',[0,4,8]],['sus4',[0,5,7]],['sus2',[0,2,7]],['6',[0,4,7,9]],['m6',[0,3,7,9]],['add9',[0,2,4,7]],['9',[0,2,4,7,10]],['7',[0,4,10]],['maj7',[0,4,11]],['m7',[0,3,10]]];
function chordName(ps){const s=[...new Set(ps.map(p=>p%12))];if(s.length<3)return'';const b=Math.min(...ps)%12;let r='';
  for(const root of[b,...s.filter(x=>x!==b)]){const k=s.map(x=>(x-root+12)%12).sort((a,b)=>a-b).join();
    for(const[q,v]of CH)if(v.join()===k){r=CD[root]+q+(root!==b?'/'+CD[b]:'');return r}}return''}
