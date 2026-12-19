'use strict';
/* tela inicial: até uma meta fixa e uma constância, com o ritmo de hoje */
function widgetsMetas(){
 const l=metasLista().filter(m=>m.inicial&&estadoDe(m)==='ativa').sort((a,b)=>ehDiaria(a)-ehDiaria(b));
 if(!l.length){
  const c=el('div','',0,'mcard vazio');
  c.append(el('b','Nenhuma meta na tela inicial',0,'mw-nome vazio-nome'),el('span','Abra Metas e escolha até uma meta fixa e uma constância.',0,'mt-linha'),el('button','Abrir Metas',()=>telaMetas(),'sec sm'));
  return [c];
 }
 return l.map(m=>cartaoMeta(m,{destaque:true,compacto:true,onclick:()=>telaMetas()}));
}
function estat(v,rot){const d=el('div','',0,'mt-est');d.append(el('b',v),el('span',rot));return d}
function telaMetas(){
 limpar();
 $('texto').className='metas';$('titulo').textContent='Metas';$('logo').hidden=true;$('voltar').hidden=false;
 $('player').hidden=true;$('verMarcas').hidden=true;$('baixarTudo').hidden=true;
 atualizaMini();
 const l=metasLista(),ativas=l.filter(m=>estadoDe(m)==='ativa'),pend=l.filter(m=>['concluida','vencida'].includes(estadoDe(m))),arq=l.filter(m=>estadoDe(m)==='encerrada');
 const casa=ativas.filter(m=>m.inicial),outras=ativas.filter(m=>!m.inicial);
 const topo=el('div','',0,'topo');topo.append(el('small','Acompanhe seu ritmo de leitura'),el('h2','Metas de leitura'));
 const hoje=diaDe(hojeISO()),seq=sequenciaLeitura();
 const resumo=el('div','',0,'mt-resumo');
 resumo.append(estat(String(hoje.p),'páginas hoje'),estat(String(Math.floor(hoje.ms/60000)),'min hoje'),estat(String(seq),seq===1?'dia seguido':'dias seguidos'));
 const sec=t=>{const s=el('div','',0,'sec-t');s.append(el('h3',t));return s};
 const nb=el('button','',()=>abrirMetaDlg(null),'pri');nb.append(ico('plus'),'Nova meta');
 const blocos=[topo,resumo,nb];
 if(!l.length)blocos.push(el('p','Crie uma meta fixa para terminar livros ou páginas até uma data, ou uma constância para ler um pouco todo dia.',0,'vazio'));
 if(casa.length)blocos.push(sec('Na tela inicial'),...casa.map(m=>cartaoMeta(m)));
 if(outras.length)blocos.push(sec('Em andamento'),...outras.map(m=>cartaoMeta(m)));
 if(pend.length)blocos.push(sec('Concluídas e vencidas'),...pend.map(m=>cartaoMeta(m)));
 if(arq.length)blocos.push(sec('Arquivadas'),...arq.map(m=>cartaoMeta(m)));
 blocos.forEach((e,k)=>e.style.animationDelay=k*50+'ms');
 $('texto').replaceChildren(...blocos);
}
document.querySelectorAll('#mKindSeg button').forEach(b=>b.onclick=()=>mudarKind(b.dataset.k));
async function estante(){
 abrirTk++;limpar();if(!tocando){parar();livro=null;ocupado='';prox=new Map();preTk++;preChave=''}$('titulo').textContent='Coelho Leitor';$('texto').className='home';$('logo').hidden=false;
 $('voltar').hidden=$('verMarcas').hidden=$('player').hidden=$('baixarTudo').hidden=true;atualizaMini();
 const todos=(await op('readonly',s=>s.getAll())).sort((a,b)=>(b.aberto||0)-(a.aberto||0)),tela=[],l0=todos[0],I=new Map(todos.map(l=>[l,inf(l)])),pc=l=>Math.round(l.pos*100/Math.max(1,I.get(l).n-1));
 await contarAudios(todos);const h=new Date().getHours(),topo=el('div','',0,'topo');topo.append(el('small',h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'),el('h2',l0?'O que vamos ler hoje?':'Bem-vindo ao seu leitor'));tela.push(topo);
 if(!matchMedia('(display-mode: standalone)').matches){const b=el('div','',0,'banner'),t=el('div'),ic=ico('down');t.append(el('b','Instale o app'),el('span','Tela cheia e leitura offline.'));b.append(ic,t,el('button','Instalar',instalarApp,'pri sm'));tela.push(b)}
 tela.push(...widgetsMetas());
 if(l0){const c=el('button','',()=>abrir(l0),'heroi'),hl=el('div','',0,'hl'),pr=el('progress'),hp=el('span','',0,'hp');pr.max=Math.max(1,I.get(l0).n-1);pr.value=l0.pos;hp.append(ico('play'),'Continuar');
  hl.append(el('small','Continuar lendo'),el('b',l0.titulo),el('span',`Página ${I.get(l0).pag} de ${l0.paginas} · faltam ${dur(I.get(l0).chars-I.get(l0).antes)}`,0,'sub'),pr,hp);c.append(hl,capaEl(l0));tela.push(c)}
  
 const imp=el('button','',()=>$('arq').click(),'drop'),ii=ico('file');imp.append(ii,el('b','Importar PDF'),el('span','Toque aqui ou arraste um arquivo',0,'sub'));tela.push(imp);
 if(!l0)tela.push(el('p','Seu PDF fica guardado só no seu aparelho. Depois é só tocar em ▶ para ouvir com uma voz natural.',0,'vazio'));
if(l0){const t=el('div','',0,'sec-t');t.append(el('h3','Seus livros'),el('span',`${todos.length} ${todos.length>1?'livros':'livro'}`,0,'sub'));tela.push(t);const g=el('div','',0,'grade');
  todos.forEach(l=>{const d=el('div','',0,'livro'),c=el('button','',()=>abrir(l),'capa'),fio=el('div','',0,'fio'),s=el('span');c.append(capaEl(l));c.setAttribute('aria-label',l.titulo);s.style.width=pc(l)+'%';fio.append(s);
   const ac=el('div','',0,'ac'),lx=el('button','',async()=>{if(!await confirmarExclusao(l))return;try{await excluirLivro(l.id)}catch(e){return alert('Não consegui excluir: '+(e?.message||e))}aviso('Livro excluído');estante()},'lixo');
   lx.append(ico('trash'));lx.title='Excluir livro';lx.setAttribute('aria-label','Excluir '+l.titulo);ac.append(chipOffline(l),lx);
   d.append(c,el('b',l.titulo),fio,el('div',`${pc(l)}% · ${dur(I.get(l).chars)} · ${tamanho(I.get(l).chars+(l.capa?.length||0))}`),ac);g.append(d)});tela.push(g)}
   tela.forEach((e,k)=>e.style.animationDelay=k*60+'ms');
 $('texto').replaceChildren(...tela);
 todos.filter(l=>!l.capa&&!l.capaWeb&&!l.capaTentou).forEach(l=>buscarCapa(l).then(()=>{if(l.capaWeb&&!livro)estante()}));
}
