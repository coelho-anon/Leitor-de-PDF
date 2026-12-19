'use strict';
/* gerenciar o que ocupa espaço: abre logo abaixo da própria categoria, sem janela extra */
async function preencherGer(cls,p){
 const tok=p._tok=(p._tok||0)+1;
 const linha=(nome,sub,rot,fn)=>{const r=el('div','',0,'gitem'),tt=el('div'),lx_=el('button','',fn,'lixo');tt.append(el('b',nome),el('small',sub));lx_.append(ico('trash'));lx_.title=rot;lx_.setAttribute('aria-label',rot+' '+nome);r.append(tt,lx_);return r};
 const txt=m=>el('p',m,0,'sub');
 const itens=[];
 if(cls==='c1'){
  itens.push(txt('Remover uma voz apaga o arquivo do aparelho. Para ouvir sem internet com ela de novo, será preciso baixá-la outra vez.'));
  const ids=Object.keys(VOZES).filter(id=>baixadas.includes(id));
  if(!ids.length)itens.push(txt('Nenhuma voz baixada.'));
  ids.forEach(id=>itens.push(linha(VOZES[id].n,(id===voz?'em uso · ':'')+'cerca de 63 MB','Remover',async()=>{
   if(!confirm('Remover a voz '+VOZES[id].n+' do aparelho?'))return;
   await pedir({remover:true,voz:id});baixadas=baixadas.filter(v=>v!==id);aviso('Voz removida');await atualizarArmazenamento()})));
 }else if(cls==='c3'){
  itens.push(txt('Apagar o áudio libera espaço. As frases deixam de estar prontas para ouvir offline, mas o livro e as marcações continuam no aparelho.'));
  const livros=(await op('readonly',s=>s.getAll()))||[];
  const com=livros.map(l=>({l,n:Object.keys(audioSet).filter(k=>k.startsWith(l.id+'|')).reduce((a,k)=>a+audioSet[k].size,0)})).filter(o=>o.n>0);
  if(!com.length)itens.push(txt('Nenhum livro com áudio offline.'));
  com.forEach(({l,n})=>itens.push(linha(l.titulo,n+' frases em áudio','Apagar áudio',async()=>{
   if(!confirm('Apagar o áudio offline de “'+l.titulo+'”? O livro continua no aparelho.'))return;
   filaDl.forEach(j=>{if(j.lid===l.id)j.cancel=true});
   await tx('audios','readwrite',s=>s.delete(IDBKeyRange.bound(`${l.id}|`,`${l.id}|\uffff`)));
   for(const k of Object.keys(audioSet))if(k.startsWith(l.id+'|'))delete audioSet[k];
   for(const k of Object.keys(audioPr))if(k.startsWith(l.id+'|'))delete audioPr[k];
   aviso('Áudio apagado');await atualizarArmazenamento()})));
 }else if(cls==='c2'){
  itens.push(txt('Excluir um livro apaga o livro, suas marcações, notas e áudio offline deste aparelho. Isso não pode ser desfeito.'));
  const livros=(await op('readonly',s=>s.getAll()))||[];
  if(!livros.length)itens.push(txt('Nenhum livro.'));
  livros.forEach(l=>itens.push(linha(l.titulo,(l.paginas||'?')+' páginas','Excluir',async()=>{
   if(!await confirmarExclusao(l))return;
   await excluirLivro(l.id);aviso('Livro excluído');await atualizarArmazenamento()})));
 }
 if(p._tok!==tok||!p.isConnected)return;
 p.replaceChildren(...itens);
}
/* confirmação de exclusão de livro (janela própria, no lugar do confirm do navegador) */
function confirmarExclusao(l){
 return new Promise(ok=>{const d=$('dExc');let sim=false;
  $('excT').textContent='Excluir “'+l.titulo+'”?';
  $('excP').textContent='O livro e todas as suas marcações e notas serão apagados deste aparelho. Isso não pode ser desfeito. Se quiser guardar uma cópia, exporte um backup antes.';
  $('excOk').onclick=()=>{sim=true;fecha(d)};
  d.addEventListener('close',()=>ok(sim),{once:true});d.showModal()})}
