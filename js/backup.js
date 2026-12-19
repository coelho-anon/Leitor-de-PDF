'use strict';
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
