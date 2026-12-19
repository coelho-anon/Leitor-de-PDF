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
