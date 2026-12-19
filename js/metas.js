'use strict';
/* ---------- tela inicial ---------- */
async function instalarApp(){
 if(instalar){instalar.prompt();await instalar.userChoice.catch(()=>{});instalar=null;return}
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);$('infoT').textContent='Instalar o app';
 $('infoP').textContent=ios?'No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.':'No menu do navegador (⋮), toque em “Instalar app” ou “Adicionar à tela inicial”.';$('info').showModal()}
/* widget da meta principal ativa: a fonte de dados das metas entra na etapa 3 */
/* ---------- metas de leitura ---------- */
const hojeISO=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const diaAnterior=k=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()-1);return hojeISO(d)};
const dataBR=s=>s.split('-').reverse().join('/');
const lerJSON=(k,v)=>{try{return JSON.parse(localStorage[k])??v}catch{return v}};
const gravarJSON=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch{}};
const contagem=()=>Object.assign({livros:0,paginas:0},lerJSON('contagem',{}));
const contar=(tipo,n)=>{const c=contagem();c[tipo]+=n;gravarJSON('contagem',c)};
const diario=()=>lerJSON('diario',{});
const diaDe=k=>diario()[k]||{p:0,ms:0};
function contarDia(campo,n){const d=diario(),k=hojeISO();d[k]=d[k]||{p:0,ms:0};d[k][campo]+=n;gravarJSON('diario',d)}
/* páginas contam na primeira vez que a leitura chega a elas; livro conta ao chegar à última frase */
const lidasDe=l=>{if(l._lid)return l._lid;let a=lerJSON('lidas:'+l.id,null);if(!a){a=[];for(let p=1;p<(l.maxPag||0);p++)a.push(p);gravarJSON('lidas:'+l.id,a)}return l._lid=a};
/* uma página só conta quando a leitura passa por ela em sequência (avanço de até 3 páginas); pular por capítulo ou barra não conta, e reler não conta duas vezes */
function progressoLeitura(){
 if(!livro)return;
 const lid=lidasDe(livro),tem=new Set(lid);
 const marcar=p=>{if(p>=1&&!tem.has(p)){tem.add(p);lid.push(p);contar('paginas',1);contarDia('p',1);gravarJSON('lidas:'+livro.id,lid)}};
 if(livro._ant===undefined)livro._ant=pg;
 const d=pg-livro._ant;
 if(d>=1&&d<=3)for(let p=livro._ant;p<pg;p++)marcar(p);
 livro._ant=pg;livro.maxPag=Math.max(livro.maxPag||0,pg);
 /* livro conta ao chegar ao fim tendo lido pelo menos 60% das páginas */
 if(i>=livro.frases.length-1){marcar(pg);if(!livro.lido&&tem.size>=Math.max(1,Math.floor((livro.paginas||1)*.6))){livro.lido=true;contar('livros',1)}}
}
/* tempo de leitura: conta enquanto o áudio toca ou o cronômetro está rodando */
let ultTick=Date.now(),pendMs=0;
const fluxoAtivo=()=>tocando||CR.run;
setInterval(()=>{const a=Date.now(),d=Math.min(5000,a-ultTick);ultTick=a;if(fluxoAtivo())pendMs+=d;if(pendMs>=10000||(!fluxoAtivo()&&pendMs)){contarDia('ms',pendMs);pendMs=0}},1000);
addEventListener('pagehide',()=>{if(pendMs){contarDia('ms',pendMs);pendMs=0}});
const diaAtivo=k=>{const x=diaDe(k);return x.p>0||x.ms>=60000};
function sequenciaLeitura(){let k=hojeISO(),n=0;if(!diaAtivo(k))k=diaAnterior(k);while(diaAtivo(k)){n++;k=diaAnterior(k)}return n}
const metasLista=()=>lerJSON('metas',[]);
const salvarMetas=l=>gravarJSON('metas',l);
const ehDiaria=m=>m.kind==='diaria';
const unidadeDe=m=>ehDiaria(m)?(m.tipo==='minutos'?'min':'págs'):(m.tipo==='livros'?'livros':m.tipo==='minutos'?'min':'páginas');
const valorDia=(m,x)=>m.tipo==='minutos'?Math.floor(x.ms/60000):x.p;
function feitoDe(m){if(ehDiaria(m))return valorDia(m,diaDe(hojeISO()));if(m.tipo==='minutos'){const d=diario();let ms=0;for(const k in d)if(k>=(m.criada||''))ms+=d[k].ms||0;return Math.floor(ms/60000)}return Math.max(0,(contagem()[m.tipo]||0)-(m.base||0))}
const estadoDe=m=>{if(m.encerrada)return 'encerrada';if(ehDiaria(m))return 'ativa';const f=feitoDe(m);return f>=m.objetivo?'concluida':m.prazo&&m.prazo<hojeISO()?'vencida':'ativa'};
const diasAte=prazo=>Math.round((new Date(prazo+'T12:00:00')-new Date(hojeISO()+'T12:00:00'))/864e5)+1;
/* linha de ritmo: o que fazer hoje para cumprir a meta */
function linhaDia(m){
 const est=estadoDe(m);
 if(est==='encerrada')return 'Meta arquivada';
 if(ehDiaria(m)){const v=valorDia(m,diaDe(hojeISO())),un=m.tipo==='minutos'?'min':'págs';return v>=m.objetivo?`Hoje: ${v} de ${m.objetivo} ${un} · cumprida`:`Hoje: ${v} de ${m.objetivo} ${un}`}
 if(est==='concluida')return 'Meta concluída';
 if(est==='vencida')return 'Prazo encerrado';
 const falta=Math.max(0,m.objetivo-feitoDe(m));
 if(!m.prazo)return `Faltam ${falta} ${unidadeDe(m)} · sem prazo`;
 const dias=Math.max(1,diasAte(m.prazo)),por=falta/dias;
 if(m.tipo==='livros')return por<1?`Ritmo: 1 livro a cada ${Math.ceil(1/por)} dias`:`Ritmo: ${Math.ceil(por)} livros por dia`;
 const min=m.tipo==='minutos',un=min?'min':'págs',precisa=Math.ceil(por),hojeV=min?Math.floor(diaDe(hojeISO()).ms/60000):diaDe(hojeISO()).p,resta=Math.max(0,precisa-hojeV);
 return resta?`Hoje: ${min?'ler mais':'ler mais'} ${resta} ${un} · ${precisa} por dia`:`Meta de hoje cumprida · ${precisa} por dia`;
}
const detalheMeta=m=>ehDiaria(m)?`${m.objetivo} ${m.tipo==='minutos'?'min':'págs'} por dia`:`${m.objetivo} ${unidadeDe(m)}${m.prazo?' até '+dataBR(m.prazo):' · sem prazo'}`;
/* dias da semana atual (domingo a sábado) */
function semanaMeta(m){const hoje=new Date(),dom=new Date(hoje);dom.setDate(hoje.getDate()-hoje.getDay());const d=diario();
 return [...'DSTQQSS'].map((letra,j)=>{const x=new Date(dom);x.setDate(dom.getDate()+j);const k=hojeISO(x);return{letra,ok:valorDia(m,d[k]||{p:0,ms:0})>=m.objetivo,hoje:k===hojeISO()}})}
