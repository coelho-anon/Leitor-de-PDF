import * as tts from './piper-tts-web.js';
const voiceId='pt_BR-faber-medium';
onmessage=async({data:d})=>{try{
 if(d.baixar){await tts.download(voiceId,p=>postMessage({id:d.id,pct:p.total?Math.round(p.loaded*100/p.total):0}));await tts.predict({text:'Pronto.',voiceId});postMessage({id:d.id,ok:true})}
 else postMessage({id:d.id,ok:await tts.predict({text:d.texto,voiceId})});
}catch(e){postMessage({id:d.id,erro:String(e.message||e)})}};
