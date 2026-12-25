'use strict';
/* painel de vozes (usado na tela inicial e na janela do player) */
/* amostra da voz: toca um trecho do livro aberto (ou uma frase padrão) antes de baixar o áudio do livro */
const AMOSTRA={pt:'Olá! Esta é uma amostra de como esta voz vai soar durante a leitura.',en:'Hello! This is a sample of how this voice will sound while you read.',es:'¡Hola! Esta es una muestra de cómo sonará esta voz durante la lectura.'};
let amostraAu=null,amostraUrl=null,amostraFala=false;
/* Cache das amostras: evita executar o Piper novamente para a mesma voz e frase. */
const cacheAmostras=new Map();
const botoesAmostra=id=>[...document.querySelectorAll('.ouvir-amostra')].filter(b=>b.dataset.v===id);
const marcaAmostra=(id,on,carrega)=>botoesAmostra(id).forEach(b=>{b.disabled=!!carrega;b.classList.toggle('on',!!on);b.classList.toggle('carregando',!!carrega);if(carrega){const d=el('span','',0,'dots');d.append(el('i'),el('i'),el('i'));b.replaceChildren(d)}else b.replaceChildren(ico(on?'pause':'play'))});
function pararAmostra(){
 if(amostraAu){amostraAu.onended=null;amostraAu.pause();amostraAu=null}
 if(amostraUrl){URL.revokeObjectURL(amostraUrl);amostraUrl=null}
 if(amostraFala){amostraFala=false;speechSynthesis.cancel()}
 document.querySelectorAll('.ouvir-amostra').forEach(b=>{b.classList.remove('on','carregando');b.disabled=false;b.replaceChildren(ico('play'))});
}
const trechoAmostra=lg=>{const f=livro?.frases?.[i];return f&&f.t.length>20&&(livro.lang||'pt')===lg?f.t.slice(0,160):(AMOSTRA[lg]||AMOSTRA.pt)};
function botaoAmostra(it){const b=el('button','',e=>{e.stopPropagation();ouvirAmostra(it)},'ib sm ouvir-amostra');b.dataset.v=it.id;b.append(ico('play'));b.setAttribute('aria-label','Ouvir amostra de '+it.nome);b.title='Ouvir amostra';return b}
async function ouvirAmostra(it){
 const estavaTocando=botoesAmostra(it.id).some(b=>b.classList.contains('on'));
 pararAmostra();if(estavaTocando)return;
 const lg=it.ap?(it.sub||'pt').slice(0,2):VOZES[it.id].l,texto=trechoAmostra(lg);
 marcaAmostra(it.id,false,true);
 try{
  if(it.ap){amostraFala=true;const u=new SpeechSynthesisUtterance(texto);u.voice=speechSynthesis.getVoices().find(x=>x.voiceURI===it.id)||null;u.lang=it.sub;u.onend=u.onerror=()=>pararAmostra();speechSynthesis.speak(u)}
  else{
   if(!baixadas.includes(it.id)&&!await baixarVoz(it.id)){marcaAmostra(it.id,false,false);return}
   const chave=it.id+'\n'+texto;
   let blob=cacheAmostras.get(chave);
   if(!blob){
    blob=await pedir({texto,voz:it.id});
    cacheAmostras.set(chave,blob);
    if(cacheAmostras.size>24)cacheAmostras.delete(cacheAmostras.keys().next().value);
   }
   amostraUrl=URL.createObjectURL(blob);amostraAu=new Audio(amostraUrl);amostraAu.onended=pararAmostra;await amostraAu.play();
  }
  marcaAmostra(it.id,true,false);
 }catch(e){pararAmostra();if(!e.cancelado)aviso('Não consegui tocar a amostra')}
}
const paineis=new Set();
const bandeira=lg=>{const s=el('span','',0,'bandeira');s.innerHTML=BANDEIRAS[lg]||'';return s};
const regiao=l=>{const r=(l.split(/[-_]/)[1]||'').toUpperCase();try{return r?new Intl.DisplayNames([IDIOMAS[IDIOMA]],{type:'region'}).of(r):LANG[l.slice(0,2)]}catch{return l}};
const itemAparelho=v=>({id:v.voiceURI,nome:v.name,sub:v.lang,ap:true,desc:regiao(v.lang)+(v.localService?' · sem internet':' · usa internet')});
function painel(aoEscolher){
 const box=el('div'),abas=el('div','',0,'vtabs'),ind=el('span','',0,'ind'),lista=el('div','',0,'vlista'),btns={},cache=new Map();const atual=el('div','',0,'voz-atual');box.append(atual,abas,lista);let aba=null,chave='',tr=0,sigAtual='';
 const grupos=new Map(),abertos=new Set([livro?.lang||'pt']);
 /* a voz em uso fica sempre no topo, em destaque */
 const pintaAtual=()=>{
  const n=VOZES[voz],a=aparelho().find(x=>x.voiceURI===voz);atual.hidden=!vozesPronto||(!n&&!a);if(atual.hidden)return;
  const it=n?{id:voz,nome:n.n,desc:n.d}:itemAparelho(a),lg=n?n.l:a.lang.slice(0,2),sig=voz+'|'+baixadas.includes(voz);
  if(sig===sigAtual)return;sigAtual=sig;
  const av=avatar(it.id,it.nome),inf=el('span','',0,'vi'),chips=el('span','',0,'etiq');av.append(bandeira(lg));
  chips.append(el('span',n?'Natural':'Do aparelho'));inf.append(el('small','Voz em uso',0,'rotulo'),el('b',it.nome),el('small',it.desc),chips);
  atual.replaceChildren(av,inf,botaoAmostra(n?it:{...it,sub:a.lang}));
 };
 const avatar=(id,nome)=>{const a=el('span',nome[0],0,'av');a.style.background=`linear-gradient(135deg,hsl(${hue(id)} 55% 50%),hsl(${(hue(id)+40)%360} 55% 38%))`;return a};
 const escolher=id=>{setVoz(id);aoEscolher?.()};
 /* indicador deslizante das abas */
 const posInd=()=>{const b=btns[aba];if(!b||!b.offsetWidth)return;const pronto=ind.dataset.ok;ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`;
  if(!pronto){ind.dataset.ok=1;requestAnimationFrame(()=>requestAnimationFrame(()=>ind.classList.add('pronto')))}};
 new ResizeObserver(posInd).observe(abas);
 const sincAbas=ordem=>{const k=ordem.join();if(k!==chave){chave=k;for(const x in btns)delete btns[x];abas.replaceChildren(ind,...ordem.map(x=>btns[x]=el('button',x==='ap'?'Aparelho':LANG[x],()=>trocar(x))))}
  for(const x in btns)btns[x].classList.toggle('on',x===aba);posInd()};
 /* troca de aba: some, ajusta a altura e reaparece */
 const trocar=x=>{if(x===aba)return;aba=x;const t=++tr,h0=lista.offsetHeight;sincAbas([...Object.keys(btns)]);
  lista.style.height=h0+'px';lista.classList.add('tr','out');
  setTimeout(()=>{if(t!==tr)return;box.refresh(true);lista.style.height='auto';const h1=lista.offsetHeight;lista.style.height=h0+'px';void lista.offsetHeight;lista.style.height=h1+'px';lista.classList.remove('out');
   setTimeout(()=>{if(t!==tr)return;lista.style.height='';lista.classList.remove('tr','anima')},520)},180)};
 /* conteúdo da direita de cada cartão, conforme o estado */
 const montarVs=(c,it)=>{const vs=c._vs,ok=it.ap||baixadas.includes(it.id),p=prog[it.id],uso=voz===it.id;vs.replaceChildren();
  c.querySelector('.pg')?.remove();c._av.classList.toggle('sk',p!==undefined);
  if(p!==undefined){const pgw=el('div','',0,'pg'),row=el('div','',0,'row'),bar=el('div','',0,'pbar'+(p<0?' ind':'')),sp=el('span');row.append(el('span','Baixando voz…'),el('b',p<0?'Preparando…':p+'%',0,'pct'));if(p>=0)sp.style.width=p+'%';bar.append(sp);pgw.append(row,bar);c.append(pgw);return}
  const ouv=botaoAmostra(it);if(uso){vs.append(el('span','✓ Em uso',0,'uso'),ouv);return}
  if(it.ap){vs.append(ouv,el('button','Usar',0,'sec sm'));return}
  if(ok){vs.append(ouv);const t=el('button','',async e=>{e.stopPropagation();if(!confirm('Remover a voz '+it.nome+' do aparelho?'))return;await pedir({remover:true,voz:it.id});baixadas=baixadas.filter(x=>x!==it.id);refrescar();atualizarArmazenamento()},'ib sm');t.append(ico('trash'));t.setAttribute('aria-label','Remover voz');vs.append(t,el('button','Usar',0,'sec sm'))}
  else{const b=el('button','',async e=>{e.stopPropagation();if(await baixarVoz(it.id)){setVoz(it.id);aoEscolher?.()}},'sec sm');b.append(ico('down'),'Baixar · 63 MB');vs.append(ouv,b)}};
 const cartao=(it,k)=>{const ch=aba+'|'+it.id;let c=cache.get(ch);
  if(!c){c=el('div','',0,'vc');c.dataset.v=it.id;const inf=el('span','',0,'vi'),vs=el('span','',0,'vs');c._av=avatar(it.id,it.nome);c._vs=vs;inf.append(el('b',it.nome),el('small',it.desc||it.sub));c.append(c._av,inf,vs);cache.set(ch,c)}
  c.style.setProperty('--k',Math.min(k,9));
  const ok=it.ap||baixadas.includes(it.id),p=prog[it.id],sig=[ok,p!==undefined,voz===it.id].join();
  c.classList.toggle('sel',voz===it.id);c.onclick=ok&&p===undefined?()=>escolher(it.id):null;
  if(c._sig!==sig){c._sig=sig;montarVs(c,it)}return c};
 /* vozes do aparelho: um cartão expansível por idioma */
 const grupo=(lg,vozesLg)=>{let g=grupos.get(lg);
  if(!g){g=el('div','',0,'vg');const t=el('button','',()=>{const on=!abertos.has(lg);abertos[on?'add':'delete'](lg);g.classList.toggle('aberto',on);t.setAttribute('aria-expanded',on);g._c.inert=!on},'vg-t'),x=el('span'),c=el('div','',0,'vg-c'),cx=el('div'),p=el('div','',0,'vg-p'),seta=ico('chev');seta.className='vg-seta';
   g._n=el('small');g._t=t;g._c=c;g._p=p;x.append(el('b',LANG[lg]),g._n);t.append(bandeira(lg),x,seta);cx.append(p);c.append(cx);g.append(t,c);grupos.set(lg,g)}
  const on=abertos.has(lg);g.classList.toggle('aberto',on);g._t.setAttribute('aria-expanded',on);g._c.inert=!on;
  g.classList.toggle('tem',vozesLg.some(v=>v.voiceURI===voz));
  const q=vozesLg.length===1?'1 voz':vozesLg.length+' vozes';if(g._q!==q){g._q=q;g._n.textContent=q}
  const nos=vozesLg.map((v,k)=>cartao(itemAparelho(v),k));
  if(g._p.children.length!==nos.length||nos.some((n,k)=>g._p.children[k]!==n))g._p.replaceChildren(...nos);
  return g};
 box.refresh=anim=>{
  const ap=aparelho(),lg=livro?.lang||'pt',ordem=[lg,...Object.keys(LANG).filter(x=>x!==lg)];if(ap.length)ordem.push('ap');
  if(!aba||!ordem.includes(aba))aba=VOZES[voz]?.l||(ap.some(v=>v.voiceURI===voz)?'ap':ordem[0]);
  sincAbas(ordem);
  if(!vozesPronto){if(!lista.querySelector('.vsk')){const s=el('div','',0,'vsk');s.append(sk('100%','68px'),sk('100%','68px'));lista.replaceChildren(s)}return}
  pintaAtual();
  const itens=aba==='ap'?[]:Object.entries(VOZES).filter(([,v])=>v.l===aba).map(([id,v])=>({id,nome:v.n,sub:`${v.d} · Qualidade ${QUAL[id.split('-').pop()]}`}));
  const nos=aba==='ap'?[lg,...Object.keys(LANG).filter(x=>x!==lg)].map(x=>[x,ap.filter(v=>v.lang.startsWith(x))]).filter(([,v])=>v.length).map(([x,v])=>grupo(x,v)):itens.map(cartao);
  lista.classList.toggle('anima',!!anim);
  if(lista.children.length!==nos.length||nos.some((n,k)=>lista.children[k]!==n))lista.replaceChildren(...nos);
  itens.forEach(it=>{if(prog[it.id]!==undefined)pintar(it.id)});
 };
 paineis.add(box);box.refresh(true);return box;
}
function refrescar(){for(const p of paineis){if(p.isConnected)p.refresh();else paineis.delete(p)}const s=$('vsub');if(s)s.textContent=resumoVoz();atualizarOffline()}