function sequenciaMeta(m){const d=diario(),ok=k=>valorDia(m,d[k]||{p:0,ms:0})>=m.objetivo;let k=hojeISO(),n=0;if(!ok(k))k=diaAnterior(k);while(ok(k)){n++;k=diaAnterior(k)}return n}
let metaEditId=null,mKind='fixa',mTipo='livros',mPrazoVal='';
const MED={
 fixa:{livros:{n:'Livros',ic:'book',un:'livros',presets:[1,3,6,12],passo:1},paginas:{n:'Páginas',ic:'file',un:'páginas',presets:[100,300,500,1000],passo:50},minutos:{n:'Minutos',ic:'clock',un:'minutos',presets:[60,300,600,1200],passo:30}},
 diaria:{paginas:{n:'Páginas',ic:'file',un:'págs por dia',presets:[5,10,20,30],passo:5},minutos:{n:'Minutos',ic:'clock',un:'min por dia',presets:[10,15,30,60],passo:5}}
};
const medAtual=()=>MED[mKind][mTipo];
const valObj=()=>Math.floor(+$('mObj').value)||0;
function nomeAuto(){const o=valObj();return !o?'':mKind==='diaria'?`Ler ${o} ${mTipo==='minutos'?'min':'págs'} por dia`:`Ler ${o} ${MED.fixa[mTipo].un}`}
function pintarChips(box,itens,atual,fn){box.replaceChildren(...itens.map(([v,txt,ic])=>{const b=el('button','',()=>fn(v),'mt-chip'+(v===atual?' on':''));b.type='button';if(ic)b.append(ico(ic));b.append(txt);return b}))}
function mudarKind(k){mKind=k;document.querySelectorAll('#mKindSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));if(!MED[k][mTipo])mTipo=k==='diaria'?'paginas':'livros';ajustarCamposMeta()}
const somaMeses=n=>{const d=new Date();d.setMonth(d.getMonth()+n);return hojeISO(d)};
function pintarPrazo(){
 const fim=hojeISO().slice(0,4)+'-12-31',fixos=['',somaMeses(1),somaMeses(3),fim];
 const custom=mPrazoVal==='custom'||!fixos.includes(mPrazoVal),atual=custom?'custom':mPrazoVal,dt=$('mPrazo').value;
 pintarChips($('mPrazoChips'),[['','Sem prazo'],[fixos[1],'1 mês'],[fixos[2],'3 meses'],[fim,'Fim do ano'],['custom',custom&&dt?dataBR(dt):'Escolher data','calendar']],atual,v=>{
  if(v==='custom'){mPrazoVal='custom';pintarPrazo();try{$('mPrazo').showPicker()}catch{$('mPrazo').focus()}}
  else{mPrazoVal=v;$('mPrazo').value='';pintarPrazo()}});
 $('mPrazo').hidden=!custom;
}
function ajustarCamposMeta(){
 const d=mKind==='diaria',M=MED[mKind],me=M[mTipo];
 $('mDica').textContent=d?'Constância: a mesma meta todo dia, com sequência de dias cumpridos.':'Fixa: um total a alcançar até uma data.';
 $('mLblObj').textContent=d?'Quanto por dia':'Quanto no total';
 pintarChips($('mMedida'),Object.entries(M).map(([k,v])=>[k,v.n,v.ic]),mTipo,k=>{mTipo=k;$('mObj').value='';ajustarCamposMeta()});
 $('mUn').textContent=me.un;
 pintarChips($('mPresets'),me.presets.map(n=>[n,String(n)]),valObj(),n=>{$('mObj').value=n;ajustarCamposMeta()});
 $('mPrazoWrap').hidden=d;
 if(!d)pintarPrazo();
 $('mNome').placeholder=nomeAuto()||'Ex.: Ler 12 livros';
}
$('mObj').oninput=ajustarCamposMeta;
$('mPrazo').onchange=()=>{mPrazoVal='custom';pintarPrazo()};
$('mMenos').onclick=()=>{$('mObj').value=Math.max(1,valObj()-medAtual().passo);ajustarCamposMeta()};
$('mMais').onclick=()=>{$('mObj').value=valObj()+medAtual().passo;ajustarCamposMeta()};
function abrirMetaDlg(m){
 metaEditId=m?m.id:null;
 $('mTit').textContent=m?'Editar meta':'Nova meta';
 $('mKindSeg').hidden=!!m;
 mKind=m&&ehDiaria(m)?'diaria':'fixa';
 mTipo=m?m.tipo:(mKind==='diaria'?'paginas':'livros');
 $('mNome').value=m?m.nome:'';
 $('mObj').value=m?m.objetivo:'';
 mPrazoVal=m?.prazo||'';$('mPrazo').value=m?.prazo||'';
 $('mInicial').checked=!!m?.inicial;
 $('mErro').hidden=true;
 mudarKind(mKind);
 $('dMeta').showModal();
}
function salvarMeta(){
 const diaria=mKind==='diaria',tipo=mTipo,obj=valObj(),pers=!diaria&&!$('mPrazo').hidden,prazo=diaria?'':(pers?$('mPrazo').value:mPrazoVal),quer=$('mInicial').checked;
 const nome=$('mNome').value.trim()||nomeAuto();
 const erro=!(obj>=1)?(diaria?'Defina uma meta diária maior que zero.':'Defina um objetivo maior que zero.'):pers&&!prazo?'Escolha a data do prazo.':prazo&&prazo<hojeISO()?'O prazo já passou.':'';
 if(erro){$('mErro').textContent=erro;$('mErro').hidden=false;return}
 const l=metasLista();
 if(quer)l.forEach(x=>{if(ehDiaria(x)===diaria)x.inicial=false});
 if(metaEditId){
  const m=l.find(x=>x.id===metaEditId);
  if(m){if(!ehDiaria(m)&&m.tipo!==tipo)m.base=contagem()[tipo]||0;Object.assign(m,{nome,tipo,objetivo:obj,prazo,inicial:quer})}
 }else{
  l.push({id:Date.now().toString(36),kind:diaria?'diaria':'fixa',nome,tipo,objetivo:obj,prazo,criada:hojeISO(),base:diaria?0:(contagem()[tipo]||0),inicial:quer});
 }
 salvarMetas(l);fecha($('dMeta'));aviso(metaEditId?'Meta atualizada':'Meta criada');telaMetas();
}
function alterarMeta(id,fn){const l=metasLista();const m=l.find(x=>x.id===id);if(!m)return;fn(m,l);salvarMetas(l);telaMetas()}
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
/* tela inicial: até uma meta fixa e uma constância, com o ritmo de hoje */
function widgetsMetas(){
 const l=metasLista().filter(m=>m.inicial&&estadoDe(m)==='ativa').sort((a,b)=>ehDiaria(a)-ehDiaria(b));
 if(!l.length){
  const c=el('div','',0,'mcard vazio');
  c.append(el('b','Nenhuma meta na tela inicial',0,'mw-nome'),el('span','Abra Metas e escolha até uma meta fixa e uma constância.',0,'mt-linha'),el('button','Abrir Metas',()=>telaMetas(),'sec sm'));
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
