'use strict';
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
