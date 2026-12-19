'use strict';
/* menu inferior fixo */
document.querySelectorAll('#tabs button').forEach(b=>b.prepend(ico(b.dataset.icone)));
$('tabLib').onclick=()=>estante();
$('tabLeitor').onclick=async()=>{
 if(livro)return naLeitura()?null:voltarLeitura();
 const todos=await op('readonly',s=>s.getAll());
 const ult=todos.sort((a,b)=>(b.aberto||0)-(a.aberto||0))[0];
 if(!ult)return aviso('Nenhum livro ainda. Importe um PDF');
 abrir(ult);
};
$('tabMarcas').onclick=()=>telaMarcas();
$('tabMetas').onclick=()=>telaMetas();
$('mSalvar').onclick=salvarMeta;
const cabeca=m=>{const q=el('q',m.q??textoDe(m.p).slice(m.a,m.b));q.className=m.c;return q};
const remover=(c,fn)=>{c.style.height=c.offsetHeight+'px';void c.offsetHeight;c.classList.add('some');setTimeout(()=>{c.remove();fn?.()},380)};
function cartaoMarca(m,acoes,ir_){
 const c=el('div','',0,'mc'),b=el('button','',ir_,'mcb'),resumo=el('p',(textoPuro(m.nota)||'Sem anotação')+` · página ${m.p}`);if(textoPuro(m.nota).trim()){resumo.className='nota-resumo';resumo.style.setProperty('--nota-cor',`var(--${CORES.some(x=>x[0]===m.c)?m.c:'amarelo'})`)}b.append(cabeca(m),resumo);
 const ac=el('div','',0,'mca');acoes.forEach(([ic,nome,fn,cls])=>{const x=el('button','',e=>{e.stopPropagation();fn(c)},'ib sm '+(cls||''));x.append(ico(ic));x.setAttribute('aria-label',nome);x.title=nome;ac.append(x)});
 c.append(b,ac);return c}
