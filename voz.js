import * as tts from './piper-tts-web.js';
const HF='https://huggingface.co/diffusionstudio/piper-voices',rede=self.fetch.bind(self);
// Procura primeiro a voz hospedada no próprio site (pasta vozes/); só usa o Hugging Face se ela não existir.
// O nome do arquivo não leva parâmetros (?download=true etc.). 404, erro de rede ou resposta HTML (página de erro do host) caem no Hugging Face.
self.fetch=async(u,o)=>{const s=String(u.url||u);if(s.startsWith(HF)){try{const r=await rede('vozes/'+s.split('?')[0].split('#')[0].split('/').pop());if(r.ok&&!/text\/html/i.test(r.headers.get('content-type')||''))return r}catch{}}return rede(u,o)};
let atual,fila=Promise.resolve();
onmessage=({data:d})=>{fila=fila.then(async()=>{try{
 if(d.baixar){await tts.download(d.voz,p=>postMessage({id:d.id,pct:p.total?Math.min(100,Math.round(p.loaded*100/p.total)):-1}));
  if(!(await tts.stored()).includes(d.voz))throw Error('O navegador não conseguiu guardar a voz. Verifique o espaço livre.');postMessage({id:d.id,ok:true})}
 else if(d.remover){await tts.remove(d.voz);if(atual===d.voz){atual=null;tts.TtsSession._instance=null}postMessage({id:d.id,ok:true})}
 else if(d.lista)postMessage({id:d.id,ok:await tts.stored()});
 else{if(atual!==d.voz){tts.TtsSession._instance=null;atual=d.voz}const b=await tts.predict({text:d.texto,voiceId:d.voz}),s=tts.TtsSession._instance;postMessage({id:d.id,ok:b,st:s&&{...s.stats,...s.info}})}
}catch(e){atual=null;tts.TtsSession._instance=null;postMessage({id:d.id,erro:String(e.message||e)})}})};
