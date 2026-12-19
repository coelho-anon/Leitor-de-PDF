'use strict';
/* ---------- capas ---------- */
const fontes=l=>(l.capaUsar==='web'&&l.capaWeb?[l.capaWeb,l.capa]:[l.capa,l.capaWeb]).filter(Boolean);
function capaEl(l){
 const d=el('div','',0,'cap');d.style.background=`linear-gradient(145deg,hsl(${l.id%360} 45% 38%),hsl(${(l.id+40)%360} 50% 24%))`;d.append(el('span',l.titulo));
 const fs=fontes(l);if(!fs.length)return d;let k=0;d.classList.add('sk');const im=new Image();im.alt='';im.decoding='async';
 const prox_=()=>{if(k>=fs.length){im.remove();d.classList.remove('sk');return}im.src=fs[k++]};
 im.onload=()=>{im.classList.add('ok');d.classList.add('tem');d.classList.remove('sk')};im.onerror=prox_;prox_();d.append(im);return d}
async function buscarCapa(l){
 const q=l.titulo.replace(/[_.\-]+/g,' ').replace(/\(.*?\)|\[.*?\]/g,' ').replace(/\s+/g,' ').trim();
 try{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);
  const r=await fetch('https://openlibrary.org/search.json?limit=6&fields=title,cover_i&q='+encodeURIComponent(q),{signal:c.signal});clearTimeout(t);
  if(!r.ok)throw Error('sem resposta');
  const j=await r.json();
  l.capaTentou=1;                      /* só marca depois que a consulta respondeu: se a rede falhar, tenta de novo na próxima abertura */
  const pal=s=>(s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[]),A=pal(q);
  const h=(j.docs||[]).find(d=>{if(!d.cover_i||!A.length)return false;const B=pal(d.title);return B.filter(x=>A.includes(x)).length/Math.max(A.length,B.length)>=.6});
  if(h)l.capaWeb=`https://covers.openlibrary.org/b/id/${h.cover_i}-M.jpg`}
 catch{return}                         /* offline ou erro: falha em silêncio, nada é gravado */
 try{await tx('livros','readwrite',s=>{const q=s.get(l.id);q.onsuccess=()=>{const c=q.result;if(!c||Array.isArray(c.frases))return;c.capaTentou=1;if(l.capaWeb)c.capaWeb=l.capaWeb;gravarMeta(s,c)}})}catch{}
 if(livro&&livro.id===l.id){livro.capaTentou=1;if(l.capaWeb)livro.capaWeb=l.capaWeb}
}
