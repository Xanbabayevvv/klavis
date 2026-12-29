/* ---------- səs ---------- */
const AU={ctx:null,buf:{},ready:false,voices:new Map(),all:new Set(),
  NM:['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B'],
  init(){if(this.ctx)return;const A=window.AudioContext||window.webkitAudioContext;this.ctx=new A({latencyHint:'interactive'});try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    this.out=this.ctx.createGain();const w=this.ctx.createWaveShaper(),q=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i-1024)/1024*2.5,y=Math.abs(x);q[i]=Math.sign(x)*(y<.6?y:.6+.4*Math.tanh((y-.6)/.4))}w.curve=q;const pre=this.ctx.createGain();pre.gain.value=.4;this.out.connect(pre).connect(w).connect(this.ctx.destination);this.vol();this.decode()},
  vol(){if(this.out)this.out.gain.value=Math.pow(S.vol/100,1.6)*2.7},
  async decode(){const j=JSON.parse(await grab('samples'));
    const ks=Object.keys(j).sort((a,b)=>Math.abs(+a.replace(/\D*(\d)_.*/,'$1')-4)-Math.abs(+b.replace(/\D*(\d)_.*/,'$1')-4));
    const one=async k=>{const b=Uint8Array.from(atob(j[k]),c=>c.charCodeAt(0));const m=k.match(/^([A-G]s?)(\d)_(\d+)$/);
      try{const a=await this.ctx.decodeAudioData(b.buffer);const x=a.getChannelData(0),n=Math.min(x.length,a.sampleRate*.25);let pk=0,i=0;for(let q=0;q<n;q++)pk=Math.max(pk,Math.abs(x[q]));while(i<n&&Math.abs(x[i])<pk*.05)i++;a.off=Math.max(0,i/a.sampleRate-.002);(this.buf[m[3]]=this.buf[m[3]]||{})[this.NM.indexOf(m[1])+12*(+m[2]+1)]=a}catch(e){}};
    for(let i=0;i<ks.length;i+=8)await Promise.all(ks.slice(i,i+8).map(one));this.ready=true},
  wake(){this.init();if(this.ctx.state!=='running')this.ctx.resume()},
  near(l,p){const b=this.buf[l]||{};let r=null,d=99;for(const k in b){const x=Math.abs(k-p);if(x<d){d=x;r=+k}}return r},
  play(p,vel,when=0,dur=null,tag='u'){if(!this.ctx||this.ctx.state!=='running')return null;const l=vel<68?5:12;let r=this.near(l,p);if(r===null)return null;
    const c=this.ctx,t=Math.max(c.currentTime,when),s=c.createBufferSource(),g=c.createGain(),q=c.createStereoPanner();
    s.buffer=this.buf[l][r];s.playbackRate.value=Math.pow(2,(p-r)/12);
    const v=.12+Math.pow(vel/127,1.5)*.88;g.gain.setValueAtTime(v,t);q.pan.value=clamp((p-64)/60,-.6,.6);
    s.connect(g).connect(q).connect(this.out);s.start(t,s.buffer.off||0);
    const o={s,g,p,tag,t};this.all.add(o);s.onended=()=>this.all.delete(o);
    if(this.all.size>72){const f=this.all.values().next().value;this.stop(f,0)}
    if(dur!==null)this.stop(o,t+dur);return o},
  stop(o,when=0){if(!o||o.x&&!when)return;const c=this.ctx,t=Math.max(c.currentTime,when||0);if(o.p>=90)return;o.x=true;
    try{o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,o.p<45?.11:.07);o.s.stop(t+.6)}catch(e){}},
  hush(tag){for(const o of[...this.all])if(!tag||o.tag===tag){try{const t=this.ctx.currentTime;o.g.gain.cancelScheduledValues(0);o.g.gain.setTargetAtTime(0,t,.03);o.s.stop(t+.2)}catch(e){}}},
  click(when,strong){if(!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=Math.max(c.currentTime,when);o.type='triangle';o.frequency.value=strong?1760:1175;
    g.gain.setValueAtTime(strong?.5:.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(this.out);o.start(t);o.stop(t+.06)}};
/* ---------- piano bağlantısı ---------- */
const UU='03b80e5a-ede8-4b33-a751-6ce34ec4c700',UC='7772e5db-3868-4112-a1a9-f2669d106bf3';
const IN={src:new Map(),ma:null,on:null,off:null,ped:null,change:()=>{},lat:null,busy:false,
  msg(b0,b1,b2,ts,id){const c=b0&240;if(c===144&&b2)this.on(b1,b2,ts,id);else if(c===128||c===144)this.off(b1,ts,id);else if(c===176&&b1===64)this.ped(b2>=64)},
  /* BLE-MIDI paketi */
  ble(st,dv,ts,id){const n=dv.byteLength;let i=1,run=0;if(n<3)return;
    if(st.sx){while(i<n&&!(dv.getUint8(i)===247)){i++}if(i>=n)return;st.sx=false;i++}
    while(i<n){let b=dv.getUint8(i);
      if(b&128){i++;if(i>=n)break;b=dv.getUint8(i);if(b&128){i++;if(b>=248)continue;if(b===247)continue;run=b;if(b===240){while(i<n&&dv.getUint8(i)!==247)i++;if(i>=n)st.sx=true;else i++;run=0;continue}if(b>240){i+=b===242?2:b===241||b===243?1:0;run=0;continue}}}
      if(!run){i++;continue}
      const l=(run&224)===192?1:2;if(i+l>n)break;const x=dv.getUint8(i),y=l>1?dv.getUint8(i+1):0;if(x&128)continue;i+=l;this.msg(run,x&127,y&127,ts,id)}},
  async bt(all){if(!navigator.bluetooth)throw Error('Bu brauzer Bluetooth pianonu dəstəkləmir. Proqramı Edge və ya Chrome-da aç.');
    let d;try{d=await navigator.bluetooth.requestDevice(all?{acceptAllDevices:true,optionalServices:[UU]}:{filters:[{services:[UU]}]})}
    catch(e){if(e.name==='NotFoundError'&&/cancel/i.test(e.message))return false;
      if(e.name==='NotFoundError')throw Error('Kompüterin Bluetooth-u tapılmadı və ya söndürülüb. Onu Windows ayarlarında aç və yenidən yoxla.');
      if(e.name==='SecurityError')throw Error('Brauzer Bluetooth-a icazə vermədi. Proqramı “Klavis.bat” faylı ilə aç.');throw e}
    await this.link(d);return true},
  async link(d){const id='bt:'+d.id,st={sx:false};this.src.set(id,{name:d.name||'Bluetooth piano',kind:'Bluetooth',st:'wait',d});this.change();
    const go=async()=>{const g=await d.gatt.connect();let sv;try{sv=await g.getPrimaryService(UU)}catch(e){d.gatt.disconnect();throw Error('“'+(d.name||'Bu cihaz')+'” not (MIDI) göndərmir. Pianonun Bluetooth MIDI rejimini yoxla və ya USB kabeldən istifadə et.')}
      const c=await sv.getCharacteristic(UC);try{await c.readValue()}catch(e){}
      c.addEventListener('characteristicvaluechanged',e=>this.ble(st,c.value,evt(e),id));await c.startNotifications();
      const s=this.src.get(id);if(s){s.st='on';s.ch=c;s.send=b=>{const t=now()|0,h=128|((t>>7)&63),l=128|(t&127);const f=c.writeValueWithoutResponse?.bind(c)||c.writeValue.bind(c);f(new Uint8Array([h,l,...b])).catch(()=>{})}}this.change()};
    if(!d._k){d._k=1;d.addEventListener('gattserverdisconnected',async()=>{const s=this.src.get(id);if(!s||s.bye)return;s.st='wait';this.change();releaseAll(id);
      for(let k=0;k<60;k++){await new Promise(r=>setTimeout(r,Math.min(1000+k*400,5000)));const q=this.src.get(id);if(!q||q.bye||q.st==='on')return;try{await d._go();return}catch(e){}}
      this.src.delete(id);this.change()})}
    d._go=go;try{await go()}catch(e){this.src.delete(id);this.change();throw e}},
  drop(id){const s=this.src.get(id);if(!s)return;s.bye=true;if(s.d)try{s.d.gatt.disconnect()}catch(e){}this.src.delete(id);releaseAll(id);this.change()},
  async again(){try{if(!navigator.bluetooth?.getDevices)return;for(const d of await navigator.bluetooth.getDevices()){this.link(d).catch(()=>{});break}}catch(e){}},
  async usb(){if(!navigator.requestMIDIAccess)throw Error('Bu brauzer USB pianonu dəstəkləmir. Proqramı Edge və ya Chrome-da aç.');
    try{this.ma=await navigator.requestMIDIAccess()}catch(e){throw Error('MIDI icazəsi verilmədi. Ünvan sətrindəki kilid işarəsindən icazəni aç.')}
    S.midi=true;const scan=()=>{const have=new Set();for(const p of[...this.ma.inputs.values()]){if(p.state==='disconnected'||/through|microsoft gs/i.test(p.name))continue;const id='us:'+p.id;have.add(id);
        if(!this.src.has(id)){p.onmidimessage=e=>{const d=e.data;if(d.length>1&&d[0]<240)this.msg(d[0],d[1],d[2]||0,evt(e),id)};
          const o=[...this.ma.outputs.values()].find(o=>o.name===p.name)||null;this.src.set(id,{name:p.name||'MIDI piano',kind:'MIDI',st:'on',virt:/network|session|midiweb|virtual|typing/i.test(p.name||''),send:o?b=>o.send(b):null})}}
      for(const id of[...this.src.keys()])if(id.startsWith('us:')&&!have.has(id)){this.src.delete(id);releaseAll(id)}this.change()};
    this.ma.onstatechange=scan;scan();return this.live.length>0},
  get live(){return[...this.src.values()].filter(s=>s.st==='on'&&!s.virt)},
  send(b){for(const s of this.live)if(s.send){s.send(b);return true}return false},
  get canSend(){return this.live.some(s=>s.send)}};
