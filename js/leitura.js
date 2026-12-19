'use strict';
/* ---------- leitura ---------- */
const gerar=k=>{if(!prox.has(k)){const lv=livro,v=voz,key=chaveAudio(lv.id,v,k),p=audioLer(key).then(b=>b||pedir({texto:lv.frases[k].t,voz:v}).then(n=>{audioGravar(key,n).then(()=>audioSet[lv.id+'|'+v]?.add(k)).catch(()=>{});return n}));p.catch(()=>prox.delete(k));prox.set(k,p)}return prox.get(k)};
/* pré-carga em segundo plano: com voz natural, gera o áudio do restante da página e das próximas (até 7 páginas), uma frase por vez.
   Só há um pedido no motor de voz por vez, então tocar ou pular de página nunca espera mais que uma frase. */
const PAGS_A_FRENTE=7,MAX_FRASES=400;let preTk=0,preChave='',preT;
function agendarPre(){clearTimeout(preT);preT=setTimeout(precarregar,500)}
async function precarregar(){
 const lv=livro,id=voz;
 if(!lv||!(id in VOZES)||!baixadas.includes(id)){preTk++;preChave='';return}
 const chave=lv.id+'|'+pg+'|'+id;if(chave===preChave)return;        /* mesma página e voz: a pré-carga já está em andamento ou concluída */
 preChave=chave;const tk=++preTk;
 let fim=i;while(fim+1<lv.frases.length&&lv.frases[fim+1].p<=pg+PAGS_A_FRENTE&&fim-i<MAX_FRASES)fim++;
 for(const k of prox.keys())if(k<i||k>fim)prox.delete(k);          /* solta da memória o que ficou para trás ou longe demais */
 for(let k=i;k<=fim;k++){
  if(tk!==preTk||livro!==lv||voz!==id)return;                         /* mudou de página, de voz ou saiu do livro: recomeça por outro caminho */
  try{await gerar(k)}catch{return}                                    /* falhou: para em silêncio (a leitura normal mostra o erro, se for o caso) */
  await new Promise(r=>setTimeout(r,30));
 }
}
/* marcações no formato antigo (objeto por índice de frase) viram a lista {p,a,b,c,nota} */
const normMarcas=l=>Array.isArray(l.marcas)?l.marcas:Object.entries(l.marcas&&typeof l.marcas==='object'?l.marcas:{}).map(([k,m])=>{const f=l.frases[k];if(!f)return null;let a=0;for(let j=0;j<+k;j++)if(l.frases[j].p===f.p)a+=l.frases[j].t.length+1;return{p:f.p,a,b:a+f.t.length,c:m?.c||'amarelo',nota:m?.nota}}).filter(Boolean);
let abrirTk=0;
async function abrir(l0){
 const tk=++abrirTk;limpar();parar();
 $('texto').className='home';$('titulo').textContent=l0.titulo;$('logo').hidden=true;$('voltar').hidden=false;$('verMarcas').hidden=$('player').hidden=$('baixarTudo').hidden=true;
 const car=el('div','',0,'ldn');car.append(el('b','Abrindo o livro…'),sk('60%','10px'));$('texto').replaceChildren(car);
 let l;
 try{
  let m;try{m=await migrarUm(l0.id)}catch{m=null}        /* garante que o texto já está em textos */
  const t=await tx('textos','readonly',s=>s.get(l0.id));
  if(m&&Array.isArray(t?.frases)&&t.frases.length)l={...m,frases:t.frases};
  else{const r=await op('readonly',s=>s.get(l0.id));if(r&&Array.isArray(r.frases)&&r.frases.length)l={...r,legado:true};else throw Error('texto ausente')}
 }catch{if(tk===abrirTk){aviso('Não consegui abrir este livro');estante()}return}
 if(tk!==abrirTk)return;
 limpar();livro=l;prox=new Map();ac=somas(l.frases);i=Math.max(0,Math.min(l.pos||0,l.frases.length-1));pg=l.frases[i].p;l.aberto=Date.now();l.lixeira??=[];l.lang??=detectar(l.frases.slice(0,200).map(f=>f.t).join(' '));
 l.nFrases=l.frases.length;l.chars=ac[l.nFrases];l.charsAntes=ac[i];l.pagAtual=pg;
 l.marcas=normMarcas(l);
 salvar();$('titulo').textContent=l.titulo;$('logo').hidden=true;$('voltar').hidden=$('verMarcas').hidden=$('player').hidden=$('baixarTudo').hidden=false;setCompacto(false);escolherVoz(true);mostrar();
}
/* os dois players se alternam: o completo (#player) e o compacto (#pmin). O que está fora da tela fica inerte e sem atualizações */
let compacto=false;
function setCompacto(c){if(c===compacto)return;compacto=c;const F=$('player'),M=$('pmin');F.classList.toggle('sai',c);M.classList.toggle('sai',!c);F.inert=c;M.inert=!c;if(!c)tempos()}
new MutationObserver(()=>{$('pmin').hidden=$('player').hidden}).observe($('player'),{attributes:true,attributeFilter:['hidden']});
$('pmin').addEventListener('click',e=>{if(!e.target.closest('button,input'))setCompacto(false)});
const toca=(m,a,b)=>m.a<b&&m.b>a;
let ignorar=0;
function mostrar(){
 $('texto').className='lendo';
 const nos=[];let pos=0;
 livro.frases.forEach((f,k)=>{if(f.p!==pg)return;const ini=pos,fim=pos+f.t.length,marcas=livro.marcas.filter(m=>m.p===pg);
  const cortes=[...new Set([ini,fim,...[...marcas,...pend].flatMap(m=>[m.a,m.b]).filter(x=>x>ini&&x<fim)])].sort((x,y)=>x-y);
  cortes.slice(1).forEach((b,j)=>{const a=cortes[j],s=el('span',f.t.slice(a-ini,b-ini),()=>tocarFrase(ini,fim,a,b));
   const m=marcas.find(m=>toca(m,a,b));s.className=[m?.c,m?.nota&&'n',k===i&&'f',pend.some(x=>toca(x,a,b))&&'sel'].filter(Boolean).join(' ');if(m)s.classList.add('mk');nos.push(s)});
  nos.push(' ');pos=fim+1});
 ignorar=Date.now()+450;$('texto').replaceChildren(...nos);
 $('pag').textContent=`${capAtual()+1} de ${capsDoLivro(livro).length}`;
 const idx=livro.frases.map((f,k)=>f.p===pg?k:-1).filter(k=>k>=0),a0=idx[0],a1=Math.max(idx.at(-1),a0+1);
 document.querySelectorAll('.prog').forEach(p=>{p.min=a0;p.max=a1;p.value=i;p.style.setProperty('--p',(i-a0)*100/(a1-a0)+'%')});
 agora();tempos();agendarPre();atualizaCap();atualizaMini();
 if(tocando){const f=$('texto').querySelector('.f');if(f){ignorar=Date.now()+1500;f.scrollIntoView({block:'center',behavior:'smooth'})}}
}
function tempos(){
 if(!livro||compacto)return;let pre=0,pos=0;livro.frases.forEach((f,k)=>{if(f.p!==pg)return;k<i?pre+=f.t.length:pos+=f.t.length});
 let dentro=0;if(tocando&&voz in VOZES&&audio.duration>0)dentro=livro.frases[i].t.length*audio.currentTime/audio.duration;
 $('tEl').textContent=mmss((pre+dentro)/CPS/vel);$('tRest').textContent='-'+mmss((pos-dentro)/CPS/vel);
}
audio.ontimeupdate=tempos;
audio.onloadedmetadata=()=>{if(livro&&audio.duration>0){const c=livro.frases[i].t.length/audio.duration;if(c>5&&c<45)CPS=CPS*.7+c*.3}};
/* o player recolhe ao rolar para baixo e volta ao rolar para cima */
let ult=0;
$('main').addEventListener('scroll',()=>{const m=$('main'),max=Math.max(0,m.scrollHeight-m.clientHeight),t=Math.min(Math.max(0,m.scrollTop),max);if(!livro||$('player').hidden||Date.now()<ignorar){ult=t;return}const d=t-ult;
 if(t<24)setCompacto(false);else if(d>12)setCompacto(true);else if(d<-12&&t<max-4)setCompacto(false);
 if(Math.abs(d)>12)ult=t},{passive:true});
