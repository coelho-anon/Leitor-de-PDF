'use strict';
/* ---------- armazenamento ---------- */
const MB=1048576,CANCELADO=Object.assign(Error('cancelado'),{cancelado:true});
const tamanho=b=>{if(!(b>=0))return'—';const u=['B','KB','MB','GB','TB'];let k=0;while(b>=1024&&k<u.length-1){b/=1024;k++}const d=k>=2?1:0;return b.toLocaleString(IDIOMAS[IDIOMA],{minimumFractionDigits:d,maximumFractionDigits:d})+' '+u[k]};
const estimar=async()=>{try{return await navigator.storage?.estimate?.()||null}catch{return null}};
/* soma o tamanho dos arquivos das vozes guardadas (OPFS); se o navegador não deixar, estima 63 MB por voz */
async function statsVozes(){
 try{const raiz=await navigator.storage.getDirectory();let dir;
  try{dir=await raiz.getDirectoryHandle('piper')}catch(e){if(e.name==='NotFoundError')return{n:0,b:0};throw e}
  let b=0,n=0;for await(const h of dir.values()){if(h.kind!=='file')continue;b+=(await h.getFile()).size;if(h.name.endsWith('.onnx'))n++}return{n,b}}
 catch{const n=baixadas.filter(x=>x in VOZES).length;return{n,b:n*63*MB}}}
let livrosInfo={n:0,aprox:0},protRecusada=false,armAberta=null;
async function atualizarArmazenamento(){
 const box=document.getElementById('armBox');if(!box)return;const q=id=>box.querySelector('#'+id);
 const [est,voz_,audio_]=await Promise.all([estimar(),statsVozes(),bytesAudios()]);
 let pers=null;try{pers=await navigator.storage?.persisted?.()}catch{}
 if(!box.isConnected)return;
 const d=est?.usageDetails||{},n=livrosInfo.n,bl=Math.max(0,(d.indexedDB!=null?d.indexedDB:livrosInfo.aprox)-audio_);
 /* categorias: vozes, livros, áudio offline, app/motor e o que sobra (só se for relevante) */
 const itens=[
  {cls:'c1',ic:'mic',nome:'Vozes',sub:voz_.n?`${voz_.n} ${voz_.n===1?'baixada':'baixadas'}`:'Nenhuma baixada',b:voz_.b},
  {cls:'c2',ic:'book',nome:'Livros',sub:n?`${n} ${n===1?'livro':'livros'}`:'Nenhum ainda',b:bl},
  {cls:'c3',ic:'dl',nome:'Áudio offline',sub:audio_?'Ouvir sem internet':'Nenhum ainda',b:audio_}];
 if(d.caches!=null)itens.push({cls:'c4',ic:'box',nome:'App e motor de voz',sub:'Para funcionar sem internet',b:d.caches});
 const conhecido=itens.reduce((a,x)=>a+x.b,0),outros=est?Math.max(0,est.usage-conhecido-(d.caches||0)):0;
 if(outros>=MB/2)itens.push({cls:'c4',ic:'disk',nome:'Outros dados',sub:'Arquivos temporários do navegador',b:outros});
 const total=itens.reduce((a,x)=>a+x.b,0);
 q('armUsado').textContent=tamanho(total);
 q('armDe').textContent=est?.quota>0?`de ${tamanho(est.quota)} disponíveis`:'usados pelo app';
 const fatias=()=>itens.filter(x=>x.b>0).map(x=>{const s=el('span','',0,x.cls);s.style.flex=x.b+' 1 0';return s});q('armStack').replaceChildren(...fatias());document.getElementById('armStackMin')?.replaceChildren(...fatias());
 q('armLeg').replaceChildren(...itens.map(x=>{const li=el('li'),ci=ico(x.ic),nm=el('span','',0,'nm');ci.className='ci '+x.cls;nm.append(el('b',x.nome),el('small',x.sub));
  const expansivel=['c1','c2','c3'].includes(x.cls),aberta=armAberta===x.cls;
  const bt=el(expansivel?'button':'div','',expansivel?()=>{armAberta=aberta?null:x.cls;atualizarArmazenamento()}:0,'leg-b');
  const seta=expansivel?ico('chev'):el('span');seta.classList.add('chv');
  bt.append(ci,nm,el('span',tamanho(x.b),0,'sz'),seta);
  if(expansivel){bt.setAttribute('aria-expanded',String(aberta));bt.setAttribute('aria-label',x.nome+', '+tamanho(x.b)+(aberta?'. Recolher':'. Gerenciar'))}
  li.append(bt);li.classList.toggle('on',aberta);
  if(aberta){const g=el('div','',0,'gx');g.id='gxP';li.append(g)}
  return li}));
 {const gp=q('gxP');if(armAberta&&gp)preencherGer(armAberta,gp)}
 const rs=document.getElementById('armResumo');if(rs){const txt=est?.quota>0?`${tamanho(est.usage)} / ${tamanho(est.quota)}`:tamanho(total);if(rs.textContent!==txt){rs.style.opacity=0;setTimeout(()=>{rs.textContent=txt;rs.style.opacity=1},200)}}

 /* proteção dos dados */
 const pt=q('armProt');pt.hidden=pers==null;
 if(pers!=null){
  if(pers)protRecusada=false;
  pt.className='tile '+(pers?'ok':'aviso');pt._ic.innerHTML=svg(pers?'shield':'shieldx');pt._t.textContent=pers?'Dados protegidos':'Dados sem proteção';
  pt._m.textContent=pers?'O navegador não apaga seus livros sozinho quando faltar espaço.':protRecusada?'O navegador não permitiu agora. Ele costuma permitir depois de um tempo de uso ou com o app instalado na Tela de Início.':'Sem proteção, o navegador pode apagar seus livros se o aparelho ficar sem espaço.';
  q('armPedir').hidden=pers!==false||!navigator.storage?.persist}
}

