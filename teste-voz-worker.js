import * as tts from './piper-tts-web.js';

const HF='https://huggingface.co/diffusionstudio/piper-voices';
const rede=self.fetch.bind(self);

const extras={
  'pt_BR-jeff-medium':'pt/pt_BR/jeff/medium/pt_BR-jeff-medium.onnx',
  'pt_BR-helena-medium':'pt/pt_BR/helena/medium/pt_BR-helena-medium.onnx',
  'pt_BR-dii-medium':'pt/pt_BR/dii/medium/pt_BR-dii-medium.onnx',
  'es_ES-victor-medium':'es/es_ES/victor/medium/es_ES-victor-medium.onnx',
  'es_ES-creador-medium':'es/es_ES/creador/medium/es_ES-creador-medium.onnx',
  'es_ES-alba-medium':'es/es_ES/alba/medium/es_ES-alba-medium.onnx',
  'es_AR-daniela-medium':'es/es_AR/daniela/medium/es_AR-daniela-medium.onnx'
};
Object.assign(tts.PATH_MAP,extras);

const remote={
  'pt_BR-jeff-medium.onnx':'https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/jeff/medium/pt_BR-jeff-medium.onnx',
  'pt_BR-jeff-medium.onnx.json':'https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/jeff/medium/pt_BR-jeff-medium.onnx.json',
  'pt_BR-helena-medium.onnx':'https://huggingface.co/brunodbarros/piper-tts-pt_BR-helena-medium/resolve/main/pt_BR-helena-medium.onnx',
  'pt_BR-helena-medium.onnx.json':'https://huggingface.co/brunodbarros/piper-tts-pt_BR-helena-medium/resolve/main/pt_BR-helena-medium.onnx.json',
  'pt_BR-dii-medium.onnx':'https://huggingface.co/Phoonnx/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx',
  'pt_BR-dii-medium.onnx.json':'https://huggingface.co/Phoonnx/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx.json',
  'es_ES-victor-medium.onnx':'https://huggingface.co/Dancenteno/piper-es-victor/resolve/main/es_ES-victor-mejor_mos-medium.onnx',
  'es_ES-victor-medium.onnx.json':'https://huggingface.co/Dancenteno/piper-es-victor/resolve/main/es_ES-victor-mejor_mos-medium.onnx.json',
  'es_ES-creador-medium.onnx':'https://huggingface.co/Dancenteno/voz-creador-piper/resolve/main/es_ES-creador-mejor_mos-medium.onnx',
  'es_ES-creador-medium.onnx.json':'https://huggingface.co/Dancenteno/voz-creador-piper/resolve/main/es_ES-creador-mejor_mos-medium.onnx.json',
  'es_ES-alba-medium.onnx':'https://huggingface.co/Dancenteno/voz-alba-piper/resolve/main/es_ES-alba-mejor_mos-medium.onnx',
  'es_ES-alba-medium.onnx.json':'https://huggingface.co/Dancenteno/voz-alba-piper/resolve/main/es_ES-alba-mejor_mos-medium.onnx.json',
  'es_AR-daniela-medium.onnx':'https://huggingface.co/Dancenteno/voz-daniela-piper/resolve/main/es_AR-daniela-mejor_mos-medium.onnx',
  'es_AR-daniela-medium.onnx.json':'https://huggingface.co/Dancenteno/voz-daniela-piper/resolve/main/es_AR-daniela-mejor_mos-medium.onnx.json'
};

self.fetch=async(u,o)=>{
  const s=String(u.url||u);
  if(s.startsWith(HF)){
    const file=s.split('/').pop();
    if(remote[file])return rede(remote[file],o);
    try{
      const r=await rede('vozes/'+file);
      if(r.ok)return r;
    }catch{}
  }
  return rede(u,o);
};

let atual,fila=Promise.resolve();
async function waitForFiles(voice){
  const root=await navigator.storage.getDirectory();
  const dir=await root.getDirectoryHandle('piper',{create:true});
  for(let i=0;i<120;i++){
    try{
      await dir.getFileHandle(voice+'.onnx');
      await dir.getFileHandle(voice+'.onnx.json');
      if((await tts.stored()).includes(voice))return true;
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  return false;
}

onmessage=({data:d})=>{
  fila=fila.then(async()=>{
    try{
      if(d.baixar){
        await tts.download(d.voz,p=>postMessage({id:d.id,pct:p.total?Math.round(p.loaded*100/p.total):0}));
        if(!(await waitForFiles(d.voz)))throw Error('O navegador não conseguiu guardar os dois arquivos da voz. Verifique o espaço livre e tente novamente.');
        postMessage({id:d.id,ok:true});
      }else if(d.lista){
        postMessage({id:d.id,ok:await tts.stored()});
      }else{
        if(atual!==d.voz){tts.TtsSession._instance=null;atual=d.voz}
        postMessage({id:d.id,ok:await tts.predict({text:d.texto,voiceId:d.voz})});
      }
    }catch(e){
      atual=null;tts.TtsSession._instance=null;
      postMessage({id:d.id,erro:String(e.message||e)});
    }
  });
};
