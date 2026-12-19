'use strict';
/* abre espaço no trecho x da página p: marcas só parcialmente cobertas são recortadas, as totalmente cobertas saem */
function recortar(p,x){
 const fora=[],cobertas=[],pedacos=[];
 for(const m of livro.marcas){
  if(m.p!==p||!toca(m,x.a,x.b)){fora.push(m);continue}
  if(m.a>=x.a&&m.b<=x.b){cobertas.push(m);continue}
  pedacos.push({p,a:Math.max(m.a,x.a),b:Math.min(m.b,x.b),c:m.c,nota:''});
  if(m.a<x.a){fora.push({...m,b:x.a});if(m.b>x.b)fora.push({...m,a:x.b,nota:''})}else fora.push({...m,a:x.b});
 }
 livro.marcas=fora;return{cobertas,pedacos}}
const textoDe=p=>livro.frases.filter(f=>f.p===p).map(f=>f.t).join(' ');
const lixo=m=>({p:m.p,a:m.a,b:m.b,c:m.c,nota:m.nota||'',q:textoDe(m.p).slice(m.a,m.b),t:Date.now()});
/* pinta a seleção com a cor c (e a nota, se informada; sem nota, mantém as que já existiam) */
function aplicar(c,nota){
 [...pend].sort((x,y)=>x.a-y.a).forEach((x,k)=>{
  const{cobertas}=recortar(pg,x);let a=x.a,b=x.b,n=nota===undefined?cobertas.map(m=>m.nota).filter(Boolean).join('<br>'):(k?'':nota);
  for(const m of livro.marcas.filter(m=>m.p===pg&&m.c===c&&(m.b===a||m.a===b))){a=Math.min(a,m.a);b=Math.max(b,m.b);n=[m.a<x.a?m.nota:'',n,m.a>=x.b?m.nota:''].filter(Boolean).join('<br>');livro.marcas=livro.marcas.filter(y=>y!==m)}
  livro.marcas.push({p:pg,a,b,c,nota:n})});
 try{localStorage.cor=c}catch{}salvar();
}
/* exclui a seleção: o que sai vai para a lixeira */
function excluirSel(){
 for(const x of pend){const{cobertas,pedacos}=recortar(pg,x);livro.lixeira.push(...[...cobertas,...pedacos].map(lixo).filter(m=>m.q.trim()))}
 salvar();
}
const fim_=()=>{limpar();$('player').hidden=false;mostrar()};
const trechos=()=>[...pend].sort((a,b)=>a.a-b.a).map(x=>textoPagina().slice(x.a,x.b)).join(' ');
function naLeitura(){return !!livro&&$('texto').className==='lendo'}
function ir(n,auto){const tinhaSel=pend.length>0;limpar();i=Math.max(0,Math.min(n,livro.frases.length-1));livro.pos=i;pg=livro.frases[i].p;livro.charsAntes=ac[i];livro.pagAtual=pg;progressoLeitura();salvar();if(naLeitura()){if(tinhaSel||pagMostrada!==pg)mostrar();else destacarFrase()}atualizaMini();if(tocando)falar()}
async function falar(){
 const v=++vez;audio.pause();speechSynthesis.cancel();gerando=false;
 const fim=()=>{if(v!==vez)return;i<livro.frases.length-1?ir(i+1,true):parar()},id=voz;
 if(id in VOZES){
  carregaPlay(true);let t;
  try{
   if(!baixadas.includes(id)){await obter(id);if(v!==vez)return}
   t=setTimeout(()=>{gerando=true;agora();carregaPlay(true)},250);
   const blob=await gerar(i);clearTimeout(t);gerando=false;agora();carregaPlay(false);if(v!==vez)return;
   URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(blob);audio.playbackRate=vel;audio.onended=fim;await audio.play();
   if(i+1<livro.frases.length)gerar(i+1);for(const k of prox.keys())if(k<i)prox.delete(k);
  }catch(e){clearTimeout(t);gerando=false;agora();carregaPlay(false);if(v===vez){parar();if(!e.cancelado)alert('Erro na voz natural: '+e.message)}}
  finally{if(v===vez)carregaPlay(false)}
  return;
 }
 const u=new SpeechSynthesisUtterance(livro.frases[i].t);u.rate=vel;
 u.voice=speechSynthesis.getVoices().find(x=>x.voiceURI===id)||null;u.lang=u.voice?.lang||{pt:'pt-BR',en:'en-US',es:'es-ES'}[livro.lang]||'pt-BR';u.rate=vel;
 u.onend=fim;u.onerror=()=>{if(v===vez)parar()};speechSynthesis.speak(u);
}
function tocar(){tocando=true;atualizaMini();iconePlay('pause');falar()}
function parar(){tocando=false;atualizaMini();vez++;gerando=false;audio.pause();speechSynthesis.cancel();iconePlay('play');carregaPlay(false);if(livro)agora()}
document.querySelectorAll('.playB').forEach(b=>b.onclick=()=>tocando?parar():tocar());
$('ant').onclick=()=>irCap(-1);$('prox').onclick=()=>irCap(1);
const pagina=d=>{let n=d>0?livro.frases.findIndex(f=>f.p>pg):livro.frases.findLastIndex(f=>f.p<pg);if(n<0)return;const p=livro.frases[n].p;ir(livro.frases.findIndex(f=>f.p===p))};
document.querySelectorAll('.pgA').forEach(b=>b.onclick=()=>pagina(-1));document.querySelectorAll('.pgP').forEach(b=>b.onclick=()=>pagina(1));
/* capítulos (páginas), download da página atual, livro inteiro em fila e faixa de progresso */
$('capBtn').onclick=()=>{renderCap();$('dCap').showModal()};
$('dlBtn').onclick=()=>{renderCap();$('dCap').showModal()};
$('pagBtn').onclick=()=>{renderCap();$('dCap').showModal()};
$('capDl').onclick=()=>{if(livro)pagClick(livro,pg)};
/* o botão do topo agora só abre a lista de capítulos: é lá que ficam os downloads do livro, do capítulo e da página */
$('baixarTudo').onclick=()=>{renderCap();$('dCap').showModal()};
/* botão do livro inteiro dentro da lista: inicia, pausa ou retoma a fila */
$('capTudo').onclick=()=>{if(downloadsPausados){retomarDownloads();aviso('Downloads retomados');return}if(filaDl.some(j=>!j.cancel)){pausarDownloads();aviso('Downloads pausados');return}if(livro)baixarLivro(livro)};
$('capRetorno').onclick=()=>{if(!livro)return;fecha($('dCap'));setCompacto(false);$('player').hidden=false;$('player').classList.remove('off');$('pmin').classList.remove('off');mostrar()};
$('faixaX').onclick=e=>{e.stopPropagation();const na=filaDl.filter(j=>!j.cancel).length;if(!na&&!vozDl)return;$('pausaP').textContent=na?`${na} ${na>1?'páginas na fila':'página na fila'}. Você pode cancelar o restante, pausar agora ou continuar normalmente.`:'Uma voz está sendo baixada. Você pode fechar esta janela ou acompanhar o progresso.';$('pausaOk').disabled=!na||downloadsPausados;$('pausaContinuar').disabled=!downloadsPausados;$('pausaCancelar').disabled=!na;$('dPausa').showModal()};
$('pausaOk').onclick=()=>{fecha($('dPausa'));pausarDownloads();aviso('Downloads pausados')};
$('pausaCancelar').onclick=()=>{fecha($('dPausa'));filaDl.forEach(j=>{j.cancel=true});retomarDownloads();ui();aviso('Downloads cancelados')};
$('pausaContinuar').onclick=()=>{fecha($('dPausa'));retomarDownloads()};
$('faixaPause').onclick=e=>{e.stopPropagation();if(downloadsPausados){retomarDownloads();aviso('Downloads retomados')}else{pausarDownloads();aviso('Downloads pausados')}};
$('faixaMin').onclick=e=>{e.stopPropagation();$('faixa').style.setProperty('--min-x','0px');$('faixa').style.setProperty('--min-y','0px');$('faixa').classList.add('minimizada')};
$('faixa').addEventListener('click',e=>{if($('faixa').dataset.swiped){delete $('faixa').dataset.swiped;e.preventDefault();e.stopImmediatePropagation();return}if($('faixa').classList.contains('minimizada')){$('faixa').classList.remove('minimizada');$('faixa').style.removeProperty('--arrasto-x');$('faixa').style.removeProperty('--min-x');$('faixa').style.removeProperty('--min-y');e.preventDefault();e.stopImmediatePropagation()}});
(()=>{const f=$('faixa');let x=0,y=0,dx=0,dy=0,ativo=false,mini=false,mx=0,my=0;f.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;mini=f.classList.contains('minimizada');ativo=true;x=e.clientX;y=e.clientY;dx=0;dy=0;mx=parseFloat(getComputedStyle(f).getPropertyValue('--min-x'))||0;my=parseFloat(getComputedStyle(f).getPropertyValue('--min-y'))||0;f.classList.add('arrastando');f.setPointerCapture(e.pointerId)});f.addEventListener('pointermove',e=>{if(!ativo)return;dx=e.clientX-x;dy=e.clientY-y;if(mini){const r=f.getBoundingClientRect(),nx=Math.max(-innerWidth/2+28,Math.min(innerWidth/2-28,mx+dx)),ny=Math.max(-r.top,Math.min(innerHeight-r.bottom,my+dy));if(Math.abs(dx)+Math.abs(dy)>5){f.style.setProperty('--min-x',nx+'px');f.style.setProperty('--min-y',ny+'px')}}else if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))f.style.setProperty('--arrasto-x',dx+'px')});const fim=()=>{if(!ativo)return;ativo=false;f.classList.remove('arrastando');f.style.removeProperty('--arrasto-x');if(mini&&(Math.abs(dx)>7||Math.abs(dy)>7))f.dataset.swiped='1';else if(!mini&&Math.abs(dx)>55)f.classList.add('minimizada')};f.addEventListener('pointerup',fim);f.addEventListener('pointercancel',fim)})();
