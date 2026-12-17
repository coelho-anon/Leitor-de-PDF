const C='leitor-v4',F=['./','index.html','manifest.json','pdf.min.mjs','pdf.worker.min.mjs','voz.js','piper-tts-web.js','piper-o91UDS6e.js','voices_static-D_OtJDHM.js','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Vozes não passam por aqui: ficam guardadas no aparelho (OPFS) depois do primeiro download.
// Demais arquivos: responde do cache na hora e atualiza em segundo plano (o app abre rápido e se atualiza sozinho).
self.addEventListener('fetch',e=>{const r=e.request,u=r.url;if(r.method!=='GET'||u.includes('huggingface')||u.includes('/vozes/'))return;
e.respondWith(caches.match(r).then(c=>{const rede=fetch(r).then(n=>{if(n.ok){const k=n.clone();caches.open(C).then(x=>x.put(r,k))}return n}).catch(()=>c);return c||rede}))});
