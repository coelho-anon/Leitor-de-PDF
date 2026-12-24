'use strict';
/* ---------- vozes ---------- */
function pedir(msg,aviso){
 if(!w){w=new Worker('voz.js',{type:'module'});w.onmessage=({data:d})=>{const e=esperas[d.id];if(!e)return;if('pct' in d)return e.aviso?.(d.pct);delete esperas[d.id];d.erro?e.no(Error(d.erro)):e.ok(d.ok)};
  w.onerror=()=>{Object.values(esperas).forEach(e=>e.no(Error('A voz natural não carregou')));w=null}}
 return new Promise((ok,no)=>{esperas[++n]={ok,no,aviso};w.postMessage({...msg,id:n})});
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
 return baixando[id]??=pedir({baixar:true,voz:id},p=>cbs[id]?.forEach(f=>f?.(p))).then(()=>{baixadas.push(id);navigator.storage?.persist?.();atualizarArmazenamento();guardarMotor()}).finally(()=>{delete baixando[id];delete cbs[id]})};
const aparelho=()=>speechSynthesis.getVoices().filter(v=>/^(pt|en|es)/.test(v.lang));
const rotulo=()=>{$('vozNome').textContent=VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'Voz'};
const resumoVoz=()=>`${baixadas.filter(x=>x in VOZES).length} de ${Object.keys(VOZES).length} baixadas · em uso: ${VOZES[voz]?.n||aparelho().find(v=>v.voiceURI===voz)?.name||'—'}`;
/* voz do aparelho para o idioma: prefere as que funcionam no próprio aparelho (instantâneas, sem rede) */
const melhorAparelho=lg=>aparelho().filter(v=>v.lang.startsWith(lg)).sort((a,b)=>(b.localService===true)-(a.localService===true))[0]?.voiceURI||null;
/* modo da voz padrão: 'aparelho' ou 'natural' */
const modoAtual=()=>(voz in VOZES?'natural':'aparelho');
function usarModo(m){
 const lg=livro?.lang||'pt';
 if(m==='aparelho'){const id=melhorAparelho(lg);if(id)setVoz(id);else aviso('Este aparelho não tem voz instalada para este idioma',2600);return}
 const id=Object.keys(VOZES).find(x=>VOZES[x].l===lg&&baixadas.includes(x))||Object.keys(VOZES).find(x=>VOZES[x].l===lg)||'pt_BR-faber-medium';
 setVoz(id);
}
function escolherVoz(forcar){
 const lg=livro?.lang||'pt',ap=aparelho(),lingua=v=>VOZES[v]?.l||ap.find(x=>x.voiceURI===v)?.lang.slice(0,2),existe=v=>v in VOZES||ap.some(x=>x.voiceURI===v);
 let esc=localStorage.voz;
 if(!existe(esc)||(forcar&&livro&&lingua(esc)!==lg))esc=melhorAparelho(lg)||Object.keys(VOZES).find(id=>VOZES[id].l===lg&&baixadas.includes(id))||Object.keys(VOZES).find(id=>VOZES[id].l===lg)||esc;
 voz=esc||'pt_BR-faber-medium';rotulo();refrescar();agendarPre();
}
function setVoz(id){voz=id;localStorage.voz=id;prox=new Map();rotulo();refrescar();agendarPre();if(tocando)falar()}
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
