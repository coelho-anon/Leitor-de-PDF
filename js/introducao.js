'use strict';
/* ---------- configurações: voz padrão (controle segmentado) ---------- */
function vozPadraoCartoes(){
 const w=el('div','',0,'vp-bloco'),g=el('div','',0,'vp-seg'),dica=el('small','',0,'vp-dica');
 const opcao=(modo,ic,nome)=>{const b=el('button','',()=>{usarModo(modo);atualizaVozPadrao();atualizaResumos();aviso(modo==='aparelho'?'Voz padrão: do aparelho':'Voz padrão: natural')});b.dataset.m=modo;b.append(ico(ic),el('span',nome));return b};
 g.append(opcao('aparelho','phone','Do aparelho'),opcao('natural','mic','Natural'));
 w.append(el('h4','Voz padrão',0,'aj-t'),g,dica);return w;
}
function atualizaVozPadrao(){
 const m=modoAtual();
 document.querySelectorAll('.vp-seg button').forEach(b=>{b.classList.toggle('on',b.dataset.m===m);b.setAttribute('aria-pressed',b.dataset.m===m)});
 document.querySelectorAll('.vp-seg').forEach(g=>g.dataset.m=m);
 document.querySelectorAll('.vp-dica').forEach(d=>d.textContent=m==='aparelho'?'Instantânea, sem baixar nada':'Mais natural, precisa baixar a voz');
}

/* ---------- introdução (só no primeiro acesso; pode ser revista em Configurações) ---------- */
const introOk=()=>{try{return localStorage.introOk==='1'}catch{return true}};
const marcaIntro=()=>{try{localStorage.introOk='1'}catch{}};
function comparacaoVozes(){
 const c=el('div','',0,'comp');c.setAttribute('role','radiogroup');
 const marca=()=>c.querySelectorAll(':scope>button').forEach(x=>{const on=x.dataset.m===modoAtual();x.classList.toggle('on',on);x.setAttribute('aria-checked',on)});
 const cartao=(modo,ic,nome,lema,pros,ruim)=>{
  const b=el('button','',()=>{usarModo(modo);marca()});b.dataset.m=modo;b.setAttribute('role','radio');
  const topo=el('span','',0,'comp-topo'),tit=el('span','',0,'comp-tit');tit.append(el('b',nome),el('small',lema));topo.append(ico(ic),tit,el('span','',0,'comp-radio'));
  const lista=el('span','',0,'comp-lista');
  const item=(cls,icone,t)=>{const li=el('span','',0,cls);li.append(ico(icone),el('span',t));lista.append(li)};
  pros.forEach(p=>item('pro','check',p));item('contra','close',ruim);
  b.append(topo,lista);return b};
 c.append(cartao('aparelho','phone','Do aparelho','Rápida e leve',['Começa na hora','Não ocupa espaço'],'Soa mais robótica'),
  cartao('natural','mic','Natural','Voz mais humana',['Agradável em leituras longas','Igual em qualquer aparelho'],'Baixa 63 MB e demora mais para começar'));
 marca();return c;
}
const arte=(cls,...nos)=>{const a=el('div','',0,'arte '+cls);a.setAttribute('aria-hidden','true');a.append(...nos);return a};
/* ilustração antes do título; em passos de escolha ou de lista, o título vem antes */
const passoTour=(titulo,texto,no,depois)=>{const w=el('section','',0,'tour-passo'),t=[el('h3',titulo)];if(texto)t.push(el('p',texto));w.append(...(depois?[...t,no]:[no,...t]));return w};
const passosTour=[
 ()=>{const pag=el('div','',0,'a-pag');for(const k of [0,1,2,3,4,5])pag.append(el('i','',0,k===2?'fala':''));
  const onda=el('div','',0,'a-onda');for(let k=0;k<9;k++){const b=el('i');b.style.setProperty('--k',k);onda.append(b)}
  const pl=el('div','',0,'a-play');pl.append(ico('play'));
  return passoTour('Seus PDFs em voz alta','O app lê o livro e destaca a frase enquanto fala. É totalmente grátis.',arte('a-ler',pag,pl,onda))},
 ()=>{const cx=el('div','',0,'a-caps');['Capítulo 1','Capítulo 2','Capítulo 3'].forEach((t,k)=>{const l=el('div','',0,'a-cap'),ok=ico(k<2?'check':'down');ok.className=k<2?'ok':'baixa';l.style.setProperty('--k',k);l.append(el('span',t),ok);cx.append(l)});
  return passoTour('Ouça sem internet','Baixe a voz e os capítulos uma vez. Depois é só ouvir, mesmo offline.',arte('a-off',cx))},
 ()=>passoTour('Escolha sua voz','Você pode trocar quando quiser, no player ou em Configurações.',comparacaoVozes(),true),
 ()=>{const l=el('ol','',0,'a-como');[['file','Importe um PDF','Ele fica guardado na sua biblioteca.'],['play','Toque para ouvir','A leitura continua de onde você parou.'],['ear','Troque a voz','Use o botão de voz no player.']].forEach(([ic,t,d],k)=>{const li=el('li'),x=el('span');li.style.setProperty('--k',k);x.append(el('b',t),el('small',d));li.append(ico(ic),x);l.append(li)});
  return passoTour('Como usar','',l,true)},
];
/* passos lado a lado: o arraste é a rolagem nativa com encaixe (scroll-snap) */
function abrirTour(){
 const d=$('dTour'),trilho=$('tourCorpo'),pontos=$('tourDots'),prox=$('tourProx'),volta=$('tourVolta'),n=passosTour.length;
 let i=0,alvo=null,t=0;
 const pinta=()=>{[...pontos.children].forEach((p,k)=>p.classList.toggle('on',k===i));[...trilho.children].forEach((p,k)=>{p.inert=k!==i;if(k===i)p.classList.add('vis')});
  volta.classList.toggle('oculto',i===0);$('tourX').classList.toggle('oculto',i===n-1);const r=i===n-1?'Começar':'Próximo';if(prox.dataset.r!==r){prox.dataset.r=r;prox.textContent=r}};
 const ir=k=>{i=alvo=Math.max(0,Math.min(n-1,k));pinta();trilho.scrollTo({left:i*trilho.clientWidth,behavior:'smooth'});clearTimeout(t);t=setTimeout(()=>alvo=null,700)};
 const fim=()=>{marcaIntro();fecha(d)};
 trilho.replaceChildren(...passosTour.map(f=>f()));
 pontos.replaceChildren(...passosTour.map((_,k)=>el('i')));
 trilho.onscroll=()=>{const k=Math.round(trilho.scrollLeft/(trilho.clientWidth||1));if(alvo!==null){if(k===alvo)alvo=null;return}if(k!==i){i=k;pinta()}};
 trilho.ontouchstart=()=>{alvo=null};
 volta.onclick=()=>ir(i-1);
 prox.onclick=()=>i<n-1?ir(i+1):fim();
 $('tourX').onclick=fim;
 d.oncancel=marcaIntro;
 delete prox.dataset.r;if(!d.open)d.showModal();trilho.scrollLeft=0;pinta();
}
$('verIntro').onclick=abrirTour;
