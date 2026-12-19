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
