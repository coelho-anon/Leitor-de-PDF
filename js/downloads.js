'use strict';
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
/* atualiza a faixa a cada meio segundo enquanto uma frase é gerada (mostra o tempo que já passou e a estimativa) */
async function executar(j){const tk=setInterval(()=>{if(!j.cancel)atualizarFaixa()},500);try{return await executarPagina(j)}finally{clearInterval(tk);j.ini=0}}
const tempoCurto=s=>s<60?s+' s':Math.round(s/60)+' min';
async function executarPagina(j){
 j.dts=[];j.ini=0;
 const fr=await frasesDe({id:j.lid});if(!Array.isArray(fr)){j.cancel=true;return false}
 const ks=await garantirSet(j.lid,j.v),idx=[];
 fr.forEach((f,k)=>{if(f.p===j.p)idx.push(k)});
 const pend=idx.filter(k=>!ks.has(k));
 j.t=idx.length;j.n=idx.length-pend.length;ui();
 /* até 2 frases ao mesmo tempo, só se o aparelho for forte (ver PARALELO em vozes.js); no celular comum, 1 */
 const conc=PARALELO?2:1;let pos=0,erro=null;
 const trabalhar=async()=>{
  while(pos<pend.length&&!j.cancel&&!erro){
   await aguardarDownload();if(j.cancel||erro)return;
   const k=pend[pos++];
   try{
    const t0=Date.now();j.ini=t0;
    const b=await pedir({texto:fr[k].t,voz:j.v},undefined,'dl');
    j.dts.push(Date.now()-t0);if(j.dts.length>10)j.dts.shift();
    if(j.cancel)return;
    await audioGravar(chaveAudio(j.lid,j.v,k),b);ks.add(k);
    j.ini=0;j.n++;ui();
   }catch(e){erro=e;return}
  }
 };
 await Promise.all(Array.from({length:conc},trabalhar));
 if(j.cancel)return false;
 if(erro){aviso('Download parou: '+(erro.message||'erro'),3000);filaDl.forEach(x=>{if(x.lid===j.lid)x.cancel=true});return false}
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
 const gastoAgora=j.ini?Math.round((Date.now()-j.ini)/1000):0,media=j.dts?.length?j.dts.reduce((a,b)=>a+b,0)/j.dts.length:0,falta=media&&j.t>j.n?Math.round(media*(j.t-j.n)/1000):0;
 let d=j.t?`Frase ${Math.min(j.n+1,j.t)} de ${j.t}${j.ini?` · gerando há ${gastoAgora} s`:''}${falta?` · faltam ~${tempoCurto(falta)}`:''} · ${pct}% do livro`:'Preparando a página…';
 if(a.length>1)d+=` · ${a.length-1} ${a.length-1>1?'páginas':'página'} na fila`;
 $('faixaD').textContent=downloadsPausados?'Pausado · '+d:d;
 $('faixaB').style.width=pct+'%';atualizaBotaoDownload(pct,true);
 $('faixaPause').replaceChildren(ico(downloadsPausados?'play':'pause'));$('faixaPause').setAttribute('aria-label',downloadsPausados?'Retomar downloads':'Pausar downloads');$('faixaPause').title=downloadsPausados?'Retomar':'Pausar';
}
