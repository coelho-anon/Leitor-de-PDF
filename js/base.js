'use strict';
const pdfjs=window.pdfjs;
const $=id=>document.getElementById(id);
const IC={volta:'<path d="M19 12H5M11 18l-6-6 6-6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',check:'<path d="m5 12.5 4 4L19 7"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',openbook:'<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5v13"/>',download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',pagOk:'<path d="M7.5 18.5h10a3.5 3.5 0 0 0 .4-6.97A5.5 5.5 0 0 0 7.2 10.9 3.9 3.9 0 0 0 7.5 18.5z"/><path d="m9.5 14.5 2 2 3.5-3.5"/>',pagDown:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M12 11v6M9.5 14.5 12 17l2.5-2.5"/>',pgprev:'<rect x="14" y="5" width="7" height="14" rx="1.5"/><path d="M11 12H3M7 8l-4 4 4 4"/>',pgnext:'<rect x="3" y="5" width="7" height="14" rx="1.5"/><path d="M13 12h8M17 8l4 4-4 4"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',pause:'<rect x="6.5" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.5" fill="currentColor"/>',prev:'<path d="M7 6v12"/><path d="M19 6.5v11L10 12z" fill="currentColor"/>',next:'<path d="M17 6v12"/><path d="M5 6.5v11L14 12z" fill="currentColor"/>',pa:'<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>',pp:'<path d="m13 17 5-5-5-5M6 17l5-5-5-5"/>',back:'<path d="m15 18-6-6 6-6"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',note:'<path d="M5 20h14M6 16l9.5-9.5a2.1 2.1 0 0 1 3 3L9 19l-4 1z"/>',ear:'<path d="M11 5 6 9H3v6h3l5 4zM15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',down:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',mark:'<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>',file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 17v-6m0 0-2.5 2.5M12 11l2.5 2.5"/>',voz:'<path d="M3 11v2M7 8v8M11 5v14M15 8.5v7M19 11v2"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',book:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',chev:'<path d="m6 9 6 6 6-6"/>',edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',undo:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',dl:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v8m0 0-3-3m3 3 3-3"/>',ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',up:'<path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/>',box:'<path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10"/>',shield:'<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',shieldx:'<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="M12 8.5v4M12 15.5h.01"/>',disk:'<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>'};
Object.assign(IC,{expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',shrink:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',pin:'<path d="M9 4h6l-1 6 3 3v1H7v-1l3-3z"/><path d="M12 14v7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',bold:'<path d="M7 5h6.5a3.5 3.5 0 0 1 0 7H7zM7 12h7.5a3.5 3.5 0 0 1 0 7H7z"/>',italic:'<path d="M19 4h-9M14 20H5M15 4 9 20"/>',underline:'<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',strike:'<path d="M4 12h16M16 6.5A3.5 3.5 0 0 0 8.5 9c0 3 7.5 2.5 7.5 6a3.5 3.5 0 0 1-7.5 0"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',palette:'<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/>',font:'<path d="M4 19 9 5l5 14M6 14h6M15 19l3-8 3 8M16 16h4"/>'});
Object.assign(IC,{
home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
flame:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 .9 3 2 3 0-3-1-5.6 1-8.8z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
});
const svg=n=>`<svg viewBox="0 0 24 24">${IC[n]}</svg>`;
const iconePlay=n=>document.querySelectorAll('.playB').forEach(b=>{b.innerHTML=svg(n);if(b.classList.contains('carrega'))pontinhos(b,true)});
function pontinhos(b,on){b.querySelector('.dots')?.remove();if(on)b.insertAdjacentHTML('beforeend','<span class="dots" aria-hidden="true"><b></b><b></b><b></b><b></b></span>')}
const carregaPlay=on=>document.querySelectorAll('.playB').forEach(b=>{b.classList.toggle('carrega',on);pontinhos(b,on)});
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=svg(e.dataset.i));
const ico=n=>{const s=document.createElement('i');s.innerHTML=svg(n);return s};
const el=(tag,txt='',fn,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(fn)e.onclick=fn;if(cls)e.className=cls;return e};
const CORES=[['amarelo','Amarelo'],['laranja','Laranja'],['rosa','Rosa'],['lilas','Lilás'],['azul','Azul'],['turquesa','Turquesa'],['verde','Verde']];
const ultima=()=>{try{const c=localStorage.cor;return CORES.some(x=>x[0]===c)?c:'amarelo'}catch{return'amarelo'}};
const botoesCor=(box,fn)=>CORES.forEach(([c,n])=>{const b=el('button','',()=>fn(c),'cor '+c);b.dataset.c=c;b.setAttribute('aria-label',n);b.title=n;box.append(b)});
const marcarCor=(box,c)=>box.querySelectorAll('.cor').forEach(b=>b.classList.toggle('on',b.dataset.c===c));
const sk=(w,h,r)=>{const e=el('div','',0,'sk');e.style.cssText=`width:${w};height:${h}${r?';border-radius:'+r:''}`;return e};
const aviso=(t,ms=1900)=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(aviso.t);aviso.t=setTimeout(()=>e.classList.remove('on'),ms)};
/* efeito de toque (ondulação) em todos os botões */
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled||b.id==='min'||b.id==='capDl'||b.classList.contains('vel'))return;const s=el('span','',0,'rp');b.append(s);setTimeout(()=>s.remove(),600)});
/* janelas: fecham com animação */
const fecha=d=>{if(!d.open||d.classList.contains('sai'))return;d.classList.add('sai');setTimeout(()=>{d.close();d.classList.remove('sai')},280)};
document.querySelectorAll('[data-x]').forEach(b=>b.addEventListener('click',()=>fecha($(b.dataset.x))));
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d)fecha(d)});d.addEventListener('cancel',e=>{e.preventDefault();if(d.id!=='dSair')fecha(d)})});
/* esqueleto da tela inicial (aparece enquanto carrega) */
const capaSk=()=>{const c=sk('100%','auto','6px 14px 14px 6px');c.style.aspectRatio='2/3';return c};
function esqueletoHome(){const t=el('div','',0,'topo');t.append(sk('90px','14px'),sk('230px','30px'));
 const g=el('div','',0,'grade');g.append(capaSk(),capaSk(),capaSk());return [t,sk('100%','176px','28px'),sk('100%','112px','24px'),sk('100%','72px','24px'),g]}