const voltarLeitura=()=>{$('player').hidden=false;mostrar()};
const dataCurta=t=>new Date(t).toLocaleDateString('pt-BR');
const trechoEm=(frases,m)=>frases.filter(f=>f.p===m.p).map(f=>f.t).join(' ').slice(m.a,m.b);
async function abrirMarcaNoLivro(l,m){await abrir(l);if(!livro)return;const k=livro.frases.findIndex(f=>f.p===m.p);if(k>=0)ir(k)}
function categoriaMarcas(l){
 const atual=!!livro&&l.id===livro.id;
 const d=el('details','',0,'cat-mk'+(atual?' atual':''));d.open=atual;
 const s=el('summary'),capa=el('span','',0,'cat-capa'),txt=el('span','',0,'cat-txt');
 capa.append(capaEl(l));
 const n=l.marcas.length,notas=l.marcas.filter(m=>textoPuro(m.nota||'').trim()).length;
 txt.append(el('b',l.titulo,0,'mw-nome'),el('small',`${n} ${n===1?'marcação':'marcações'} · ${notas} ${notas===1?'nota':'notas'}`),el('small',l.marcasEm?`Última edição: ${dataCurta(l.marcasEm)}`:'Sem edições registradas'));
 s.append(capa,txt);d.append(s);
 const corpo=el('div','',0,'cat-corpo');d.append(corpo);
 let pronto=false;
 const montar=async()=>{
  if(pronto)return;pronto=true;
  let frases=[];
  if(atual)frases=livro.frases;
  else{try{const t=await tx('textos','readonly',st=>st.get(l.id));frases=t?.frases||[]}catch{}}
  if(atual){const k=livro.lixeira.length;corpo.append(el('button',k?`Lixeira · ${k}`:'Lixeira',telaLixeira,'chip sec'))}
  const ord=[...l.marcas].sort((x,y)=>x.p-y.p||x.a-y.a);
  if(!ord.length)corpo.append(el('p','Nenhuma marcação neste livro.',0,'sub'));
  ord.forEach(m=>{
   if(atual){
    const editar=()=>{edit=m;abrirNota(textoDe(m.p).slice(m.a,m.b),m.nota||'',m.c,refDe(m.p))};
    corpo.append(cartaoMarca(m,[
     ['edit','Editar',editar],
     ['trash','Excluir',c=>{livro.marcas=livro.marcas.filter(x=>x!==m);livro.lixeira.push(lixo(m));salvar();aviso('Movida para a lixeira');remover(c,()=>telaMarcas())},'del']
    ],editar));
   }else corpo.append(cartaoMarca({...m,q:trechoEm(frases,m)},[],()=>abrirMarcaNoLivro(l,m)));
  });
 };
 d.addEventListener('toggle',()=>{if(d.open)montar()});
 if(atual)montar();
 return d;
}
async function telaMarcas(){
 limpar();
 $('texto').className='marcas';$('titulo').textContent='Marcações';$('logo').hidden=true;$('voltar').hidden=false;
 $('player').hidden=true;$('verMarcas').hidden=true;$('baixarTudo').hidden=true;
 atualizaMini();
 const topo=el('div','',0,'topo');topo.append(el('small',livro?'O livro em leitura aparece primeiro':'Suas marcações por livro'),el('h2','Marcações e notas'));
 const todos=(await op('readonly',s=>s.getAll())).map(l=>livro&&l.id===livro.id?livro:l);
 const pontua=l=>livro&&l.id===livro.id?1:0;
 const lista=todos.filter(l=>l.marcas?.length||(livro&&l.id===livro.id))
  .sort((a,b)=>(pontua(b)-pontua(a))||((b.marcasEm||b.aberto||0)-(a.marcasEm||a.aberto||0)));
 const cards=lista.map(categoriaMarcas);
 $('texto').replaceChildren(topo,...cards,...(cards.length?[]:[el('p','Nenhuma marcação ainda. Marque um trecho durante a leitura.',0,'vazio')]));
}
function telaLixeira(){
 $('texto').className='marcas';
 const lst=el('div','',0,'lst'),tit=el('h3'),dica=el('p','Marcações excluídas ficam aqui até você esvaziar a lixeira.',0,'sub');
 const v=el('button','Marcações',telaMarcas,'chip sec'),es=el('button','',()=>{if(!livro.lixeira.length||!confirm('Excluir para sempre tudo o que está na lixeira?'))return;livro.lixeira=[];salvar();telaLixeira()},'chip sec'),topo=el('div','',0,'linha');
 v.prepend(ico('back'));es.append(ico('trash'),'Esvaziar');topo.append(v,es);
 const atual=()=>{const n=livro.lixeira.length;tit.textContent=n?`Lixeira · ${n} ${n>1?'itens':'item'}`:'A lixeira está vazia';es.disabled=!n;dica.hidden=!n};
 [...livro.lixeira].reverse().forEach(m=>lst.append(cartaoMarca(m,[
  ['undo','Restaurar',c=>{livro.lixeira=livro.lixeira.filter(x=>x!==m);const{t,q,...mk}=m,{cobertas,pedacos}=recortar(m.p,m);livro.lixeira.push(...[...cobertas,...pedacos].map(lixo).filter(y=>y.q.trim()));livro.marcas.push(mk);salvar();aviso('Marcação restaurada');remover(c,atual)},'rst'],
  ['trash','Excluir para sempre',c=>{livro.lixeira=livro.lixeira.filter(x=>x!==m);salvar();remover(c,atual)},'del']
 ],()=>{})));
 atual();$('texto').replaceChildren(topo,tit,dica,lst);atualizaMini();
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e});
addEventListener('appinstalled',()=>{if(!livro)estante()});
/* O GitHub Pages não envia COOP/COEP; o sw.js os acrescenta, mas o navegador só aplica numa nova navegação.
   Por isso, quando o service worker assume o controle e a página ainda não está isolada, ela recarrega uma única vez.
   A trava em sessionStorage impede qualquer laço de recarregamento (inclusive em navegadores sem suporte, como o Safari). */
{const sw=navigator.serviceWorker;
 if(sw){
  try{if(self.crossOriginIsolated)delete sessionStorage.isolar}catch{}
  sw.register('sw.js').catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(self.crossOriginIsolated)return;try{if(sessionStorage.isolar)return;sessionStorage.isolar='1'}catch{return}location.reload()});
 }}
