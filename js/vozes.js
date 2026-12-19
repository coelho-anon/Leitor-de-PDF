'use strict';
/* ---------- vozes ---------- */
function pedir(msg,aviso){
 if(!w){w=new Worker('voz.js',{type:'module'});w.onmessage=({data:d})=>{const e=esperas[d.id];if(!e)return;if('pct' in d)return e.aviso?.(d.pct);delete esperas[d.id];d.erro?e.no(Error(d.erro)):e.ok(d.ok)};
  w.onerror=()=>{Object.values(esperas).forEach(e=>e.no(Error('A voz natural não carregou')));w=null}}
 return new Promise((ok,no)=>{esperas[++n]={ok,no,aviso};w.postMessage({...msg,id:n})});
}
const baixando={},cbs={},prog={};
/* depois de uma voz baixar, guarda também o motor (vendor/) para a leitura funcionar sem internet; o service worker põe cada resposta no cache */
const MOTOR=['vendor/ort/ort.wasm.min.js','vendor/piper/piper_phonemize.wasm','vendor/piper/piper_phonemize.data'];
async function guardarMotor(){
 try{await Promise.all(MOTOR.map(async u=>{const r=await fetch(u);if(r.ok)await r.arrayBuffer()}))}catch{}
 atualizarArmazenamento();
 /* um aquecimento: o próprio motor pede os arquivos que faltam (por exemplo o .wasm do onnxruntime que este aparelho usa) e eles vão para o cache */
 if(!tocando&&!gerando)pedir({texto:'Ok.',voz:voz in VOZES&&baixadas.includes(voz)?voz:baixadas.find(x=>x in VOZES)}).catch(()=>{});
}
const garantir=(id,cb)=>{if(baixadas.includes(id))return Promise.resolve();(cbs[id]??=[]).push(cb);
 return baixando[id]??=pedir({baixar:true,voz:id},p=>cbs[id]?.forEach(f=>f?.(p))).then(()=>{baixadas.push(id);navigator.storage?.persist?.();atualizarArmazenamento();guardarMotor()}).finally(()=>{delete baixando[id];delete cbs[id]})};
const aparelho=()=>speechSynthesis.getVoices().filter(v=>/^(pt|en|es)/.test(v.lang));
const rotulo=()=>{$('vozNome').textContent=VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'Voz'};
const resumoVoz=()=>`${baixadas.filter(x=>x in VOZES).length} de ${Object.keys(VOZES).length} baixadas · em uso: ${VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'—'}`;
function escolherVoz(forcar){
 const lg=livro?.lang||'pt',ap=aparelho(),lingua=v=>VOZES[v]?.l||ap.find(x=>x.voiceURI===v)?.lang.slice(0,2),existe=v=>v in VOZES||ap.some(x=>x.voiceURI===v);
 let esc=localStorage.voz;
 if(!existe(esc)||(forcar&&livro&&lingua(esc)!==lg))esc=Object.keys(VOZES).find(id=>VOZES[id].l===lg&&baixadas.includes(id))||ap.find(v=>v.lang.startsWith(lg))?.voiceURI||Object.keys(VOZES).find(id=>VOZES[id].l===lg)||esc;
 voz=esc||'pt_BR-faber-medium';rotulo();refrescar();agendarPre();
}
function setVoz(id){voz=id;localStorage.voz=id;prox=new Map();rotulo();refrescar();agendarPre();if(tocando)falar()}
speechSynthesis.onvoiceschanged=()=>escolherVoz();
const pintar=id=>{const p=prog[id];document.querySelectorAll(`[data-v="${CSS.escape(id)}"]`).forEach(c=>{const t=c.querySelector('.pct'),b=c.querySelector('.pbar');if(t)t.textContent=p<0?'Preparando…':p+'%';if(b){b.classList.toggle('ind',p<0);b.firstChild.style.width=p<0?'':p+'%'}});ui()};
function agora(){if(!livro)return;const a=$('agora'),p=prog[ocupId];
 a.classList.toggle('sk1',false);a.classList.toggle('pct',!!ocupado);$('agoraT').textContent=ocupado||livro.frases[i].t;
 const b=$('agoraP');b.classList.toggle('ind',!(p>=0));b.firstChild.style.width=p>=0?p+'%':''}
