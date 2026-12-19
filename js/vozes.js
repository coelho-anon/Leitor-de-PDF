'use strict';
/* ---------- vozes ---------- */
/* motores de voz (Workers). Um só por padrão. Um segundo só em aparelho forte (6 GB de RAM e 6 núcleos; o Chrome Android informa isso)
   e só enquanto há download: cada motor guarda um modelo na memória, então o segundo não pode existir em celular fraco. */
const PARALELO=navigator.deviceMemory>=6&&navigator.hardwareConcurrency>=6;
const motores=[];
/* diagnóstico: ligado em Configurações > Outras configurações (ou com ?diag no endereço). Mostra no canto da tela quanto a geração da voz demora (RTF menor que 1 = gera mais rápido do que a fala) */
const diagVoz=(()=>{const h=[];let box;
 const liga=()=>{try{return localStorage.diag==='1'||/[?&]diag\b/.test(location.search)}catch{return false}};
 return s=>{if(!liga()){box?.remove();box=null;return}if(!s.seg)return;h.push((s.fon+s.inf)/1000/s.seg);if(h.length>10)h.shift();
  box??=Object.assign(document.body.appendChild(document.createElement('div')),{style:'position:fixed;left:6px;bottom:70px;z-index:99999;font:11px/1.3 monospace;background:#000c;color:#0f0;padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre'});
  box.textContent=`isolado:${s.iso} threads:${s.threads}\nfonemas ${Math.round(s.fon)}ms · modelo ${Math.round(s.inf)}ms\náudio ${s.seg.toFixed(1)}s · ${s.chars} car\nRTF ${h.at(-1).toFixed(2)} (média ${(h.reduce((a,b)=>a+b)/h.length).toFixed(2)})`}})();
function novoMotor(){
 const m=new Worker('voz.js',{type:'module'});m.pend=0;
 m.onmessage=({data:d})=>{const e=esperas[d.id];if(!e)return;if('pct' in d)return e.aviso?.(d.pct);if(d.st)diagVoz(d.st);delete esperas[d.id];m.pend--;d.erro?e.no(Error(d.erro)):e.ok(d.ok)};
 m.onerror=()=>{Object.values(esperas).forEach(e=>e.no(Error('A voz natural não carregou')));motores.splice(motores.indexOf(m),1)};
 return m;
}
/* lane 'dl' = download (pode usar o segundo motor); sem lane = leitura (usa o motor menos ocupado) */
function pedir(msg,aviso,lane){
 if(!motores.length)motores.push(novoMotor());
 let alvo=motores.reduce((a,b)=>b.pend<a.pend?b:a);
 if(lane==='dl'&&PARALELO&&motores.length<2&&alvo.pend>0){motores.push(novoMotor());alvo=motores[1]}
 alvo.pend++;
 return new Promise((ok,no)=>{esperas[++n]={ok,no,aviso};alvo.postMessage({...msg,id:n})});
}
const baixando={},cbs={},prog={};
/* depois de uma voz baixar, guarda também o motor (vendor/) para a leitura funcionar sem internet; o service worker põe cada resposta no cache */
const MOTOR=['vendor/ort/ort.wasm.min.js','vendor/piper/piper_phonemize.wasm','vendor/piper/piper_phonemize.data'];
async function guardarMotor(){
 try{await Promise.all(MOTOR.map(async u=>{const r=await fetch(u);if(r.ok)await r.arrayBuffer()}))}catch{}
 atualizarArmazenamento();
 /* um aquecimento: o próprio motor pede os arquivos que faltam (por exemplo o .wasm do onnxruntime que este aparelho usa) e eles vão para o cache */
 if(!tocando&&!gerando)pedir({texto:'Ok.',voz:voz in VOZES&&baixadas.includes(voz)?voz:baixadas.find(x=>x in VOZES)}).catch(()=>{});
}
const garantir=(id,cb)=>{if(baixadas.includes(id))return Promise.resolve();(cbs[id]??=[]).push(cb);
 return baixando[id]??=pedir({baixar:true,voz:id},p=>cbs[id]?.forEach(f=>f?.(p)),'dl').then(()=>{baixadas.push(id);navigator.storage?.persist?.();atualizarArmazenamento();guardarMotor()}).finally(()=>{delete baixando[id];delete cbs[id]})};
const aparelho=()=>speechSynthesis.getVoices().filter(v=>/^(pt|en|es)/.test(v.lang));
const rotulo=()=>{$('vozNome').textContent=VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'Voz'};
const resumoVoz=()=>`${baixadas.filter(x=>x in VOZES).length} de ${Object.keys(VOZES).length} baixadas · em uso: ${VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'—'}`;
function escolherVoz(forcar){
 const lg=livro?.lang||'pt',ap=aparelho(),lingua=v=>VOZES[v]?.l||ap.find(x=>x.voiceURI===v)?.lang.slice(0,2),existe=v=>v in VOZES||ap.some(x=>x.voiceURI===v);
 let esc=localStorage.voz;
 if(!existe(esc)||(forcar&&livro&&lingua(esc)!==lg))esc=Object.keys(VOZES).find(id=>VOZES[id].l===lg&&baixadas.includes(id))||ap.find(v=>v.lang.startsWith(lg))?.voiceURI||Object.keys(VOZES).find(id=>VOZES[id].l===lg)||esc;
 voz=esc||'pt_BR-faber-medium';rotulo();refrescar();agendarPre();
}
function setVoz(id){voz=id;localStorage.voz=id;prox=new Map();rotulo();refrescar();agendarPre();aquecerVoz();if(tocando)falar()}
speechSynthesis.onvoiceschanged=()=>escolherVoz();
const pintar=id=>{const p=prog[id];document.querySelectorAll(`[data-v="${CSS.escape(id)}"]`).forEach(c=>{const t=c.querySelector('.pct'),b=c.querySelector('.pbar');if(t)t.textContent=p<0?'Preparando…':p+'%';if(b){b.classList.toggle('ind',p<0);b.firstChild.style.width=p<0?'':p+'%'}});ui()};
function agora(){if(!livro)return;const a=$('agora'),p=prog[ocupId];
 a.classList.toggle('sk1',false);a.classList.toggle('pct',!!ocupado);$('agoraT').textContent=ocupado||livro.frases[i].t;
 const b=$('agoraP');b.classList.toggle('ind',!(p>=0));b.firstChild.style.width=p>=0?p+'%':''}
async function obter(id){
 if(baixadas.includes(id))return;
 const e=await estimar();if(e?.quota&&e.quota-e.usage<150*MB&&!confirm('Pode não haver espaço suficiente para baixar esta voz (63 MB). Continuar?'))throw CANCELADO;
 prog[id]=-1;ocupId=id;ocupado='Baixando voz…';refrescar();agora();
 try{await garantir(id,p=>{prog[id]=p;ocupado='Baixando voz… '+(p<0?'':p+'%');pintar(id);agora()})}
 finally{delete prog[id];ocupado='';refrescar();agora();agendarPre()}}
async function baixarVoz(id){try{await obter(id);aviso('Voz pronta: '+VOZES[id].n);return true}catch(e){if(!e.cancelado)alert(e.message);return false}}
const hue=s=>[...s].reduce((a,c)=>a+c.charCodeAt(0),0)*7%360;