$('min').onclick=()=>{ignorar=Date.now()+700;setCompacto(!compacto)};
/* Gesto direcional nos dois players:
   - horizontal na barra de progresso = busca normal;
   - vertical claro em qualquer área = minimizar/maximizar;
   - diagonal/curto = não executa ação.
   Não captura o ponteiro no contêiner, para não sequestrar o slider. */
let arrastouAte=0;
document.addEventListener('click',e=>{if(Date.now()<arrastouAte){e.preventDefault();e.stopImmediatePropagation();arrastouAte=0}},true);
[$('player'),$('pmin')].forEach(p=>{
 let x0=0,y0=0,t0=0,ativo=false,pid=null,rec0=false,rangeEl=null,rangeValor=null;
 const limparGesto=()=>{ativo=false;pid=null;rangeEl=null;rangeValor=null;p.classList.remove('arrastando')};
 p.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  ativo=true;pid=e.pointerId;x0=e.clientX;y0=e.clientY;t0=performance.now();rec0=compacto;
  rangeEl=e.target.closest('.prog');rangeValor=rangeEl?rangeEl.value:null;
 });
 p.addEventListener('pointermove',e=>{
  if(!ativo||e.pointerId!==pid)return;
  const dx=e.clientX-x0,dy=e.clientY-y0,ax=Math.abs(dx),ay=Math.abs(dy);
  if(ay>=12&&ay>ax*1.3)p.classList.add('arrastando');
  else p.classList.remove('arrastando');
 });
 const soltar=e=>{
  if(!ativo||e.pointerId!==pid)return;
  const dx=e.clientX-x0,dy=e.clientY-y0,ax=Math.abs(dx),ay=Math.abs(dy);
  const vertical=ay>=32&&ay>ax*1.3;
  if(vertical){
   if(rangeEl){rangeEl.value=rangeValor;rangeEl.style.setProperty('--p',(rangeEl.value-rangeEl.min)*100/(rangeEl.max-rangeEl.min)+'%')}
   if((rec0&&dy<0)||(!rec0&&dy>0)){
    arrastouAte=Date.now()+450;
    setCompacto(!rec0);
    ignorar=Date.now()+650;
   }
  }
  limparGesto();
 };
 p.addEventListener('pointerup',soltar);
 p.addEventListener('pointercancel',limparGesto);
});
const textoPagina=()=>livro.frases.filter(f=>f.p===pg).map(f=>f.t).join(' ');
function limpar(){pend=[];$('barra').classList.remove('on');$('player').classList.remove('off');$('pmin').classList.remove('off');getSelection().removeAllRanges()}
const marcasSel=()=>livro.marcas.filter(m=>m.p===pg&&pend.some(x=>toca(m,x.a,x.b)));
function barra(){const on=pend.length>0;if(on&&tocando)parar();$('barra').classList.toggle('on',on);$('player').classList.toggle('off',on);$('pmin').classList.toggle('off',on);
 const ms=marcasSel(),cs=new Set(ms.map(m=>m.c));$('tirar').hidden=!ms.length;marcarCor($('cores'),cs.size===1?[...cs][0]:'')}
