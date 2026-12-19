const C='leitor-v17',M='leitor-motor',F=['./','index.html','styles.css','js/idioma.js','js/pdf.js','js/base.js','js/vozes.js','js/capas.js','js/metas.js','js/importar.js','js/armazenamento.js','js/leitura.js','js/inicio.js','manifest.json','pdf.min.mjs','pdf.worker.min.mjs','voz.js','piper-tts-web.js','piper-o91UDS6e.js','voices_static-D_OtJDHM.js','icon-192.png','icon-512.png'],
// Fontes ficam numa lista à parte e tolerante: se um arquivo faltar, o app ainda instala e atualiza (addAll falha por inteiro se um item não existir).
FONTES=['fonts/literata-latin-400-normal.woff2','fonts/literata-latin-ext-400-normal.woff2','fonts/literata-latin-600-normal.woff2','fonts/literata-latin-ext-600-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))).then(()=>Promise.allSettled(FONTES.map(u=>c.add(new Request(u,{cache:'reload'})))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==M).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// vendor/ (motor de voz, dezenas de MB, versões fixas) tem cache próprio que não muda a cada versão do app: responde direto do cache, sem baixar de novo em segundo plano.
// Vozes não passam por aqui: ficam guardadas no aparelho (OPFS) depois do primeiro download.
// Demais arquivos: responde do cache na hora e atualiza em segundo plano (o app abre rápido e se atualiza sozinho).
self.addEventListener('fetch',e=>{const r=e.request,u=r.url;if(r.method!=='GET'||u.includes('huggingface')||u.includes('/vozes/'))return;
if(u.includes('/vendor/'))return e.respondWith(caches.match(r).then(c=>c||fetch(r).then(n=>{if(n.ok&&n.status===200){const k=n.clone();caches.open(M).then(x=>x.put(r,k))}return n})));
e.respondWith(caches.match(r).then(c=>{const rede=fetch(r).then(n=>{if(n.ok){const k=n.clone();caches.open(C).then(x=>x.put(r,k))}return n}).catch(()=>c||(r.mode==='navigate'?caches.match('index.html'):Response.error()));return c||rede}))});
