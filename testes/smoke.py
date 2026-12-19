"""Testes de fumaça do Leitor: rode com `python3 testes/smoke.py` na raiz do projeto.
Sobe um servidor local, abre o app em português, inglês e espanhol e confere o essencial.
Precisa do Playwright (pip install playwright) e de um Chrome (variável CHROME_PATH, ou o do próprio Playwright)."""
import asyncio, os, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORTA = 8799
URL = f"http://localhost:{PORTA}/index.html"
CHROME = os.environ.get("CHROME_PATH") or None
falhas = []
os.environ.setdefault("PDF_TESTE", os.path.join(RAIZ, "testes", "livro-teste.pdf"))

def checar(nome, ok, detalhe=""):
    print(("OK   " if ok else "FALHA") + " " + nome + (f"  [{detalhe}]" if detalhe and not ok else ""))
    if not ok: falhas.append(nome)

async def abrir(b, idioma):
    pg = await b.new_page(viewport={"width": 390, "height": 844})
    erros = []
    pg.on("pageerror", lambda e: erros.append(str(e)[:150]))
    await pg.goto(URL)
    await pg.evaluate(f"localStorage.idioma='{idioma}'")
    await pg.reload()
    await pg.wait_for_timeout(1200)
    return pg, erros

async def testar(b):
    # 1. sem erros de script nos três idiomas
    for idi in ["pt", "en", "es"]:
        pg, erros = await abrir(b, idi)
        checar(f"abre sem erros ({idi})", not erros, "; ".join(erros))
        await pg.close()

    # 2. configurações: cada categoria abre inteira e só uma por vez
    pg, erros = await abrir(b, "pt")
    await pg.click("#ajustes"); await pg.wait_for_timeout(900)
    n = await pg.evaluate("document.querySelectorAll('#dAj details.cfg').length")
    checar("configurações têm 6 categorias", n == 6, str(n))
    for i in range(n):
        await pg.locator("#dAj details.cfg summary").nth(i).click()
        await pg.wait_for_timeout(500)
        r = await pg.evaluate("""(i)=>{const ds=[...document.querySelectorAll('#dAj details.cfg')];const d=ds[i];const c=d.querySelector('.cfg-c');
          return {abertos:ds.filter(x=>x.open).length,cortado:c.clientHeight<c.scrollHeight,nome:d.querySelector('b').textContent}}""", i)
        checar(f"categoria '{r['nome']}' abre sem cortar", not r["cortado"] and r["abertos"] == 1, str(r))
    await pg.close()

    # 3. armazenamento aparece direto na categoria (sem cartão aninhado)
    pg, _ = await abrir(b, "pt")
    await pg.click("#ajustes"); await pg.wait_for_timeout(900)
    tem_box = await pg.evaluate("!!document.querySelector('#cfgArm #armBox')")
    aninhado = await pg.evaluate("!!document.querySelector('#cfgArm .cartaoV')")
    checar("armazenamento mostra o conteúdo direto", tem_box and not aninhado)
    await pg.close()

    # 4. seletor de idioma: três bandeiras e o idioma atual marcado
    pg, _ = await abrir(b, "en")
    await pg.click("#ajustes"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("({svgs:document.querySelectorAll('#ajIdiomas svg').length,on:document.querySelector('#ajIdiomas .on')?.textContent.trim()})")
    checar("seletor de idioma tem 3 bandeiras", r["svgs"] == 3, str(r))
    checar("idioma atual marcado (English)", r["on"] == "English", str(r))
    await pg.close()

    # 5. importar um PDF: o app abre o livro direto na leitura; confere título e texto
    pdf = os.environ.get("PDF_TESTE")
    if pdf and os.path.exists(pdf):
        pg, erros = await abrir(b, "pt")
        await pg.set_input_files("#arq", pdf)
        await pg.wait_for_timeout(5000)
        titulo = await pg.evaluate("document.getElementById('titulo')?.textContent || ''")
        checar("PDF importado abre como livro", titulo == "livro-teste", titulo)
        txt = await pg.evaluate("document.getElementById('texto')?.innerText || ''")
        checar("leitura mostra o texto do PDF", "Ola mundo" in txt, txt[:80])
        checar("sem erros ao importar e ler", not erros, "; ".join(erros))
        await pg.close()

    # 6. exportar backup: com um livro na estante, o botão Exportar gera um arquivo válido
    if pdf and os.path.exists(pdf):
        pg, erros = await abrir(b, "pt")
        await pg.set_input_files("#arq", pdf)
        await pg.wait_for_timeout(4000)
        # simula a janela "salvar arquivo" do navegador e guarda o conteúdo gravado
        await pg.evaluate("""()=>{window.__bkp=null;window.showSaveFilePicker=async()=>({createWritable:async()=>({
          write:async f=>{window.__bkp=await f.text()},close:async()=>{}})})}""")
        await pg.click("#ajustes"); await pg.wait_for_timeout(900)
        await pg.locator("#dAj details.cfg summary").nth(4).click()  # categoria de armazenamento
        await pg.wait_for_timeout(500)
        await pg.locator("button", has_text="Exportar").first.click()
        await pg.wait_for_timeout(3000)
        conteudo = await pg.evaluate("window.__bkp || ''")
        checar("exportar gera backup do Leitor", '"app":"meu-leitor"' in conteudo and "livro-teste" in conteudo, conteudo[:120])
        checar("sem erros ao exportar", not erros, "; ".join(erros))
        await pg.close()

    # 7. metas: o botão Metas abre a tela de metas sem erros
    if pdf and os.path.exists(pdf):
        pg, erros = await abrir(b, "pt")
        await pg.set_input_files("#arq", pdf)
        await pg.wait_for_timeout(4000)
        await pg.locator("button", has_text="Metas").first.click()
        await pg.wait_for_timeout(800)
        tem_opcoes = await pg.evaluate("document.body.innerText.includes('Metas de leitura') && document.body.innerText.includes('Nova meta')")
        checar("botão Metas abre a tela de metas", tem_opcoes)
        checar("sem erros ao abrir metas", not erros, "; ".join(erros))
        await pg.close()

    # 8. paginação: ao ir para a próxima página, o texto começa no topo (não na rolagem anterior)
    pdf2 = os.path.join(RAIZ, "testes", "livro-2-paginas.pdf")
    if os.path.exists(pdf2):
        pg, erros = await abrir(b, "pt")
        await pg.set_input_files("#arq", pdf2)
        await pg.wait_for_timeout(4000)
        await pg.evaluate("document.querySelector('main').scrollTo({top:999999,behavior:'instant'})")
        await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.pgP').click()")
        await pg.wait_for_timeout(1200)
        topo = await pg.evaluate("document.querySelector('main').scrollTop")
        inicio = await pg.evaluate("document.querySelector('#texto').innerText.slice(0,20)")
        checar("próxima página começa no topo", topo == 0 and "Pagina 2" in inicio, f"scroll={topo} inicio={inicio!r}")
        await pg.close()

    # 9. velocidade salva aparece no botão ao reabrir; avançar frase só move o destaque
    pg, erros = await abrir(b, "pt")
    await pg.evaluate("localStorage.vel='1.5'")
    await pg.reload(); await pg.wait_for_timeout(1200)
    rotulo = await pg.evaluate("[...document.querySelectorAll('.vel')].map(b=>b.textContent.trim())")
    checar("velocidade salva aparece no botão", all(r == "1.5x" for r in rotulo), str(rotulo))
    await pg.close()
    pdf2 = os.path.join(RAIZ, "testes", "livro-2-paginas.pdf")
    if os.path.exists(pdf2):
        pg, erros = await abrir(b, "pt")
        await pg.set_input_files("#arq", pdf2)
        await pg.wait_for_timeout(4000)
        await pg.evaluate("ir(1)")
        await pg.wait_for_timeout(400)
        dest = await pg.evaluate("[...document.querySelectorAll('#texto .f')].map(s=>s.dataset.k)")
        checar("avançar frase move só o destaque", dest == ["1"], str(dest))
        await pg.close()

def subir_servidor():
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(PORTA)], cwd=RAIZ,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            urllib.request.urlopen(URL, timeout=1); return p
        except Exception:
            time.sleep(0.1)
    raise SystemExit("servidor não subiu")

async def main():
    srv = subir_servidor()
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
            await testar(b)
            await b.close()
    finally:
        srv.terminate()
    print("\nResultado:", "todos passaram" if not falhas else f"{len(falhas)} falha(s)")
    sys.exit(1 if falhas else 0)

asyncio.run(main())