/* ---------- backup (exportar e importar) ---------- */
const BKP_VERSAO=1;
const hoje=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const haQuanto=ts=>{const m=Math.floor(Math.max(0,Date.now()-ts)/60000);if(m<1)return'agora há pouco';if(m<60)return`há ${m} min`;const h=Math.floor(m/60);if(h<24)return`há ${h} h`;const d=Math.floor(h/24);return d===1?'há 1 dia':`há ${d} dias`};
const textoUltimo=()=>{let t=0;try{t=Date.parse(localStorage.ultimoBackup)}catch{}return t>0?'Último backup: '+haQuanto(t):'Último backup: nunca feito'};
async function exportar(btn){
 btn.disabled=true;
 try{
  const ids=await op('readonly',s=>s.getAllKeys());
  if(!ids.length){aviso('Não há livros para exportar');return}
  const partes=[`{"app":"meu-leitor","versao":${BKP_VERSAO},"data":${JSON.stringify(new Date().toISOString())},"livros":[`];let n=0,pulados=0;
  for(const id of ids){                                   /* um livro por vez: nunca monta uma string gigante */
   const m=await op('readonly',s=>s.get(id));if(!m)continue;
   let fr=m.frases;if(!Array.isArray(fr))fr=(await tx('textos','readonly',s=>s.get(id)))?.frases;
   if(!Array.isArray(fr)||!fr.length){pulados++;continue}
   const l={...m,frases:fr},{titulo,pos,paginas,lang,capa,capaWeb,capaUsar,capaTentou,aberto,lixeira}=l;
   partes.push((n++?',':'')+JSON.stringify({id:l.id,titulo,pos,paginas,lang,capa,capaWeb,capaUsar,capaTentou,aberto,marcas:normMarcas(l),lixeira:lixeira||[],frases:fr}));
   await new Promise(r=>setTimeout(r));
  }
  partes.push(']}');
  const nome=`meu-leitor-backup-${hoje()}.json`,arq=new File(partes,nome,{type:'application/json'});
  let feito=false;
  if(window.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:nome,types:[{description:'Backup do Coelho Leitor',accept:{'application/json':['.json']}}]});const w=await h.createWritable();await w.write(arq);await w.close();feito=true}catch(e){if(e?.name==='AbortError')return}}
  else if(navigator.canShare?.({files:[arq]})){
   try{await navigator.share({files:[arq],title:'Backup do Coelho Leitor'});feito=true}
   catch(e){if(e?.name==='AbortError')return}               /* a pessoa fechou a folha de compartilhar: não conta como backup */
  }
  if(!feito){const a=el('a'),u=URL.createObjectURL(arq);a.href=u;a.download=nome;document.body.append(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000)}
  try{localStorage.ultimoBackup=new Date().toISOString()}catch{}
  const ub=$('ubk');if(ub)ub.textContent=textoUltimo();
  aviso(pulados?`Backup pronto (${pulados} sem texto ficou de fora)`:'Backup pronto',pulados?5000:1900);
 }catch(e){alert('Não consegui criar o backup: '+(e?.message||e))}
 finally{btn.disabled=false}
}
/* confere um livro do arquivo e devolve só os campos conhecidos, com tipo certo (nada do arquivo é executado nem vira HTML); inválido = null */
function limparLivro(x){
 if(!x||typeof x!=='object'||!Number.isFinite(x.id)||typeof x.titulo!=='string'||!Array.isArray(x.frases)||!x.frases.length)return null;
 const frases=[];for(const f of x.frases){if(!f||typeof f!=='object'||!Number.isInteger(f.p)||f.p<1||typeof f.t!=='string')return null;frases.push({p:f.p,t:f.t})}
 const n=frases.length,maxP=frases.reduce((a,f)=>Math.max(a,f.p),1);
 const marca=m=>m&&typeof m==='object'&&Number.isInteger(m.p)&&m.p>=1&&Number.isInteger(m.a)&&Number.isInteger(m.b)&&m.a>=0&&m.b>m.a?{p:m.p,a:m.a,b:m.b,c:CORES.some(k=>k[0]===m.c)?m.c:'amarelo',nota:typeof m.nota==='string'?m.nota:''}:null;
 const lista=v=>Array.isArray(v)?v:[];
 const marcas=(Array.isArray(x.marcas)?x.marcas:x.marcas&&typeof x.marcas==='object'?normMarcas({marcas:x.marcas,frases}):[]).map(marca).filter(Boolean);
 const lixeira=lista(x.lixeira).map(m=>{const k=marca(m);return k&&{...k,q:typeof m.q==='string'?m.q:'',t:Number.isFinite(m.t)?m.t:0}}).filter(Boolean);
 const r={id:x.id,titulo:x.titulo.slice(0,500),frases,paginas:Math.max(maxP,Number.isInteger(x.paginas)?x.paginas:0),pos:Number.isInteger(x.pos)?Math.max(0,Math.min(x.pos,n-1)):0,marcas,lixeira,aberto:Number.isFinite(x.aberto)?x.aberto:0};
 if(['pt','en','es'].includes(x.lang))r.lang=x.lang;
 if(typeof x.capa==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.capa))r.capa=x.capa;
 if(typeof x.capaWeb==='string'&&/^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-[SML]\.jpg$/.test(x.capaWeb))r.capaWeb=x.capaWeb;
 if(x.capaUsar==='pdf'||x.capaUsar==='web')r.capaUsar=x.capaUsar;
 if(x.capaTentou)r.capaTentou=1;
 return r;
}
const chaveMarca=m=>[m.p,m.a,m.b,m.c,m.nota||''].join('|');
const uniao=(a,b)=>{const ks=new Set(a.map(chaveMarca)),novas=b.filter(m=>!ks.has(chaveMarca(m)));return{lista:[...a,...novas],mudou:novas.length>0}};
/* grava um livro do backup, numa transação só nos dois stores. Devolve 'novo', 'atualizado' ou 'igual' */
const fundir=b=>new Promise((ok,no)=>{
 const t=db.transaction(['livros','textos'],'readwrite'),L=t.objectStore('livros'),T=t.objectStore('textos');let res='igual';
 t.oncomplete=()=>ok(res);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('Operação cancelada'));
 L.get(b.id).onsuccess=e=>{const loc=e.target.result;
  if(!loc){gravarMeta(L,{...b,...calc(b.frases,b.pos)});T.put({id:b.id,frases:b.frases});res='novo';return}
  T.get(b.id).onsuccess=e2=>{
   let fr=e2.target.result?.frases,mudou=false;
   if(!Array.isArray(fr)||!fr.length){fr=b.frases;T.put({id:b.id,frases:fr});mudou=true}   /* registro sem texto: usa o do backup */
   const novo={...loc},m=uniao(normMarcas({marcas:loc.marcas,frases:fr}),b.marcas),x=uniao(Array.isArray(loc.lixeira)?loc.lixeira:[],b.lixeira);
   novo.marcas=m.lista;novo.lixeira=x.lista;if(m.mudou||x.mudou)mudou=true;
   if((b.aberto||0)>(loc.aberto||0)){novo.aberto=b.aberto;const p=Math.min(b.pos,fr.length-1);if(p!==loc.pos){novo.pos=p;Object.assign(novo,calc(fr,p));mudou=true}}
   for(const k of['capa','capaWeb','capaUsar'])if(!loc[k]&&b[k]){novo[k]=b[k];mudou=true}
   if(mudou||novo.aberto!==loc.aberto){gravarMeta(L,novo);if(mudou)res='atualizado'}
  }}});
