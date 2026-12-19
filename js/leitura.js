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
let pagMostrada=0;
/* só move o destaque para a frase atual (sem redesenhar a página): é o que roda a cada frase lida */
function destacarFrase(){
 const txt=$('texto');txt.querySelectorAll('.f').forEach(s=>s.classList.remove('f'));
 const alvo=[...txt.querySelectorAll('[data-k="'+i+'"]')];alvo.forEach(s=>s.classList.add('f'));
 const idx=livro.frases.map((f,k)=>f.p===pg?k:-1).filter(k=>k>=0),a0=idx[0],a1=Math.max(idx.at(-1),a0+1);
 document.querySelectorAll('.prog').forEach(p=>{p.min=a0;p.max=a1;p.value=i;p.style.setProperty('--p',(i-a0)*100/(a1-a0)+'%')});
 agora();tempos();agendarPre();atualizaMini();
 if(tocando&&alvo[0]){ignorar=Date.now()+1500;alvo[0].scrollIntoView({block:'center',behavior:'smooth'})}
}
function mostrar(){
 if(pagMostrada!==pg){pagMostrada=pg;document.querySelector('main')?.scrollTo({top:0,behavior:'instant'})}
 $('texto').className='lendo';
 const nos=[];let pos=0;
 livro.frases.forEach((f,k)=>{if(f.p!==pg)return;const ini=pos,fim=pos+f.t.length,marcas=livro.marcas.filter(m=>m.p===pg);
  const cortes=[...new Set([ini,fim,...[...marcas,...pend].flatMap(m=>[m.a,m.b]).filter(x=>x>ini&&x<fim)])].sort((x,y)=>x-y);
  cortes.slice(1).forEach((b,j)=>{const a=cortes[j],s=el('span',f.t.slice(a-ini,b-ini),()=>tocarFrase(ini,fim,a,b));s.dataset.k=k;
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