async function obter(id){
 if(baixadas.includes(id))return;
 const e=await estimar();if(e?.quota&&e.quota-e.usage<150*MB&&!confirm('Pode não haver espaço suficiente para baixar esta voz (63 MB). Continuar?'))throw CANCELADO;
 prog[id]=-1;ocupId=id;ocupado='Baixando voz…';refrescar();agora();
 try{await garantir(id,p=>{prog[id]=p;ocupado='Baixando voz… '+(p<0?'':p+'%');pintar(id);agora()})}
 finally{delete prog[id];ocupado='';refrescar();agora();agendarPre()}}
async function baixarVoz(id){try{await obter(id);aviso('Voz pronta: '+VOZES[id].n);return true}catch(e){if(!e.cancelado)alert(e.message);return false}}
const hue=s=>[...s].reduce((a,c)=>a+c.charCodeAt(0),0)*7%360;
/* painel de vozes (usado na tela inicial e na janela do player) */
/* amostra da voz: toca um trecho do livro aberto (ou uma frase padrão) antes de baixar o áudio do livro */
const AMOSTRA={pt:'Olá! Esta é uma amostra de como esta voz vai soar durante a leitura.',en:'Hello! This is a sample of how this voice will sound while you read.',es:'¡Hola! Esta es una muestra de cómo sonará esta voz durante la lectura.'};
let amostraAu=null,amostraUrl=null,amostraFala=false;
/* Cache das amostras: evita executar o Piper novamente para a mesma voz e frase. */
const cacheAmostras=new Map();
const botoesAmostra=id=>[...document.querySelectorAll('.ouvir-amostra')].filter(b=>b.dataset.v===id);
const marcaAmostra=(id,on,carrega)=>botoesAmostra(id).forEach(b=>{b.disabled=!!carrega;b.classList.toggle('on',!!on);b.classList.toggle('carregando',!!carrega);if(carrega){const d=el('span','',0,'dots');d.append(el('i'),el('i'),el('i'));b.replaceChildren(d)}else b.replaceChildren(ico(on?'pause':'play'))});
function pararAmostra(){
 if(amostraAu){amostraAu.onended=null;amostraAu.pause();amostraAu=null}
 if(amostraUrl){URL.revokeObjectURL(amostraUrl);amostraUrl=null}
 if(amostraFala){amostraFala=false;speechSynthesis.cancel()}
 document.querySelectorAll('.ouvir-amostra').forEach(b=>{b.classList.remove('on','carregando');b.disabled=false;b.replaceChildren(ico('play'))});
}
const trechoAmostra=lg=>{const f=livro?.frases?.[i];return f&&f.t.length>20&&(livro.lang||'pt')===lg?f.t.slice(0,160):(AMOSTRA[lg]||AMOSTRA.pt)};
function botaoAmostra(it){const b=el('button','',e=>{e.stopPropagation();ouvirAmostra(it)},'ib sm ouvir-amostra');b.dataset.v=it.id;b.append(ico('play'));b.setAttribute('aria-label','Ouvir amostra de '+it.nome);b.title='Ouvir amostra';return b}
async function ouvirAmostra(it){
 const estavaTocando=botoesAmostra(it.id).some(b=>b.classList.contains('on'));
 pararAmostra();if(estavaTocando)return;
 const lg=it.ap?(it.sub||'pt').slice(0,2):VOZES[it.id].l,texto=trechoAmostra(lg);
 marcaAmostra(it.id,false,true);
 try{
  if(it.ap){amostraFala=true;const u=new SpeechSynthesisUtterance(texto);u.voice=speechSynthesis.getVoices().find(x=>x.voiceURI===it.id)||null;u.lang=it.sub;u.onend=u.onerror=()=>pararAmostra();speechSynthesis.speak(u)}
  else{
   if(!baixadas.includes(it.id)&&!await baixarVoz(it.id)){marcaAmostra(it.id,false,false);return}
   const chave=it.id+'\n'+texto;
   let blob=cacheAmostras.get(chave);
   if(!blob){
    blob=await pedir({texto,voz:it.id});
    cacheAmostras.set(chave,blob);
    if(cacheAmostras.size>24)cacheAmostras.delete(cacheAmostras.keys().next().value);
   }
   amostraUrl=URL.createObjectURL(blob);amostraAu=new Audio(amostraUrl);amostraAu.onended=pararAmostra;await amostraAu.play();
  }
  marcaAmostra(it.id,true,false);
 }catch(e){pararAmostra();if(!e.cancelado)aviso('Não consegui tocar a amostra')}
}
const paineis=new Set();
function painel(aoEscolher){
 const box=el('div'),abas=el('div','',0,'vtabs'),ind=el('span','',0,'ind'),lista=el('div','',0,'vlista'),btns={},cache=new Map();box.append(abas,lista);let aba=null,chave='',tr=0;
 const avatar=(id,nome)=>{const a=el('span',nome[0],0,'av');a.style.background=`linear-gradient(135deg,hsl(${hue(id)} 55% 50%),hsl(${(hue(id)+40)%360} 55% 38%))`;return a};
 const escolher=id=>{setVoz(id);aoEscolher?.()};
 /* indicador deslizante das abas */
 const posInd=()=>{const b=btns[aba];if(!b||!b.offsetWidth)return;const pronto=ind.dataset.ok;ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`;
  if(!pronto){ind.dataset.ok=1;requestAnimationFrame(()=>requestAnimationFrame(()=>ind.classList.add('pronto')))}};
 new ResizeObserver(posInd).observe(abas);
 const sincAbas=ordem=>{const k=ordem.join();if(k!==chave){chave=k;for(const x in btns)delete btns[x];abas.replaceChildren(ind,...ordem.map(x=>btns[x]=el('button',x==='ap'?'Aparelho':LANG[x],()=>trocar(x))))}
  for(const x in btns)btns[x].classList.toggle('on',x===aba);posInd()};
 /* troca de aba: some, ajusta a altura e reaparece */
 const trocar=x=>{if(x===aba)return;aba=x;const t=++tr,h0=lista.offsetHeight;sincAbas([...Object.keys(btns)]);
  lista.style.height=h0+'px';lista.classList.add('tr','out');
  setTimeout(()=>{if(t!==tr)return;box.refresh(true);lista.style.height='auto';const h1=lista.offsetHeight;lista.style.height=h0+'px';void lista.offsetHeight;lista.style.height=h1+'px';lista.classList.remove('out');
   setTimeout(()=>{if(t!==tr)return;lista.style.height='';lista.classList.remove('tr','anima')},520)},180)};
 /* conteúdo da direita de cada cartão, conforme o estado */
 const montarVs=(c,it)=>{const vs=c._vs,ok=it.ap||baixadas.includes(it.id),p=prog[it.id],uso=voz===it.id;vs.replaceChildren();
  c.querySelector('.pg')?.remove();c._av.classList.toggle('sk',p!==undefined);
  if(p!==undefined){const pgw=el('div','',0,'pg'),row=el('div','',0,'row'),bar=el('div','',0,'pbar'+(p<0?' ind':'')),sp=el('span');row.append(el('span','Baixando voz…'),el('b',p<0?'Preparando…':p+'%',0,'pct'));if(p>=0)sp.style.width=p+'%';bar.append(sp);pgw.append(row,bar);c.append(pgw);return}
  const ouv=botaoAmostra(it);if(uso){vs.append(el('span','✓ Em uso',0,'uso'),ouv);return}
  if(it.ap){vs.append(ouv,el('button','Usar',0,'sec sm'));return}
  if(ok){vs.append(ouv);const t=el('button','',async e=>{e.stopPropagation();if(!confirm('Remover a voz '+it.nome+' do aparelho?'))return;await pedir({remover:true,voz:it.id});baixadas=baixadas.filter(x=>x!==it.id);refrescar();atualizarArmazenamento()},'ib sm');t.append(ico('trash'));t.setAttribute('aria-label','Remover voz');vs.append(t,el('button','Usar',0,'sec sm'))}
  else{const b=el('button','',async e=>{e.stopPropagation();if(await baixarVoz(it.id)){setVoz(it.id);aoEscolher?.()}},'sec sm');b.append(ico('down'),'Baixar · 63 MB');vs.append(ouv,b)}};
 const cartao=(it,k)=>{const ch=aba+'|'+it.id;let c=cache.get(ch);
  if(!c){c=el('div','',0,'vc');c.dataset.v=it.id;const inf=el('span','',0,'vi'),vs=el('span','',0,'vs');c._av=avatar(it.id,it.nome);c._vs=vs;inf.append(el('b',it.nome),el('small',it.sub));c.append(c._av,inf,vs);cache.set(ch,c)}
  c.style.setProperty('--k',Math.min(k,9));
  const ok=it.ap||baixadas.includes(it.id),p=prog[it.id],sig=[ok,p!==undefined,voz===it.id].join();
  c.classList.toggle('sel',voz===it.id);c.onclick=ok&&p===undefined?()=>escolher(it.id):null;
  if(c._sig!==sig){c._sig=sig;montarVs(c,it)}return c};
 box.refresh=anim=>{
  const ap=aparelho(),lg=livro?.lang||'pt',ordem=[lg,...Object.keys(LANG).filter(x=>x!==lg)];if(ap.length)ordem.push('ap');
  if(!aba||!ordem.includes(aba))aba=VOZES[voz]?.l||(ap.some(v=>v.voiceURI===voz)?'ap':ordem[0]);
  sincAbas(ordem);
  if(!vozesPronto){if(!lista.querySelector('.vsk')){const s=el('div','',0,'vsk');s.append(sk('100%','68px'),sk('100%','68px'));lista.replaceChildren(s)}return}
  const itens=aba==='ap'?ap.map(v=>({id:v.voiceURI,nome:v.name,sub:v.lang,ap:true})):Object.entries(VOZES).filter(([,v])=>v.l===aba).map(([id,v])=>({id,nome:v.n,sub:`${v.d} · Qualidade ${QUAL[id.split('-').pop()]}`}));
  const nos=itens.map(cartao);
  lista.classList.toggle('anima',!!anim);
  if(lista.children.length!==nos.length||nos.some((n,k)=>lista.children[k]!==n))lista.replaceChildren(...nos);
  itens.forEach(it=>{if(prog[it.id]!==undefined)pintar(it.id)});
 };
 paineis.add(box);box.refresh(true);return box;
}
function refrescar(){for(const p of paineis){if(p.isConnected)p.refresh();else paineis.delete(p)}const s=$('vsub');if(s)s.textContent=resumoVoz();atualizarOffline()}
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
/* repinta os botões, a faixa e a página atual; agrupa as atualizações de um mesmo quadro (uma por frame) */
function ui(){if(uiPend)return;uiPend=true;requestAnimationFrame(()=>{uiPend=false;atualizaMini();atualizarOffline();atualizarFaixa();atualizaCap();if($('dCap').open)renderCap()})}
function atualizarOffline(){document.querySelectorAll('.off').forEach(pintarOff)}
/* adiciona páginas à fila (ignora as já prontas e as já enfileiradas) e garante a voz antes */
async function baixarPaginas(l,pags){
 const v=vozDoLivro(l);if(!v)return;
 if(!prontoVoz(v)){vozDl=v;ui();try{await obter(v)}catch(e){if(!e.cancelado)alert(e.message);return}finally{vozDl=null;ui()}}
 const fr=await frasesDe(l);if(!Array.isArray(fr)||!fr.length){aviso('Não encontrei o texto deste livro',2600);return}
 await garantirSet(l.id,v);
 const m=pagResumo(fr,l.id,v);let add=0;
 for(const p of pags){const r=m.get(p);if(!r||r.n>=r.t)continue;if(filaDl.some(j=>!j.cancel&&j.lid===l.id&&j.p===p))continue;filaDl.push({lid:l.id,v,p,titulo:l.titulo,nf:nF(l)||fr.length,cancel:false,n:0,t:r.t});add++}
 if(!add){aviso('Essas páginas já estão no aparelho ou na fila');return}
 processar();ui();
}
/* livro inteiro: todas as páginas, uma depois da outra, com confirmação */
function confirmarBaixar(l,paginas,mb){
 return new Promise(ok=>{const d=$('dBaixar');let sim=false;
  $('bxT').textContent='Baixar “'+l.titulo+'”?';
  $('bxPg').textContent=paginas;$('bxMb').textContent='~'+mb+' MB';
  $('bxOk').onclick=()=>{sim=true;fecha(d)};
  d.addEventListener('close',()=>ok(sim),{once:true});d.showModal()})
}
async function baixarLivro(l){
 const fr=await frasesDe(l);if(!Array.isArray(fr)||!fr.length){aviso('Não encontrei o texto deste livro',2600);return}
 const v=vozDoLivro(l);if(v)await garantirSet(l.id,v);
 if(cont(l.id,v)>=fr.length)return aviso('Este livro já pode ser ouvido sem internet');
 if(!await confirmarBaixar(l,[...new Set(fr.map(f=>f.p))].length,Math.round(estimaMB(l))))return;
 return baixarPaginas(l,[...new Set(fr.map(f=>f.p))]);
}
const pagBytes=(l,p)=>tamanho(l.frases.filter(f=>f.p===p).reduce((a,f)=>a+f.t.length,0)/CPS*44100);
/* clicar numa página: cancela se estiver na fila, senão baixa */
function pagClick(l,p){
 const q=filaDl.find(j=>!j.cancel&&j.lid===l.id&&j.p===p);if(q){q.cancel=true;ui();return}
 const r=pagResumo(l.frases,l.id,vozDoLivro(l)).get(p);if(r&&r.n>=r.t)return aviso(`Página ${p} já está baixada e pronta para uso offline (${pagBytes(l,p)}).`,3200);
 baixarPaginas(l,[p]);
}
/* processa a fila uma página por vez, em segundo plano */
async function processar(){
 if(rodando)return;rodando=true;let feitas=0;
 try{
  while(filaDl.length){await aguardarDownload();const j=filaDl[0];if(!j.cancel){if(await executar(j))feitas++}filaDl.shift();ui()}
 }finally{rodando=false;frCache={};ui();if(feitas)aviso('Download concluído',2000)}
}
async function executar(j){
 const fr=await frasesDe({id:j.lid});if(!Array.isArray(fr)){j.cancel=true;return false}
 const ks=await garantirSet(j.lid,j.v),idx=[];
 fr.forEach((f,k)=>{if(f.p===j.p)idx.push(k)});
 j.t=idx.length;j.n=0;ui();
 for(const k of idx){
  await aguardarDownload();if(j.cancel)return false;
  if(!ks.has(k)){
   try{const b=await pedir({texto:fr[k].t,voz:j.v});if(j.cancel)return false;await audioGravar(chaveAudio(j.lid,j.v,k),b);ks.add(k)}
   catch(e){aviso('Download parou: '+(e.message||'erro'),3000);filaDl.forEach(x=>{if(x.lid===j.lid)x.cancel=true});return false}
  }
  j.n++;ui();
 }
 return true;
}
function atualizaBotaoDownload(pct,ativo){const b=$('baixarTudo');if(!b)return;if(!ativo){b.classList.remove('download-progresso');b.innerHTML='<i data-i="download"></i>';const i=b.querySelector('[data-i]');if(i)i.innerHTML=svg('download');b.setAttribute('aria-label','Baixar livro inteiro');b.title='Baixar livro inteiro';return}b.classList.add('download-progresso');if(downloadsPausados){b.innerHTML='<i data-i="pause"></i>';b.querySelector('i').innerHTML=svg('pause');b.setAttribute('aria-label','Downloads pausados — clique para retomar');b.title='Downloads pausados · clique para retomar';return}const p=Math.max(0,Math.min(100,Math.round(pct||0)));b.innerHTML=`<span class="dl-pct">${p}%</span><span class="dl-bar"><i style="width:${p}%"></i></span>`;b.setAttribute('aria-label',`Download do livro: ${p}% · clique para pausar`);b.title=`Download do livro: ${p}% · clique para pausar`}
function atualizarFaixa(){
 const f=$('faixa'),a=filaDl.filter(j=>!j.cancel),vd=vozDl&&prog[vozDl]!==undefined?vozDl:null;
 if(!a.length&&!vd){f.hidden=true;f.classList.remove('minimizada','arrastando');f.style.removeProperty('--min-x');f.style.removeProperty('--arrasto-x');atualizaBotaoDownload(0,false);return}
 f.hidden=false;
 if(vd){const p=prog[vd];$('faixaT').textContent=`Baixando a voz ${VOZES[vd]?.n||''}`.trim();$('faixaD').textContent=p<0?'Preparando… pode levar alguns minutos':`${p}% concluído`;$('faixaB').style.width=Math.max(0,p)+'%';atualizaBotaoDownload(p,p>=0);return}
 const j=a[0],pct=Math.min(100,Math.round(cont(j.lid,j.v)*100/Math.max(1,j.nf)));
 $('faixaT').textContent=`Baixando “${j.titulo}” · página ${j.p}`;
 let d=j.t?`Frase ${Math.min(j.n+1,j.t)} de ${j.t} · ${pct}% do livro`:'Preparando a página…';
 if(a.length>1)d+=` · ${a.length-1} ${a.length-1>1?'páginas':'página'} na fila`;
 $('faixaD').textContent=downloadsPausados?'Pausado · '+d:d;
 $('faixaB').style.width=pct+'%';atualizaBotaoDownload(pct,true);
 $('faixaPause').replaceChildren(ico(downloadsPausados?'play':'pause'));$('faixaPause').setAttribute('aria-label',downloadsPausados?'Retomar downloads':'Pausar downloads');$('faixaPause').title=downloadsPausados?'Retomar':'Pausar';
}
/* capítulos: detecta títulos "Capítulo ..." no texto; se o livro não tiver, agrupa de 20 em 20 páginas */
const RX_CAP=/^(cap[ií]tulo|parte)\s+([0-9]+|[ivxlcdm]+|[a-zà-ú]+)\b/i;
function capitulosDe(fr){
 if(!fr.length)return[];
 const marcas=[];fr.forEach((f,k)=>{const s=f.t.trim();if(s.length<=70&&RX_CAP.test(s))marcas.push(k)});
 const usa=marcas.length>=2;let starts;
 if(usa)starts=marcas[0]>0?[0,...marcas]:marcas;
 else{starts=[];let g=null;fr.forEach((f,k)=>{const gg=Math.floor((f.p-1)/20);if(gg!==g){starts.push(k);g=gg}})}
 return starts.map((ini,j)=>{const fim=(j+1<starts.length?starts[j+1]:fr.length)-1;
  const t=usa?(marcas.includes(ini)?fr[ini].t.trim().slice(0,60):'Início'):`Páginas ${fr[ini].p}–${fr[fim].p}`;
  return{ini,fim,t,p1:fr[ini].p,p2:fr[fim].p}});
}
let capMemo={k:'',v:[]};
function capsDoLivro(l){const k=l.id+':'+l.frases.length;if(capMemo.k!==k)capMemo={k,v:capitulosDe(l.frases)};return capMemo.v}
const capAtual=()=>{const cs=capsDoLivro(livro);const n=cs.findIndex(c=>i>=c.ini&&i<=c.fim);return n<0?0:n};
const capPaginas=(c,fr)=>{const s=new Set();for(let k=c.ini;k<=c.fim;k++)s.add(fr[k].p);return[...s]};
function capResumo(c,lid,v){const ks=audioSet[lid+'|'+v]||new Set();let n=0;for(let k=c.ini;k<=c.fim;k++)if(ks.has(k))n++;return{n,t:c.fim-c.ini+1}}
function irCap(d){const cs=capsDoLivro(livro);if(!cs.length)return;ir(cs[Math.max(0,Math.min(cs.length-1,capAtual()+d))].ini)}

/* botão da página atual no player */
function atualizaCap(){
 if(!livro)return;
 $('capNome').textContent=`${pg}/${livro.paginas}`;$('miniPag').textContent=`Página ${pg} / ${livro.paginas}`;const db=$('capDl'),v=vozDoLivro(livro),r=pagResumo(livro.frases,livro.id,v).get(pg)||{n:0,t:0};
 const q=filaDl.some(j=>!j.cancel&&j.lid===livro.id&&j.p===pg),feito=r.t>0&&r.n>=r.t;
 db.classList.toggle('pronto',feito);db.classList.toggle('baixando',q&&!feito);const kk=feito?'ok':q?'q'+Math.round(r.n*100/Math.max(1,r.t)):'n';if(db.dataset.k===kk)return;db.dataset.k=kk;db.replaceChildren();
 if(feito){db.append(ico('pagOk'));db.setAttribute('aria-label','Esta página já está no aparelho');db.title='Página baixada'}
 else if(q){db.append(el('span',Math.round(r.n*100/Math.max(1,r.t))+'%',0,'pc'));db.setAttribute('aria-label','Baixando esta página: toque para cancelar');db.title='Cancelar o download desta página'}
 else{db.append(ico('pagDown'));db.setAttribute('aria-label','Baixar esta página para ouvir sem internet');db.title='Baixar esta página'}
}
/* janela de capítulos (páginas): cada linha tem o progresso e o botão de download */
function renderCap(){
 const l=livro;if(!l)return;const v=vozDoLivro(l),caps=capsDoLivro(l),nova=[],ativas=filaDl.filter(j=>!j.cancel),vd=vozDl&&prog[vozDl]!==undefined;
 let feitos=0;
 caps.forEach(c=>{
  const r=capResumo(c,l.id,v),pct=r.t?Math.round(r.n*100/r.t):0,done=r.n>=r.t,ps=capPaginas(c,l.frases);
  if(done)feitos++;
  const k=ativas.findIndex(j=>j.lid===l.id&&ps.includes(j.p)),j=ativas[k],atv=k===0,fila=k>0,q=k>=0;
  let det;
  const sz=tamanho(l.frases.slice(c.ini,c.fim+1).reduce((a,f)=>a+f.t.length,0)/CPS*44100);
  if(done)det=`baixado · ${sz}`;
  else if(atv)det=j.t?`Página ${j.p} gerando… · ${sz}`:`Preparando${vd?' a voz':''}… · ${sz}`;
  else if(fila)det=`Na fila · ${k+1}º · ${sz}`;
  else det=pct>0?`${pct}% baixado · ${sz}`:`págs ${c.p1}–${c.p2} · ${sz}`;
  const row=el('div','',0,'capr'+(done?' ok':'')+(atv?' ativo':'')+(fila?' fila':'')),tt=el('div','',0,'capt');
  tt.append(el('button',c.t,()=>{fecha($('dCap'));ir(c.ini)},'capn'),el('small',det));
  const bar=el('div','',0,'cbar'+(atv?' vivo':'')),sp=el('span');sp.style.width=pct+'%';bar.append(sp);
  const dl=el('button','',()=>{if(done)return aviso(`Capítulo salvo · ${sz} · pronto sem internet`,2600);if(q){ativas.filter(x=>x.lid===l.id&&ps.includes(x.p)).forEach(x=>{x.cancel=true});ui();return}baixarPaginas(l,ps)},'cdl');
  dl.append(ico(done?'pagOk':q?'close':'pagDown'));
  dl.setAttribute('aria-label',done?'Capítulo baixado':q?'Cancelar o download de '+c.t:'Baixar '+c.t);dl.title=dl.getAttribute('aria-label');
  row.append(tt,bar,dl);nova.push(row);
 });
 $('capInfo').textContent=`${caps.length} capítulos · ${feitos} baixados`;
 $('capLista').replaceChildren(...nova);
}
/* gerenciar o que ocupa espaço: abre logo abaixo da própria categoria, sem janela extra */
async function preencherGer(cls,p){
 const tok=p._tok=(p._tok||0)+1;
 const linha=(nome,sub,rot,fn)=>{const r=el('div','',0,'gitem'),tt=el('div'),lx_=el('button','',fn,'lixo');tt.append(el('b',nome),el('small',sub));lx_.append(ico('trash'));lx_.title=rot;lx_.setAttribute('aria-label',rot+' '+nome);r.append(tt,lx_);return r};
 const txt=m=>el('p',m,0,'sub');
 const itens=[];
 if(cls==='c1'){
  itens.push(txt('Remover uma voz apaga o arquivo do aparelho. Para ouvir sem internet com ela de novo, será preciso baixá-la outra vez.'));
  const ids=Object.keys(VOZES).filter(id=>baixadas.includes(id));
  if(!ids.length)itens.push(txt('Nenhuma voz baixada.'));
  ids.forEach(id=>itens.push(linha(VOZES[id].n,(id===voz?'em uso · ':'')+'cerca de 63 MB','Remover',async()=>{
   if(!confirm('Remover a voz '+VOZES[id].n+' do aparelho?'))return;
   await pedir({remover:true,voz:id});baixadas=baixadas.filter(v=>v!==id);aviso('Voz removida');await atualizarArmazenamento()})));
 }else if(cls==='c3'){
  itens.push(txt('Apagar o áudio libera espaço. As frases deixam de estar prontas para ouvir offline, mas o livro e as marcações continuam no aparelho.'));
  const livros=(await op('readonly',s=>s.getAll()))||[];
  const com=livros.map(l=>({l,n:Object.keys(audioSet).filter(k=>k.startsWith(l.id+'|')).reduce((a,k)=>a+audioSet[k].size,0)})).filter(o=>o.n>0);
  if(!com.length)itens.push(txt('Nenhum livro com áudio offline.'));
  com.forEach(({l,n})=>itens.push(linha(l.titulo,n+' frases em áudio','Apagar áudio',async()=>{
   if(!confirm('Apagar o áudio offline de “'+l.titulo+'”? O livro continua no aparelho.'))return;
   filaDl.forEach(j=>{if(j.lid===l.id)j.cancel=true});
   await tx('audios','readwrite',s=>s.delete(IDBKeyRange.bound(`${l.id}|`,`${l.id}|\uffff`)));
   for(const k of Object.keys(audioSet))if(k.startsWith(l.id+'|'))delete audioSet[k];
   for(const k of Object.keys(audioPr))if(k.startsWith(l.id+'|'))delete audioPr[k];
   aviso('Áudio apagado');await atualizarArmazenamento()})));
 }else if(cls==='c2'){
  itens.push(txt('Excluir um livro apaga o livro, suas marcações, notas e áudio offline deste aparelho. Isso não pode ser desfeito.'));
  const livros=(await op('readonly',s=>s.getAll()))||[];
  if(!livros.length)itens.push(txt('Nenhum livro.'));
  livros.forEach(l=>itens.push(linha(l.titulo,(l.paginas||'?')+' páginas','Excluir',async()=>{
   if(!await confirmarExclusao(l))return;
   await excluirLivro(l.id);aviso('Livro excluído');await atualizarArmazenamento()})));
 }
 if(p._tok!==tok||!p.isConnected)return;
 p.replaceChildren(...itens);
}
/* confirmação de exclusão de livro (janela própria, no lugar do confirm do navegador) */
function confirmarExclusao(l){
 return new Promise(ok=>{const d=$('dExc');let sim=false;
  $('excT').textContent='Excluir “'+l.titulo+'”?';
  $('excP').textContent='O livro e todas as suas marcações e notas serão apagados deste aparelho. Isso não pode ser desfeito. Se quiser guardar uma cópia, exporte um backup antes.';
  $('excOk').onclick=()=>{sim=true;fecha(d)};
  d.addEventListener('close',()=>ok(sim),{once:true});d.showModal()})}
