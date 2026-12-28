"""v2.26 · Fichas dos pets (cartões) e editar acesso. Banco simulado, tamanho de celular.
Uso: python tests/test_fichas.py [webkit|chromium]"""
import sys, re, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
src = (pathlib.Path(__file__).parent / "test_equipe.py").read_text()
exec(src.split("engine = sys.argv")[0])  # servidor, check(), SEED
engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
SEED2 = """() => { const T = window.__FAKE_DB; T.pets.find(p => p.id === 'pR').nome = 'Mia';
  T.pets.push({ id: 'pC', tutor_id: 'tQ', nome: 'Completo', especie: 'cao', raca: 'SRD', idade: '2 anos', porte: 'M', foto_path: 'pC/x.jpg', alimentacao: 'ração', medicacao: 'Não toma remédio', comportamento: 'Tranquilo', limitacoes: 'Nenhuma', veterinario: 'Clínica X', ativo: true });
  T.proposta_pets.push({ proposta_id: 'h2', pet_id: 'pC' }); }"""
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
    go("#/propostas/aceitas"); check("Aceitas: atalho para Completar fichas", q.locator("a.fx-entrada[href='#/fichas']").count() == 1)
    bx = q.evaluate("(() => { const r = document.querySelector('a.fx-entrada .fx-ico').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()")
    check("Aceitas v2.30: ícone do atalho redondo (36×36), sem emoji", bx == [36, 36] and "🐾" not in q.inner_text("a.fx-entrada"), str(bx))
    go("#/completar"); check("Incompletos: atalho para as fichas", q.locator("a.fx-entrada[href='#/fichas']").count() == 1)
    q.evaluate("sessionStorage.removeItem('petlar_fichas_modo')"); go("#/fichas", 1600)
    t = q.inner_text("#view")
    check("Fichas: mostra o progresso (1 de 3 completas)", "1 de 3" in t, t[:160])
    check("Fichas: primeiro cartão é um pet incompleto (Thor ou Mia)", q.locator(".fx-card:not(.atras) .fx-nome").inner_text().split("\n")[0] in ("Thor", "Mia"))
    check("Fichas: cartão mostra o que falta", q.locator(".fx-card:not(.atras) .fx-falta span").count() >= 3)
    check("Fichas: sem foto mostra botão Pôr foto", q.locator(".fx-card:not(.atras) .fx-cam").count() == 1)
    # v2.36 · L-44: ouvintes da tela Incompletos (visitada antes) não podem disparar aqui: abrir a foto só chama o seletor das Fichas, uma vez
    q.evaluate("""() => { window.__abriu = []; const orig = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__abriu.push(this.id); return; } return orig.call(this); }; }""")
    n0 = len(errs); q.locator(".fx-card:not(.atras) .fx-cam").click(); q.wait_for_timeout(400)
    ab = q.evaluate("window.__abriu")
    check("Fichas v2.36: 'Pôr foto' abre o seletor uma vez só, sem erro de outra tela", ab == ["fxFile"] and len(errs) == n0, f"{ab} {errs[n0:]}")
    sw = q.evaluate("document.documentElement.scrollWidth"); check("Fichas: sem rolagem lateral", sw <= 391, str(sw))
    q.screenshot(path=str(OUT / "fx_cartao.png"))
    nome1 = q.locator(".fx-card:not(.atras) .fx-nome").inner_text().split("\n")[0]
    # arrastar para a esquerda = depois
    box = q.locator(".fx-card:not(.atras) .fx-info").bounding_box()
    y = box["y"] + 20; x0 = box["x"] + box["width"] / 2
    q.mouse.move(x0, y); q.mouse.down(); q.mouse.move(x0 - 80, y, steps=5); q.mouse.move(x0 - 170, y, steps=5); q.mouse.up(); q.wait_for_timeout(600)
    nome2 = q.locator(".fx-card:not(.atras) .fx-nome").inner_text().split("\n")[0]
    check("Fichas: arrastar para a esquerda passa para o próximo", nome2 != nome1, f"{nome1} -> {nome2}")
    # arrastar para a direita = preencher
    box = q.locator(".fx-card:not(.atras) .fx-info").bounding_box(); y = box["y"] + 20; x0 = box["x"] + box["width"] / 2
    q.mouse.move(x0, y); q.mouse.down(); q.mouse.move(x0 + 80, y, steps=5); q.mouse.move(x0 + 170, y, steps=5); q.mouse.up(); q.wait_for_timeout(500)
    check("Fichas: arrastar para a direita abre o formulário", q.locator(".modal #fxForm").count() == 1)
    check("Fichas: formulário mostra só o que falta", q.locator(".modal .fx-f").count() == len(q.locator(".fx-card:not(.atras) .fx-falta span").all()))
    q.screenshot(path=str(OUT / "fx_form.png"))
    q.locator(".modal [data-todos]").click(); q.wait_for_timeout(200)
    check("Fichas: 'Mostrar os outros campos' mostra a ficha toda", q.locator(".modal .fx-f").count() >= 9)
    q.locator(".modal [data-rap=medicacao]").first.click()
    for k, v in [("raca", "SRD"), ("idade", "1 ano"), ("alimentacao", "Sachê 2x"), ("comportamento", "Tranquila"), ("limitacoes", "Nenhuma"), ("veterinario", "Clínica Y")]:
        el = q.locator(f".modal [name={k}]")
        if el.count() and not el.input_value(): el.fill(v)
    q.locator(".modal [type=submit]").click(); q.wait_for_timeout(900)
    pet = q.evaluate(f"window.__FAKE_DB.pets.find(p => p.nome === '{nome2}')")
    check("Fichas: salva no pet (remédio pelo botão rápido)", pet["medicacao"] == "Não toma remédio" and pet["veterinario"], str({k: pet.get(k) for k in ("medicacao", "veterinario", "alimentacao")}))
    check("Fichas: falta só a foto depois de salvar", "Foto" in q.inner_text(".fx-card:not(.atras) .fx-falta") if q.locator(".fx-card:not(.atras) .fx-falta").count() else False)
    # Depois pelo botão em todos → tela final
    for _ in range(4):
        if q.locator("[data-acao=depois]").is_visible(): q.click("[data-acao=depois]"); q.wait_for_timeout(450)
    check("Fichas: ao passar por todas mostra 'Ver de novo'", q.locator("[data-recomecar]").count() == 1)
    q.click("[data-modo=todas]"); q.wait_for_timeout(400)
    check("Fichas: modo Todas inclui a ficha completa", q.locator(".fx-card").count() >= 1)
    # ---------- editar acesso ----------
    go("#/config", 1400)
    check("Acessos: botão editar em cada pessoa", q.locator("#adm [data-editar]").count() >= 2)
    q.click("#adm [data-editar='irma@petlar.app']"); q.wait_for_timeout(300)
    q.fill(".modal [name=nome]", "Bruna Silva"); q.fill(".modal [name=email]", "Bruna.Nova@petlar.app"); q.click(".modal [type=submit]"); q.wait_for_timeout(1300)
    a = q.evaluate("window.__FAKE_DB.admins.map(a => a.email + '|' + a.nome)")
    check("Acessos: troca nome e e-mail (em minúsculas)", "bruna.nova@petlar.app|Bruna Silva" in a and not any(x.startswith("irma@") for x in a), str(a))
    check("Acessos: lista mostra o nome novo", "Bruna Silva" in q.inner_text("#adm"))
    q.click("#adm [data-editar='teste@petlar.app']"); q.wait_for_timeout(300)
    check("Acessos: o próprio e-mail fica travado", q.locator(".modal [name=email]").is_disabled())
    q.click(".modal [data-close]")
    c.close(); br.close()
check("sem erros de JavaScript", not errs, "; ".join(errs[:3]))
ok = sum(1 for r, _ in results if r); print(f"\n{ok}/{len(results)} ok"); sys.exit(0 if ok == len(results) else 1)
