'use strict';
/* ---------- configurações: voz padrão (cartões) ---------- */
Object.assign(IC,{
 phone:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
 check:'<path d="m5 12.5 4 4L19 7"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
});
/* cartões "Do aparelho" / "Natural": mesmos dados da comparação da introdução */
function vozPadraoCartoes(){
 const g=el('div','',0,'vp-grid');
 const cartao=(modo,ic,nome,sub)=>{const b=el('button','',()=>{usarModo(modo);atualizaVozPadrao();$('vsub').textContent=resumoVoz();aviso(modo==='aparelho'?'Voz padrão: do aparelho':'Voz padrão: natural')},'vp');b.dataset.m=modo;b.append(ico(ic),el('b',nome),el('small',sub));return b};
 g.append(cartao('aparelho','phone','Do aparelho','Instantânea, sem baixar nada'),cartao('natural','mic','Natural','Mais natural, precisa baixar a voz'));
 return g;
}
function atualizaVozPadrao(){
 document.querySelectorAll('.vp[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===modoAtual()));
}

/* ---------- introdução (só no primeiro acesso; pode ser revista em Configurações) ---------- */
const introOk=()=>{try{return localStorage.introOk==='1'}catch{return true}};
const marcaIntro=()=>{try{localStorage.introOk='1'}catch{}};
function comparacaoVozes(){
 const c=el('div','',0,'comp');
 const cartao=(modo,ic,nome,pros,ruim)=>{
  const b=el('button','',()=>{usarModo(modo);c.querySelectorAll(':scope>button').forEach(x=>x.classList.toggle('on',x===b))},'');
  b.dataset.m=modo;b.classList.toggle('on',modoAtual()===modo);
  const ul=el('ul');pros.forEach(p=>{const li=el('li','',0,'pro');li.append(ico('check'),el('span',p));ul.append(li)});
  const r=el('div','',0,'ruim');r.textContent='Principal desvantagem: '+ruim;
  b.append(ico(ic),el('b',nome),ul,r);return b};
 c.append(cartao('aparelho','phone','Do aparelho',['Começa na hora, sem baixar nada','Não ocupa espaço no aparelho','Funciona offline sem preparo'],'voz mais robótica, e soa diferente de um aparelho para outro'));
 c.append(cartao('natural','mic','Natural',['Voz mais natural em livros longos','Soa igual em qualquer aparelho','Pode ser guardada para ouvir offline'],'precisa baixar a voz (63 MB) e gerar o áudio, então a primeira escuta é mais lenta'));
 return c;
}
const passosTour=[
 ()=>{const w=el('div','',0,'tour-passo');const g=el('div','',0,'ico-g');g.append(ico('book'));w.append(g,el('h3','Bem-vindo ao seu leitor'),el('p','Transforme qualquer PDF em áudio e ouça onde quiser.'),el('p','O app é totalmente grátis.'));return w},
 ()=>{const w=el('div','',0,'tour-passo');const g=el('div','',0,'ico-g');g.append(ico('down'));w.append(g,el('h3','Funciona sem internet'),el('p','Depois de baixar uma voz, o áudio do livro pode ser guardado no aparelho e ouvido sem conexão. Também dá para baixar um capítulo por vez.'));return w},
 ()=>{const w=el('div','',0,'tour-passo');w.append(el('h3','Escolha sua voz padrão'),el('p','Dá para mudar quando quiser, no botão de voz do player ou em Configurações.'),comparacaoVozes());return w},
 ()=>{const w=el('div','',0,'tour-passo');const g=el('div','',0,'ico-g');g.append(ico('file'));w.append(g,el('h3','Tudo pronto'),el('p','Importe seu primeiro PDF e toque em ▶. Você pode rever esta introdução em Configurações.'));return w},
];
function abrirTour(){
 let i=0;const d=$('dTour'),corpo=$('tourCorpo'),pontos=$('tourDots'),prox=$('tourProx'),volta=$('tourVolta');
 const fim=()=>{marcaIntro();fecha(d)};
 const pinta=()=>{corpo.replaceChildren(passosTour[i]());pontos.replaceChildren(...passosTour.map((_,k)=>el('i','',0,k===i?'on':'')));volta.hidden=i===0;prox.textContent=i===passosTour.length-1?'Começar':'Próximo'};
 volta.onclick=()=>{i--;pinta()};
 prox.onclick=()=>{if(i<passosTour.length-1){i++;pinta()}else fim()};
 $('tourX').onclick=fim;
 pinta();if(!d.open)d.showModal();
}
$('verIntro').prepend(ico('info'));
$('verIntro').onclick=abrirTour;
