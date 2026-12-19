'use strict';
/* até uma meta fixa e uma constância aparecem na tela inicial */
function alternarInicial(id){alterarMeta(id,(m,l)=>{const novo=!m.inicial;l.forEach(x=>{if(ehDiaria(x)===ehDiaria(m))x.inicial=false});m.inicial=novo})}
function excluirMeta(id){if(!confirm('Excluir esta meta? Os livros e páginas lidos continuam guardados.'))return;alterarMeta(id,(m,l)=>l.splice(l.indexOf(m),1))}
const anelHTML=pct=>{const p=Math.max(0,Math.min(100,pct));return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="mt-fundo" cx="32" cy="32" r="27"/><circle class="mt-frente" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100-p}"/></svg><b>${Math.round(p)}%</b>`};
/* cartão de meta: versão de destaque (tela inicial) ou de lista (tela de Metas) */
function cartaoMeta(m,opt={}){
 const est=estadoDe(m),diaria=ehDiaria(m);
 const feito=feitoDe(m),hojeV=diaria?valorDia(m,diaDe(hojeISO())):0;
 const pct=Math.round(Math.min(100,(diaria?hojeV:feito)*100/Math.max(1,m.objetivo)));
 const c=el('article','',0,'mcard '+(diaria?'const':'fixa')+(opt.destaque?' destaque':'')+(est!=='ativa'?' ant':''));
 if(opt.onclick)c.addEventListener('click',opt.onclick);
 if(diaria){const seq=sequenciaMeta(m),top=el('div','',0,'mt-seqtop'),bolas=el('div','',0,'mt-bolas');top.append(el('b',`Sequência · ${seq} ${seq===1?'dia':'dias'}`),bolas);semanaMeta(m).forEach(d=>bolas.append(el('span',d.letra,0,'mt-bola'+(d.ok?' ok':'')+(d.hoje?' hoje':''))));c.append(top)}
 const ring=el('div','',0,'mt-ring');ring.innerHTML=anelHTML(pct);
 const info=el('div','',0,'mt-info');
 const tg=el('div','',0,'mt-tagrow'),rot={concluida:'Concluída',vencida:'Vencida',encerrada:'Arquivada'}[est];
 tg.append(ico(diaria?'flame':'target'),el('span',diaria?'Constância':'Meta fixa',0,'mt-tag'));if(rot)tg.append(el('span',rot,0,'meta-st '+est));
 info.append(tg,el('b',m.nome,0,'mw-nome'),el('span',linhaDia(m),0,'mt-linha'),el('small',detalheMeta(m),0,'mt-tipo'));
 c.append(ring,info);
 if(!opt.compacto){
  const acs=el('div','',0,'meta-ac'),esq=el('div','',0,'ma-esq'),dir=el('div','',0,'ma-dir');
  const ib=(ic,rot,fn,cls='')=>{const b=el('button','',e=>{e.stopPropagation();fn()},'ia '+cls);b.type='button';b.append(ico(ic));b.setAttribute('aria-label',rot);b.title=rot;return b};
  if(est==='concluida'){const b=el('button','',()=>alterarMeta(m.id,x=>x.encerrada=true),'ia arq');b.type='button';b.append(ico('archive'),'Arquivar');esq.append(b)}
  if(est==='ativa')dir.append(ib('home',m.inicial?'Tirar da tela inicial':'Mostrar na tela inicial',()=>alternarInicial(m.id),m.inicial?'on':''));
  if(est==='encerrada')dir.append(ib('undo','Desarquivar',()=>alterarMeta(m.id,x=>x.encerrada=false)));
  dir.append(ib('edit','Editar meta',()=>abrirMetaDlg(m)),ib('trash','Excluir meta',()=>excluirMeta(m.id),'perigo'));
  acs.append(esq,dir);c.append(acs);
 }
 return c;
}