$('texto').className='home';$('texto').replaceChildren(...esqueletoHome());

let livro,i=0,pg=1,tocando=false,vez=0,vel=(()=>{try{return +localStorage.vel||1}catch{return 1}})(),instalar,pend=[],ocupado='',ocupId='',gerando=false,vozesPronto=false,voz='',CPS=15,baixadas=[];
const dur=c=>{const m=Math.max(1,Math.ceil(c/CPS/60));return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const VOZES={'pt_BR-faber-medium':{n:'Faber',l:'pt',d:'Masculina'},'en_US-hfc_female-medium':{n:'HFC',l:'en',d:'Feminina · EUA'},'en_US-ryan-medium':{n:'Ryan',l:'en',d:'Masculina · EUA'},'en_US-lessac-medium':{n:'Lessac',l:'en',d:'Feminina · EUA'},'en_GB-alba-medium':{n:'Alba',l:'en',d:'Feminina · Reino Unido'},'es_ES-davefx-medium':{n:'Davefx',l:'es',d:'Masculina · Espanha'},'es_MX-ald-medium':{n:'Ald',l:'es',d:'Masculina · México'},'es_MX-claude-high':{n:'Claude',l:'es',d:'Masculina · México'}};
const LANG={pt:'Português',en:'English',es:'Español'},QUAL={low:'Leve',medium:'Média',high:'Alta'};
const STOP={pt:/\b(que|não|uma|para|com|os|as|do|da|dos|das|em|um|por|mais|como|mas|foi|ele|ela|se)\b/g,en:/\b(the|and|of|to|in|is|that|it|was|for|with|as|his|he|she|you|on|are)\b/g,es:/\b(que|el|la|los|las|de|en|un|una|por|con|para|es|se|del|al|como|pero|su)\b/g};
const detectar=txt=>{const t=txt.slice(0,6000).toLowerCase();let b='pt',m=-1;for(const k in STOP){const c=(t.match(STOP[k])||[]).length;if(c>m){m=c;b=k}}return b};
const soma=f=>f.reduce((a,x)=>a+x.t.length,0);
/* números do livro para a estante: usa os campos gravados; só soma as frases se o livro ainda não foi migrado */
const inf=l=>Array.isArray(l.frases)?{n:l.frases.length,chars:soma(l.frases),antes:soma(l.frases.slice(0,l.pos)),pag:l.frases[l.pos]?.p??1}:{n:l.nFrases||1,chars:l.chars||0,antes:l.charsAntes||0,pag:l.pagAtual||1};
const audio=new Audio(),esperas={};let w,n=0,prox=new Map();
let db;const dbPronto=new Promise((ok,no)=>{const r=indexedDB.open('leitor',3);
 /* aqui só se criam os stores; a cópia dos textos antigos é feita depois, livro a livro (migrarTudo) */
 r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('livros'))d.createObjectStore('livros',{keyPath:'id'});if(!d.objectStoreNames.contains('textos'))d.createObjectStore('textos',{keyPath:'id'});if(!d.objectStoreNames.contains('audios'))d.createObjectStore('audios')};
 r.onblocked=()=>aviso('Feche as outras abas do Coelho Leitor para concluir a atualização');
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
dbPronto.then(d=>{db=d;db.onversionchange=()=>db.close()});
/* transação em um ou mais stores; f recebe os stores na mesma ordem */
const tx=(lojas,modo,f)=>dbPronto.then(()=>new Promise((ok,no)=>{const t=db.transaction(lojas,modo);let r;
 try{r=f(...[].concat(lojas).map(n=>t.objectStore(n)))}catch(e){try{t.abort()}catch{}return no(e)}
 t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('Operação cancelada'))}));
