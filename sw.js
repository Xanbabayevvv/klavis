// Oflayn işləmək üçün: əvvəl şəbəkə, alınmasa yaddaş. Ağır fayllar yaddaşdan götürülür.
const C='klavis-3',ALL=['./','index.html','style.css','core.js','audio.js','ear.js','mic.js','stage.js','app.js','songs.json','samples.json','fonts/piazzolla-latin.woff2','fonts/piazzolla-latin-ext.woff2','fonts/onest-latin.woff2','fonts/onest-latin-ext.woff2','fonts/bravura.woff2'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ALL)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;const heavy=/(samples|songs)\.json|\.woff2/.test(r.url);
  const net=()=>fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x});
  e.respondWith(heavy?caches.match(r).then(x=>x||net()):net().catch(()=>caches.match(r).then(x=>x||caches.match('index.html'))))});
