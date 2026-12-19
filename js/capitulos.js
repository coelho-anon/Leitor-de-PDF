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
/* janela de capítulos: cada capítulo é um cartão com título, detalhe, uma ação com texto (Baixar / Baixando / Na fila / Baixado) e a barra de progresso */
function renderCap(){
 const l=livro;if(!l)return;const v=vozDoLivro(l),caps=capsDoLivro(l),nova=[],ativas=filaDl.filter(j=>!j.cancel);
 let feitos=0,tn=0,tt=0;
 caps.forEach(c=>{
  const r=capResumo(c,l.id,v),pct=r.t?Math.round(r.n*100/r.t):0,done=r.n>=r.t,ps=capPaginas(c,l.frases);
  if(done)feitos++;tn+=r.n;tt+=r.t;
  const k=ativas.findIndex(j=>j.lid===l.id&&ps.includes(j.p)),atv=k===0,fila=k>0,q=k>=0,atual=i>=c.ini&&i<=c.fim;
  const sz=tamanho(l.frases.slice(c.ini,c.fim+1).reduce((a,f)=>a+f.t.length,0)/CPS*44100);
  const paginas=c.p1===c.p2?`pág. ${c.p1}`:`págs. ${c.p1}–${c.p2}`;
  let rotulo,status;
  if(done){rotulo='Baixado ✓';status='pronto sem internet'}
  else if(atv){rotulo=`Baixando ${pct}%`;status='baixando agora'}
  else if(fila){rotulo=`Na fila (${k+1}º)`;status='aguardando'}
  else{rotulo='Baixar';status=pct>0?`${pct}% baixado`:'não baixado'}
  const row=el('div','',0,'capr'+(done?' ok':'')+(atual?' atual':'')+(q?' baixando':'')),
   nome=el('button',c.t,()=>{fecha($('dCap'));ir(c.ini)},'capn'),
   det=el('small',`${atual?'Lendo agora · ':''}${paginas} · ${sz} · ${status}`,0,'capd'),
   bar=el('div','',0,'cbar'+(atv?' vivo':'')),sp=el('span');
  sp.style.width=pct+'%';bar.append(sp);
  const dl=el('button',rotulo,()=>{
   if(done)return aviso(`Capítulo salvo · ${sz} · pronto sem internet`,2600);
   if(q){ativas.filter(x=>x.lid===l.id&&ps.includes(x.p)).forEach(x=>{x.cancel=true});ui();return}
   baixarPaginas(l,ps)},'cdl');
  dl.setAttribute('aria-label',done?'Capítulo baixado':q?'Cancelar o download de '+c.t:'Baixar '+c.t);
  row.append(nome,det,dl,bar);nova.push(row);
 });
 const pctLivro=tt?Math.round(tn*100/tt):0,filaAtiva=filaDl.some(j=>!j.cancel&&j.lid===l.id);
 $('capInfo').textContent=`${caps.length} ${caps.length===1?'capítulo':'capítulos'} · ${feitos} baixado${feitos===1?'':'s'} · livro ${pctLivro}%`;
 $('capTudoT').textContent=downloadsPausados?'Continuar downloads':filaAtiva?'Pausar downloads':pctLivro>=100?'Livro baixado ✓':'Baixar livro inteiro';
 $('capLista').replaceChildren(...nova);
}
