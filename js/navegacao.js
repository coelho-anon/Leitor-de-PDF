'use strict';
/* botão voltar do aparelho: dentro de um livro ou tela interna volta para a estante; na estante pergunta antes de sair */
let sairOk=false;history.pushState({app:1},'');
let ultVolta=0,saidaAte=0,saidaTm=0;
const msgSair=()=>(filaDl.some(j=>!j.cancel)?'Há downloads em andamento e eles vão parar. ':'')+'Você pode voltar a ler quando quiser.';
function pedeSaida(){
 const d=$('dSair'),p=d.querySelector('p'),t=Date.now();
 if(t-ultVolta<400)return;ultVolta=t;            /* o mesmo toque pode chegar por popstate e cancel */
 if(!d.open){p.textContent=msgSair();d.showModal();return}
 if(t<saidaAte){sairOk=true;fecha(d);history.back();return}
 p.textContent='Aperte novamente para sair';saidaAte=t+2500;
 clearTimeout(saidaTm);saidaTm=setTimeout(()=>{if(d.open&&Date.now()>=saidaAte)p.textContent=msgSair()},2600);
}
addEventListener('popstate',()=>{
 if(sairOk){history.back();return}
 if(!$('voltar').hidden){$('voltar').click();history.pushState({app:1},'');return}
 history.pushState({app:1},'');
 pedeSaida();
});
$('dSair').addEventListener('cancel',e=>{e.preventDefault();pedeSaida()});
$('sairOk').onclick=()=>{sairOk=true;fecha($('dSair'));history.back()};
const setVel=v=>{vel=v;try{localStorage.vel=v}catch{}document.querySelectorAll('.vel').forEach(b=>{b.textContent=vel+'x';b.animate([{opacity:.2},{opacity:1}],{duration:200})});tempos();if(tocando){audio.playbackRate=vel;if(!(voz in VOZES))falar()}document.querySelectorAll('#cfgVels button').forEach(b=>{const on=parseFloat(b.dataset.v)===vel;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})};
const velClk=()=>{const l=[1,1.25,1.5,2,.75];setVel(l[(l.indexOf(vel)+1)%l.length])};
document.querySelectorAll('.vel').forEach(b=>{b.onclick=velClk;b.textContent=vel+'x'});
document.querySelectorAll('.prog').forEach(p=>{p.oninput=()=>p.style.setProperty('--p',(p.value-p.min)*100/(p.max-p.min)+'%');p.onchange=()=>ir(+p.value)});
/* janela flutuante: ir para a página */
const passo=d=>{const v=Math.min(livro.paginas,Math.max(1,(+$('pgNum').value||pg)+d));$('pgNum').value=$('pgRange').value=v};
$('capPill').onclick=()=>{const t=livro.paginas;$('pgNum').max=$('pgRange').max=t;$('pgNum').value=$('pgRange').value=pg;$('pgInfo').textContent=`de ${t} páginas`;
 $('pgLivro').textContent=`Livro: ${Math.round(i*100/Math.max(1,livro.frases.length-1))}% concluído · faltam ${dur(soma(livro.frases.slice(i)))}`;$('dPag').showModal();$('pgNum').select()};
$('pgRange').oninput=()=>$('pgNum').value=$('pgRange').value;
$('pgNum').oninput=()=>{const v=+$('pgNum').value;if(v>=1&&v<=livro.paginas)$('pgRange').value=v};
$('pgMenos').onclick=()=>passo(-1);$('pgMais').onclick=()=>passo(1);
function irPag(){const v=Math.round(+$('pgNum').value);if(!(v>=1&&v<=livro.paginas)){const e=$('pgNum');e.classList.remove('err');void e.offsetWidth;e.classList.add('err');return}
 let k=livro.frases.findIndex(f=>f.p>=v);if(k<0)k=livro.frases.length-1;fecha($('dPag'));ir(k)}
$('pgIr').onclick=irPag;$('pgNum').onkeydown=e=>{if(e.key==='Enter')irPag()};
/* janela de voz */
$('dVoz').addEventListener('close',pararAmostra);
const abrirVozes=()=>{$('vozPainel').replaceChildren(painel(()=>setTimeout(()=>fecha($('dVoz')),400)));$('dVoz').showModal()};$('vozBtn').onclick=abrirVozes;$('vozMini').onclick=e=>{e.stopPropagation();abrirVozes()};
