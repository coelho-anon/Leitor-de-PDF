'use strict';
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
