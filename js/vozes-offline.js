'use strict';
/* ouvir offline: o áudio de cada frase é guardado no aparelho (IndexedDB, store "audios") na primeira vez que é gerado.
   "Capítulo" = página do livro. Uma fila única baixa as páginas uma de cada vez, em segundo plano. */
const idiomaL=l=>l.lang||'pt';
const prontoVoz=v=>!!v&&baixadas.includes(v);
const vozDoLivro=l=>VOZES[voz]?.l===idiomaL(l)?voz:Object.keys(VOZES).find(id=>VOZES[id].l===idiomaL(l));
const audioSet={},audioPr={};          /* "livro|voz" -> Set com a posição (k) de cada frase que já tem áudio */
const filaDl=[];let rodando=false,frCache={},uiPend=false,vozDl=null,downloadsPausados=false,esperaRetomar=[];
const aguardarDownload=()=>downloadsPausados?new Promise(r=>esperaRetomar.push(r)):Promise.resolve();
function pausarDownloads(){downloadsPausados=true;atualizarFaixa()}
function retomarDownloads(){downloadsPausados=false;esperaRetomar.splice(0).forEach(r=>r());atualizarFaixa()}
const nF=l=>l.nFrases||0;
/* estimativa: WAV 16 bits a 22050 Hz (44 KB por segundo) */
const estimaMB=l=>((l.chars||0)/CPS)*44100/MB;
const audioLer=key=>tx('audios','readonly',s=>s.get(key)).then(b=>b||null).catch(()=>null);
const chaveAudio=(lid,v,k)=>`${lid}|${v}|${k}`;
const audioGravar=(key,b)=>tx('audios','readwrite',s=>s.put(b,key));
const chavesAudio=(lid,v)=>{const p=`${lid}|${v}|`;return tx('audios','readonly',s=>s.getAllKeys(IDBKeyRange.bound(p,p+'\\uffff'))).then(r=>r||[]).catch(()=>[])};
/* soma o tamanho de todo o áudio guardado (sem ler o conteúdo) */
const bytesAudios=()=>new Promise(ok=>{let t=0;try{const r=db.transaction('audios').objectStore('audios').openCursor();r.onsuccess=()=>{const c=r.result;if(c){t+=c.value?.size||0;c.continue()}else ok(t)};r.onerror=()=>ok(t)}catch{ok(t)}});
const cont=(lid,v)=>audioSet[lid+'|'+v]?.size||0;
/* carrega (uma vez) as posições já baixadas de um livro numa voz */
const garantirSet=(lid,v)=>{const k=lid+'|'+v;return audioPr[k]??=chavesAudio(lid,v).then(ks=>(audioSet[k]=new Set(ks.map(x=>+x.slice(x.lastIndexOf('|')+1)))))};
async function contarAudios(todos){await Promise.all(todos.map(l=>{const v=vozDoLivro(l);return v?garantirSet(l.id,v):0}))}
/* frases do livro: a que está aberta, ou lidas do armazenamento */
async function frasesDe(l){if(livro&&livro.id===l.id)return livro.frases;return frCache[l.id]??=(await tx('textos','readonly',s=>s.get(l.id)))?.frases}
/* por página: quantas frases já têm áudio e quantas tem a página */
function pagResumo(fr,lid,v){const ks=audioSet[lid+'|'+v]||new Set(),m=new Map();fr.forEach((f,k)=>{const r=m.get(f.p)||{n:0,t:0};r.t++;if(ks.has(k))r.n++;m.set(f.p,r)});return m}
function estadoOff(l){
 const v=vozDoLivro(l),t=nF(l),pv=v?prog[v]:undefined,n=cont(l.id,v);
 if(pv!==undefined)return{e:'v',p:pv};
 if(filaDl.some(j=>!j.cancel&&j.lid===l.id))return{e:'b',p:Math.floor(n*100/Math.max(1,t))};
 if(prontoVoz(v)&&n>=t&&t>0)return{e:'p'};
 if(prontoVoz(v)&&n>0)return{e:'q',p:Math.floor(n*100/Math.max(1,t))};
 return{e:'i'};
}
function pintarOff(b){
 const l=b._l,s=estadoOff(l),lg=(LANG[idiomaL(l)]||'').toLowerCase();
 let cls='off',ic='dl',tx_='Baixar',t_=`Baixar o áudio deste livro para ouvir sem internet (voz em ${lg}, cerca de ${Math.round(estimaMB(l))} MB)`,pc=0,dis=false;
 if(!vozesPronto){tx_='…';t_='Verificando as vozes…';dis=true}
 else if(s.e==='p'){cls+=' pronto';ic='ok';tx_='Offline';t_='Pronto: dá para ouvir este livro sem internet'}
 else if(s.e==='b'){cls+=' baixando';tx_=s.p+'%';pc=s.p;t_=`Baixando o áudio do livro… ${s.p}%`}
 else if(s.e==='v'){cls+=' baixando';tx_=s.p<0?'Preparando…':s.p+'%';pc=Math.max(0,s.p);t_=`Baixando a voz em ${lg}…`}
 else if(s.e==='q'){tx_='Continuar '+s.p+'%';pc=s.p;t_=`Continuar o download do áudio (${s.p}%)`}
 b.className=cls;b.disabled=dis;b._ic.innerHTML=svg(ic);b._tx.textContent=tx_;b.style.setProperty('--p',pc+'%');b.title=t_;b.setAttribute('aria-label',t_);
}
function chipOffline(l){
 const b=el('button','',0,'off');b._l=l;b._ic=el('i');b._tx=el('span');b.append(b._ic,b._tx);pintarOff(b);
 b.onclick=()=>{
  const s=estadoOff(l);
  if(s.e==='p')return aviso('Este livro já pode ser ouvido sem internet');
  if(s.e==='b'||s.e==='v')return aviso('Já está baixando'+(s.e==='b'?`… ${s.p}%`:'…'));
  baixarLivro(l);
 };
 return b}