const TEMAS={padrao:{n:'Padrão do sistema'},claro:{n:'Claro',v:{'--bg':'#fbfaf7','--card':'#ffffff','--ink':'#23212b','--soft':'#7b7887','--line':'#eeeaf2','--ac':'#5a4ee0','--ac2':'#8a5bd0','--tom':'#eeecfb'}},escuro:{n:'Escuro',v:{'--bg':'#131218','--card':'#1d1c25','--ink':'#ecebf2','--soft':'#a5a1b3','--line':'#2c2a37','--ac':'#a79eff','--ac2':'#c39bff','--tom':'#2a2740'}},sepia:{n:'Sépia',v:{'--bg':'#f6efe0','--card':'#fffaf0','--ink':'#3b2f22','--soft':'#8a7a63','--line':'#e8dcc4','--ac':'#8a5a2b','--ac2':'#b07a3f','--tom':'#f1e6cf'}},oceano:{n:'Oceano',v:{'--bg':'#eaf3f8','--card':'#ffffff','--ink':'#1d2b36','--soft':'#5d7384','--line':'#d3e2ec','--ac':'#1d6fa3','--ac2':'#2aa3a0','--tom':'#dcecf5'}},floresta:{n:'Floresta',v:{'--bg':'#f1f5ee','--card':'#ffffff','--ink':'#22301f','--soft':'#647560','--line':'#dbe5d4','--ac':'#3f7d3a','--ac2':'#7aa64f','--tom':'#e1ecd9'}},rosa:{n:'Rosa',v:{'--bg':'#fdf4f7','--card':'#ffffff','--ink':'#3a2230','--soft':'#8d6a7b','--line':'#f3dbe5','--ac':'#c2417a','--ac2':'#e0758f','--tom':'#fbe3ec'}}};
/* Cores de destaque (marcações, notas, frase em foco) por tema: claras em temas claros, escuras no tema Escuro,
   para o texto (--ink) sempre ficar legível em cima delas */
const PAL_CLARO={'--amarelo':'#ffeaa0','--laranja':'#ffd3aa','--rosa':'#ffd9e3','--lilas':'#e3d6ff','--azul':'#cfe4ff','--turquesa':'#c3efe8','--verde':'#cdeed1','--fala':'#e4e0ff'};
const PAL_ESCURO={'--amarelo':'#6a5608','--laranja':'#6e3f12','--rosa':'#6d2b42','--lilas':'#4f3b88','--azul':'#1f4b7c','--turquesa':'#16565b','--verde':'#1f5530','--fala':'#352f6e'};
for(const k in TEMAS){if(TEMAS[k].v)Object.assign(TEMAS[k].v,k==='escuro'?PAL_ESCURO:PAL_CLARO)}
const FONTES={literata:{n:'Literata',f:'Literata,Georgia,serif'},georgia:{n:'Georgia',f:'Georgia,serif'},verdana:{n:'Verdana',f:'Verdana,sans-serif'},sistema:{n:'Sistema',f:'system-ui,sans-serif'}};
const CHAVES_TEMA=['--bg','--card','--ink','--soft','--line','--ac','--ac2','--tom',...Object.keys(PAL_CLARO)];
function aplicarTema(){const id=TEMAS[localStorage.tema]?localStorage.tema:'padrao',st=document.documentElement.style;CHAVES_TEMA.forEach(k=>st.removeProperty(k));const v=TEMAS[id].v||{};for(const k in v)st.setProperty(k,v[k])}
function aplicarFonte(){const id=FONTES[localStorage.fonte]?localStorage.fonte:'literata';document.documentElement.style.setProperty('--fonte-leitura',FONTES[id].f)}
function montaAjustes(){montaIdiomas();const t=TEMAS[localStorage.tema]?localStorage.tema:'padrao',f=FONTES[localStorage.fonte]?localStorage.fonte:'literata';
 $('ajTemas').replaceChildren(...Object.entries(TEMAS).map(([id,x])=>{const b=el('button','',()=>{try{localStorage.tema=id}catch{}aplicarTema();montaAjustes()},'aj-tema'+(id===t?' on':''));const sw=el('span','',0,'aj-sw');sw.style.setProperty('--a',x.v?.['--bg']||'#faf8f5');sw.style.setProperty('--b',x.v?.['--ac']||'#5a4ee0');b.append(sw,el('b',x.n));b.setAttribute('aria-pressed',id===t);return b}));
 $('ajFontes').replaceChildren(...Object.entries(FONTES).map(([id,x])=>{const b=el('button','',()=>{try{localStorage.fonte=id}catch{}aplicarFonte();montaAjustes()},'aj-fonte'+(id===f?' on':''));b.style.fontFamily=x.f;b.textContent='Aa · '+x.n;b.setAttribute('aria-pressed',id===f);return b}))}
