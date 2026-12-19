#!/usr/bin/env python3
"""Divide uma voz Piper (VITS) em duas partes que, rodadas em sequência, dão o MESMO áudio do modelo inteiro:
   <id>.enc.onnx  texto -> z   (encoder, duração, flow)   roda na CPU (wasm)
   <id>.dec.onnx  z -> áudio   (decodificador HiFi-GAN)   roda na GPU (WebGPU) ou, se não houver, também na CPU
Uso: python3 tools/dividir_voz.py vozes/pt_BR-faber-medium.onnx [pasta_saida]
Falha (código 1) se o corte não for limpo ou se o áudio dividido diferir do original.
No fim imprime uma linha 'META {json}' que o workflow usa para montar vozes/divididas.json."""
import sys, os, json, numpy as np, onnx, onnxruntime as ort
from onnx import utils

def achar_corte(g):
    produz = {o: n for n in g.node for o in n.output}
    dec = [n for n in g.node if n.name.startswith('/dec/') or n.name.startswith('dec/')]
    if not dec: raise SystemExit('sem nós /dec/ no grafo')
    nomes = {n.name for n in dec}
    entradas = {i for n in dec for i in n.input if i in produz and produz[i].name not in nomes}
    if len(entradas) != 1: raise SystemExit(f'corte não é limpo: {entradas}')
    return entradas.pop(), len(dec)

def rodar(caminho, feeds):
    so = ort.SessionOptions(); so.log_severity_level = 3
    s = ort.InferenceSession(caminho, so, providers=['CPUExecutionProvider'])
    return s.run(None, feeds)

def main(src, saida=None):
    saida = saida or os.path.dirname(src) or '.'
    base = os.path.basename(src)[:-len('.onnx')]
    m = onnx.load(src, load_external_data=False)
    entradas = [i.name for i in m.graph.input]
    corte, ndec = achar_corte(m.graph)
    enc, dec = f'{saida}/{base}.enc.onnx', f'{saida}/{base}.dec.onnx'
    utils.extract_model(src, enc, entradas, [corte])
    utils.extract_model(src, dec, [corte], ['output'])
    cfg = json.load(open(src + '.json'))
    pool = [v[0] for k, v in cfg['phoneme_id_map'].items() if k not in ('^', '$', '_')]
    rng = np.random.default_rng(1); ids = [1]
    for _ in range(45): ids += [int(rng.choice(pool)), 0]
    ids += [2]
    feeds = {'input': np.array([ids], dtype=np.int64), 'input_lengths': np.array([len(ids)], dtype=np.int64),
             'scales': np.array([0, 1, 0], dtype=np.float32)}          # sem ruído: resultado determinístico
    if 'sid' in entradas: feeds['sid'] = np.array([0], dtype=np.int64)
    inteiro = rodar(src, feeds)[0]
    z = rodar(enc, feeds)[0]
    dividido = rodar(dec, {corte: z})[0]
    dif = float(np.abs(inteiro - dividido).max())
    hop = dividido.size // z.shape[-1]
    print(f'{base}: corte={corte} z={z.shape} nós_dec={ndec} enc={os.path.getsize(enc)/1e6:.1f}MB dec={os.path.getsize(dec)/1e6:.1f}MB '
          f'hop={hop} dif_max={dif:.2e}')
    if dif > 1e-4: raise SystemExit('FALHOU: áudio dividido difere do original')
    print('META ' + json.dumps({'id': base, 'corte': corte, 'hop': hop,
                                'enc_bytes': os.path.getsize(enc), 'dec_bytes': os.path.getsize(dec)}))
    return corte

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