async function importarBackup(f){
 let d;
 try{d=JSON.parse(await f.text())}catch{return alert('Este arquivo não é um backup do Coelho Leitor: não consegui ler o conteúdo (ele pode estar cortado ou ser de outro tipo).')}
 if(!d||typeof d!=='object'||d.app!=='meu-leitor')return alert('Este arquivo não é um backup do Coelho Leitor.');
 if(typeof d.versao!=='number'||!(d.versao>=1))return alert('Este backup está com a versão inválida. Nada foi alterado.');
 if(d.versao>BKP_VERSAO)return alert('Este backup foi criado por uma versão mais nova do Coelho Leitor. Atualize o app e tente de novo. Nada foi alterado.');
 if(!Array.isArray(d.livros))return alert('Este backup está incompleto (falta a lista de livros). Nada foi alterado.');
 const limpos=[];let erros=0;for(const x of d.livros){const l=limparLivro(x);l?limpos.push(l):erros++}   /* tudo é conferido antes de gravar qualquer coisa */
 if(!limpos.length)return alert(d.livros.length?'Nenhum livro deste backup é válido. Nada foi alterado.':'Este backup não tem livros. Nada foi alterado.');
 aviso('Restaurando o backup…',60000);let novos=0,atu=0;
 for(const b of limpos){
  try{await migrarUm(b.id);const r=await fundir(b);if(r==='novo')novos++;else if(r==='atualizado')atu++}
  catch{erros++}
 }
 aviso(`${novos} ${novos===1?'livro novo':'livros novos'}, ${atu} ${atu===1?'atualizado':'atualizados'}, ${erros} com erro`,6000);
 await estante();
}
$('arqBkp').onchange=e=>{const a=e.target.files[0];e.target.value='';if(a)importarBackup(a)};
function cartaoMetas(){
 const c=el('div','',0,'metas'),t=el('div','',0,'sec-t');t.append(el('h3','Metas de leitura'),el('span','Em breve',0,'sub'));c.append(t);
 [['book','Livros por período','Defina quantos livros quer ler em um período'],['file','Páginas por dia','Quantas páginas quer ler por dia'],['clock','Minutos por dia','Quanto tempo quer dedicar à leitura todo dia']].forEach(([ic,n,d])=>{const r=el('div','',0,'meta-i'),tt=el('div');tt.append(el('b',n),el('small',d));r.append(ico(ic),tt,el('span','Em breve',0,'uso'));c.append(r)});
 return c}
