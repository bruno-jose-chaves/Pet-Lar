"""v2.27 · busca aproximada, telefone padronizado, enquadrar a foto, fichas (filtro e fila) e relatório de visita escondido.
Uso: python tests/test_busca_foto.py [webkit|chromium]"""
import sys, pathlib
src = (pathlib.Path(__file__).parent / "test_equipe.py").read_text()
exec(src.split("engine = sys.argv")[0])
engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED2 = """() => { const T = window.__FAKE_DB; const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  T.tutores.push({ id: 'tV', nome: 'Verônica Araújo', whatsapp: '(47) 99643-0203' });
  T.pets.push({ id: 'pV', tutor_id: 'tV', nome: 'Chloé', especie: 'cao', porte: 'P', ativo: true });
  T.propostas.push({ id: 'pv1', numero: 'PL-2026-200', status: 'aceita', servico: 'visitas', tutor_id: 'tV', tutor_nome: 'Verônica Araújo', data_inicio: d(-10), data_fim: d(-8), valor_total: 300, valor_cheio: 300, payload: {}, created_at: new Date().toISOString() });
  T.proposta_pets.push({ proposta_id: 'pv1', pet_id: 'pV' }); }"""
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, locale="pt-BR", timezone_id="UTC")
    if engine == "webkit": opts.update(is_mobile=True, user_agent=p.devices["iPhone 13"]["user_agent"])
    errs = []
    c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    c.add_init_script("window.__FAKE_PAPEL = 'admin';")
    q = c.new_page(); q.on("pageerror", lambda e: errs.append(str(e)))
    def go(h, t=1200): q.evaluate(f"location.hash = '{h}'"); q.wait_for_timeout(t)
    q.goto(URL); q.wait_for_timeout(1300); q.evaluate(SEED.replace("__EU__", "irma@petlar.app")); q.evaluate(SEED2)
    # ---------- busca em Propostas › Todas ----------
    q.evaluate("sessionStorage.removeItem('petlar_filtro_todas')")
    go("#/propostas/todas", 1500)
    def busca(txt):
        q.fill("#q", txt); q.wait_for_timeout(900); return q.inner_text("#lista")
    check("Busca: pelo nome do pet (Chloé)", "PL-2026-200" in busca("Chloé"))
    check("Busca: sem acento (chloe veronica)", "PL-2026-200" in busca("chloe veronica"))
    check("Busca: com erro de digitação (Veronika)", "PL-2026-200" in busca("Veronika"))
    check("Busca: telefone sem traço (996430203)", "PL-2026-200" in busca("996430203"))
    check("Busca: telefone com +55 (+55 47 99643-0203)", "PL-2026-200" in busca("+55 47 99643-0203"))
    t = busca("Thor")
    check("Busca: pet Thor traz as propostas da Marina, não as da Verônica", "PL-EQ-h1" in t and "PL-2026-200" not in t)
    check("Busca: palavra que não existe não traz nada", "PL-" not in busca("zzzzqq"))
    q.fill("#q", ""); q.wait_for_timeout(600)
    go("#/tutores", 1200); q.fill("#q", "chloe"); q.wait_for_timeout(900)
    check("Clientes › Tutores: acha o tutor pelo nome do pet", "Verônica" in q.inner_text("#view"))
    go("#/propostas/aceitas", 1300); q.click("#fQuando [data-q=todas]"); q.fill("#q", "araujo"); q.wait_for_timeout(500)
    check("Aceitas: busca sem acento (araujo)", "PL-2026-200" in q.inner_text("#lista"))
    # ---------- telefone padronizado ----------
    go("#/tutor/tV", 1500)
    if q.locator("#bEditarT").count(): q.click("#bEditarT")
    campo = q.locator("input[name=whatsapp]")
    if campo.count():
        campo.fill("+55 47 98888 7777"); campo.blur(); q.wait_for_timeout(300)
        check("Telefone: vira (47) 98888-7777 ao sair do campo", campo.input_value() == "(47) 98888-7777", campo.input_value())
    else: check("Telefone: campo do tutor encontrado", False)
    r = q.evaluate("(async () => { const db = await import('/js/db.js'); const t = await db.saveTutor({ id: 'tV', whatsapp: '\u202a+55 47 99643\u20110203\u202c' }); return t.whatsapp; })()")
    check("Telefone: salvar sempre grava no padrão (tira +55 e marcas invisíveis)", r == "(47) 99643-0203", r)
    # ---------- enquadrar a foto ----------
    q.evaluate("sessionStorage.removeItem('petlar_fichas_modo'); sessionStorage.removeItem('petlar_fichas_quem'); sessionStorage.removeItem('petlar_fichas_pulados')")
    go("#/fichas", 1600)
    with q.expect_file_chooser() as fc: q.click(".fx-card:not(.atras) .fx-cam")
    fc.value.set_files(str(ROOT / "tests" / "foto_pet.jpg")); q.wait_for_timeout(800)
    check("Enquadrar: mostra a foto inteira (quadro na proporção da foto 4:3)", abs(q.evaluate("(() => { const c = document.querySelector('.rc-palco canvas'); return c.clientWidth / c.clientHeight; })()") - 4/3) < 0.05)
    box = q.locator(".rc-palco").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    v0 = q.input_value(".rc-modal input[type=range]")
    q.mouse.move(cx, cy); q.mouse.down(); q.mouse.move(cx + 60, cy + 10, steps=6); q.mouse.up(); q.wait_for_timeout(200)
    q.screenshot(path=str(OUT / "rc_arrastado.png"))
    q.click(".rc-modal [data-z='-']"); q.click(".rc-modal [data-z='-']")
    check("Enquadrar: botão − afasta (círculo maior)", int(q.input_value(".rc-modal input[type=range]")) < int(v0))
    q.click(".rc-modal [data-tudo]"); q.wait_for_timeout(200)
    q.screenshot(path=str(OUT / "rc_tudo.png"))
    # captura o blob que vai subir
    q.evaluate("""() => { window.__up = null; import('/js/db.js').then(db => { const o = db.uploadFoto; window.__origUp = o; }); }""")
    q.click(".rc-modal [data-usar]"); q.wait_for_timeout(1200)
    info = q.evaluate("""(async () => { const T = window.__FAKE_DB; const p = T.pets.find(x => x.foto_path); if (!p) return null;
      const st = window.__FAKE_STORE || {}; const k = Object.keys(st).find(k => k.includes(p.foto_path) || k.endsWith(p.foto_path)); const b = k && st[k];
      if (!b) return { path: p.foto_path, semBlob: true };
      const im = new Image(); im.src = b; await im.decode(); const bmp = im; const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
      const px = g.getImageData(2, 2, 1, 1).data; return { w: bmp.width, h: bmp.height, canto: [px[0], px[1], px[2]] }; })()""")
    check("Enquadrar: 'Mostrar a foto toda' salva quadrado com a sobra creme (afastou de verdade)", info and info.get("w") == info.get("h") and (info.get("canto") and min(info["canto"]) > 225), str(info))
    # ---------- fichas: grupos e fila ----------
    go("#/hoje", 300); go("#/fichas", 1500)
    t = q.inner_text("#fxQuem")
    check("Fichas: filtros Todos · Já ficaram aqui · Ainda não vieram", "Já ficaram aqui" in t and "Ainda não vieram" in t)
    check("Fichas: nome do tutor em destaque no cartão", "Tutor:" in q.inner_text(".fx-card:not(.atras) .fx-tutor"))
    q.click("#fxQuem [data-quem=nao]"); q.wait_for_timeout(300)
    check("Fichas: 'Ainda não vieram' só mostra quem não veio", q.locator(".fx-card:not(.atras) .fx-tag.nao").count() == 1 or q.locator(".fx-fim").count() == 1)
    q.click("#fxQuem [data-quem=veio]"); q.wait_for_timeout(300)
    check("Fichas: 'Já ficaram aqui' mostra quem já veio", q.locator(".fx-card:not(.atras) .fx-tag.veio").count() == 1)
    q.click("#fxQuem [data-quem='']"); q.wait_for_timeout(300)
    n1 = q.locator(".fx-card:not(.atras) .fx-nome").inner_text().split("\n")[0]
    q.click("[data-acao=depois]"); q.wait_for_timeout(500)
    check("Fichas: 'Depois' conta como 'para depois'", "para depois" in q.inner_text("#fxCont"))
    go("#/hoje", 300); go("#/fichas", 1500)
    n2 = q.locator(".fx-card:not(.atras) .fx-nome").inner_text().split("\n")[0] if q.locator(".fx-card:not(.atras)").count() else ""
    check("Fichas: quem ficou para depois continua no fim da fila ao voltar", n2 != n1 and "para depois" in q.inner_text("#fxCont"), f"{n1} {n2}")
    sw = q.evaluate("document.documentElement.scrollWidth"); check("Fichas: sem rolagem lateral", sw <= 391)
    q.screenshot(path=str(OUT / "fx_cartao2.png"))
    # ---------- relatório de visita escondido ----------
    go("#/hoje", 1500)
    check("Hoje: sem botão de visita/diário", q.locator("a[href^='#/diario/']").count() == 0)
    go("#/proposta/h1", 1500)
    check("Serviço aceito: sem 'Abrir diário'", q.locator("a[href^='#/diario/']").count() == 0)
    go("#/diario/h1", 900)
    check("Endereço antigo do diário abre o serviço", q.evaluate("location.hash") == "#/proposta/h1")
    go("#/pet/pQ", 1300)
    check("Ficha do pet: sem a seção Diário", "Diário" not in q.inner_text("#view"))
    c.close(); br.close()
check("sem erros de JavaScript", not errs, "; ".join(errs[:3]))
ok = sum(1 for r, _ in results if r); print(f"\n{ok}/{len(results)} ok"); sys.exit(0 if ok == len(results) else 1)
