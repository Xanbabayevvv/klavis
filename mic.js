/* ---------- mikrofon: səs -> AudioWorklet -> Worker (ear.js) -> notlar ---------- */
const MIC={on:false,busy:false,held:new Set(),ws:new Set(),w:null,ready:false,sig:'',id:0,can:!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&!LINKED,
  worker(){if(this.w)return;const src=FFT+'\n'+Ear+'\nconst REL='+JSON.stringify(REL)+',HM='+JSON.stringify(HM)+';Object.assign(Ear,'+JSON.stringify({...Ear})+');\n'+earHost+'\nconst C=new MessageChannel(),Q=[];C.port1.onmessage=()=>{const f=Q.shift();f&&f()};const H=earHost(m=>postMessage(m),f=>{Q.push(f);C.port2.postMessage(0)});onmessage=e=>H(e.data);';
    try{this.w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));this.w.onmessage=e=>this.msg(e.data);this.w.onerror=()=>{if(!this.ready)this.inline()}}catch(e){this.inline()}},
  inline(){const H=earHost(m=>this.msg(m),f=>setTimeout(f,0));this.w={postMessage:m=>H(m)};this.solo=true;if(this.T)this.init()},
  init(){const c=AU.ctx;this.T=this.T||Array.from({length:68},(_,i)=>[5,12].map(l=>this.tone(l,33+i)));this.sr=c.sampleRate;this.w.postMessage({k:'init',sr:c.sampleRate,T:this.T})},
  async start(){if(this.on||this.busy)return this.on;this.busy=true;
    try{AU.wake();try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
      try{this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}})}
      catch(e){throw Error(e.name==='NotAllowedError'?'Mikrofona icazə verilmədi. Brauzerin ayarlarında bu sayt üçün mikrofonu aç və səhifəni yenilə.':'Mikrofon tapılmadı və ya başqa proqram onu istifadə edir.')}
      const c=AU.ctx,nap=ms=>new Promise(r=>setTimeout(r,ms));await c.resume();for(let i=0;i<150&&!AU.ready;i++)await nap(100);
      this.worker();if(!this.ready){this.init();for(let i=0;i<200&&!this.ready;i++)await nap(50);if(!this.ready)throw Error('Səs analizi başlamadı. Səhifəni yenilə və yenidən yoxla.')}
      this.sig='';this.heard=false;this.w.postMessage({k:'new'});this.src=c.createMediaStreamSource(this.stream);this.z=c.createGain();this.z.gain.value=0;await this.tap(c);this.src.connect(this.n).connect(this.z).connect(c.destination);
      this.on=true;S.mic=true;this.stream.getAudioTracks()[0].onended=()=>this.stop();this.sync();IN.change();return true}
    catch(e){try{this.stream&&this.stream.getTracks().forEach(t=>t.stop())}catch(_){}this.sess();throw e}finally{this.busy=false}},
  /* səsi 512 nümunəlik hissələrlə götürür; birbaşa kanal işləməsə, əsas axın ötürür */
  async tap(c){const relay=b=>this.w.postMessage({k:'a',b});
    if(c.audioWorklet&&window.AudioWorkletNode)try{
      if(!c._cap){await c.audioWorklet.addModule(URL.createObjectURL(new Blob([`registerProcessor('cap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(512);this.i=0;this.o=this.port;this.port.onmessage=e=>{this.o=e.data.port||this.port}}process(I){const a=I[0]&&I[0][0];if(a){for(let j=0;j<a.length;j++){this.b[this.i++]=a[j];if(this.i===512){this.o.postMessage(this.b.slice());this.i=0}}}return true}})`],{type:'text/javascript'})));c._cap=true}
      const n=this.n=new AudioWorkletNode(c,'cap',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>relay(e.data);
      if(!this.solo&&!this.noPort)try{const ch=new MessageChannel();this.w.postMessage({k:'port',port:ch.port1},[ch.port1]);n.port.postMessage({port:ch.port2},[ch.port2]);setTimeout(()=>{if(this.on&&this.n===n&&!this.heard){this.noPort=true;n.port.postMessage({})}},1200)}catch(e){this.noPort=true}
      return}catch(e){}
    const n=this.n=c.createScriptProcessor(512,1,1);n.onaudioprocess=e=>relay(e.inputBuffer.getChannelData(0).slice())},
  sess(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}},
  stop(){if(!this.on)return;this.on=false;for(const p of[...this.held])this.up(p);this.w.postMessage({k:'set',mode:'off',want:[],grp:null,id:++this.id});try{this.src.disconnect();this.n.disconnect();this.z.disconnect();this.n.onaudioprocess=null;this.stream.getTracks().forEach(t=>t.stop())}catch(e){}this.sess();IN.change()},
  /* dinləmədə mikrofon bağlanır ki, telefon səsi tam keyfiyyətlə versin; məşqdə yenidən açılır */
  need(){if(!this.can||!S.mic||IN.live.length)return;const l=view==='play'&&!free&&P.mode==='listen';if(l)this.stop();else if(!this.on)this.start().catch(e=>toast(e.message,6000))},
  tone(l,p){const r=AU.near(l,p),b=AU.buf[l][r],x=b.getChannelData(0),q=Math.pow(2,(p-r)/12)*b.sampleRate/AU.ctx.sampleRate,o=(b.off||0)*b.sampleRate|0,n=Math.min(AU.ctx.sampleRate*.45|0,(x.length-o-2)/q|0),y=new Float32Array(n);for(let i=0;i<n;i++){const j=o+i*q,a=j|0;y[i]=x[a]+(x[a+1]-x[a])*(j-a)}return y},
  up(p){if(this.held.delete(p))IN.off(p,now(),'mic')},
  msg(m){if(m.k==='ready')this.ready=true;else if(m.k==='audio')this.heard=true;else if(!this.on)return;else if(m.k==='off')this.up(m.p);
    else if(m.k==='hit'){if(m.e===0&&!this.ws.has(m.p))return;this.kind=m.e;this.held.add(m.p);IN.on(m.p,Math.round(50+m.v*50),now(),'mic');this.sync()}},
  /* nəyi gözlədiyimizi analizə bildirir; yalnız dəyişəndə göndərilir */
  sync(){if(!this.on)return;let mode='free',want=[],grp=null,g='';
    if(AU.all.size||view==='play'&&!free&&P.sg&&P.on&&P.mode==='listen')mode='off';
    else if(view==='play'&&!free&&P.sg&&P.on){mode='song';
      if(P.mode==='wait'){const q=P.G[P.gi];if(q&&q.t<P.end()-.002&&q.t-P.pos<2){grp=q.n.map(n=>n.p);g='w'+P.gi+'_'+P.pass0;for(const n of q.n)if(n.s!==1)want.push(n.p)}}
      else{const N=P.sg.N,at=P.pos-.03*P.rate;for(let i=P.mp;i<N.length;i++){const n=N[i];if(n.t>P.pos+.12*P.rate)break;if(!n.s&&!n.g&&P.mine(n))want.push(n.p)}
        let k=clamp(this.fg||0,0,Math.max(0,P.G.length-1));while(k>0&&P.G[k].t>at)k--;while(k+1<P.G.length&&Math.abs(P.G[k+1].t-at)<Math.abs(P.G[k].t-at))k++;this.fg=k;const q=P.G[k];if(q){grp=q.n.map(n=>n.p);g='f'+k+'_'+P.pass0}}}
    const s=mode+'|'+want+'|'+g;if(s===this.sig)return;this.sig=s;this.ws=new Set(want);this.w.postMessage({k:'set',mode,want,grp,g,id:++this.id})}
};
