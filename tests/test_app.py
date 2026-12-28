"""Teste ponta a ponta do painel Pet Lar (v1) com banco simulado.
Uso: python tests/test_app.py [webkit|chromium]
Sobe um servidor local da pasta public/ e troca /vendor/supabase.js pelo tests/fake-supabase.js.
"""
import sys, os, json, threading, functools, http.server, socketserver, pathlib, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"; OUT = ROOT / "tests" / "output"; OUT.mkdir(exist_ok=True)
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
import socket
_s = socket.socket(); _s.bind(("127.0.0.1", 0)); PORT = _s.getsockname()[1]; _s.close()
socketserver.ThreadingTCPServer.allow_reuse_address = True
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(PUB))
def _cabecalhos():  # usa os mesmos cabeçalhos de segurança do site publicado (public/_headers, bloco /*)
    out, dentro = [], False
    for ln in (PUB / "_headers").read_text().splitlines():
        if ln.startswith("/"): dentro = ln.strip() == "/*"; continue
        if dentro and ln.strip() and ":" in ln: k, v = ln.strip().split(":", 1); out.append((k.strip(), v.strip()))
    return out
class Quiet(handler.func):
    def log_message(self, *a): pass
    def end_headers(self):
        for k, v in _cabecalhos(): self.send_header(k, v)
        super().end_headers()
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=str(PUB)))
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/"

results = []
def check(name, cond, extra=""):
    results.append((bool(cond), name)); print(("OK  " if cond else "ERR ") + name + (f"  [{extra}]" if extra else ""), flush=True)

engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 430, "height": 932}, device_scale_factor=3, has_touch=True, locale="pt-BR", timezone_id="UTC", accept_downloads=True)  # datas do teste usam toISOString (UTC)
    if engine == "webkit": opts.update(is_mobile=True, user_agent=p.devices["iPhone 15 Pro Max"]["user_agent"])
    ctx = br.new_context(**opts)
    ctx.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    ctx.add_init_script("window.__PETLAR_DIARIO = true; try{localStorage.setItem('petlar_aj_aberto','1')}catch(e){}")  # passo 4 da proposta aberto (ela pode fechar)
    pg = ctx.new_page(); errs = []
    # v2.28: os preços mudam em feriado (24, 25 e 31/12, 1/1) e no fim de semana. Se hoje cair perto de um,
    # o navegador do teste roda num dia comum (seg a qui, sem feriado nos 3 dias seguintes), para o teste não depender da data
    import datetime as _dt
    def _fer(d): return (d.month == 12 and d.day in (24, 25, 31)) or (d.month == 1 and d.day == 1)
    _d = _dt.date.today()
    while _d.weekday() >= 4 or any(_fer(_d + _dt.timedelta(i)) for i in range(3)): _d -= _dt.timedelta(1)
    if _d != _dt.date.today(): pg.clock.install(time=_dt.datetime(_d.year, _d.month, _d.day, 13, 0, tzinfo=_dt.timezone.utc))
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("CSP: " + m.text) if "Content Security Policy" in m.text or "Refused to" in m.text else None)
    pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    tap = (lambda sel: pg.tap(sel)) if engine == "webkit" else (lambda sel: pg.click(sel))
    DB = lambda js: pg.evaluate(f"() => {{ const T = window.__FAKE_DB; return {js}; }}")
    def go(h):
        pg.evaluate(f"location.hash = '{h}'"); pg.wait_for_timeout(700)
    def no_hscroll(name):
        sw = pg.evaluate("document.documentElement.scrollWidth"); check(f"{name}: sem rolagem lateral", sw <= 431, f"{sw}px")

    pg.goto(URL); pg.wait_for_timeout(1500)
    # ---------- Hoje ----------
    check("abre logado na tela Hoje", pg.locator("h1.pg").inner_text().strip().endswith("!"))
    check("Hoje: 2 números (propostas em aberto e a receber), sem repetir as listas da tela", pg.locator(".kpi").count() == 2)
    check("menu de baixo visível no celular", pg.is_visible(".bottomnav"))
    no_hscroll("Hoje")
    pg.screenshot(path=str(OUT / "app_hoje.png"))

    # ---------- Configurações: Pix ----------
    go("#/config")
    pg.fill("[name=pix_chave]", "(47) 99917-9091"); pg.wait_for_timeout(900)
    check("Config: QR de teste aparece ao digitar a chave", pg.locator("#pixTeste img").count() == 1)
    pg.click("#fS button[type=submit]"); pg.wait_for_timeout(400)
    check("Config: chave Pix salva", DB("T.settings[0].pix_chave") == "(47) 99917-9091")
    pg.fill("#fA [name=nome]", "Larissa"); pg.fill("#fA [name=email]", "Larissa@Exemplo.com"); pg.click("#fA button[type=submit]"); pg.wait_for_timeout(500)
    check("Config: acesso da Larissa liberado (e-mail em minúsculas)", DB("T.admins.some(a=>a.email==='larissa@exemplo.com')"))
    no_hscroll("Config")

    # ---------- Nova proposta ----------
    go("#/proposta/nova"); pg.wait_for_timeout(500)
    ENV = "#btnEnviar2" if pg.is_visible("#btnEnviar2") else "#pEnviar"
    check("Proposta: abre o editor (um botão Enviar visível)", (pg.is_visible("#pEnviar") != pg.is_visible("#btnEnviar2") or engine != "webkit") and pg.locator("#page .pg-head").count() == 1)
    check("Proposta: menu de baixo some no editor (tela cheia)", not pg.is_visible(".bottomnav"))
    pg.fill("[data-k=tutor]", "Sabrina Teste"); pg.fill("[data-k=tutorWhats]", "(47) 98888-7777")
    pg.fill("#petList [data-pk=nome]", "Bento"); pg.fill("#petList [data-pk=raca]", "SRD"); pg.select_option("#petList [data-pk=porte]", "M")
    with pg.expect_file_chooser() as fc: tap("#petList .ph")
    fc.value.set_files(str(ROOT / "tests" / "foto_teste.jpg")); pg.wait_for_timeout(700)
    check("Enquadrar: abre a tela de enquadrar a foto", pg.locator(".rc-modal .rc-palco canvas").count() == 1)
    z0 = float(pg.input_value(".rc-modal input[type=range]"))
    for _ in range(3): pg.click(".rc-modal [data-z='+']")
    check("Enquadrar: botão + aproxima", float(pg.input_value(".rc-modal input[type=range]")) > z0 + 100)
    pg.focus(".rc-palco"); pg.keyboard.press("ArrowLeft"); pg.keyboard.press("ArrowUp")
    pg.click(".rc-modal [data-girar]"); pg.click(".rc-modal [data-usar]"); pg.wait_for_timeout(600)
    check("Enquadrar: foto quadrada aplicada no pet", pg.evaluate("(async()=>{const s=G.S.pets[0].foto; if(!s) return false; const i=new Image(); i.src=s; await i.decode(); return i.width===i.height && i.width>=200})()"))
    check("Proposta: botão Enquadrar na foto", pg.locator("#petList [data-ajustar]").count() == 1)
    pg.fill("#petList [data-pk=idade]", "4"); pg.wait_for_timeout(400)
    check("Ficha da proposta: idade com a palavra anos", "4 anos" in pg.inner_text("#page"))
    check("Proposta: botões de foto pequenos", pg.locator("#petList .photo-actions .btn.mini").first.bounding_box()["height"] <= 34)
    tap("[data-chips=servico] .chip[data-v=hosp]")
        # v2.19: hospedagem só de fim de semana custa +20%. Em sexta ou sábado, o teste começa na quinta (o período ainda inclui hoje)
    hoje = pg.evaluate("(()=>{const d=new Date();const w=d.getDay();if(w===5||w===6)d.setDate(d.getDate()-(w-4));return d.toISOString().slice(0,10)})()")
    dois = pg.evaluate("(()=>{const d=new Date();const w=d.getDay();if(w===5||w===6)d.setDate(d.getDate()-(w-4));d.setDate(d.getDate()+2);return d.toISOString().slice(0,10)})()")
    pg.fill("[data-k=h_in]", hoje); pg.fill("[data-k=h_out]", dois)
    check("Proposta: 3 dias de hospedagem (porte médio) = R$ 360", pg.inner_text("#calcTot") == "R$ 360", pg.inner_text("#calcTot"))
    pg.wait_for_timeout(3400)
    check("Proposta: salvou sozinha e ganhou número", pg.inner_text("#pNum").startswith("PL-"), pg.inner_text("#pNum"))
    check("Proposta: endereço mudou para a proposta salva", "/proposta/" in pg.evaluate("location.hash") and "nova" not in pg.evaluate("location.hash"))
    check("Banco: tutor criado com WhatsApp", DB("T.tutores.length===1 && T.tutores[0].whatsapp==='(47) 98888-7777'"))
    check("Tutor: acha o cadastro pelo WhatsApp em outro formato (não duplica)", pg.evaluate("import('/js/db.js').then(d => d.tutorPorWhats('+55 47 98888\u20117777')).then(t => !!t && t.whatsapp === '(47) 98888-7777')"))
    check("Banco: pet criado e vinculado ao tutor, com foto", DB("T.pets.length===1 && T.pets[0].tutor_id===T.tutores[0].id && !!T.pets[0].foto_path && !!window.__FAKE_STORE[T.pets[0].foto_path]"))
    check("Banco: proposta com valor, período e pet", DB("T.propostas.length===1 && T.propostas[0].valor_total===360 && T.propostas[0].data_fim && T.proposta_pets.length===1"))
    tap("#addPet"); pg.wait_for_timeout(300); pg.locator("#petList .pet").last.locator("[data-pc=especie][data-v=gato]").click(); pg.wait_for_timeout(3600)
    check("Pet sem nome (ex.: '2 gatos') também é gravado e ligado à proposta", DB("T.pets.length===2 && T.pets[1].especie==='gato' && T.pets[1].nome===null && T.proposta_pets.length===2"), DB("JSON.stringify([T.pets.length,T.proposta_pets.length])"))
    pg.locator("#petList .pet").last.locator("[data-rm]").click(); pg.wait_for_timeout(3600)
    pg.evaluate("() => { const T=window.__FAKE_DB; const g=T.pets.find(p=>p.especie==='gato'&&!p.nome); if(g){ T.pets=T.pets.filter(p=>p!==g); T.proposta_pets=T.proposta_pets.filter(x=>x.pet_id!==g.id); } }")
    # v2.17 · gato não ganha passeio; exótico (pássaro, peixe…)
    pet0 = pg.locator("#petList .pet").first
    pet0.locator("[data-pc=especie][data-v=gato]").click(); pg.wait_for_timeout(300)
    check("Gato na hospedagem: texto da proposta não fala de passeio", "passeio" not in pg.inner_text("#page").lower(), pg.inner_text("#page")[:300])
    tap("[data-chips=servico] .chip[data-v=pacote]"); pg.wait_for_timeout(300)
    check("Gato no pacote: sem 'passear' no texto", "passear" not in pg.inner_text("#page").lower())
    pg.locator("#petList .pet").first.locator("[data-pc=especie][data-v=outro]").click(); pg.wait_for_timeout(300)
    check("Exótico: campo vira 'Qual bicho?' e some o porte", "Qual bicho?" in pg.inner_text("#petList") and pg.locator("#petList [data-pk=porte]").count() == 0)
    pg.fill("#petList [data-pk=raca]", "Calopsita"); pg.wait_for_timeout(300)
    check("Exótico: PDF mostra o bicho e a limpeza da gaiola", "Calopsita" in pg.inner_text("#page") and "gaiola" in pg.inner_text("#page").lower(), pg.inner_text("#page")[:600])
    tap("[data-chips=servico] .chip[data-v=banho]"); pg.wait_for_timeout(300)
    check("Exótico: banho em casa avisa que é só para cães e gatos", "só para cães e gatos" in pg.inner_text("body"))
    tap("[data-chips=servico] .chip[data-v=hosp]"); pg.wait_for_timeout(300)
    check("Exótico na hospedagem: usa valor de gato e avisa", pg.inner_text("#calcTot") == "R$ 300" and "Exótico na hospedagem" in pg.inner_text("#calcInt"), pg.inner_text("#calcTot"))
    pg.locator("#petList .pet").first.locator("[data-pc=especie][data-v=cao]").click(); pg.wait_for_timeout(300)
    pg.fill("#petList [data-pk=raca]", ""); pg.wait_for_timeout(3600)
    check("Banco: foto não vai dentro do payload (fica no armazenamento)", DB("!JSON.stringify(T.propostas[0].payload).includes('data:image')"))
    check("PDF: mostra o número e o QR Pix do sinal", pg.locator("#page .pg-meta").inner_text().find("PL-") >= 0 and pg.locator("#page .cond img").count() == 1)
    no_hscroll("Editor de proposta")
    pg.screenshot(path=str(OUT / "app_proposta.png"))

    # passo 5: rascunho explicado, checklist e atalho na lista
    check("Passo 5: avisa que é rascunho e o cliente ainda não recebeu", "ainda não recebeu" in pg.inner_text("#envCard") and pg.locator("#envCard li.ok").count() >= 3)
    check("Passo 5: botão 'Enviar para Sabrina'", "Enviar para Sabrina" in pg.inner_text("#envCard [data-env=abrir]") and pg.is_enabled("#envCard [data-env=abrir]"))
    tap("#envCard [data-env=sair]"); pg.wait_for_timeout(1500)
    check("Terminar depois: vai para Propostas › Todas com Rascunhos aberto", pg.locator("#fil .chip.on[data-v=rascunho]").count() == 1 and pg.locator(".pwrap.rascunho").count() == 1 and pg.locator(".pwrap.rascunho .qa-b.terminar").count() == 1)
    tap(".pwrap.rascunho .qa-b.terminar"); pg.wait_for_timeout(1800)
    check("Enviar pela lista abre a janela de envio", pg.locator(".modal [data-a=wa]").count() == 1)
    pg.click(".modal [data-close]"); pg.wait_for_timeout(300)
    # Enviar: mensagem com Pix
    tap("#btnEnviar2"); pg.wait_for_timeout(400)
    msg = pg.locator(".modal pre").inner_text()
    check("Enviar: mensagem com valor, sinal e Pix copia e cola", "R$ 360" in msg and "R$ 180" in msg and "br.gov.bcb.pix" in msg, msg[:60])
    check("Enviar: botão do WhatsApp aponta para o número do tutor", "wa.me/5547988887777" in pg.get_attribute(".modal [data-a=wa]", "href"))
    with pg.expect_download(timeout=60000) as d: pg.click(".modal [data-a=pdf]")
    d.value.save_as(str(OUT / "proposta.pdf")); sz = os.path.getsize(OUT / "proposta.pdf")
    check("Enviar: PDF gerado", sz > 200_000, f"{sz//1024} KB")
    pg.wait_for_timeout(600)
    check("Status virou “Enviada” depois de compartilhar", DB("T.propostas[0].status") == "enviada")
    with pg.expect_download(timeout=60000) as d: pg.click(".modal [data-a=card]")
    d.value.save_as(str(OUT / "card.png")); check("Enviar: imagem (card) gerada", os.path.getsize(OUT / "card.png") > 50_000)
    pg.click(".modal [data-close]"); pg.wait_for_timeout(300)

    # Aceitar
    tap("#pMenu"); pg.wait_for_timeout(300); pg.click(".modal [data-st=aceita]"); pg.wait_for_timeout(900)
    check("Aceitar: status aceita", DB("T.propostas[0].status") == "aceita")
    check("Aceitar: sinal e saldo lançados (180 + 180)", DB("T.pagamentos.map(g=>g.valor).sort().join()") == "180,180")
    check("Aceitar: pagamentos aparecem no editor", pg.locator("#pagtosBox [data-pg]").count() == 2)

    # Regras de preço no editor (núcleo do gerador)
    casos = [({"servico": "pacote", "p_plano": "outro", "p_outro": "10"}, 1860), ({"servico": "visitas", "v_ini": "2026-11-20", "v_fim": "2026-11-22", "v_dia": "2"}, 270), ({"servico": "banho", "b_plano": "quinzenal"}, 215)]
    for st, exp in casos:
        got = pg.evaluate("""(st)=>{ const S=Object.assign(G.blank(),st); S.pets=[Object.assign(G.newPet(),{nome:'X',porte:'M'})]; const old=G.S; G.S=S; const r=G.calc().final; G.S=old; return r; }""", st)
        check(f"Preço {st.get('servico')} = R$ {exp}", got == exp, got)

    # ---------- Nav guard: editar e sair rápido salva antes ----------
    pg.fill("[data-k=obs]", "Recado de teste antes de sair")
    go("#/propostas"); pg.wait_for_timeout(1200)
    check("Sair do editor com alteração pendente salva antes", DB("T.propostas[0].payload.obs") == "Recado de teste antes de sair")

    # ---------- Lista de propostas ----------
    check("Propostas: seções A fazer · Aguardando · Aceitas · Todas (cada proposta num lugar só)", pg.locator(".secoes .sec-b").count() == 4 and pg.locator(".secoes .sec-b.on").get_attribute("data-sec") == "afazer")
    go("#/propostas/todas"); pg.wait_for_timeout(800)
    check("Propostas › Todas: botões de situação com contagem", pg.locator("#fil").is_visible() and pg.locator("#fil .chip[data-v=aceita] b").count() == 1)
    fw = pg.evaluate("(() => { const e = document.querySelector('#fil'); return [e.scrollWidth, e.clientWidth]; })()")
    check("Propostas › Todas v2.30: botões de situação quebram linha (nenhum escondido)", fw[0] <= fw[1] + 1, str(fw))
    tap("#fil .chip[data-v='']"); pg.wait_for_timeout(600)
    check("Lista: proposta aparece", pg.locator("#lista .item").count() == 1)
    for rota in ["#/propostas", "#/propostas/aguardando", "#/propostas/todas", "#/tutores", "#/financeiro", "#/pets"]:
        go(rota); pg.wait_for_timeout(700)
        check(f"Ordenar: {rota} tem o seletor de ordem", pg.locator("#fbar [data-ford], #finOrd [data-ford]").count() == 1)
    go("#/propostas/todas"); pg.wait_for_timeout(700)
    tap("#fil .chip[data-v=recusada]"); pg.wait_for_timeout(500)
    check("Lista: filtro Recusadas vazio", pg.locator("#lista .item").count() == 0)
    tap("#fil .chip[data-v='']"); pg.fill("#q", "sabr"); pg.wait_for_timeout(700)
    check("Lista: busca por tutor", pg.locator("#lista .item").count() == 1)
    check("Lista: funil com taxa de aceite", "100%" in pg.inner_text("#funil"))
    no_hscroll("Propostas")

    # ---------- Duplicar ----------
    pid = DB("T.propostas[0].id")
    go(f"#/proposta/{pid}/editar"); pg.wait_for_timeout(800)
    check("Reabrir: foto do pet volta do armazenamento", pg.locator("#petList .ph img").count() == 1)
    tap("#pMenu"); pg.wait_for_timeout(300); pg.click(".modal [data-dup]"); pg.wait_for_timeout(3200)
    check("Duplicar: cria a proposta 002 com o mesmo pet", DB("T.propostas.length===2 && T.propostas[1].numero.endsWith('-002') && T.proposta_pets.filter(x=>x.proposta_id===T.propostas[1].id).length===1"))
    check("Duplicar: não cria pet repetido", DB("T.pets.length") == 1)
    tap("#pMenu"); pg.wait_for_timeout(300); pg.click(".modal [data-del]"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(700)
    check("Excluir: proposta duplicada apagada", DB("T.propostas.length") == 1 and "#/propostas" in pg.evaluate("location.hash"))

    # ---------- Tutor ----------
    tid = DB("T.tutores[0].id")
    go(f"#/tutor/{tid}")
    check("Tutor: mostra pet e proposta", pg.locator(".item[href^='#/pet/']").count() == 1 and pg.locator(".item[href^='#/proposta/']").count() == 1)
    check("Tutor: já contratou R$ 360", "R$ 360" in pg.inner_text(".tc"))
    check("Tutor: ações no topo e formulário em Editar dados", pg.locator(".tc #bNovaProp2").count() == 1 and pg.locator("#fT").is_hidden())
    pg.evaluate(f"() => {{ const T=window.__FAKE_DB; const t=T.tutores.find(x=>x.id==='{tid}'); T.tutores.push({{id:'tdup',nome:'Cópia',whatsapp:'+55 '+t.whatsapp,created_at:new Date().toISOString()}}); }}")
    go("#/tutores"); pg.wait_for_timeout(400); go(f"#/tutor/{tid}"); pg.wait_for_timeout(900)
    check("Tutor: avisa cadastro repetido com o mesmo WhatsApp", "Cópia" in pg.inner_text("#dupT"))
    pg.evaluate("() => { const T=window.__FAKE_DB; T.tutores=T.tutores.filter(x=>x.id!=='tdup'); }")
    # área do tutor: criar, trocar e desativar o link
    pg.wait_for_timeout(400)
    check("Área do tutor: botão para criar link", pg.locator("#pCriar").count() == 1)
    tap("#pCriar"); pg.wait_for_timeout(600)
    tok1 = DB("(T.tutor_acessos[0]||{}).token")
    check("Área do tutor: link criado com código longo", bool(tok1) and len(tok1) >= 30, str(tok1))
    check("Área do tutor: mostra o link /t/#código", (tok1 or "x") in pg.input_value(".portal-url input") and "/t/#" in pg.input_value(".portal-url input"))
    wa = pg.get_attribute("#portalBox a.btn.primary", "href") or ""
    check("Área do tutor: mensagem do WhatsApp leva o link", "wa.me" in wa and tok1 in wa)
    tap("#pTrocar"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(700)
    check("Área do tutor: trocar link desativa o antigo e cria outro", DB("T.tutor_acessos.length") == 2 and DB("T.tutor_acessos.filter(a=>!a.revogado_em).length") == 1 and tok1 not in pg.input_value(".portal-url input"))
    tap("#pDesativar"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(700)
    check("Área do tutor: desativar deixa sem link ativo", DB("T.tutor_acessos.filter(a=>!a.revogado_em).length") == 0 and pg.locator("#pCriar").count() == 1)
    no_hscroll("Tutor com área do tutor")
    n_antes = DB("T.propostas.length")
    tap("#bNovaProp"); pg.wait_for_timeout(1500)
    check("Nova proposta pelo tutor: tutor e pet já preenchidos", pg.input_value("[data-k=tutor]") == "Sabrina Teste" and pg.input_value("#petList [data-pk=nome]") == "Bento")
    go("#/hoje"); pg.wait_for_timeout(600)
    check("Abrir e sair sem mexer não cria rascunho", DB("T.propostas.length") == n_antes)

    # ---------- Hoje / Pets / Agenda ----------
    check("Hoje: Bento aparece hospedado", "Bento" in pg.inner_text("#hoje"))
    go("#/pets"); tap("#abas .chip[data-v=ativos]"); pg.wait_for_timeout(600)
    check("Pets: Bento em “Com a gente agora”", "Bento" in pg.inner_text("#lista") and "Com a gente agora" in pg.inner_text("#abas"))
    check("Pets v2.30: busca visível em qualquer aba", pg.is_visible("#q"))
    pg.fill("#q", "bent"); pg.wait_for_timeout(700)
    check("Pets v2.30: digitar na busca leva para Todos e acha o Bento", pg.locator("#abas .chip.on[data-v=todos]").count() == 1 and "Bento" in pg.inner_text("#lista"))
    pg.fill("#q", ""); pg.wait_for_timeout(500)
    tap("#abas .chip[data-v=todos]"); pg.wait_for_timeout(600)
    check("Pets: aba Todos com busca", pg.is_visible("#q") and pg.locator("#lista .item").count() == 1)
    no_hscroll("Pets")
    pg.evaluate("""() => { const T=window.__FAKE_DB; const h=new Date().toISOString().slice(0,10);
      for (let i=0;i<3;i++){ const id='x'+i; T.propostas.push({id,numero:'PL-T-'+i,status:'aceita',servico:'hosp',tutor_nome:'Outro '+i,data_inicio:h,data_fim:h,valor_total:100,valor_cheio:100,payload:{},created_at:new Date().toISOString()}); } }""")
    go("#/agenda"); pg.wait_for_timeout(700)
    check("Agenda: alerta de lotação (4 hóspedes > limite 3)", "limite (3 por casa)" in pg.inner_text("#alerta") and "Larissa: 4" in pg.inner_text("#alerta"), pg.inner_text("#alerta"))
    # v2.31 · o limite é por casa: Larissa (sem ninguém escalado) e cada ajudante
    pg.evaluate("""() => { const T=window.__FAKE_DB; ['x0','x1'].forEach(id => T.propostas.find(p=>p.id===id).cuidador_email='irma@petlar.app'); }""")
    go("#/hoje"); go("#/agenda"); pg.wait_for_timeout(700)
    check("Agenda v2.31: 2 na casa da Larissa + 2 com a ajudante não passa do limite", pg.inner_text("#alerta").strip() == "" and pg.locator("#cal .day.conf").count() == 0, pg.inner_text("#alerta"))
    pg.evaluate("""() => { const T=window.__FAKE_DB; const h=new Date().toISOString().slice(0,10);
      for (const id of ['x3','x4']) T.propostas.push({id,numero:'PL-T-'+id,status:'aceita',servico:'hosp',tutor_nome:'Mais '+id,data_inicio:h,data_fim:h,valor_total:100,valor_cheio:100,payload:{},created_at:new Date().toISOString(),cuidador_email:'irma@petlar.app'}); }""")
    go("#/hoje"); go("#/agenda"); pg.wait_for_timeout(700)
    al = pg.inner_text("#alerta")
    check("Agenda v2.31: casa da ajudante com 4 acende e o aviso diz de quem", "Irma: 4" in al and "Larissa" not in al and pg.locator("#cal .day.conf").count() >= 1, al)
    tap("#fQuem [data-quem='lar']"); pg.wait_for_timeout(500)
    check("Agenda v2.31: escolhendo Larissa, a casa dela (2) não acende", pg.inner_text("#alerta").strip() == "" and pg.locator("#cal .day.conf").count() == 0, pg.inner_text("#alerta"))
    tap("#fQuem [data-quem='irma@petlar.app']"); pg.wait_for_timeout(500)
    check("Agenda v2.31: escolhendo a ajudante, a casa dela acende", "Irma: 4" in pg.inner_text("#alerta"))
    tap("#fQuem [data-quem='']"); pg.wait_for_timeout(300)
    pg.evaluate("""() => { const T=window.__FAKE_DB; T.propostas = T.propostas.filter(p => !['x3','x4'].includes(p.id)); ['x0','x1'].forEach(id => T.propostas.find(p=>p.id===id).cuidador_email=null); }""")
    go("#/hoje"); go("#/agenda"); pg.wait_for_timeout(700)
    check("Agenda: dia de hoje lista os serviços", pg.locator("#selL .item").count() == 4)
    if engine == "webkit":
        hj = pg.evaluate("(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()")
        check("Agenda celular: dia mostra ícone + número de hóspedes", pg.locator(f".day[data-d='{hj}'] .bd.hosp").is_visible() and pg.inner_text(f".day[data-d='{hj}'] .bd.hosp").strip() == "4", pg.inner_text(f".day[data-d='{hj}'] .badges"))
    check("Agenda: resumo do dia escolhido (ex.: '4 hospedados · 1 visita')", "hospedad" in pg.inner_text("#selL .sel-res"))
    tap("#modo [data-m=lista]"); pg.wait_for_timeout(300)
    check("Agenda: visão Lista com os dias que têm serviço", pg.locator("#lista .ld").count() >= 1 and pg.locator("#cal").is_hidden())
    no_hscroll("Agenda lista")
    tap("#modo [data-m=mes]"); pg.wait_for_timeout(300)
    no_hscroll("Agenda")
    pg.screenshot(path=str(OUT / "app_agenda.png"))
    pg.evaluate("() => { const T=window.__FAKE_DB; T.propostas = T.propostas.filter(p=>!String(p.id).startsWith('x')); }")

    # ---------- Financeiro ----------
    go("#/financeiro"); pg.wait_for_timeout(900)
    check("Financeiro: botões A receber / Recebido / Repasses / Resumo, com R$ 360 a receber", pg.locator("#finAbas .fin-aba").count() == 4 and "R$ 360" in pg.inner_text("#finAbas [data-aba=receber]"), pg.inner_text("#finAbas").replace("\n"," "))
    check("Financeiro: sinal e saldo do mesmo serviço no mesmo cartão", pg.locator(".fin-card").count() == 1 and pg.locator(".fin-card .parc").count() == 2)
    check("Financeiro: Cobrar sempre disponível com WhatsApp", pg.locator(".fin-card [data-cobrar]").count() == 1)
    pg.locator("[data-pagar]").first.click(); pg.wait_for_timeout(300)
    check("Recebi: já vem com Pix e o valor da parcela", pg.locator(".modal #rF .chip.on").inner_text() == "Pix" and pg.input_value(".modal #rV") == "180")
    pg.fill(".modal #rV", "100"); pg.wait_for_timeout(150)
    check("Recebi: avisa quanto continua a receber", "Faltam R$ 80" in pg.inner_text(".modal #rDif"))
    pg.click(".modal #rOk"); pg.wait_for_timeout(900)
    check("Recebi parcial: R$ 100 pago via Pix e R$ 80 continuam em aberto", DB("T.pagamentos.filter(g=>g.pago_em&&g.forma==='pix'&&g.valor===100).length") == 1 and DB("T.pagamentos.filter(g=>!g.pago_em&&g.valor===80&&g.descricao.startsWith('Restante')).length") == 1)
    check("Financeiro: cartão mostra a parte paga com ✓", pg.locator(".fin-card .parc.ok").count() == 1)
    pg.click("#finAbas [data-aba=recebido]"); pg.wait_for_timeout(500)
    check("Recebido: total do mês R$ 100", "R$ 100" in pg.inner_text(".fin-total"))
    pg.click("#finAbas [data-aba=resumo]"); pg.wait_for_timeout(500)
    check("Resumo: frases de vendido e entrou", "vendeu" in pg.inner_text(".fin-frases") and "Entrou R$ 100" in pg.inner_text(".fin-frases"))
    pg.click("#finAbas [data-aba=receber]"); pg.wait_for_timeout(400)
    no_hscroll("Financeiro")

    # ---------- Ficha do pet ----------
    petid = DB("T.pets[0].id")
    go(f"#/pet/{petid}"); pg.wait_for_timeout(700)
    check("Pet: abre como perfil, com formulário escondido", pg.locator(".pf").count() == 1 and pg.locator("#fPet").is_hidden())
    pg.click("#bEditar"); pg.wait_for_timeout(300)
    check("Pet: Editar ficha mostra o formulário", pg.locator("#fPet").is_visible())
    pg.fill("[name=alimentacao]", "Golden 150g 2x ao dia"); pg.click("#fPet button[type=submit]"); pg.wait_for_timeout(500)
    check("Pet: ficha salva", DB("T.pets[0].alimentacao") == "Golden 150g 2x ao dia")
    check("Pet: botões de foto pequenos", pg.locator("#bFoto").bounding_box()["height"] <= 34)
    tap("#bRmFoto"); pg.wait_for_timeout(700)
    check("Pet: remover foto", DB("T.pets[0].foto_path") is None)
    no_hscroll("Ficha do pet")

    # ---------- v1.1: valor combinado ----------
    go(f"#/proposta/{pid}/editar"); pg.wait_for_timeout(900)
    pg.fill("[data-k=valorFechado]", "250"); pg.wait_for_timeout(3200)
    check("Valor combinado: total vira R$ 250", pg.inner_text("#calcTot") == "R$ 250", pg.inner_text("#calcTot"))
    check("Valor combinado: mostra a conta da tabela (R$ 360)", "R$ 360" in pg.inner_text("#valorTabela"))
    check("Valor combinado: PDF mostra a condição especial", "Condição especial combinada" in pg.inner_text("#page"))
    check("Valor combinado: salvo no banco", DB("T.propostas[0].valor_total") == 250)
    pg.fill("[data-k=valorFechado]", ""); pg.wait_for_timeout(3200)
    check("Valor combinado vazio: volta para a tabela", DB("T.propostas[0].valor_total") == 360)

    # ---------- v1.6: nome do tutor não salva pela metade ----------
    n_tut = DB("T.tutores.length")
    go("#/proposta/nova"); pg.wait_for_timeout(600)
    pg.click("[data-k=tutor]"); pg.keyboard.type("Car", delay=60); pg.wait_for_timeout(3500)
    check("Tutor: pausa no meio do nome não cria cliente pela metade", DB("T.tutores.length") == n_tut and DB("!T.tutores.some(t=>t.nome==='Car')"))
    pg.keyboard.type("olina Duarte", delay=40); pg.click("#petList [data-pk=nome]"); pg.keyboard.type("Mel", delay=40); pg.wait_for_timeout(3800)
    check("Tutor: ao sair do campo, cria um cliente só, com o nome inteiro", DB("T.tutores.length") == n_tut + 1 and DB("T.tutores.some(t=>t.nome==='Carolina Duarte')"))
    pg.click("[data-k=tutor]"); pg.keyboard.press("End"); pg.keyboard.type(" Silva", delay=40); pg.click("[data-k=obs]"); pg.wait_for_timeout(3800)
    check("Tutor: corrigir o nome atualiza o mesmo cliente (sem duplicar)", DB("T.tutores.length") == n_tut + 1 and DB("T.tutores.some(t=>t.nome==='Carolina Duarte Silva')"))
    nid = pg.evaluate("G.META.id")
    pg.evaluate(f"() => {{ const T=window.__FAKE_DB; const p=T.propostas.find(x=>x.id==='{nid}'); const tid=p.tutor_id; T.propostas=T.propostas.filter(x=>x.id!=='{nid}'); T.proposta_pets=T.proposta_pets.filter(x=>x.proposta_id!=='{nid}'); T.pets=T.pets.filter(x=>x.tutor_id!==tid); T.tutores=T.tutores.filter(t=>t.id!==tid); }}")
    go("#/propostas"); pg.wait_for_timeout(500)

    # ---------- v2.38: sugestões de cliente com os pets; buscar pelo WhatsApp ----------
    go("#/proposta/nova"); pg.wait_for_timeout(600)
    pg.click("[data-k=tutor]"); pg.keyboard.type("Sabr", delay=60); pg.wait_for_timeout(900)
    sug = pg.inner_text("#acList") if pg.is_visible("#acList") else ""
    check("Novo orçamento v2.38: sugestão do cliente mostra o nome do pet (Sabrina · Bento)", "Sabrina Teste" in sug and "Bento" in sug, sug)
    pg.fill("[data-k=tutor]", ""); pg.wait_for_timeout(300)
    pg.click("[data-k=tutorWhats]"); pg.keyboard.type("98888", delay=60); pg.wait_for_timeout(900)
    sw = pg.inner_text("#acWhats") if pg.is_visible("#acWhats") else ""
    check("Novo orçamento v2.38: digitar o WhatsApp mostra o cliente com esse número", "Cliente com este WhatsApp" in sw and "Sabrina Teste" in sw and "Bento" in sw, sw)
    pg.click("#acWhats button[data-tid]"); pg.wait_for_timeout(1200)
    check("Novo orçamento v2.38: tocar no cliente achado pelo WhatsApp preenche nome e pet", pg.input_value("[data-k=tutor]") == "Sabrina Teste" and pg.evaluate("!!G.S.tutor_id") and pg.input_value("#petList [data-pk=nome]") == "Bento")
    sem_rolagem = pg.evaluate("document.documentElement.scrollWidth") <= 432
    check("Novo orçamento v2.38: sem rolagem lateral com as sugestões", sem_rolagem)
    pg.wait_for_timeout(3500); nid2 = pg.evaluate("G.META.id")
    if nid2: pg.evaluate(f"() => {{ const T=window.__FAKE_DB; T.propostas=T.propostas.filter(x=>x.id!=='{nid2}'); T.proposta_pets=T.proposta_pets.filter(x=>x.proposta_id!=='{nid2}'); }}")
    go("#/propostas"); pg.wait_for_timeout(500)

    # ---------- v1.2: duas opções na mesma proposta ----------
    go(f"#/proposta/{pid}/editar"); pg.wait_for_timeout(900)
    check("2 opções: convite com atalhos (hospedagem ou visitas, avulso ou pacote)", "duas opções" in pg.inner_text("#optTabs") and pg.locator("#optTabs [data-par]").count() == 2)
    tap("#optTabs [data-par='hosp,visitas']"); pg.wait_for_timeout(500)
    check("2 opções: atalho já põe visitas na opção 2 com as mesmas datas", pg.evaluate("G.S.servico") == "visitas" and pg.evaluate("G.S.alt.servico") == "hosp" and pg.input_value("[data-k=v_ini]") == hoje)
    check("2 opções: cria a opção 2 e passa a editá-la", DB("true") and pg.evaluate("G.S.editando") == 2 and pg.locator("#optTabs .chip").count() == 2)
    tap("[data-chips=servico] .chip[data-v=visitas]")
    pg.fill("[data-k=v_ini]", hoje); pg.fill("[data-k=v_fim]", dois); pg.select_option("[data-k=v_dia]", "1"); pg.wait_for_timeout(300)
    check("2 opções: opção 2 = 3 visitas R$ 180", pg.inner_text("#calcTot") == "R$ 180", pg.inner_text("#calcTot"))
    check("2 opções: PDF mostra as duas, a 1 recomendada", pg.locator("#page .opt").count() == 2 and "recomendada" in pg.locator("#page .opt.rec").inner_text().lower() and "hospedagem" in pg.locator("#page .opt.rec").inner_text().lower())
    pg.wait_for_timeout(600)
    pg.locator("#page .cond").screenshot(path=str(OUT / "app_pix_duas_opcoes.png"))
    check("2 opções v2.37: PDF com um QR do sinal para cada opção (R$ 180 e R$ 90)", pg.locator("#page .cond .pix-duplo img").count() == 2 and "R$ 180" in pg.inner_text("#page .cond") and "R$ 90" in pg.inner_text("#page .cond"), pg.inner_text("#page .cond")[-200:])
    pg.wait_for_timeout(3200)
    check("2 opções: banco guarda a recomendada (R$ 360, hospedagem) e a outra no payload", DB("T.propostas[0].valor_total===360 && T.propostas[0].servico==='hosp' && T.propostas[0].payload.alt.servico==='hosp' && T.propostas[0].payload.servico==='visitas'"))
    check("2 opções: resumo da lista cita a opção 2", "ou opção 2" in DB("T.propostas[0].resumo"))
    tap("#optTabs [data-opt=rec]"); pg.wait_for_timeout(3400)
    check("2 opções: recomendar a 2 muda o destaque e o valor salvo", "Visitas" in pg.locator("#page .opt.rec").inner_text() and DB("T.propostas[0].valor_total") == 180 and DB("T.propostas[0].servico") == "visitas")
    tap("#optTabs .chip[data-opt='1']"); pg.wait_for_timeout(400)
    check("2 opções: voltar para a opção 1 mantém a hospedagem", pg.evaluate("G.S.servico") == "hosp" and pg.inner_text("#calcTot") == "R$ 360")
    tap(ENV); pg.wait_for_timeout(500); msg2 = pg.inner_text(".modal pre")
    check("2 opções: mensagem lista as duas e pede a escolha", "duas opções" in msg2 and "Opção 2 (recomendada)" in msg2 and "R$ 360" in msg2 and "qual opção" in msg2, msg2[:80])
    check("2 opções v2.37: mensagem leva o Pix do sinal de cada opção", msg2.count("br.gov.bcb.pix") == 2 and "Opção 1* · sinal R$ 180" in msg2 and "Opção 2* · sinal R$ 90" in msg2, msg2[-400:])
    pg.click(".modal [data-close]"); pg.wait_for_timeout(300)
    # duplicar para testar o aceite de uma opção
    tap("#pMenu"); pg.wait_for_timeout(300); pg.click(".modal [data-dup]"); pg.wait_for_timeout(3200)
    dup = pg.evaluate("G.META.id")
    tap("#pMenu"); pg.wait_for_timeout(300)
    check("2 opções: menu oferece aceitar a opção 1 ou a 2", pg.locator(".modal [data-esc]").count() == 2)
    pg.click(".modal [data-esc='1']"); pg.wait_for_timeout(1500)
    check("2 opções: aceitou a opção 1 → aceita com R$ 360 e sinal de R$ 180", DB(f"(()=>{{const p=T.propostas.find(x=>x.id==='{dup}'); return p.status==='aceita' && p.valor_total===360 && p.payload.escolhida===1 && T.pagamentos.filter(g=>g.proposta_id===p.id).map(g=>g.valor).join()==='180,180'}})()"))
    check("2 opções: PDF marca a opção escolhida e volta o QR do Pix", "escolhida" in pg.locator("#page .opt.rec").inner_text().lower() and pg.locator("#page .cond img").count() == 1)
    tap("#pMenu"); pg.wait_for_timeout(300); pg.click(".modal [data-del]"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(800)
    pg.evaluate(f"() => {{ const T=window.__FAKE_DB; T.pagamentos=T.pagamentos.filter(g=>g.proposta_id!=='{dup}'); }}")
    go(f"#/proposta/{pid}/editar"); pg.wait_for_timeout(900)
    # C-05: pets diferentes em cada opção
    n0 = pg.locator("#petList .pet").count()
    tap("#addPet"); pg.wait_for_timeout(300); pg.locator("#petList .pet").last.locator("[data-pk=nome]").fill("Mel"); pg.wait_for_timeout(300)
    tap("#optTabs .chip[data-opt='2']"); pg.wait_for_timeout(300)
    v2a = pg.inner_text("#calcTot")
    check("C-05: com 2 pets aparecem os pets da opção", pg.locator("#optTabs [data-optpet]").count() == n0 + 1)
    pg.locator("#optTabs [data-optpet]").last.click(); pg.wait_for_timeout(400)
    v2b = pg.inner_text("#calcTot")
    check("C-05: tirar um pet da opção 2 muda só o preço dela", v2a != v2b and pg.evaluate("G.S.petsFora.length") == 1, f"{v2a} -> {v2b}")
    check("C-05: PDF diz para quem é a opção 2", pg.locator("#page .opt .opt-quem").count() == 1 and "Para" in pg.inner_text("#page .opt-quem"))
    tap("#optTabs .chip[data-opt='1']"); pg.wait_for_timeout(300)
    check("C-05: opção 1 continua com todos os pets", all("on" in (c or "") for c in pg.eval_on_selector_all("#optTabs [data-optpet]", "els => els.map(e => e.className)")))
    tap("#optTabs .chip[data-opt='2']"); pg.wait_for_timeout(300)
    pg.locator("#optTabs [data-optpet].on").first.click(); pg.wait_for_timeout(300)
    check("C-05: não deixa a opção sem nenhum pet", pg.evaluate("G.S.petsFora.length") == 1)
    pg.wait_for_timeout(3300)
    check("C-05: resumo da opção 2 guarda os pets dela", DB("(()=>{const o=T.propostas[0].payload.opcoes; return o && o[1].pets && o[1].pets.length===1 && !o[0].pets})()"))
    pg.locator("#petList .pet").last.locator("[data-rm]").click(); pg.wait_for_timeout(400)
    tap("#optTabs .chip[data-opt='2']"); pg.wait_for_timeout(300); tap("#optTabs [data-opt=rm]"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(3400)
    check("2 opções: remover a opção 2 volta a ser proposta simples de hospedagem R$ 360", DB("!T.propostas[0].payload.alt && T.propostas[0].valor_total===360 && T.propostas[0].servico==='hosp'") and pg.locator("#page .opts").count() == 0)
    no_hscroll("Editor com 2 opções")

    # ---------- v1.1: orçamento importado (sem datas) ----------
    pg.evaluate("""() => { const T=window.__FAKE_DB; T.tutores.push({id:'tImp',nome:'Louise',whatsapp:null,created_at:new Date().toISOString()});
      T.pets.push({id:'pImp',tutor_id:'tImp',nome:'Benedita',especie:'cao',raca:'Dachshund',idade:'3 anos',porte:'P',passeia:true,ativo:true,reativo:false,foto_path:null});
      T.propostas.push({id:'imp1',numero:'PL-2026-090',ano:2026,seq:90,status:'enviada',servico:'hosp',tutor_id:'tImp',tutor_nome:'Louise',data_inicio:null,data_fim:null,valor_total:680,valor_cheio:1000,
        payload:{tutor:'Louise',servico:'hosp',cidade:'BC',tutor_id:'tImp',valorFechado:'680',obs:'importado',pets:[{id:'a1',pet_id:'pImp',nome:'Benedita',especie:'cao',raca:'Dachshund',idade:'3 anos',porte:'P',passeia:true}],importada:{quando:'Pet Sister, jul–out/2026',nota:'Datas não registradas.'}},
        created_at:new Date(Date.now()-86400000).toISOString()});
      T.proposta_pets.push({proposta_id:'imp1',pet_id:'pImp'}); }""")
    go("#/proposta/imp1"); pg.wait_for_timeout(900)
    check("Importado: aviso de orçamento do histórico", "importado do histórico" in pg.inner_text("#impBanner"))
    check("Importado: valor combinado carregado", pg.input_value("[data-k=valorFechado]") == "680")
    pg.fill("[data-k=obs]", "completando depois"); pg.wait_for_timeout(3200)
    check("Importado: editar sem datas não zera o valor", DB("T.propostas.find(p=>p.id==='imp1').valor_total") == 680)
    go("#/tutor/tImp"); pg.wait_for_timeout(700)
    check("Tutor: seção Histórico de orçamentos", "Histórico de orçamentos" in pg.inner_text("#view") and pg.locator(".item.hist").count() == 1)
    go("#/tutores"); pg.wait_for_timeout(900)
    check("Clientes: quanto cada um contratou (antes 'Propostas por cliente')", "contratado" in pg.inner_text("#lista"))
    pg.evaluate("() => { const T=window.__FAKE_DB; T.propostas=T.propostas.filter(p=>p.id!=='imp1'); T.proposta_pets=T.proposta_pets.filter(x=>x.proposta_id!=='imp1'); T.pets=T.pets.filter(p=>p.id!=='pImp'); T.tutores=T.tutores.filter(t=>t.id!=='tImp'); }")

    # ---------- v1.1: níveis de acesso (admin) e manual ----------
    go("#/config"); pg.wait_for_timeout(700)
    check("Config (admin): escolhe o nível de cada pessoa", pg.locator("#adm select[data-papel]").count() == 2)
    pg.select_option("#adm select[data-papel='larissa@exemplo.com']", "assistente"); pg.wait_for_timeout(600)
    check("Config (admin): nível da Larissa alterado", DB("T.admins.find(a=>a.email==='larissa@exemplo.com').papel") == "assistente")
    pg.select_option("#adm select[data-papel='larissa@exemplo.com']", "gestora"); pg.wait_for_timeout(500)
    go("#/ajuda"); pg.wait_for_timeout(900)
    check("Manual: abre dentro do painel", "Manual do painel" in pg.inner_text(".manual h1") and pg.locator(".manual table").count() >= 4)
    y0 = pg.evaluate("scrollY"); pg.click(".manual a[data-ancora=niveis-de-acesso]"); pg.wait_for_timeout(900)
    check("Manual: link do sumário rola até a seção (sem trocar de tela)", pg.evaluate("scrollY") > y0 and pg.evaluate("location.hash") == "#/ajuda")
    no_hscroll("Manual")

    # ---------- v1.3: Cobrar resposta e ações rápidas ----------
    pg.evaluate("""() => { const T=window.__FAKE_DB; const d=n=>new Date(Date.now()-n*86400000).toISOString(); const amanha=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
      T.tutores.push({id:'tc',nome:'Carla Souza',whatsapp:'(47) 97777-1111'});
      T.pets.push({id:'pc',tutor_id:'tc',nome:'Nina',especie:'cao',porte:'P',passeia:true,ativo:true,reativo:false});
      const fut=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10); const base={servico:'hosp',tutor_id:'tc',tutor_nome:'Carla Souza',valor_total:500,valor_cheio:500,payload:{},cobrancas:0,data_inicio:fut(30),data_fim:fut(34)};
      [['c1',5,null],['c2',0,null],['c3',20,null],['c4',6,null],['c5',4,amanha]].forEach(([id,dd,lem],i)=>{ T.propostas.push(Object.assign({},base,{id,numero:'PL-T-0'+i,status:'enviada',enviada_em:d(dd),created_at:d(dd),lembrar_em:lem})); T.proposta_pets.push({proposta_id:id,pet_id:'pc'}); });
      const c4=T.propostas.find(p=>p.id==='c4'); c4.payload={alt:{servico:'visitas'},escolhida:null,opcoes:[{n:1,servico:'hosp',titulo:'Hospedagem no Pet Lar',valor_total:500,valor_cheio:500,data_inicio:'2026-12-20',data_fim:'2026-12-24'},{n:2,servico:'visitas',titulo:'Pet Sitter · Visitas em casa',valor_total:350,valor_cheio:380,data_inicio:'2026-12-20',data_fim:'2026-12-24'}]}; }""")
    go("#/propostas"); pg.wait_for_timeout(1000)
    secN = lambda k: pg.locator(f".secoes .sec-b[data-sec={k}] .n, .secoes .sec-b[data-sec={k}] b").first.inner_text() if pg.locator(f".secoes .sec-b[data-sec={k}] .n, .secoes .sec-b[data-sec={k}] b").count() else "0"
    check("A fazer: só quem pede cobrança agora (c1 e c4)", pg.locator(".pwrap[data-pid=c1]").count() == 1 and pg.locator(".pwrap[data-pid=c4]").count() == 1 and "Cobrar resposta" in pg.inner_text("#cb"))
    check("A fazer: recentes, adiadas e paradas não aparecem aqui", pg.locator(".pwrap[data-pid=c2], .pwrap[data-pid=c3], .pwrap[data-pid=c5]").count() == 0)
    go("#/propostas/aguardando"); pg.wait_for_timeout(900); txt = pg.inner_text("#cb")
    check("Aguardando: enviadas há pouco, adiadas e paradas, sem repetir as de A fazer", "Enviadas há pouco" in txt and "Adiadas" in txt and "mais de 15 dias" in txt and pg.locator(".pwrap[data-pid=c2]").count() == 1 and pg.locator(".pwrap[data-pid=c3]").count() == 1 and pg.locator(".pwrap[data-pid=c1]").count() == 0)
    go("#/propostas"); pg.wait_for_timeout(900)
    link = pg.locator(".pwrap[data-pid=c1] [data-qa=cobrar]")
    href = link.get_attribute("href")
    check("Cobrar: WhatsApp do tutor com mensagem pronta (1ª cobrança)", "wa.me/5547977771111" in href and "Nina" in __import__("urllib.parse").parse.unquote(href))
    with ctx.expect_page() as popup: link.click()
    popup.value.close(); pg.wait_for_timeout(800)
    check("Cobrar: cobrança registrada (1×) e lembrete marcado", DB("(()=>{const p=T.propostas.find(x=>x.id==='c1'); return p.cobrancas===1 && !!p.cobrada_em && !!p.lembrar_em})()"))
    check("Cobrar: depois de cobrar sai de A fazer", pg.locator(".pwrap[data-pid=c1]").count() == 0)
    go("#/propostas/aguardando"); pg.wait_for_timeout(900)
    check("Cobrar: cobrada vai para Aguardando e a 2ª cobrança muda o tom", pg.locator(".pwrap[data-pid=c1]").count() == 1 and "procuradas" in pg.evaluate("""() => decodeURIComponent(document.querySelector('.pwrap[data-pid=c1] [data-qa=cobrar]').href)"""))
    go("#/propostas"); pg.wait_for_timeout(900)
    pg.click(".pwrap[data-pid=c4] [data-qa=adiar]"); pg.wait_for_timeout(300); pg.click(".modal [data-d='7']"); pg.wait_for_timeout(700)
    check("Cobrar: adiar 1 semana grava o lembrete e tira de A fazer", DB("T.propostas.find(x=>x.id==='c4').lembrar_em") == pg.evaluate("(()=>{const d=new Date();d.setDate(d.getDate()+7);return d.toISOString().slice(0,10)})()") and pg.locator(".pwrap[data-pid=c4]").count() == 0)
    go("#/propostas/aguardando"); pg.wait_for_timeout(900)
    pg.click("#bExpirar"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(700)
    check("Aguardando: paradas marcadas como sem resposta", DB("T.propostas.find(x=>x.id==='c3').status") == "expirada")
    pg.wait_for_timeout(300)
    no_hscroll("Propostas A fazer")
    pg.screenshot(path=str(OUT / "app_cobrar.png"))
    # Propostas: ações direto da lista
    go("#/propostas/todas"); tap("#fil .chip[data-v=enviada]"); pg.wait_for_timeout(800)
    check("Lista: enviadas com 2 botões (Cobrar e Respondeu?)", pg.locator(".pwrap[data-pid=c2] .qa-b").count() == 2 and pg.locator(".pwrap[data-pid=c2] [data-qa=cobrar]").count() == 1 and pg.locator(".pwrap[data-pid=c2] [data-qa=menu]").count() == 1)
    pg.click(".pwrap[data-pid=c2] [data-qa=menu]"); pg.wait_for_timeout(300); pg.click(".modal [data-r=recusada]"); pg.wait_for_timeout(700)
    check("Lista: recusou direto da lista", DB("T.propostas.find(x=>x.id==='c2').status") == "recusada")
    pg.click(".toast.acao button"); pg.wait_for_timeout(700)
    check("Lista: desfazer volta para enviada", DB("T.propostas.find(x=>x.id==='c2').status") == "enviada")
    pg.click(".pwrap[data-pid=c2] [data-qa=menu]"); pg.wait_for_timeout(300); pg.click(".modal [data-r=aceita]"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(900)
    check("Lista: aceitou com confirmação → sinal e saldo lançados", DB("T.propostas.find(x=>x.id==='c2').status==='aceita' && T.pagamentos.filter(g=>g.proposta_id==='c2').length===2"))
    tem_aviso = pg.locator(".modal .msg-prev").count() == 1
    check("Aceite: oferece avisar o tutor no WhatsApp com o link da área do tutor", tem_aviso and "/t/#" in pg.inner_text(".modal .msg-prev") and pg.locator(".modal a.btn.wa").count() == 1)
    if pg.locator(".modal").count(): pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.click(".pwrap[data-pid=c4] [data-qa=menu]"); pg.wait_for_timeout(300); pg.click(".modal [data-r=aceita]"); pg.wait_for_timeout(500)
    check("Lista: proposta de 2 opções pergunta qual foi aceita", pg.locator(".modal [data-n]").count() == 2)
    pg.click(".modal [data-n='2']"); pg.wait_for_timeout(900)
    if pg.locator(".modal").count(): pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    check("Lista: aceitou a opção 2 → valor, serviço e sinal da opção 2", DB("(()=>{const p=T.propostas.find(x=>x.id==='c4'); return p.status==='aceita' && p.valor_total===350 && p.servico==='visitas' && p.payload.escolhida===2 && T.pagamentos.filter(g=>g.proposta_id==='c4').map(g=>g.valor).join()==='175,175'})()"))
    go("#/proposta/c2"); pg.wait_for_timeout(1200)
    check("Proposta aceita abre como resumo (valores, parcelas e Editar)", pg.locator(".serv-val").count() == 1 and pg.locator(".serv-val .parc").count() == 2 and pg.locator(".row-actions a[href='#/proposta/c2/editar']").count() == 1)
    no_hscroll("Resumo do serviço")
    pg.click("a[href='#/proposta/c2/editar']"); pg.wait_for_timeout(1500)
    check("Editar proposta abre o formulário", pg.locator("#pEnviar").count() == 1)
    pg.evaluate("localStorage.setItem('petlar_aj_aberto','0')"); go("#/propostas"); pg.wait_for_timeout(400); go("#/proposta/nova"); pg.wait_for_timeout(1200)
    check("Proposta: passo 4 fechado mostra resumo e abre ao tocar", pg.locator("#cardAj.fechado").count() == 1 and "desconto" in pg.inner_text("#ajRes"))
    pg.click("#ajToggle"); pg.wait_for_timeout(200)
    check("Proposta: passo 4 abre", pg.locator("#cardAj.fechado").count() == 0 and pg.is_visible("[data-k=obs]"))
    if engine == "webkit": check("Proposta celular: total na barra de baixo", pg.inner_text("#ctaTot") != "")
    go("#/propostas/todas"); pg.wait_for_timeout(600)
    # seleção em lote
    tap("#fil .chip[data-v='']"); pg.wait_for_timeout(700)
    pg.click("#bSel"); pg.wait_for_timeout(300)
    pg.click(".pwrap[data-pid=c1]"); pg.click(".pwrap[data-pid=c5]"); pg.wait_for_timeout(200)
    check("Lote: conta as selecionadas", "2 selecionadas" in pg.inner_text("#loteN"))
    pg.click("#lote [data-lote=recusada]"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(800)
    check("Lote: 2 marcadas como recusadas de uma vez", DB("['c1','c5'].every(id=>T.propostas.find(x=>x.id===id).status==='recusada')") and pg.locator("#lote.hide").count() == 1)
    no_hscroll("Propostas com ações")
    pg.screenshot(path=str(OUT / "app_propostas_acoes.png"))
    go("#/hoje"); pg.wait_for_timeout(900)
    check("Hoje: um atalho só para Propostas › A fazer, sem repetir a lista", pg.locator("#fu .qa").count() == 0 and (pg.locator("#fu .cobrar-card").count() == 0 or ("pede" in pg.inner_text("#fu") and pg.locator("#fu a[href='#/propostas']").count() == 1)) and pg.locator("#rasc").count() == 0)
    check("Hoje: 'Propostas em aberto' conta só as vivas", pg.locator("#kAguard b").count() == 1 and "Propostas em aberto" in pg.inner_text("#kAguard"))
    check("Menu: 5 abas (Hoje, Propostas, Agenda, Clientes, Financeiro) + Mais", [a.get_attribute("data-nav") for a in pg.locator(".bottomnav a").all()] == ["hoje", "propostas", "agenda", "clientes", "financeiro", "mais"])
    pg.evaluate("""() => { const T=window.__FAKE_DB; const ids=['c1','c2','c3','c4','c5']; T.propostas=T.propostas.filter(p=>!ids.includes(p.id)); T.proposta_pets=T.proposta_pets.filter(x=>!ids.includes(x.proposta_id)); T.pagamentos=T.pagamentos.filter(g=>!ids.includes(g.proposta_id)); T.pets=T.pets.filter(p=>p.id!=='pc'); T.tutores=T.tutores.filter(t=>t.id!=='tc'); }""")
    # quem fez a proposta + aniversários
    pg.evaluate("() => { const T=window.__FAKE_DB; if (T.propostas[0]) T.propostas[0].criado_por='larissa@exemplo.com'; const p=T.pets[0]; const h=new Date(); p.aniversario='2020-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0'); }")
    go("#/propostas/todas"); pg.wait_for_timeout(1500)
    check("Propostas: mostra quem fez cada proposta", "por Larissa" in pg.inner_text("#lista"))
    pg.click("[data-fabrir]"); pg.wait_for_timeout(300)
    check("Propostas: filtro 'Quem fez'", "Quem fez" in pg.inner_text("body")); pg.keyboard.press("Escape"); pg.evaluate("document.querySelectorAll('.modal-bg').forEach(m => m.remove())")
    go("#/hoje"); pg.wait_for_timeout(1500)
    check("Hoje: aniversário do pet com botão de parabéns", "Aniversários" in pg.inner_text("#anivs") and "Hoje!" in pg.inner_text("#anivs"))
    # armazenamento
    go("#/config"); pg.wait_for_timeout(1200)
    check("Config: medidor de espaço some enquanto o uso é baixo (L-32)", pg.locator("#armz").count() == 0)
    check("Cópia do banco: botão para o administrador", pg.locator("#bCopia").count() == 1)
    with pg.expect_download() as dl: pg.click("#bCopia")
    import json as _j; _c = _j.loads(open(dl.value.path()).read())
    check("Cópia do banco: baixa JSON com todas as tabelas", dl.value.suggested_filename.startswith("petlar-") and _c["contagem"]["tutores"] >= 1 and "pagamentos" in _c)
    # A-04: link de nova senha
    go("#/config"); pg.wait_for_timeout(800)
    pg.click("#adm [data-senha='larissa@exemplo.com']"); pg.wait_for_timeout(300); pg.click(".modal [data-ok]"); pg.wait_for_timeout(600)
    check("Config: manda link de nova senha para outra pessoa", "Link enviado" in pg.inner_text("body"))
    pg.wait_for_timeout(300); pg.click("#adm [data-provisoria='larissa@exemplo.com']"); pg.wait_for_timeout(300)
    prov = pg.input_value(".modal [name=s]")
    check("A-04: sugere senha provisória fácil de ditar", len(prov) == 11 and "-" in prov, prov)
    pg.click(".modal [type=submit]"); pg.wait_for_timeout(600)
    fn = DB("(window.__FAKE_FN||[]).at(-1)") or {}
    check("A-04: chama a função do servidor com e-mail e senha", fn.get("name") == "admin-senha" and fn.get("body", {}).get("email") == "larissa@exemplo.com" and fn["body"].get("senha") == prov)
    check("A-04: mostra a senha e a mensagem pronta", prov in pg.inner_text(".modal") and pg.locator(".modal a[href*='wa.me']").count() == 1)
    pg.click(".modal [data-close]"); pg.wait_for_timeout(200)

    # ---------- v1.4: filtros ----------
    pg.evaluate("""() => { const T=window.__FAKE_DB; const d=n=>new Date(Date.now()-n*86400000).toISOString();
      T.tutores.push({id:'tf1',nome:'Fábio Lima',whatsapp:'(47) 95555-0000',cidade:'Itajaí',bairro:'Fazenda'},{id:'tf2',nome:'Gabi Rocha',whatsapp:null,cidade:'Balneário Camboriú',bairro:'Centro'});
      T.pets.push({id:'pf1',tutor_id:'tf1',nome:'Thor',especie:'cao',porte:'G',passeia:true,ativo:true,reativo:true,foto_path:null},{id:'pf2',tutor_id:'tf2',nome:'Mia',especie:'gato',porte:'P',passeia:false,ativo:true,reativo:false,medicacao:'Remédio de tireoide',foto_path:null});
      T.propostas.push({id:'f1',numero:'PL-F-1',status:'enviada',servico:'banho',tutor_id:'tf1',tutor_nome:'Fábio Lima',cidade:'Itajaí',valor_total:160,valor_cheio:160,payload:{},created_at:d(40),enviada_em:d(40),data_inicio:null,data_fim:null},
                       {id:'f2',numero:'PL-F-2',status:'aceita',servico:'visitas',tutor_id:'tf2',tutor_nome:'Gabi Rocha',cidade:'Balneário Camboriú',valor_total:1200,valor_cheio:1200,payload:{},created_at:d(1),data_inicio:new Date().toISOString().slice(0,10),data_fim:new Date().toISOString().slice(0,10)});
      T.proposta_pets.push({proposta_id:'f1',pet_id:'pf1'},{proposta_id:'f2',pet_id:'pf2'});
      const h=new Date().toISOString().slice(0,10); T.pagamentos.push({id:'gf1',proposta_id:'f2',descricao:'Sinal (50%)',valor:600,vencimento:h,pago_em:null},{id:'gf2',proposta_id:'f2',descricao:'Saldo (50%)',valor:600,vencimento:h,pago_em:null}); }""")
    go("#/propostas/todas"); tap("#fil .chip[data-v='']"); pg.wait_for_timeout(800)
    n_todas = pg.locator("#lista .pwrap").count()
    def filtrar(fn):
        pg.click("#fbar [data-fabrir]"); pg.wait_for_timeout(300); fn(); pg.click(".modal [data-aplicar]"); pg.wait_for_timeout(900)
    filtrar(lambda: pg.click(".fmodal [data-c=servicos] [data-op=banho]"))
    check("Filtro Propostas: por serviço (banho)", pg.locator("#lista .pwrap").count() == 1 and "PL-F-1" in pg.inner_text("#lista"))
    check("Filtro Propostas: etiqueta removível e contador no botão", pg.locator("#fbar .ftag").count() == 1 and "· 1" in pg.inner_text("#fbar [data-fabrir]"))
    pg.click("#fbar [data-ftira=servicos]"); pg.wait_for_timeout(800)
    check("Filtro Propostas: tirar a etiqueta volta tudo", pg.locator("#lista .pwrap").count() == n_todas)
    filtrar(lambda: pg.click(".fmodal [data-c=criado] [data-per=ult7]"))
    check("Filtro Propostas: feita nos últimos 7 dias (some a de 40 dias)", "PL-F-1" not in pg.inner_text("#lista") and "PL-F-2" in pg.inner_text("#lista"))
    filtrar(lambda: (pg.click(".fmodal [data-c=criado] [data-per=ult7]"), pg.fill(".fmodal [data-c=valor] [data-min]", "1000")))
    check("Filtro Propostas: valor mínimo R$ 1.000", pg.locator("#lista .pwrap").count() == 1 and "PL-F-2" in pg.inner_text("#lista") and "Com os filtros" in pg.inner_text("#funil"))
    go("#/hoje"); go("#/propostas/todas"); pg.wait_for_timeout(700)
    check("Filtro Propostas: lembra o filtro ao voltar para a tela", pg.locator("#fbar .ftag").count() == 1 and pg.locator("#lista .pwrap").count() == 1)
    pg.click("#fbar [data-fabrir]"); pg.wait_for_timeout(300); pg.click(".modal [data-zerar]"); pg.wait_for_timeout(800)
    pg.select_option("#fbar [data-ford]", "valor_maior"); pg.wait_for_timeout(800)
    vals = pg.evaluate("[...document.querySelectorAll('#lista .pwrap .v')].map(e=>Number(e.textContent.replace(/\\D/g,'')))")
    check("Ordenar Propostas: maior valor primeiro", len(vals) > 1 and vals == sorted(vals, reverse=True), str(vals))
    pg.select_option("#fbar [data-ford]", "az"); pg.wait_for_timeout(800)
    nomes = pg.evaluate("[...document.querySelectorAll('#lista .pwrap .t')].map(e=>e.childNodes[0].textContent.trim().toLowerCase())")
    check("Ordenar Propostas: tutor de A a Z", nomes == sorted(nomes), str(nomes))
    pg.select_option("#fbar [data-ford]", "recentes"); pg.wait_for_timeout(800)
    check("Filtro Propostas: limpar filtros", pg.locator("#fbar .ftag").count() == 0 and pg.locator("#lista .pwrap").count() == n_todas)
    no_hscroll("Propostas com filtros")
    go("#/pets"); tap("#abas .chip[data-v=todos]"); pg.wait_for_timeout(700)
    filtrar(lambda: (pg.click(".fmodal [data-c=especie] [data-op=gato]")))
    check("Filtro Pets: só gatos", "Mia" in pg.inner_text("#lista") and "Thor" not in pg.inner_text("#lista"))
    pg.click("#fbar [data-ftira=especie]"); pg.wait_for_timeout(600)
    filtrar(lambda: pg.click(".fmodal [data-c=cuidados] [data-op=reativo]"))
    check("Filtro Pets: reativos", pg.locator("#lista .item").count() == 1 and "Thor" in pg.inner_text("#lista"))
    pg.click("#fbar [data-ftira=cuidados]"); pg.wait_for_timeout(500)
    go("#/tutores"); pg.wait_for_timeout(700)
    filtrar(lambda: pg.click(".fmodal [data-c=cidades] [data-op='Itajaí']"))
    check("Filtro Tutores: por cidade", pg.locator("#lista .item").count() == 1 and "Fábio" in pg.inner_text("#lista"))
    pg.click("#fbar [data-ftira=cidades]"); pg.wait_for_timeout(500)
    filtrar(lambda: pg.click(".fmodal [data-c=situacao] [data-op=enviada]"))
    check("Filtro Tutores: com orçamento sem resposta", "Fábio" in pg.inner_text("#lista") and "Gabi" not in pg.inner_text("#lista"))
    pg.click("#fbar [data-ftira=situacao]"); pg.wait_for_timeout(500)
    go("#/agenda"); pg.wait_for_timeout(900)
    filtrar(lambda: pg.click(".fmodal [data-c=servicos] [data-op=hosp]"))
    check("Filtro Agenda: só hospedagem esconde a visita de hoje", "Mia" not in pg.inner_text("#selL"))
    pg.click("#fbar [data-ftira=servicos]"); pg.wait_for_timeout(500)
    check("Filtro Agenda: sem filtro mostra a visita", "Mia" in pg.inner_text("#selL"))
    # v2.33 · L-43: trocar de tela rápido com a rede lenta não mostra erro da tela anterior por cima da nova
    pg.evaluate("window.__FAKE_ATRASO = 60"); ruins = []
    for i, (a, b) in enumerate([("#/agenda", "#/financeiro"), ("#/hoje", "#/propostas"), ("#/clientes", "#/agenda"), ("#/financeiro", "#/hoje")] * 3):
        pg.evaluate(f"() => {{ location.hash = '{a}'; setTimeout(() => location.hash = '{b}', {40 + i * 25}); }}"); pg.wait_for_timeout(2200)
        if "Não consegui abrir" in pg.inner_text("#view"): ruins.append(b)
    pg.evaluate("window.__FAKE_ATRASO = 0")
    check("Troca rápida de telas (rede lenta): nenhuma mostra 'Não consegui abrir'", not ruins, str(ruins))
    go("#/financeiro"); pg.wait_for_timeout(900)
    tot_ab = pg.locator(".fin-card").count()
    pg.fill("#busca", "Gabi"); pg.wait_for_timeout(600)
    check("Busca Financeiro: só a Gabi", pg.locator(".fin-card").count() == 1 and "Gabi" in pg.inner_text(".fin-card") and tot_ab > 1, f"{tot_ab}->{pg.locator('.fin-card').count()}")
    pg.fill("#busca", ""); pg.wait_for_timeout(600)
    no_hscroll("Financeiro com busca")
    pg.evaluate("""() => { const T=window.__FAKE_DB; const ids=['f1','f2']; T.propostas=T.propostas.filter(p=>!ids.includes(p.id)); T.proposta_pets=T.proposta_pets.filter(x=>!ids.includes(x.proposta_id)); T.pagamentos=T.pagamentos.filter(g=>!ids.includes(g.proposta_id)); T.pets=T.pets.filter(p=>!['pf1','pf2'].includes(p.id)); T.tutores=T.tutores.filter(t=>!['tf1','tf2'].includes(t.id)); }""")

    # ---------- v1.5: diário do pet ----------
    pg.evaluate("""() => { const T=window.__FAKE_DB; const h=new Date().toISOString().slice(0,10); const f=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
      T.tutores.push({id:'tD',nome:'Paula Mendes',whatsapp:'(47) 96666-2222'});
      T.pets.push({id:'pD1',tutor_id:'tD',nome:'Pipoca',especie:'cao',porte:'P',passeia:true,ativo:true,reativo:false},{id:'pD2',tutor_id:'tD',nome:'Paçoca',especie:'cao',porte:'P',passeia:true,ativo:true,reativo:false});
      T.propostas.push({id:'d1',numero:'PL-D-1',status:'aceita',servico:'hosp',tutor_id:'tD',tutor_nome:'Paula Mendes',valor_total:300,valor_cheio:300,payload:{},data_inicio:h,data_fim:f,created_at:new Date().toISOString()});
      T.proposta_pets.push({proposta_id:'d1',pet_id:'pD1'},{proposta_id:'d1',pet_id:'pD2'}); }""")
    go("#/hoje"); pg.wait_for_timeout(900)
    check("Hoje: cartão do atendimento com botão grande 'Registrar o dia'", pg.locator(".vis-card a[href='#/diario/d1']").count() == 1 and "Registrar o dia" in pg.inner_text(".vis-card:has(a[href='#/diario/d1'])") and "Nada marcado ainda" in pg.inner_text(".vis-card:has(a[href='#/diario/d1'])"))
    check("Hoje: atendimentos de hoje vêm antes dos números", pg.evaluate("(() => { const a=document.querySelector('#hoje'), b=document.querySelector('#kpis'); return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); })()"))
    pg.click("a[href='#/diario/d1']"); pg.wait_for_timeout(1000)
    check("Visita: abre com os dois pets e o dia de hoje", "Pipoca" in pg.inner_text("#view") and "Paçoca" in pg.inner_text("#view") and pg.inner_text("#dNome").startswith("Hoje"))
    check("Visita: hospedagem no 1º dia tem 'Chegou' e botões grandes", pg.locator("#dBtns [data-t=chegou]").count() == 1 and pg.locator("#dBtns .vis-b").first.bounding_box()["height"] >= 90)
    check("Visita: primeiro dia do serviço não volta para o dia anterior", pg.is_disabled("#dPrev"))
    pg.click("[data-t=comeu]"); pg.wait_for_timeout(700)
    check("Visita: 1 toque registra para os 2 pets", DB("T.diario.filter(r=>r.tipo==='comeu').length") == 2)
    check("Visita: o botão fica marcado com a hora", "feito" in pg.get_attribute("#dBtns [data-t=comeu]", "class") and ":" in pg.inner_text("#dBtns [data-t=comeu] small"))
    check("Visita: linha do tempo junta os dois pets numa linha", pg.locator(".tl-i").count() == 1 and "Pipoca e Paçoca" in pg.inner_text("#dLista"))
    pg.click("#dPets [data-pet=pD2]"); pg.click("[data-t=passeio]"); pg.wait_for_timeout(700)
    check("Visita: registrar só para um pet", DB("T.diario.filter(r=>r.tipo==='passeio').map(r=>r.pet_id).join()") == "pD1")
    pg.click(".toast.acao button"); pg.wait_for_timeout(700)
    check("Visita: desfazer apaga o registro", DB("T.diario.filter(r=>r.tipo==='passeio').length") == 0)
    pg.click("#dPets [data-pet=pD2]")
    pg.click("[data-t=nota]"); pg.wait_for_timeout(300); pg.fill("#dTxt", "Dormiram juntinhos no sofá"); pg.click(".modal [data-ok]"); pg.wait_for_timeout(700)
    check("Visita: recado registrado", "juntinhos" in pg.inner_text("#dLista"))
    with pg.expect_file_chooser() as fc: pg.click("[data-t=foto]")
    fc.value.set_files(str(ROOT / "tests" / "foto_teste.jpg")); pg.wait_for_timeout(1200)
    pg.fill("#dTxt", "Passeio na praia"); pg.click(".modal [data-ok]"); pg.wait_for_timeout(1000)
    check("Visita: foto vai direto para o painel (armazenamento privado) e aparece na linha do tempo", DB("(()=>{const r=T.diario.find(x=>x.tipo==='foto'); return !!r && !!window.__FAKE_STORE[r.foto_path] && r.foto_path.startsWith('diario/')})()") and pg.locator("#dLista img").count() == 1)
    with pg.expect_file_chooser() as fc: pg.click("[data-t=foto]")
    fc.value.set_files(str(ROOT / "tests" / "video_teste.mp4")); pg.wait_for_timeout(2500)
    pg.fill("#dTxt", "Correndo no quintal"); pg.click(".modal [data-ok]"); pg.wait_for_timeout(1000)
    check("Visita: vídeo enviado e aparece na linha do tempo com play", DB("(()=>{const r=T.diario.find(x=>x.tipo==='video'); return !!r && r.foto_path.endsWith('.mp4') && !!window.__FAKE_STORE[r.foto_path]})()") and pg.locator("#dLista video").count() == 1)
    pg.evaluate("() => { const T=window.__FAKE_DB; const ids=T.diario.filter(r=>r.tipo==='video').map(r=>r.id); T.diario=T.diario.filter(r=>!ids.includes(r.id)); }")
    go("#/diario/d1"); pg.wait_for_timeout(1000)
    pg.locator(".tl-i").first.click(); pg.wait_for_timeout(300); pg.fill("#eHora", "07:30"); pg.click(".modal [data-salvar]"); pg.wait_for_timeout(700)
    check("Visita: ajustar a hora de um registro", "07:30" in pg.inner_text("#dLista") and DB("T.diario.filter(r=>r.tipo==='comeu').every(r=>new Date(r.criado_em).getHours()===7)"))
    pg.click("#dLink"); pg.wait_for_timeout(700)
    check("Visita: 'Mandar só o link' mostra a mensagem com o link e o WhatsApp da tutora", "/t/#" in pg.inner_text(".modal pre") and "5547966662222" in pg.get_attribute(".modal a.wa", "href"))
    pg.click(".modal button[data-close]"); pg.wait_for_timeout(300)
    check("Visita: botão fixo 'Terminar e avisar Paula'", "Terminar e avisar Paula" in pg.inner_text("#dRel"))
    pg.click("#dRel"); pg.wait_for_timeout(900); rel = pg.input_value(".modal #dMsg")
    check("Visita: resumo pronto, com o link da página do tutor", "Resumo de hoje" in rel and "07:30" in rel and "Comeu" in rel and "Oi, Paula" in rel and "/t/#" in rel and "e o dia completo" in rel, rel[-220:])
    check("Visita: link do tutor criado sozinho", DB("T.tutor_acessos.filter(a=>a.tutor_id==='tD').length") == 1)
    pg.fill(".modal #dMsg", rel + "\nBeijo!")
    with pg.expect_popup() as pop: pg.click(".modal [data-zap]")
    zap = pop.value.url; pop.value.close(); pg.wait_for_timeout(500)
    check("Visita: abre o WhatsApp da tutora com o texto editado", "5547966662222" in zap and "Beijo" in zap)
    check("Visita: depois de mandar, o botão mostra 'Resumo enviado'", "Resumo enviado" in pg.inner_text("#dRel"))
    no_hscroll("Visita")
    pg.screenshot(path=str(OUT / "app_diario.png"), full_page=True)
    go("#/hoje"); pg.wait_for_timeout(1000)
    vc = ".vis-card:has(a[href='#/diario/d1'])"
    check("Hoje: cartão mostra 'Resumo enviado'", "Resumo enviado" in pg.inner_text(vc) and "ok" in pg.get_attribute(vc, "class"), pg.inner_text(vc) + " | " + str(pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('petlar_resumo'))")) + " | " + pg.evaluate("location.hash"))
    go("#/pet/pD1"); pg.wait_for_timeout(1000)
    check("Ficha do pet: mostra o diário", "Diário" in pg.inner_text("#view") and "juntinhos" in pg.inner_text("#diarioPet"))
    pg.evaluate("""() => { const T=window.__FAKE_DB; T.diario=[]; T.propostas=T.propostas.filter(p=>p.id!=='d1'); T.proposta_pets=T.proposta_pets.filter(x=>x.proposta_id!=='d1'); T.pagamentos=T.pagamentos.filter(g=>g.proposta_id!=='d1'); T.pets=T.pets.filter(p=>!['pD1','pD2'].includes(p.id)); T.tutores=T.tutores.filter(t=>t.id!=='tD'); }""")

    # ---------- Falha de rede ao salvar ----------
    go(f"#/proposta/{pid}/editar"); pg.wait_for_timeout(800)
    pg.evaluate("() => { window.__FAKE_FAIL = q => q.t==='propostas' && q.op==='update'; }")
    pg.fill("[data-k=obs]", "vai falhar"); pg.wait_for_timeout(3200)
    check("Erro ao salvar aparece para o usuário", "Erro" in pg.inner_text("#saveState"))
    pg.evaluate("() => { window.__FAKE_FAIL = null; }"); pg.fill("[data-k=obs]", "voltou a internet"); pg.wait_for_timeout(3200)
    check("Depois da falha, salva normalmente", DB("T.propostas[0].payload.obs") == "voltou a internet")

    # ---------- Sair e login ----------
    go("#/config"); pg.click("#bSair"); pg.wait_for_timeout(700)
    check("Sair leva para o login", pg.is_visible("#fLogin"))
    pg.fill("#fLogin [name=email]", "teste@petlar.app"); pg.fill("#fLogin [name=senha]", "errada"); pg.click("#fLogin button[type=submit]"); pg.wait_for_timeout(500)
    check("Login: senha errada mostra aviso", "incorretos" in pg.inner_text("#fLogin"))
    pg.fill("#fLogin [name=email]", "teste@petlar.app"); pg.fill("#fLogin [name=senha]", "senha123"); pg.click("#fLogin button[type=submit]"); pg.wait_for_timeout(1200)
    check("Login: entra no painel", pg.is_visible(".appbar") and pg.locator(".kpi").count() == 2)
    pg.screenshot(path=str(OUT / "app_hoje_final.png"))

    # ---------- v1.1: assistente e gestora (outra sessão) ----------
    def sessao(papel):
        c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        c.add_init_script(f"window.__FAKE_PAPEL = '{papel}'; window.__PETLAR_DIARIO = true;")
        q = c.new_page(); q.on("pageerror", lambda e: errs.append(papel + ": " + str(e))); q.goto(URL); q.wait_for_timeout(1500); return c, q
    # ---------- C-02: completar cadastros ----------
    pg.evaluate("() => window.__FAKE_DB.tutores.push({id:'tSemZap',nome:'Cliente Sem Zap',whatsapp:null,created_at:new Date().toISOString()})")
    go("#/hoje"); pg.wait_for_timeout(1500)
    go("#/agenda"); pg.wait_for_timeout(500); go("#/hoje"); pg.wait_for_timeout(1500)
    check("C-02: Hoje avisa só o que trava (ex.: tutor sem WhatsApp)", pg.locator(".pend-card[href='#/completar']").count() == 1 and "sem WhatsApp" in pg.inner_text(".pend-card[href='#/completar']"))
    go("#/completar"); pg.wait_for_timeout(1200)
    check("C-02: um tipo por vez, com botões e contagem", pg.locator(".cp-abas .chip").count() >= 2 and pg.locator(".cp-list").count() == 1)
    check("C-02: lista clientes sem WhatsApp", pg.locator("[data-sec=semWhats] .cp-f").count() >= 1)
    f = pg.locator("[data-sec=semWhats] .cp-f").first; tid = f.get_attribute("data-tutor"); n1 = pg.locator("[data-sec=semWhats] .cp-f").count()
    f.locator("input").fill("(47) 98888-1234"); f.locator("button.btn").click(); pg.wait_for_timeout(700)
    check("C-02: salva o WhatsApp ali mesmo e tira da lista", DB(f"T.tutores.find(t=>t.id==='{tid}').whatsapp") == "(47) 98888-1234" and pg.locator(f"[data-tutor='{tid}']").count() == 0)
    pg.click(".cp-abas [data-cpaba=semFoto]"); pg.wait_for_timeout(300)
    check("C-02: aba Foto lista pets sem foto", pg.locator("[data-sec=semFoto] [data-foto]").count() >= 1)
    nf = pg.locator("[data-sec=semFoto] .item").count(); pg.locator("[data-sec=semFoto] [data-ns]").first.click(); pg.wait_for_timeout(300)
    check("C-02: 'não sei' tira o item da lista", pg.locator("[data-sec=semFoto] .item").count() == nf - 1 or (nf == 1 and pg.locator("[data-sec=semFoto]").count() == 0))
    pg.evaluate("localStorage.removeItem('petlar_cp_ignorar')"); go("#/hoje"); pg.wait_for_timeout(600); go("#/completar"); pg.wait_for_timeout(1000); pg.click(".cp-abas [data-cpaba=semFoto]"); pg.wait_for_timeout(300)
    b = pg.locator("[data-sec=semFoto] [data-foto]").first; pidf = b.get_attribute("data-foto")
    with pg.expect_file_chooser() as fc: b.click()
    fc.value.set_files(str(ROOT / "tests" / "foto_teste.jpg")); pg.wait_for_timeout(700); pg.click(".rc-modal [data-usar]"); pg.wait_for_timeout(1200)
    check("C-02: põe a foto do pet sem sair da tela", bool(DB(f"T.pets.find(p=>p.id==='{pidf}').foto_path")) and pg.locator(f"[data-foto='{pidf}']").count() == 0)
    no_hscroll("Completar cadastros")
    # A-04: quem entra com senha provisória precisa criar a própria senha
    c3 = br.new_context(**opts); c3.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    c3.add_init_script("window.__FAKE_META = { trocar_senha: true };")
    q3 = c3.new_page(); q3.goto(URL); q3.wait_for_timeout(600)
    if q3.locator("#fLogin").count():
        q3.fill("#fLogin [name=email]", "teste@petlar.app"); q3.fill("#fLogin [name=senha]", "senha123"); q3.click("#fLogin button[type=submit]"); q3.wait_for_timeout(1500)
    check("A-04: senha provisória abre 'Crie a sua senha'", "Crie a sua senha" in q3.inner_text("body"))
    q3.keyboard.press("Escape"); q3.wait_for_timeout(300)
    check("A-04: não dá para fechar sem trocar", q3.locator("#fTroca").count() == 1)
    q3.fill("#fTroca [name=s]", "minhasenha9"); q3.fill("#fTroca [name=r]", "outrasenha9"); q3.click("#fTroca button:not(.senha-olho)"); q3.wait_for_timeout(300)
    check("A-04: confere se as duas senhas são iguais", q3.locator("#fTroca").count() == 1)
    q3.fill("#fTroca [name=r]", "minhasenha9"); q3.click("#fTroca button:not(.senha-olho)"); q3.wait_for_timeout(500)
    up = q3.evaluate("(window.__FAKE_UPDATES||[]).at(-1)") or {}
    check("A-04: salva a senha nova e tira a marca de provisória", up.get("password") == "minhasenha9" and up.get("data", {}).get("trocar_senha") is False and q3.locator("#fTroca").count() == 0)
    c3.close()
    c2, q = sessao("assistente")
    q.evaluate("""() => { const T=window.__FAKE_DB; const h=new Date().toISOString().slice(0,10);
      T.tutores.push({id:'tA',nome:'Milena',whatsapp:'(47) 90000-0000',endereco:'Rua 1',bairro:'Centro',cidade:'BC'});
      T.pets.push({id:'pA',tutor_id:'tA',nome:'Duque',especie:'cao',raca:'Shih Tzu',porte:'P',passeia:true,ativo:true,reativo:false,medicacao:'Vermífugo dia 25'});
      T.propostas.push({id:'sA',numero:'PL-2026-050',status:'aceita',servico:'hosp',tutor_id:'tA',tutor_nome:'Milena',data_inicio:h,data_fim:h,valor_total:540,valor_cheio:540,payload:{obs:'Leva a caminha dele'},created_at:new Date().toISOString()});
      T.proposta_pets.push({proposta_id:'sA',pet_id:'pA'}); }""")
    q.evaluate("location.hash='#/agenda'"); q.wait_for_timeout(300); q.evaluate("location.hash='#/hoje'"); q.wait_for_timeout(900)
    check("Assistente: menu sem Propostas e sem Financeiro", q.locator(".bottomnav [data-nav=propostas]").count() == 0 and q.locator(".topnav [data-nav=financeiro]").count() == 0)
    check("Assistente: Hoje sem valores em R$ (só as listas do dia)", q.locator(".kpi").count() == 0 and "R$" not in q.inner_text("#view"))
    check("Assistente: sem botão de nova proposta", q.locator(".fab").count() == 0)
    check("Assistente: sem Cobrar no menu", q.locator("[data-nav=cobrar]").count() == 0)
    q.evaluate("location.hash='#/financeiro'"); q.wait_for_timeout(700)
    check("Assistente: Financeiro bloqueado (volta para Hoje)", q.evaluate("location.hash") == "#/hoje")
    q.evaluate("location.hash='#/proposta/sA'"); q.wait_for_timeout(900)
    t = q.inner_text("#view")
    check("Assistente: serviço abre sem valores, com cuidados e recado", "Duque" in t and "Vermífugo" in t and "caminha" in t and "R$" not in t)
    check("Assistente: serviço tem o botão do diário", q.locator("a[href='#/diario/sA']").count() == 1)
    q.click("a[href='#/diario/sA']"); q.wait_for_timeout(900); q.click("[data-t=comeu]"); q.wait_for_timeout(700)
    check("Assistente: consegue registrar no diário", q.evaluate("window.__FAKE_DB.diario.length") == 1 and "R$" not in q.inner_text("#view"))
    q.evaluate("location.hash='#/config'"); q.wait_for_timeout(700)
    check("Assistente: Configurações só mostra o próprio acesso", q.locator("#fS").count() == 0 and q.locator("#fA").count() == 0 and "Assistente" in q.inner_text("#view"))
    q.screenshot(path=str(OUT / "app_assistente.png")); c2.close()
    c3, q = sessao("gestora")
    q.evaluate("location.hash='#/config'"); q.wait_for_timeout(900)
    check("Gestora: edita Pix e configurações, mas não acessos", q.locator("#fS").count() == 1 and q.locator("#fA").count() == 0)
    check("Gestora: vê Propostas e Financeiro", q.locator(".topnav [data-nav=propostas]").count() == 1 and q.locator(".topnav [data-nav=financeiro]").count() == 1)
    c3.close()

    # ---------- Lote 2.7: parcelas, A receber, reconfirmar, validade do link ----------
    r = pg.evaluate("""async () => {
      const db = await import('/js/db.js'); const T = window.__FAKE_DB; const soma = id => T.pagamentos.filter(g => g.proposta_id === id).map(g => Number(g.valor));
      const hoje = new Date(); const iso = d => d.toISOString().slice(0, 10); const mais = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
      T.propostas.push({ id: 'z1', numero: 'PL-TESTE-1', tutor_nome: 'Zeca', status: 'enviada', servico: 'visitas', valor_total: 400, valor_cheio: 400, data_inicio: mais(10), data_fim: mais(12), payload: {} });
      await db.updateProposta('z1', { status: 'aceita' }); const a = soma('z1');
      await db.updateProposta('z1', { valor_total: 600 }); const b = soma('z1');
      const pid = T.pagamentos.find(g => g.proposta_id === 'z1').id; await db.marcarPago(pid, 'pix');
      await db.updateProposta('z1', { valor_total: 800 }); const c = T.pagamentos.filter(g => g.proposta_id === 'z1').map(g => g.descricao + ':' + g.valor + ':' + (g.pago_em ? 'pago' : 'aberto'));
      const pagoEm = T.pagamentos.find(g => g.id === pid).pago_em; const hl = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
      await db.updateProposta('z1', { status: 'cancelada' }); const d = T.pagamentos.filter(g => g.proposta_id === 'z1').map(g => g.descricao);
      T.propostas.push({ id: 'z2', numero: 'PL-TESTE-2', tutor_nome: 'Rita', status: 'recusada', servico: 'hosp', valor_total: 999, data_inicio: mais(2), data_fim: mais(4), payload: {} });
      T.propostas.push({ id: 'z3', numero: 'PL-TESTE-3', tutor_nome: 'Lia', status: 'enviada', servico: 'visitas', valor_total: 300, data_inicio: mais(1), data_fim: mais(3), enviada_em: new Date(Date.now() - 5 * 864e5).toISOString(), payload: {} });
      T.pagamentos.push({ id: 'gz2', proposta_id: 'z2', descricao: 'Sinal (50%)', valor: 500, vencimento: mais(0), pago_em: null, forma: null });
      const abertos = (await db.pagamentosAbertos()).map(g => g.id);
      return { a, b, c, d, dataLocal: pagoEm === hl, z2fora: !abertos.includes('gz2') };
    }""")
    check("Parcelas: aceitar cria 200 + 200", r["a"] == [200, 200], str(r["a"]))
    check("Parcelas: valor mudou (nada pago) → 300 + 300", r["b"] == [300, 300], str(r["b"]))
    check("Parcelas: valor mudou com sinal pago → mantém o pago e ajusta o resto", sorted(r["c"]) == ["Saldo (ajustado):500:aberto", "Sinal (50%):300:pago"] or sorted(r["c"]) == ["Saldo (50%):300:pago", "Saldo (ajustado):500:aberto"] or any(x.endswith(":pago") for x in r["c"]) and any(x == "Saldo (ajustado):500:aberto" for x in r["c"]), str(r["c"]))
    check("Parcelas: cancelar apaga só o que estava em aberto", len(r["d"]) == 1, str(r["d"]))
    check("Financeiro: 'Recebi' grava a data local", r["dataLocal"])
    check("A receber: ignora parcela de proposta recusada", r["z2fora"])
    go("#/cobrar/reconfirmar"); pg.wait_for_timeout(1200)
    check("Endereço antigo de Reconfirmar abre Propostas › A fazer", pg.evaluate("location.hash") == "#/propostas")
    check("A fazer: 'Serviço chegando' com quem recusou e com quem não respondeu", "Serviço chegando" in pg.inner_text("#cb") and pg.locator(".pwrap[data-pid=z2] [data-qa=reconf]").count() == 1 and pg.locator(".pwrap[data-pid=z3] [data-qa=reconf]").count() == 1)
    check("A fazer: proposta sem resposta com serviço chegando aparece uma vez só", pg.locator(".pwrap[data-pid=z3]").count() == 1)
    check("Respostas: rascunho/recusada sem botões enganosos", pg.locator(".pwrap[data-pid=z2] [data-qa=recusada]").count() == 0)
    pg.click(".pwrap[data-pid=z2] [data-qa=dispensar]"); pg.wait_for_timeout(700)
    check("Respostas: 'Resolveu sem a gente' tira da lista e grava", pg.locator(".pwrap[data-pid=z2]").count() == 0 and bool(DB("T.propostas.find(x=>x.id==='z2').reconfirmada_em")))
    pg.click(".pwrap[data-pid=z3] [data-qa=dispensar]"); pg.wait_for_timeout(700)
    check("Reconfirmar: quem não tinha respondido e resolveu sem a gente vai para Recusadas", DB("T.propostas.find(x=>x.id==='z3').status") == "recusada" and pg.locator(".pwrap[data-pid=z3]").count() == 0, str(DB("JSON.stringify(T.propostas.find(x=>x.id==='z3'))")) + " | " + str(pg.locator(".pwrap[data-pid=z3]").count()))
    pg.click(".toast.acao button"); pg.wait_for_timeout(700)
    check("Reconfirmar: desfazer volta para Enviada e para a lista", DB("T.propostas.find(x=>x.id==='z3').status") == "enviada" and not DB("T.propostas.find(x=>x.id==='z3').reconfirmada_em"))
    DB("(()=>{const p=T.propostas.find(x=>x.id==='z3'); p.status='recusada'; return 1})()")
    check("Menu: nomes claros (Propostas, Clientes, Configurações, Como usar)", all(t in pg.inner_text(".topnav") for t in ["Propostas", "Clientes", "Configurações", "Como usar"]) and "Respostas" not in pg.inner_text(".topnav"))
    go("#/clientes"); pg.wait_for_timeout(800)
    check("Clientes: abre na última seção usada, com Tutores · Pets · Incompletos", pg.locator(".secoes .sec-b").count() == 3 and pg.evaluate("location.hash") in ("#/tutores", "#/pets", "#/completar"))
    check("Clientes: seção Incompletos mostra a contagem", pg.locator(".secoes [data-secn=completar]:not(.hide)").count() == 1)
    # v2.10 · L-35/L-36/L-37/L-39
    check("Tokens: cores e medidas vêm de tokens.css", pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--fs-3').trim()") == "15px" and pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--terra').trim()").upper() == "#C7694A")
    check("Rótulos: resumo do painel sem MAIÚSCULAS forçadas", pg.evaluate("[...document.querySelectorAll('.kpi span')].every(e => getComputedStyle(e).textTransform === 'none')") )
    check("Movimento: rolagem suave respeita 'reduzir movimento'", pg.evaluate("import('/js/ui.js').then(U => U.suave())") in ("smooth", "auto"))
    go("#/propostas/aguardando"); pg.wait_for_timeout(700)
    if engine == "webkit":
        check("Título: no celular a barra esconde o nome enquanto o título grande aparece", pg.evaluate("document.getElementById('pageTitle').classList.contains('sob-h1')"))
        pg.evaluate("window.scrollTo(0, 400); document.body.style.minHeight='3000px'"); pg.evaluate("window.scrollTo(0, 600)"); pg.wait_for_timeout(400)
        check("Título: ao rolar, o nome volta para a barra", not pg.evaluate("document.getElementById('pageTitle').classList.contains('sob-h1')"))
        pg.evaluate("document.body.style.minHeight=''; window.scrollTo(0,0)")
    pg.evaluate("document.querySelector('.secoes .sec-b').focus()")
    pg.evaluate("import('/js/ui.js').then(U => { window.__m = U.modal('<h3>Teste</h3><input id=mA><button id=mB>B</button><button data-close>Fechar</button>'); })"); pg.wait_for_timeout(300)
    check("Janela: foco vai para dentro ao abrir e tem título ligado", pg.evaluate("document.activeElement.id") == "mA" and pg.evaluate("!!document.getElementById(document.querySelector('.modal').getAttribute('aria-labelledby'))"))
    for _ in range(3): pg.keyboard.press("Tab")
    check("Janela: Tab dá a volta sem sair da janela", pg.evaluate("document.activeElement.id") == "mA")
    pg.keyboard.press("Shift+Tab")
    check("Janela: Shift+Tab também fica dentro", pg.evaluate("document.activeElement.matches('.modal [data-close]')"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    check("Janela: ao fechar, o foco volta para onde estava", pg.evaluate("document.activeElement.classList.contains('sec-b')"))
    pg.evaluate("() => { const T = window.__FAKE_DB; T.propostas = T.propostas.filter(p => !['z1', 'z2'].includes(p.id)); T.pagamentos = T.pagamentos.filter(g => !['z1', 'z2'].includes(g.proposta_id)); }")

    real_errs = [e for e in errs if "falha simulada" not in e and "Failed to load resource" not in e]
    check("Sem erros de JavaScript", not real_errs, " | ".join(real_errs)[:300])
    try: (OUT / "db.json").write_text(json.dumps(pg.evaluate("({db: window.__FAKE_DB, store: window.__FAKE_STORE})")))  # base para tests/telas.py
    except Exception: pass
    br.close()
srv.shutdown()
bad = [r for r in results if not r[0]]
print(f"\n{len(results)-len(bad)}/{len(results)} ok ({engine})")
sys.exit(1 if bad else 0)