function tocarFrase(ini,fim,a,b){
 if(!getSelection().isCollapsed)return;
 const tem=pend.findIndex(x=>x.a<b&&x.b>a),m=livro.marcas.find(m=>m.p===pg&&toca(m,a,b));
 if(tem>=0)pend.splice(tem,1);else pend.push(m?{a:m.a,b:m.b}:{a:ini,b:fim});
 mostrar();barra();
}
let espera;
document.addEventListener('selectionchange',()=>{clearTimeout(espera);espera=setTimeout(()=>{
 const s=getSelection();if(!livro||s.isCollapsed||!s.rangeCount)return;
 const r=s.getRangeAt(0),t=$('texto');if(!t.contains(r.startContainer)||!t.contains(r.endContainer))return;
 const x=document.createRange();x.selectNodeContents(t);x.setEnd(r.startContainer,r.startOffset);const a=x.toString().length;
 pend=[{a,b:a+r.toString().length}];barra();},250)});
$('barra').onpointerdown=e=>e.preventDefault();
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
function ir(n,auto){limpar();i=Math.max(0,Math.min(n,livro.frases.length-1));livro.pos=i;pg=livro.frases[i].p;livro.charsAntes=ac[i];livro.pagAtual=pg;progressoLeitura();salvar();if(naLeitura())mostrar();atualizaMini();if(tocando)falar()}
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
$('baixarTudo').onclick=()=>{if(downloadsPausados){retomarDownloads();aviso('Downloads retomados');return}if(filaDl.some(j=>!j.cancel)){pausarDownloads();aviso('Downloads pausados');return}if(livro)baixarLivro(livro)};
$('capTudo').onclick=()=>{if(livro)baixarLivro(livro)};
$('capRetorno').onclick=()=>{if(!livro)return;fecha($('dCap'));setCompacto(false);$('player').hidden=false;$('player').classList.remove('off');$('pmin').classList.remove('off');mostrar()};
$('faixaX').onclick=e=>{e.stopPropagation();const na=filaDl.filter(j=>!j.cancel).length;if(!na&&!vozDl)return;$('pausaP').textContent=na?`${na} ${na>1?'páginas na fila':'página na fila'}. Você pode cancelar o restante, pausar agora ou continuar normalmente.`:'Uma voz está sendo baixada. Você pode fechar esta janela ou acompanhar o progresso.';$('pausaOk').disabled=!na||downloadsPausados;$('pausaContinuar').disabled=!downloadsPausados;$('pausaCancelar').disabled=!na;$('dPausa').showModal()};
$('pausaOk').onclick=()=>{fecha($('dPausa'));pausarDownloads();aviso('Downloads pausados')};
$('pausaCancelar').onclick=()=>{fecha($('dPausa'));filaDl.forEach(j=>{j.cancel=true});retomarDownloads();ui();aviso('Downloads cancelados')};
$('pausaContinuar').onclick=()=>{fecha($('dPausa'));retomarDownloads()};
$('faixaPause').onclick=e=>{e.stopPropagation();if(downloadsPausados){retomarDownloads();aviso('Downloads retomados')}else{pausarDownloads();aviso('Downloads pausados')}};
$('faixaMin').onclick=e=>{e.stopPropagation();$('faixa').style.setProperty('--min-x','0px');$('faixa').style.setProperty('--min-y','0px');$('faixa').classList.add('minimizada')};
$('faixa').addEventListener('click',e=>{if($('faixa').dataset.swiped){delete $('faixa').dataset.swiped;e.preventDefault();e.stopImmediatePropagation();return}if($('faixa').classList.contains('minimizada')){$('faixa').classList.remove('minimizada');$('faixa').style.removeProperty('--arrasto-x');$('faixa').style.removeProperty('--min-x');$('faixa').style.removeProperty('--min-y');e.preventDefault();e.stopImmediatePropagation()}});
(()=>{const f=$('faixa');let x=0,y=0,dx=0,dy=0,ativo=false,mini=false,mx=0,my=0;f.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;mini=f.classList.contains('minimizada');ativo=true;x=e.clientX;y=e.clientY;dx=0;dy=0;mx=parseFloat(getComputedStyle(f).getPropertyValue('--min-x'))||0;my=parseFloat(getComputedStyle(f).getPropertyValue('--min-y'))||0;f.classList.add('arrastando');f.setPointerCapture(e.pointerId)});f.addEventListener('pointermove',e=>{if(!ativo)return;dx=e.clientX-x;dy=e.clientY-y;if(mini){const r=f.getBoundingClientRect(),nx=Math.max(-innerWidth/2+28,Math.min(innerWidth/2-28,mx+dx)),ny=Math.max(-r.top,Math.min(innerHeight-r.bottom,my+dy));if(Math.abs(dx)+Math.abs(dy)>5){f.style.setProperty('--min-x',nx+'px');f.style.setProperty('--min-y',ny+'px')}}else if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))f.style.setProperty('--arrasto-x',dx+'px')});const fim=()=>{if(!ativo)return;ativo=false;f.classList.remove('arrastando');f.style.removeProperty('--arrasto-x');if(mini&&(Math.abs(dx)>7||Math.abs(dy)>7))f.dataset.swiped='1';else if(!mini&&Math.abs(dx)>55)f.classList.add('minimizada')};f.addEventListener('pointerup',fim);f.addEventListener('pointercancel',fim)})();
/* mini player: visível quando está tocando e o player não está na tela */
function atualAba(){const k=$('texto').className,n=k==='metas'?'metas':k==='marcas'?'marcas':!livro?'lib':naLeitura()?'leitor':'';document.querySelectorAll('#tabs button').forEach(b=>b.dataset.aba===n?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
/* ícone flutuante do player (fora da página de leitura): arrastar e maximizar */
const MINI={x:0,y:0,drag:null,moved:false},MINI_TAM=56;
const miniLimites=()=>{const t=$('tabs').getBoundingClientRect().top;return{minX:10,maxX:innerWidth-MINI_TAM-10,minY:12,maxY:t-MINI_TAM-12}};
function miniPos(x,y,salvar){const L=miniLimites(),m=$('mini');MINI.x=Math.min(L.maxX,Math.max(L.minX,x));MINI.y=Math.min(L.maxY,Math.max(L.minY,y));m.style.setProperty('--x',MINI.x+'px');m.style.setProperty('--y',MINI.y+'px');if(salvar)try{localStorage.miniPos=JSON.stringify({x:MINI.x,y:MINI.y})}catch{}}
function miniInicio(){let p=null;try{p=JSON.parse(localStorage.miniPos)}catch{}const L=miniLimites();miniPos(p?p.x:L.maxX,p?p.y:L.maxY,false)}
function maximizar(){
 if(!livro)return;
 voltarLeitura();setCompacto(false);atualizaMini();
 $('player').animate([{transform:'translateY(10px)',opacity:.6},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.22,.61,.36,1)'});
}
function atualizaMini(){
 atualAba();const m=$('mini');if(!m)return;
 const fora=!!livro&&!naLeitura();
 m.classList.toggle('on',fora);m.classList.toggle('pausado',!tocando);
 m.setAttribute('aria-label',tocando?'Player tocando. Toque para maximizar':'Player pausado. Toque para maximizar');
 $('retorno').hidden=!fora;
 if(!m.style.getPropertyValue('--x'))miniInicio();
}
(()=>{const m=$('mini');
 m.addEventListener('pointerdown',e=>{MINI.drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:MINI.x,oy:MINI.y};MINI.moved=false;m.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{const d=MINI.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!MINI.moved){if(Math.hypot(dx,dy)<6)return;MINI.moved=true;m.classList.add('arrastando')}miniPos(d.ox+dx,d.oy+dy,false)});
 const fimArraste=e=>{const d=MINI.drag;if(!d||d.id!==e.pointerId)return;MINI.drag=null;m.classList.remove('arrastando');if(MINI.moved)miniPos(MINI.x,MINI.y,true)};
 m.addEventListener('pointerup',fimArraste);m.addEventListener('pointercancel',fimArraste);
 m.onclick=()=>{if(MINI.moved)return;maximizar()};
 addEventListener('resize',()=>{if(m.style.getPropertyValue('--x'))miniPos(MINI.x,MINI.y,false)});
 $('retorno').onclick=()=>{if(livro)voltarLeitura()};
})();
$('faixa').onclick=()=>{if($('faixa').classList.contains('minimizada'))return;renderCap();if(!$('dCap').open)$('dCap').showModal();const r=$('capLista').querySelector('.ativo,.fila');if(r)$('capLista').scrollTo({top:Math.max(0,r.offsetTop-8),behavior:'smooth'})};
/* botão voltar do aparelho: dentro de um livro ou tela interna volta para a estante; na estante pergunta antes de sair */
let sairOk=false;history.pushState({app:1},'');
let ultVolta=0,saidaAte=0,saidaTm=0;
const msgSair=()=>(filaDl.some(j=>!j.cancel)?'Há downloads em andamento e eles vão parar. ':'')+'Você pode voltar a ler quando quiser.';
function pedeSaida(){
 const d=$('dSair'),p=d.querySelector('p'),t=Date.now();
 if(t-ultVolta<400)return;ultVolta=t;            /* o mesmo toque pode chegar por popstate e cancel */
 if(!d.open){p.textContent=msgSair();d.showModal();return}
 if(t<saidaAte){sairOk=true;fecha(d);history.back();return}
 p.textContent='Aperte novamente para sair';saidaAte=t+2500;
 clearTimeout(saidaTm);saidaTm=setTimeout(()=>{if(d.open&&Date.now()>=saidaAte)p.textContent=msgSair()},2600);
}
addEventListener('popstate',()=>{
 if(sairOk){history.back();return}
 if(!$('voltar').hidden){$('voltar').click();history.pushState({app:1},'');return}
 history.pushState({app:1},'');
 pedeSaida();
});
$('dSair').addEventListener('cancel',e=>{e.preventDefault();pedeSaida()});
$('sairOk').onclick=()=>{sairOk=true;fecha($('dSair'));history.back()};
const setVel=v=>{vel=v;try{localStorage.vel=v}catch{}document.querySelectorAll('.vel').forEach(b=>{b.textContent=vel+'x';b.animate([{opacity:.2},{opacity:1}],{duration:200})});tempos();if(tocando){audio.playbackRate=vel;if(!(voz in VOZES))falar()}document.querySelectorAll('#cfgVels button').forEach(b=>{const on=parseFloat(b.dataset.v)===vel;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})};
const velClk=()=>{const l=[1,1.25,1.5,2,.75];setVel(l[(l.indexOf(vel)+1)%l.length])};
document.querySelectorAll('.vel').forEach(b=>b.onclick=velClk);
document.querySelectorAll('.prog').forEach(p=>{p.oninput=()=>p.style.setProperty('--p',(p.value-p.min)*100/(p.max-p.min)+'%');p.onchange=()=>ir(+p.value)});
/* janela flutuante: ir para a página */
const passo=d=>{const v=Math.min(livro.paginas,Math.max(1,(+$('pgNum').value||pg)+d));$('pgNum').value=$('pgRange').value=v};
$('capPill').onclick=()=>{const t=livro.paginas;$('pgNum').max=$('pgRange').max=t;$('pgNum').value=$('pgRange').value=pg;$('pgInfo').textContent=`de ${t} páginas`;
 $('pgLivro').textContent=`Livro: ${Math.round(i*100/Math.max(1,livro.frases.length-1))}% concluído · faltam ${dur(soma(livro.frases.slice(i)))}`;$('dPag').showModal();$('pgNum').select()};
$('pgRange').oninput=()=>$('pgNum').value=$('pgRange').value;
$('pgNum').oninput=()=>{const v=+$('pgNum').value;if(v>=1&&v<=livro.paginas)$('pgRange').value=v};
$('pgMenos').onclick=()=>passo(-1);$('pgMais').onclick=()=>passo(1);
function irPag(){const v=Math.round(+$('pgNum').value);if(!(v>=1&&v<=livro.paginas)){const e=$('pgNum');e.classList.remove('err');void e.offsetWidth;e.classList.add('err');return}
 let k=livro.frases.findIndex(f=>f.p>=v);if(k<0)k=livro.frases.length-1;fecha($('dPag'));ir(k)}
$('pgIr').onclick=irPag;$('pgNum').onkeydown=e=>{if(e.key==='Enter')irPag()};
/* janela de voz */
$('dVoz').addEventListener('close',pararAmostra);
const abrirVozes=()=>{$('vozPainel').replaceChildren(painel(()=>setTimeout(()=>fecha($('dVoz')),400)));$('dVoz').showModal()};$('vozBtn').onclick=abrirVozes;$('vozMini').onclick=e=>{e.stopPropagation();abrirVozes()};
/* marcações */
botoesCor($('cores'),c=>{aplicar(c);fim_()});
$('tirar').onclick=()=>{excluirSel();aviso('Movida para a lixeira');fim_()};
$('fechar').onclick=fim_;
$('copiar').onclick=async()=>{const t=trechos();try{await navigator.clipboard.writeText(t)}catch{const a=el('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();try{document.execCommand('copy')}catch{}a.remove()}aviso('Texto copiado');fim_()};
$('ouvir').onclick=()=>{const a=Math.min(...pend.map(x=>x.a));let p=0;const k=livro.frases.findIndex(f=>f.p===pg&&(p+=f.t.length+1)>a);limpar();parar();ir(k);tocar()};
let edit=null,nc='amarelo';
const pintaCorTrecho=c=>{const nome=CORES.some(x=>x[0]===c)?c:'amarelo';$('trecho').style.setProperty('--cor-nota',`var(--${nome})`)};
botoesCor($('coresN'),c=>{nc=c;marcarCor($('coresN'),c);pintaCorTrecho(c);if(edit){edit.c=c;salvar()}else if(pend.length){aplicar(c);barra()}});
const abrirNota=(trecho,nota,cor,ref)=>{$('trecho').textContent=trecho;$('ref').textContent=ref||'';$('nota').innerHTML=htmlDe(nota);$('notaPreview').textContent='';$('notaPreview').style.color='var(--ink)';nc=cor;pintaCorTrecho(cor);marcarCor($('coresN'),cor);$('dlg').showModal();$('nota').focus()};
$('anotar').onclick=()=>{parar();const ms=marcasSel();edit=null;abrirNota(trechos(),ms.map(m=>m.nota).filter(Boolean).join('<br>'),ms[0]?.c||ultima(),refDe(pg))};
$('salvar').onclick=()=>fecha($('dlg'));
/* anotações: texto formatado, guardado como HTML simples e limpo (só tags de formatação) */
const TAGS_OK={B:[],STRONG:[],I:[],EM:[],U:[],S:[],STRIKE:[],DEL:[],BR:[],DIV:[],P:[],FONT:['color'],SPAN:[]};
function limpaHtml(h){const t=document.createElement('template');t.innerHTML=h;
 const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3)return;if(c.nodeType!==1){c.remove();return}
  const ok=TAGS_OK[c.tagName];
  if(!ok){if(['SCRIPT','STYLE','IFRAME','OBJECT','IMG','SVG'].includes(c.tagName)){c.remove();return}walk(c);c.replaceWith(...c.childNodes);return}
  walk(c);[...c.attributes].forEach(a=>{if(!ok.includes(a.name))c.removeAttribute(a.name)});
  if(c.tagName==='A'&&!/^(https?:|mailto:)/i.test(c.getAttribute('href')||''))c.removeAttribute('href');
  if(c.tagName==='FONT'&&c.hasAttribute('color')&&!/^#[0-9a-f]{6}$/i.test(c.getAttribute('color')))c.removeAttribute('color');
 })};
 walk(t.content);const d=document.createElement('div');d.append(t.content);return d.innerHTML}
function htmlDe(s){if(!s)return'';if(/<[a-z!\/]/i.test(s))return limpaHtml(s.replace(/\n/g,'<br>'));const d=document.createElement('div');d.textContent=s;return d.innerHTML.replace(/\n/g,'<br>')}
const textoPuro=s=>{if(!s)return'';const t=document.createElement('template');t.innerHTML=htmlDe(s).replace(/<br\s*\/?>/gi,'\n');return t.content.textContent};
function refDe(p){const k=livro.frases.findIndex(f=>f.p===p),c=k<0?null:capsDoLivro(livro).find(c=>k>=c.ini&&k<=c.fim);return`Página ${p}${c?' · '+c.t:''}`}
let rngN=null;
const atualizarPreview=()=>{const s=getSelection();if(!s.rangeCount||!$('nota').contains(s.anchorNode)){return}rngN=s.getRangeAt(0).cloneRange();const t=s.toString().replace(/\s+/g,' ').trim();$('notaPreview').textContent=t};
document.addEventListener('selectionchange',atualizarPreview);
const fmt=(c,v)=>{$('nota').focus();if(rngN){const s=getSelection();s.removeAllRanges();s.addRange(rngN)}document.execCommand(c,false,v)};
document.querySelectorAll('#dlg [data-f]').forEach(b=>{b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>fmt(b.dataset.f))});

const CORES_TXT=['#23212b','#5a4ee0','#d6455d','#1f8a4c','#b86e0a','#2b7bd6','#8a5bd0'];
CORES_TXT.forEach(c=>{const b=el('button','',()=>{fmt('foreColor',c);$('notaPreview').style.color=c},'cor');b.style.background=c;b.title=c;b.setAttribute('aria-label','Cor '+c);b.addEventListener('pointerdown',e=>e.preventDefault());$('fCores').append(b)});
$('dlg').onclose=()=>{const h=limpaHtml($('nota').innerHTML),t=$('nota').textContent.trim()?h:'';
 if(edit){edit.nota=t;edit.c=nc;edit=null;salvar();telaMarcas();$('notaPreview').textContent='';return}
 if(t||marcasSel().length)aplicar(nc,t);$('notaPreview').textContent='';fim_()};
$('voltar').onclick=()=>!livro||naLeitura()?estante():voltarLeitura();
$('verMarcas').onclick=()=>{limpar();$('player').hidden=true;atualizaMini();telaMarcas();atualAba()};