async function abrirAjustes(){
 montaAjustes();
 $('vsub').textContent=resumoVoz();
 $('cfgVozes').replaceChildren(painel());
 $('cfgVels').replaceChildren(...[.75,1,1.25,1.5,2].map(v=>{const b=el('button',v+'x',()=>setVel(v),'chip'+(v===vel?' on':''));b.dataset.v=v;b.setAttribute('aria-pressed',v===vel);return b}));
 estante.abertoB=true;
 $('dAj').showModal();
 const todos=await op('readonly',s=>s.getAll());
 {const cartao=cartaoArmazenamento(todos);$('cfgArm').replaceChildren(...cartao.querySelector('.corpo').childNodes)}
 atualizarArmazenamento();
}
$('ajustes').onclick=abrirAjustes;
/* As categorias podem ser abertas independentemente; o scroll permanece na tela de configurações. */
const diagLiga=()=>{try{return localStorage.diag==='1'}catch{return false}};
const diagTxt=()=>{$('ajDiagT').textContent=diagLiga()?'Diagnóstico da voz: ligado':'Diagnóstico da voz: desligado'};
$('ajDiag').onclick=()=>{try{localStorage.diag=diagLiga()?'0':'1'}catch{}diagTxt();aviso(diagLiga()?'Diagnóstico ligado. Toque em ler para ver os números':'Diagnóstico desligado')};
diagTxt();
$('ajRestaurar').onclick=()=>{try{localStorage.removeItem('tema');localStorage.removeItem('fonte')}catch{}aplicarTema();aplicarFonte();montaAjustes();aviso('Configurações restauradas')};
const CR={run:false,base:0,ini:0,fixo:false,exp:false,seen:0};
try{Object.assign(CR,JSON.parse(localStorage.crono||'{}'))}catch{}
if(CR.run){CR.base+=Math.max(0,(CR.seen||CR.ini)-CR.ini);CR.run=false}
const crMs=()=>CR.base+(CR.run?Date.now()-CR.ini:0);
const crFmt=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h+':'+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')};
const crSalva=()=>{try{localStorage.crono=JSON.stringify(CR)}catch{}};
function crTxt(){const t=crFmt(crMs());$('crT1').textContent=t;$('crT2').textContent=t}
function crVisual(){const p=CR.run?'pause':'play';$('crPlay1').replaceChildren(ico(p));$('crPlay2').replaceChildren(ico(p));
 const lb=CR.run?'Pausar cronômetro':'Iniciar cronômetro';$('crPlay1').setAttribute('aria-label',lb);$('crPlay2').setAttribute('aria-label',lb);
 $('crono').classList.toggle('rodando',CR.run);$('crMinV').hidden=CR.exp;$('crExpV').hidden=!CR.exp;
 $('crMin').disabled=CR.fixo;$('crPin').classList.toggle('on',CR.fixo);$('crPin').setAttribute('aria-pressed',CR.fixo);crTxt()}
const crAlterna=()=>{if(CR.run){CR.base=crMs();CR.run=false}else{CR.ini=Date.now();CR.seen=CR.ini;CR.run=true}crSalva();crVisual()};
$('crPlay1').onclick=crAlterna;$('crPlay2').onclick=crAlterna;
$('crZera').onclick=()=>{CR.base=0;CR.run=false;CR.ini=0;crSalva();crVisual()};
$('crExp').onclick=()=>{CR.exp=true;crSalva();crVisual()};
const crFecha=()=>{$('crono').classList.add('fechado');$('crAbrir').classList.remove('aberto')};
$('crFechar1').onclick=crFecha;$('crFechar2').onclick=crFecha;
$('crAbrir').onclick=()=>{const fechado=$('crono').classList.toggle('fechado');$('crAbrir').classList.toggle('aberto',!fechado)};
$('crMin').onclick=()=>{if(CR.fixo)return;CR.exp=false;crSalva();crVisual()};
$('crPin').onclick=()=>{CR.fixo=!CR.fixo;if(CR.fixo)CR.exp=true;crSalva();crVisual()};
setInterval(()=>{if(!CR.run)return;crTxt();if(Date.now()-CR.seen>10000){CR.seen=Date.now();crSalva()}},250);
aplicarTema();aplicarFonte();crVisual();
escolherVoz();estante().finally(()=>setTimeout(migrarTudo,300));
pedir({lista:true}).then(l=>baixadas=l).catch(()=>{}).finally(()=>{vozesPronto=true;escolherVoz();aquecerVoz()});
/* carrega o modelo da voz no motor logo ao abrir (em segundo plano), para o primeiro toque não esperar o carregamento */
function aquecerVoz(){setTimeout(()=>{if(voz in VOZES&&baixadas.includes(voz))pedir({texto:'Oi.',voz}).catch(()=>{})},1500)}