/* cartão recolhível da tela inicial: em cima o armazenamento, embaixo o backup. Importar fica sempre disponível (inclusive na tela vazia, para quem está restaurando) */
function cartaoArmazenamento(todos){
 const n=todos.length;livrosInfo={n,aprox:todos.reduce((a,l)=>a+(l.chars||(Array.isArray(l.frases)?soma(l.frases):0))+(l.capa?.length||0),0)};
 const det=el('div','',0,'cartaoV'),sm=el('summary'),st=el('div'),sv=ico('chev');
 sv.className='sv';det.open=!!estante.abertoB;det.classList.toggle('aberto',det.open);sm.onclick=()=>{det.open=!det.open;det.classList.toggle('aberto',det.open);estante.abertoB=det.open;if(det.open)atualizarArmazenamento()};
 const rs_=el('div','',0,'rsum'),pm_=el('div','',0,'stack');pm_.id='armStackMin';rs_.append(el('b','Armazenamento e backup'),Object.assign(el('span','',0,'sub'),{id:'armResumo'}));st.append(rs_,pm_);sm.append(ico('disk'),st,sv);
 const corpo=el('div','',0,'corpo'),z=el('div','',0,'armz');z.id='armBox';
 /* 1. espaço usado: número grande, barra por categoria e lista com ícones */
 const uso=el('div'),topo=el('div','',0,'uso-t'),grande=el('b','—'),de=el('span','',0,'sub'),pilha=el('div','',0,'stack'),leg=el('ul','',0,'leg');
 grande.id='armUsado';de.id='armDe';pilha.id='armStack';leg.id='armLeg';topo.append(grande,de);uso.append(topo,pilha,leg);
 /* 2. proteção dos dados */
 const pt=el('div','',0,'tile');pt.id='armProt';pt.hidden=true;pt._ic=el('i');pt._t=el('b');pt._m=el('p','',0,'sub');
 const pedir_=el('button','Proteger meus dados',async()=>{pedir_.disabled=true;let ok=false;try{ok=await navigator.storage.persist()}catch{}pedir_.disabled=false;protRecusada=!ok;await atualizarArmazenamento()},'sec sm');pedir_.id='armPedir';pedir_.hidden=true;
 pt.append(pt._ic,pt._t,pt._m,pedir_);
 z.append(uso,pt);
 if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!matchMedia('(display-mode: standalone)').matches)z.append(el('p','No iPhone, instale o app na Tela de Início. Assim o sistema não apaga seus livros após alguns dias sem uso.',0,'sub'));
 /* 3. backup */
 const bk=el('div','',0,'tile bkp'),ub=el('p',textoUltimo(),0,'sub');ub.id='ubk';
 const ac=el('div','',0,n?'acoes':'acoes um'),ex=el('button','',()=>exportar(ex),'pri'),im=el('button','',()=>$('arqBkp').click(),'sec');
 ex.append(ico('up'),'Exportar');im.append(ico('file'),'Importar');if(n)ac.append(ex);ac.append(im);
 const nota=el('p',n?'O arquivo guarda seus livros, posição, marcações, notas e lixeira. Salve em um lugar seguro: ele é a sua proteção se o navegador limpar os dados. As vozes e os áudios offline não entram: baixe de novo se precisar.':'Já tem um backup? Importe o arquivo para recuperar seus livros.',0,'sub nota');
 bk.append(ico('file'),el('b','Backup'),ub,ac,nota);z.append(bk);
 corpo.append(z);det.append(sm,corpo);setTimeout(atualizarArmazenamento);return det;
}
