'use strict';
/* frases muito longas são divididas nas vírgulas/ponto e vírgula, em pedaços de até ~160 caracteres:
   o primeiro trecho fica pronto (e começa a tocar) bem mais cedo. Só vale para livros importados daqui em diante. */
const LIMITE_CARACTERES_FRASE=160;
function partirFrase(s){
  if(s.length<=LIMITE_CARACTERES_FRASE)return[s];
  const out=[];let cur='';
  for(const p of s.split(/(?<=[,;:])\s+/)){
    if(cur&&(cur+' '+p).length>LIMITE_CARACTERES_FRASE){out.push(cur);cur=p}else cur=cur?cur+' '+p:p;
  }
  if(cur)out.push(cur);
  return out;
}
/* ---------- importar ---------- */
async function importar(a){
 const carga=el('div','',0,'ldn'),tt=el('b','Preparando…'),pc=el('div','0%',0,'pc'),bar=el('div','',0,'bar'),sp=el('span'),g=el('div','',0,'grade');bar.append(sp);carga.append(tt,pc,bar);g.append(capaSk(),capaSk());
 const set=(p,t)=>{pc.textContent=Math.round(p)+'%';sp.style.width=p+'%';if(t)tt.textContent=t};
 $('texto').className='home';$('titulo').textContent='Importando…';$('texto').replaceChildren(carga,g);
 try{
  const doc=await pdfjs.getDocument({data:await a.arrayBuffer(),isEvalSupported:false}).promise,pags=[];
  for(let p=1;p<=doc.numPages;p++){set(p*85/doc.numPages,`Lendo página ${p} de ${doc.numPages}`);
   const c=await(await doc.getPage(p)).getTextContent();
   pags.push(c.items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('').replace(/(\p{L})-\n(\p{Ll})/gu,'$1$2').replace(/\s+/g,' '))}
  set(88,'Criando a capa');let capa;
  try{const p1=await doc.getPage(1),v0=p1.getViewport({scale:1}),vp=p1.getViewport({scale:300/v0.width}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await p1.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;capa=cv.toDataURL('image/jpeg',.7)}catch{}
  set(94,'Organizando as frases');
  const lang=detectar(pags.slice(0,8).join(' ')),seg=new Intl.Segmenter({pt:'pt-BR',en:'en',es:'es'}[lang],{granularity:'sentence'}),frases=[];
  pags.forEach((t,k)=>{for(const s of seg.segment(t)){const txt=s.segment.trim();if(txt)for(const q of partirFrase(txt))frases.push({p:k+1,t:q})}});
  if(!frases.length){alert('Este PDF não tem texto (parece escaneado).');return estante()}
  livro={id:Date.now(),titulo:a.name.replace(/\.pdf$/i,''),frases,...calc(frases,0),paginas:doc.numPages,pos:0,marcas:[],lang,capa,capaUsar:(pags[0]||'').length<600&&capa?'pdf':'web'};
  set(100,'Pronto');await gravarNovo(livro);navigator.storage?.persist?.();const l=livro;abrir(l);
  if(l.capaUsar==='web'||!l.capa)buscarCapa(l);
 }catch(err){alert('Não consegui importar: '+err.message);estante()}
}
$('arq').onchange=e=>{const a=e.target.files[0];e.target.value='';if(a)importar(a)};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();const a=[...(e.dataTransfer?.files||[])].find(f=>/pdf$/i.test(f.type||f.name));if(a&&!livro)importar(a)});
