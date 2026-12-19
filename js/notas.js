'use strict';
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