const op=(modo,f)=>tx('livros',modo,f);
/* livros = só metadados; o texto (frases) fica no store textos */
const meta=l=>{const{frases,legado,...m}=l;return m};
const gravarMeta=(s,l)=>s.put(meta(l));
const calc=(fr,pos)=>{let chars=0,antes=0;fr.forEach((f,k)=>{if(k<pos)antes+=f.t.length;chars+=f.t.length});return{nFrases:fr.length,chars,charsAntes:antes,pagAtual:fr[Math.min(Math.max(pos,0),fr.length-1)]?.p??1}};
const somas=fr=>{const a=new Float64Array(fr.length+1);fr.forEach((f,k)=>a[k+1]=a[k]+f.t.length);return a};
let ac=new Float64Array(1);
/* livro aberto com o texto ainda só no registro antigo (migração falhou): lê, mas não grava, para não perder o texto */
const salvar=()=>{const sig=livro.marcas.length+'|'+livro.lixeira.length+'|'+JSON.stringify(livro.marcas).length+'|'+JSON.stringify(livro.lixeira).length;if(sig!==livro.sig){const primeira=livro.sig===undefined;livro.sig=sig;if(!primeira)livro.marcasEm=Date.now()}return livro.legado?Promise.resolve():op('readwrite',s=>gravarMeta(s,livro))};
const gravarNovo=l=>tx(['livros','textos'],'readwrite',(L,T)=>{gravarMeta(L,l);T.put({id:l.id,frases:l.frases})});
const excluirLivro=async id=>{filaDl.forEach(j=>{if(j.lid===id)j.cancel=true});await tx(['livros','textos'],'readwrite',(L,T)=>{L.delete(id);T.delete(id)});await tx('audios','readwrite',s=>s.delete(IDBKeyRange.bound(`${id}|`,`${id}|\uffff`)))};
/* ---------- migração: texto do livro vai para o store textos, um livro por vez ---------- */
let filaMig=Promise.resolve();
const migrarUm=id=>{const p=filaMig.then(()=>migrar1(id));filaMig=p.catch(()=>{});return p};
async function migrar1(id){
 const r=await op('readonly',s=>s.get(id));
 if(!r||!Array.isArray(r.frases))return r||null;            /* já migrado (ou não existe): nada a fazer */
 const n=r.frases.length;
 await tx('textos','readwrite',s=>s.put({id,frases:r.frases}));                     /* 2. copia o texto */
 const t=await tx('textos','readonly',s=>s.get(id));                                /* 3. confere a cópia */
 if(!t||!Array.isArray(t.frases)||t.frases.length!==n)throw Error('A cópia do texto não confere');
 await tx('livros','readwrite',s=>{const q=s.get(id);q.onsuccess=()=>{const c=q.result;           /* 4. só agora tira o texto do registro */
  if(c&&Array.isArray(c.frases)&&c.frases.length===n)gravarMeta(s,{...c,...calc(c.frases,c.pos)})}});
 return op('readonly',s=>s.get(id));
}
async function migrarTudo(){
 try{for(const id of await op('readonly',s=>s.getAllKeys())){await migrarUm(id);await new Promise(r=>setTimeout(r))}}
 catch{/* para aqui; o livro continua como estava e a migração recomeça na próxima abertura */}
}
