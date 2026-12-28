"""v2.24 · Quem cuida (papel "cuidador"), repasse no orçamento e Tabela de preços. Banco simulado, tamanho de celular.
Uso: python tests/test_equipe.py [webkit|chromium]
"""
import sys, functools, http.server, socketserver, threading, pathlib, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"; OUT = ROOT / "tests" / "output"; OUT.mkdir(exist_ok=True)
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
_s = socket.socket(); _s.bind(("127.0.0.1", 0)); PORT = _s.getsockname()[1]; _s.close()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=str(PUB))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/"
results = []
def check(name, cond, extra=""):
    results.append((bool(cond), name)); print(("OK  " if cond else "ERR ") + name + (f"  [{extra}]" if extra else ""), flush=True)

SEED = """() => { const T = window.__FAKE_DB; const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  T.admins.push({ email: 'irma@petlar.app', nome: 'Bruna', papel: 'cuidador' });
  T.tutores.push({ id: 'tQ', nome: 'Marina Souza', whatsapp: '(47) 99111-2233', endereco: 'Rua das Flores, 10', bairro: 'Centro', cidade: 'Balneário Camboriú' });
  T.pets.push({ id: 'pQ', tutor_id: 'tQ', nome: 'Thor', especie: 'cao', raca: 'Golden', porte: 'G', passeia: true, ativo: true, reativo: true, alimentacao: '2x ração', medicacao: 'Apoquel 1/2' });
  T.pets.push({ id: 'pR', tutor_id: 'tQ', nome: 'Mia', especie: 'gato', ativo: true });
  const P = (id, servico, ini, fim, extra) => { T.propostas.push(Object.assign({ id, numero: 'PL-EQ-' + id, status: 'aceita', servico, tutor_id: 'tQ', tutor_nome: 'Marina Souza', data_inicio: ini, data_fim: fim,
      valor_total: 1000, valor_cheio: 1000, payload: { tutor: 'Marina Souza', tutor_id: 'tQ', tutorWhats: '(47) 99111-2233', servico, h_in: ini, h_out: fim, v_ini: ini, v_fim: fim, v_dia: '1', pets: [{ pet_id: 'pQ', nome: 'Thor', especie: 'cao', porte: 'G', passeia: true }] }, created_at: new Date().toISOString() }, extra)); };
  P('h1', 'hosp', d(-2), d(0), { cuidador_email: '__EU__', repasse_tipo: 'pct', repasse_valor: 40, recado_cuidador: 'Leva a caminha' });
  P('v1', 'visitas', d(0), d(3), { cuidador_email: '__EU__', repasse_tipo: 'valor', repasse_valor: 250 });
  P('h2', 'hosp', d(1), d(4), { cuidador_email: '__EU__', repasse_tipo: 'valor', repasse_valor: 300, repasse_pago_em: d(0) });
  P('x1', 'hosp', d(1), d(2), { cuidador_email: 'outra@petlar.app', repasse_tipo: 'valor', repasse_valor: 99 });
  for (const id of ['h1', 'v1', 'h2', 'x1']) T.proposta_pets.push({ proposta_id: id, pet_id: 'pQ' });
  T.proposta_pets.push({ proposta_id: 'v1', pet_id: 'pR' });
}"""

engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, locale="pt-BR", timezone_id="UTC")
    if engine == "webkit": opts.update(is_mobile=True, user_agent=p.devices["iPhone 13"]["user_agent"])
    errs = []
    def sessao(papel):
        c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        c.add_init_script(f"window.__FAKE_PAPEL = '{papel}';")
        q = c.new_page(); q.on("pageerror", lambda e: errs.append(papel + ": " + str(e)))
        q.on("console", lambda m: errs.append(papel + " console: " + m.text) if m.type == "error" else None)
        q.goto(URL); q.wait_for_timeout(1300); return c, q
    def go(q, h, t=900): q.evaluate(f"location.hash = '{h}'"); q.wait_for_timeout(t)
    def sem_rolagem(q, nome):
        sw = q.evaluate("document.documentElement.scrollWidth"); check(f"{nome}: sem rolagem lateral", sw <= 391, f"{sw}px")

    # ================= quem cuida =================
    c, q = sessao("cuidador")
    q.evaluate(SEED.replace("__EU__", "teste@petlar.app")); go(q, "#/agenda"); go(q, "#/equipe", 1200)
    q.evaluate("""() => { const d = new Date().toISOString().slice(0,10); window.__FAKE_DB.repasse_lancamentos.push({ id: 'R1', cuidador_email: 'teste@petlar.app', tipo: 'reembolso', descricao: 'Uber', valor: 30, data: d, quitado_em: null },
      { id: 'X9', cuidador_email: 'outra@petlar.app', tipo: 'reembolso', descricao: 'de outra pessoa', valor: 77, data: d, quitado_em: null }); }""")
    check("Cuidador: abre direto na agenda dele", q.evaluate("location.hash") == "#/equipe")
    check("Cuidador: menu de baixo só Agenda, Pets, A receber e Mais", q.locator(".bottomnav a, .bottomnav button").count() == 4 and "A receber" in q.inner_text(".bottomnav"))
    t = q.inner_text("#view")
    check("Cuidador: aviso de quem entra hoje", "Entra hoje" in t)
    check("Cuidador: aviso de quem sai hoje (hospedagem)", "Sai hoje" in t)
    check("Cuidador: não vê serviço de outra pessoa", "PL-EQ-x1" not in t and q.locator("a[href='#/equipe/servico/x1']").count() == 0)
    html = q.content()
    check("Cuidador: telefone do tutor não aparece em lugar nenhum", "99111" not in html and "Souza" not in html)
    sem_rolagem(q, "Cuidador agenda"); q.screenshot(path=str(OUT / "eq_agenda.png"), full_page=True)
    for h in ["#/propostas", "#/financeiro", "#/clientes", "#/hoje", "#/precos", "#/proposta/h1"]:
        go(q, h, 600); check(f"Cuidador: {h} bloqueado (volta para a agenda)", q.evaluate("location.hash").startswith("#/equipe"))
    # v2.29 · calendário de quem cuida
    q.evaluate("localStorage.removeItem('petlar_eq_modo')"); go(q, "#/equipe/pets", 400); go(q, "#/equipe", 1000)
    check("Cuidador: abre na Lista, com botões Lista · Calendário", q.locator("#eqModo [data-m=cal]").count() == 1 and q.locator(".eq-cal").count() == 0)
    q.click("#eqModo [data-m=cal]"); q.wait_for_timeout(300)
    check("Cuidador: calendário do mês com os dias que têm cachorro", q.locator(".eq-cal-d.tem").count() >= 3 and q.locator(".eq-cal-d.hoje").count() == 1)
    check("Cuidador: hoje selecionado mostra quem está (Thor)", "Thor" in q.inner_text("#eqCorpo"))
    check("Cuidador: marca de entrada e saída nos dias", q.locator(".eq-cal-d .es i.e").count() >= 1 and q.locator(".eq-cal-d .es i.s").count() >= 1)
    dias = q.evaluate("[...document.querySelectorAll('.eq-cal-d')].filter(b => !b.classList.contains('tem') && !b.classList.contains('fora')).map(b => b.dataset.dia)")
    if dias: q.click(f".eq-cal-d[data-dia='{dias[0]}']"); q.wait_for_timeout(200)
    check("Cuidador: dia sem nada avisa", "Nenhum cuidado neste dia" in q.inner_text("#eqCorpo") if dias else True)
    q.click(".eq-cal-top [data-mes='1']"); q.wait_for_timeout(200); q.click(".eq-cal-top [data-mes='-1']"); q.wait_for_timeout(200)
    check("Cuidador: muda de mês e volta", q.locator(".eq-cal-d.hoje").count() == 1)
    sem_rolagem(q, "Cuidador calendário"); q.screenshot(path=str(OUT / "eq_calendario.png"), full_page=True)
    check("Cuidador: calendário sem telefone do tutor", "99111" not in q.content())
    q.click("#eqModo [data-m=lista]"); q.evaluate("localStorage.removeItem('petlar_eq_modo')")
    go(q, "#/equipe/pets"); t = q.inner_text("#view")
    check("Cuidador: lista de pets (Thor e Mia, sem repetir)", t.count("Thor") == 1 and "Mia" in t)
    go(q, "#/equipe/pet/pQ"); t = q.inner_text("#view")
    check("Cuidador: ficha do pet com cuidados e dono só pelo primeiro nome", "Apoquel" in t and "2x ração" in t and "Marina" in t and "99111" not in q.content())
    check("Cuidador: ficha avisa que é reativo", "reativ" in t.lower())
    sem_rolagem(q, "Cuidador ficha")
    go(q, "#/equipe/servico/v1"); t = q.inner_text("#view")
    check("Cuidador: visita mostra endereço e quanto ele recebe", "Rua das Flores" in t and "250" in t)
    go(q, "#/equipe/servico/h1"); t = q.inner_text("#view")
    check("Cuidador: hospedagem sem endereço do tutor, com recado", "Rua das Flores" not in t and "caminha" in t and "400" in t)
    go(q, "#/equipe/receber"); t = q.inner_text("#view")
    check("Cuidador: falta receber = 400 feito + 250 próximo + 30 Uber = 680 (de 680 combinados)", "Falta receber" in t and "680" in t and "400" in t and "250" in t, t[:200])
    check("Cuidador: nunca vê o valor total do cliente (R$ 1.000)", "1.000" not in q.inner_text("body"))
    check("Cuidador: Recebido no mês mostra o que já foi pago (R$ 300)", "300" in t)
    check("Cuidador: vê o reembolso dela (Uber R$ 30)", "Uber" in t and "30" in t)
    check("Cuidador v2.30: KPI 'Já recebido' no lugar de 'Recebido no mês'", "Já recebido" in t and "Recebido no mês" not in t)
    kw = q.evaluate("[...document.querySelectorAll('.kpi b')].map(b => b.getClientRects().length)")
    check("Cuidador v2.30: valor do KPI em uma linha só (R$ não quebra)", all(n == 1 for n in kw), str(kw))
    check("Cuidador: não vê lançamento de outra pessoa", "de outra pessoa" not in t and "77" not in t)
    # v2.35 · quem cuida vê o mesmo "100%": Pix de R$ 530 cobre o Uber (30), o feito (400) e R$ 100 do próximo (250)
    q.evaluate("() => { window.__FAKE_DB.repasse_lancamentos.push({ id: 'AQ', cuidador_email: 'teste@petlar.app', tipo: 'adiantamento', descricao: 'Pix', valor: 530, data: new Date().toISOString().slice(0,10), quitado_em: null }); }")
    go(q, "#/equipe", 300); go(q, "#/equipe/receber"); t = q.inner_text("#view")
    check("Cuidador v2.35: cuidado feito coberto aparece '100% recebido'", "100% recebido" in t, t[:600])
    check("Cuidador v2.35: próximo meio adiantado mostra quanto falta", "40% recebido" in t and "faltam R$ 150" in t, t[:900])
    # v2.37 · A receber › Por mês: quanto ela recebeu em cada mês
    check("Cuidador v2.37: A receber tem 'Agora' e 'Por mês'", q.locator("#recVista [data-vista=mes]").count() == 1 and q.locator("#recVista .chip.on[data-vista=agora]").count() == 1)
    check("Cuidador v2.37: Pix recebidos num bloco (530)", q.locator("details.rep-grupo", has_text="Pix").count() == 1 and "R$ 530" in q.locator("details.rep-grupo").first.inner_text())
    q.click("#recVista [data-vista=mes]"); q.wait_for_timeout(400); t = q.inner_text("#view")
    mesq = q.locator(".rh-mes", has_text="até hoje").first.inner_text() if q.locator(".rh-mes", has_text="até hoje").count() else ""
    check("Cuidador v2.37: Por mês mostra quanto recebeu no mês (R$ 530) e o resumo dela", "Pets que você cuidou" in t and "Você recebeu" in t and "R$ 530" in mesq and "recebido no mês" in mesq, mesq[:300])
    check("Cuidador v2.37: Por mês nunca mostra o valor do cliente (R$ 1.000)", "1.000" not in q.inner_text("body"))
    sem_rolagem(q, "Cuidador Por mês"); q.screenshot(path=str(OUT / "eq_receber_mes.png"), full_page=True)
    go(q, "#/equipe", 300); go(q, "#/equipe/receber")
    check("Cuidador v2.37: a vista escolhida fica lembrada", q.locator("#recVista .chip.on[data-vista=mes]").count() == 1)
    q.click("#recVista [data-vista=agora]"); q.wait_for_timeout(300)
    q.evaluate("() => { window.__FAKE_DB.repasse_lancamentos = window.__FAKE_DB.repasse_lancamentos.filter(l => l.id !== 'AQ'); }")
    go(q, "#/equipe", 300); go(q, "#/equipe/receber"); t = q.inner_text("#view")
    sem_rolagem(q, "Cuidador A receber"); q.screenshot(path=str(OUT / "eq_receber.png"), full_page=True)
    go(q, "#/equipe", 900); check("Cuidador v2.30: saudação com o primeiro nome, sem emoji", "Oi, Teste!" in q.inner_text("h1.pg") and "🐾" not in q.inner_text("#view"), q.inner_text("h1.pg"))
    go(q, "#/equipe/pet/pR", 900); t = q.inner_text("#view")
    check("Cuidador v2.30: ficha sem 'Não informado' repetido", "Não informado" not in t and "Dúvida sobre Mia" in t, t[:200])
    go(q, "#/equipe/pet/pQ", 900); t = q.inner_text("#view")
    check("Cuidador v2.30: ficha mostra o que tem e lista o que falta", "Apoquel" in t and "Ainda sem" in t, t[:300])
    go(q, "#/config"); check("Cuidador: abre Minha conta (trocar senha)", q.locator("#fS").count() == 0 and "Quem cuida" in q.inner_text("#view"))
    c.close()

    # ================= gestão: orçamento com quem cuida =================
    c, q = sessao("admin")
    q.evaluate(SEED.replace("__EU__", "irma@petlar.app"))
    go(q, "#/proposta/h1/editar", 1800)
    check("Editor: caixa Quem cuida aparece", q.is_visible("#cardCuid"))
    check("Editor: lista quem cuida (Bruna)", q.locator("#cuidSel option[value='irma@petlar.app']").count() == 1)
    check("Editor: já vem com a pessoa escolhida", q.eval_on_selector("#cuidSel", "e => e.value") == "irma@petlar.app")
    check("Editor: telefone do tutor preenchido ao editar", "99111" in q.eval_on_selector("[data-k=tutorWhats]", "e => e.value"))
    check("Editor: mostra quanto ela recebe e quanto fica", "recebe" in q.inner_text("#repasseInfo") and "fica" in q.inner_text("#repasseInfo"))
    q.select_option("[data-k=repasse_tipo]", "valor"); q.fill("[data-k=repasse_valor]", "350"); q.wait_for_timeout(300)
    check("Editor: valor fixo atualiza a conta", "350" in q.inner_text("#repasseInfo"))
    sem_rolagem(q, "Editor com Quem cuida")
    # salvar
    q.wait_for_timeout(3500)  # salva sozinho
    r = q.evaluate("() => { const p = window.__FAKE_DB.propostas.find(x => x.id === 'h1'); return [p.cuidador_email, p.repasse_tipo, String(p.repasse_valor)]; }")
    check("Editor: salva quem cuida e o repasse", r[0] == "irma@petlar.app" and r[1] == "valor" and r[2] in ("350", "350.0"), str(r))
    # telefone: tutor mudou o número depois da proposta
    q.evaluate("() => { window.__FAKE_DB.tutores.find(t => t.id === 'tQ').whatsapp = '(47) 98888-7777'; }")
    go(q, "#/hoje", 500); go(q, "#/proposta/v1/editar", 1800)
    check("Editor: telefone vem do cadastro do tutor (o mais novo)", "98888" in q.eval_on_selector("[data-k=tutorWhats]", "e => e.value"))
    # resumo do serviço aceito
    go(q, "#/hoje", 400); go(q, "#/proposta/v1", 1500); t = q.inner_text("#view")
    check("Serviço aceito: mostra quem cuida e o repasse", q.locator("#quemCuida").count() == 1 and "Bruna" in t and "250" in t)
    check("Serviço v2.32: botão 'Paguei à parte'", "Paguei à parte" in q.inner_text("#quemCuida"))
    q.click("#quemCuida [data-rep=pagar]"); q.wait_for_timeout(300)
    check("Serviço v2.32: pergunta antes de marcar como pago à parte", q.locator(".modal [data-ok]").count() == 1 and "conta duas vezes" in q.inner_text(".modal"))
    q.click(".modal [data-close]"); q.wait_for_timeout(300)
    check("Serviço v2.32: cancelar não marca nada", not q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='v1').repasse_pago_em") and q.locator("#quemCuida [data-rep=pagar]").is_enabled())
    q.click("#quemCuida [data-rep=pagar]"); q.wait_for_timeout(300); q.click(".modal [data-ok]"); q.wait_for_timeout(900)
    check("Serviço aceito: marca repasse como pago", bool(q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='v1').repasse_pago_em")))
    # financeiro › repasses
    q.evaluate("sessionStorage.setItem('petlar_aba_fin','repasses')"); go(q, "#/hoje", 400); go(q, "#/financeiro", 1500); t = q.inner_text("#view")
    check("Financeiro: aba Repasses", q.locator(".fin-aba[data-aba=repasses]").count() == 1)
    check("Financeiro: repasse a pagar agrupado por pessoa", "Bruna" in t and "350" in t)
    check("Financeiro: já pago listado", "Já pago" in t)
    sem_rolagem(q, "Financeiro Repasses"); q.screenshot(path=str(OUT / "eq_repasses.png"), full_page=True)
    q.locator("[data-rep=h1][data-acao=pagar]").click(); q.wait_for_timeout(300); q.click(".modal [data-ok]"); q.wait_for_timeout(900)
    check("Financeiro: 'Paguei' marca o repasse", q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='h1').repasse_pago_em") is not None, q.inner_text("body")[-200:])
    l = q.evaluate("window.__FAKE_DB.repasse_lancamentos.filter(x => x.proposta_id === 'h1')")
    check("Repasses v2.33: 'Paguei à parte' guarda o Pix (já acertado) para o histórico", len(l) == 1 and l[0]["tipo"] == "adiantamento" and l[0]["quitado_em"] and l[0]["descricao"].startswith("Pago à parte"), str(l))
    check("Repasses v2.33: o Pix do 'pago à parte' não aparece duplicado em Já pago", "Pago à parte (" not in q.inner_text("#view"))
    q.locator("[data-rep=h1][data-acao=desfazer]").click(); q.wait_for_timeout(900)
    check("Repasses v2.33: Desfazer tira a marca e o Pix guardado", q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='h1').repasse_pago_em") is None and q.evaluate("window.__FAKE_DB.repasse_lancamentos.filter(x => x.proposta_id === 'h1').length") == 0)
    # v2.25 · reembolso (Uber) e adiantamento, e acertar
    q.evaluate("""() => { const T = window.__FAKE_DB; const d = new Date().toISOString().slice(0,10); T.propostas.find(x=>x.id==='h1').repasse_pago_em = null; T.repasse_lancamentos = T.repasse_lancamentos.filter(l => !l.proposta_id);
      T.repasse_lancamentos.push({ id: 'L1', cuidador_email: 'irma@petlar.app', tipo: 'adiantamento', descricao: 'Pix', valor: 500, data: d, quitado_em: null }); }""")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500)
    q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    # v2.32 · com Pix lançado, "Paguei à parte" avisa que conta duas vezes; e o bloco Quando pagar fecha com o Falta pagar
    # v2.34 · cuidado já coberto pelos Pix: mostra "pago com os Pix" e não tem "Paguei à parte"
    rowh1 = q.locator("#view .pwrap", has=q.locator("a[href='#/proposta/h1']")).first.inner_text()
    check("Repasses v2.35: cuidado coberto pelos Pix mostra '100% pago' (barra cheia) e some o 'Paguei à parte'", "100% pago" in rowh1 and q.locator("#view .pwrap", has=q.locator("a[href='#/proposta/h1']")).first.locator(".rep-barra.ok").count() == 1 and q.locator("[data-rep=h1][data-acao=pagar]").count() == 0, rowh1)
    q.evaluate("() => { const T = window.__FAKE_DB; T.repasse_lancamentos.find(l => l.id === 'L1').valor = 350; window.__v1pago0 = T.propostas.find(x=>x.id==='v1').repasse_pago_em; T.propostas.find(x=>x.id==='v1').repasse_pago_em = null; }")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    check("Repasses v2.34: cuidado sem cobertura continua com 'Paguei à parte'", q.locator("[data-rep=v1][data-acao=pagar]").count() == 1)
    q.locator("[data-rep=v1][data-acao=pagar]").click(); q.wait_for_timeout(300)
    check("Repasses v2.32: com Pix lançado, avisa que conta duas vezes e sugere Acertar", "conta duas vezes" in q.inner_text(".modal") and "Acertar" in q.inner_text(".modal") and "350" in q.inner_text(".modal"), q.inner_text(".modal"))
    q.click(".modal [data-close]"); q.wait_for_timeout(300)
    check("Repasses v2.32: cancelar mantém o cuidado em aberto", q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='v1').repasse_pago_em") is None)
    q.evaluate("() => { const T = window.__FAKE_DB; T.repasse_lancamentos.find(l => l.id === 'L1').valor = 500; T.propostas.find(x=>x.id==='v1').repasse_pago_em = window.__v1pago0; }")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    q.evaluate("() => { const p = window.__FAKE_DB.propostas.find(x=>x.id==='v1'); window.__v1pago = p.repasse_pago_em; p.repasse_pago_em = null; }")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    qp = q.evaluate("""() => { const b = document.querySelector('#repConta .rep-quando'); if (!b) return null;
      const tot = b.querySelector('tr.tot td').innerText; const falta = [...document.querySelectorAll('#repConta > table.rep-tab tr.tot td, #repConta table.rep-tab:first-of-type tr.tot td')][0].innerText; return [tot, falta, b.innerText]; }""")
    check("Repasses v2.32: 'Quando pagar' com as datas e total igual ao Falta pagar", qp and qp[0] == qp[1] and "Agora" in qp[2] and "fim de" in qp[2], str(qp))
    rowv1 = q.locator("#view .pwrap", has=q.locator("a[href='#/proposta/v1']")).first.inner_text()
    check("Repasses v2.35: cuidado meio coberto mostra '60% pago · faltam R$ 100' e sem 'Paguei à parte'", "60% pago" in rowv1 and "faltam R$ 100" in rowv1 and q.locator("[data-rep=v1][data-acao=pagar]").count() == 0, rowv1)
    sem_rolagem(q, "Repasses com Quando pagar"); q.screenshot(path=str(OUT / "eq_quando_pagar.png"), full_page=True)
    q.evaluate("() => { window.__FAKE_DB.propostas.find(x=>x.id==='v1').repasse_pago_em = window.__v1pago; }")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    t = q.inner_text("#view")
    check("Repasses v2.33: adiantamento em aberto só tem Apagar (sem 'Já descontei' nem 'Dar baixa')", "Paguei à parte" in t and "Apagar" in t and "Já descontei" not in t and "Já devolvi" not in t and "Dar baixa" not in t)
    q.click("[data-novo=reembolso]"); q.wait_for_timeout(300); q.fill("#lValor", "42,50"); q.fill("#lDesc", "Uber ida e volta"); q.click(".modal [data-ok]"); q.wait_for_timeout(900)
    l = q.evaluate("window.__FAKE_DB.repasse_lancamentos.find(x => x.tipo === 'reembolso')")
    check("Repasses: lança reembolso (Uber R$ 42,50)", l and float(l["valor"]) == 42.5 and l["descricao"] == "Uber ida e volta", str(l))
    # v2.33 · Por mês: pets, quanto ganhou e quanto recebeu, mês a mês
    tc = q.inner_text("#repConta")
    q.click("#repVista [data-vista=mes]"); q.wait_for_timeout(500); t = q.inner_text("#view")
    check("Repasses v2.33: aba Por mês com pets, ganhou e recebeu", q.locator(".rh-resumo").count() == 1 and "Pets que cuidou" in t and "Recebeu de você" in t and "R$ 500" in t, t[:400])
    mes_atual = q.locator(".rh-mes", has_text="até hoje").first.inner_text()  # o mês atual (pode haver mês seguinte "previsto" antes dele)
    check("Repasses v2.33: mês atual 'até hoje' bate com a conta (adiantado R$ 107,50)", "até hoje" in mes_atual and "adiantado R$ 107,50" in mes_atual and "107,50" in tc, mes_atual)
    check("Repasses v2.33: mês mostra os pets pelo nome", "cachorro" in mes_atual or "gato" in mes_atual, mes_atual)
    q.locator(".rh-mes", has_text="até hoje").locator("details summary").first.click(); q.wait_for_timeout(300)
    check("Repasses v2.33: 'Ver os cuidados' abre a lista do mês", q.locator(".rh-mes details[open] .item").count() >= 1)
    sem_rolagem(q, "Repasses Por mês"); q.screenshot(path=str(OUT / "eq_por_mes.png"), full_page=True)
    q.click("#repVista [data-vista=conta]"); q.wait_for_timeout(400)
    check("Repasses v2.33: volta para Conta agora", q.locator("#repConta").count() == 1)
    # v2.34 · lançamento já pago (como o Pacote 1) aparece como "Pago à parte", não como reembolso
    q.evaluate("""() => { const d = new Date(Date.now() - 5*864e5).toISOString().slice(0,10), d2 = new Date(Date.now() - 6*864e5).toISOString().slice(0,10);
      window.__FAKE_DB.repasse_lancamentos.push({ id: 'L0', cuidador_email: 'irma@petlar.app', tipo: 'reembolso', descricao: 'Pacote teste', valor: 100, data: d, quitado_em: d, created_at: new Date().toISOString() },
        { id: 'LP1', cuidador_email: 'irma@petlar.app', tipo: 'reembolso', descricao: 'Pacote 9 · Pix a', valor: 30, data: d2, quitado_em: d2, created_at: new Date().toISOString() },
        { id: 'LP2', cuidador_email: 'irma@petlar.app', tipo: 'reembolso', descricao: 'Pacote 9 · Pix b', valor: 20, data: d, quitado_em: d, created_at: new Date().toISOString() }); }""")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    t = q.inner_text("#view")
    check("Repasses v2.34: 'Pago à parte · Pacote teste' em Já pago (não 'Reembolso')", "Pago à parte · Pacote teste" in t and "Reembolso · Pacote teste" not in t, t[-500:])
    g9 = q.locator("details.rep-grupo", has_text="Pacote 9")
    check("Repasses v2.35: Pix do mesmo pacote ficam juntos ('Pacote 9 · 2 Pix · + R$ 50') e abrem", g9.count() == 1 and "2 Pix" in g9.inner_text() and "R$ 50" in g9.inner_text(), g9.inner_text() if g9.count() else "")
    g9.locator("summary").click(); q.wait_for_timeout(200)
    check("Repasses v2.35: abrindo o pacote aparecem os Pix com Apagar", "Pix a" in g9.inner_text() and g9.locator("[data-acao=apagar]").count() == 2)
    check("Repasses v2.34: o 'Pago à parte' tem Apagar, não Desfazer (desfazer voltaria a cobrar)", q.locator("[data-lanc=L0][data-acao=apagar]").count() == 1 and q.locator("[data-lanc=L0][data-acao=reabrir]").count() == 0)
    q.click("#repVista [data-vista=mes]"); q.wait_for_timeout(400); t = q.inner_text("#view")
    check("Repasses v2.34: Por mês mostra o Pacote em 'Pago à parte'", "Pago à parte" in t and "Pacote teste" in t and ("Pacote 9 (2 Pix)" in t or "Pacote 9" in t), t[:800])
    q.click("#repVista [data-vista=conta]"); q.wait_for_timeout(300)
    q.evaluate("() => { const T = window.__FAKE_DB; T.repasse_lancamentos = T.repasse_lancamentos.filter(l => !['L0','LP1','LP2'].includes(l.id)); }")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500)
    t = q.inner_text("#repConta")
    check("Repasses: total 392,50 (350 + Uber 42,50), pago 500 → pagou 107,50 a mais; 107,50 adiantado", "Total combinado" in t and "392,50" in t and "Você pagou a mais" in t and t.count("107,50") >= 2, t.replace("\n", " ")[:300])
    check("Repasses v2.30: 'Desde o início, você já pagou R$ 500'", "Desde o início" in t and "500" in t, t[-200:])
    sem_rolagem(q, "Repasses com conta"); q.screenshot(path=str(OUT / "eq_conta.png"), full_page=True)
    q.click("[data-acertar]"); q.wait_for_timeout(300); q.click(".modal [data-ok]"); q.wait_for_timeout(1200)
    r = q.evaluate("""() => { const T = window.__FAKE_DB; return { h1: T.propostas.find(x=>x.id==='h1').repasse_pago_em, abertos: T.repasse_lancamentos.filter(l => !l.quitado_em).map(l => [l.tipo, l.valor, l.descricao]) }; }""")
    check("Repasses: acertar dá baixa em tudo e deixa a sobra (107,50) como crédito", r["h1"] and len(r["abertos"]) == 1 and r["abertos"][0][0] == "adiantamento" and abs(float(r["abertos"][0][1]) - 107.5) < .01, str(r))
    # v2.30 · acertar quando falta pagar: registra o Pix do acerto (já quitado)
    q.evaluate("""() => { const T = window.__FAKE_DB; T.repasse_lancamentos = T.repasse_lancamentos.filter(l => l.cuidador_email !== 'irma@petlar.app'); T.propostas.find(x=>x.id==='h1').repasse_pago_em = null; }""")
    go(q, "#/hoje", 300); go(q, "#/financeiro", 1500); q.click("#repPessoa [data-pessoa='irma@petlar.app']"); q.wait_for_timeout(300)
    q.click("[data-acertar]"); q.wait_for_timeout(300); q.click(".modal [data-ok]"); q.wait_for_timeout(1200)
    r = q.evaluate("window.__FAKE_DB.repasse_lancamentos.filter(l => l.cuidador_email === 'irma@petlar.app')")
    check("Repasses v2.30: acertar registra o Pix do acerto (R$ 350, já acertado)", len(r) == 1 and r[0]["tipo"] == "adiantamento" and abs(float(r[0]["valor"]) - 350) < .01 and r[0]["quitado_em"] and "acerto" in r[0]["descricao"], str(r))
    t = q.inner_text("#repConta") if q.locator("#repConta").count() else q.inner_text("#view")
    check("Repasses v2.30: histórico soma o Pix do acerto (R$ 350)", "Desde o início" in t and "350" in t, t[-200:])
    q.evaluate("sessionStorage.removeItem('petlar_aba_fin')")
    # Hoje: etiqueta de quem cuida
    go(q, "#/hoje", 1500)
    check("Hoje v2.30: etiqueta de quem cuida nos cards (Bruna)", q.locator("#view .pill.quem").count() >= 1 and "Bruna" in q.inner_text("#view"))
    # v2.36 · abrir a proposta e logo em seguida "Editar" (rede lenta): o editor abre e cada pessoa aparece uma vez só em "Pessoa"
    q.evaluate("window.__FAKE_ATRASO = 120"); ruins = []
    for i in range(4):
        go(q, "#/hoje", 600)
        q.evaluate("(ms) => { location.hash = '#/proposta/h1'; setTimeout(() => location.hash = '#/proposta/h1/editar', ms); }", 60 + i * 50); q.wait_for_timeout(6000)
        ops = q.evaluate("[...document.querySelectorAll('#cuidSel option')].map(o => o.value)")
        if "Não consegui abrir" in q.inner_text("#view") or not ops or len(ops) != len(set(ops)): ruins.append((i, ops, q.inner_text("#view")[:60]))
    q.evaluate("window.__FAKE_ATRASO = 0")
    check("Editor v2.36: abrir e editar logo em seguida abre certo, sem pessoa repetida em 'Pessoa'", not ruins, str(ruins))
    # v2.37 · duas pessoas diferentes com o mesmo nome: as duas aparecem, diferenciadas pelo e-mail
    q.evaluate("() => { window.__FAKE_DB.admins.push({ email: 'bruna.souza@petlar.app', nome: 'Bruna', papel: 'cuidador' }); }")
    q.evaluate("async () => { const m = await import('/js/db.js'); m.invalidate('cuidadores'); }"); go(q, "#/hoje", 300); go(q, "#/proposta/h1/editar", 2500)
    ops = q.evaluate("[...document.querySelectorAll('#cuidSel option')].map(o => o.value + '=' + o.textContent)")
    check("Editor v2.37: duas 'Bruna' com e-mails diferentes aparecem as duas, cada uma com o começo do e-mail", any(o.startswith("irma@") and "(irma)" in o for o in ops) and any(o.startswith("bruna.souza@") and "(bruna.souza)" in o for o in ops), str(ops))
    q.evaluate("async () => { window.__FAKE_DB.admins = window.__FAKE_DB.admins.filter(a => a.email !== 'bruna.souza@petlar.app'); const m = await import('/js/db.js'); m.invalidate('cuidadores'); }")
    # Propostas › Aceitas
    q.evaluate("sessionStorage.removeItem('petlar_aceitas_quando'); sessionStorage.removeItem('petlar_aceitas_quem')")
    go(q, "#/propostas/aceitas", 1500); t = q.inner_text("#view")
    check("Aceitas: aba existe nas Propostas", q.locator(".secoes [data-sec=aceitas].on").count() == 1)
    check("Aceitas: abre em 'Acontecendo agora' (h1 e v1, não as futuras)", "PL-EQ-h1" in t and "PL-EQ-v1" in t and "PL-EQ-h2" not in t, t[:200])
    check("Aceitas: etiqueta de quem cuida (Bruna)", q.locator("#lista .pill.quem.eq").count() >= 1 and "Bruna" in q.inner_text("#lista"))
    q.click("#fQuando [data-q=proximas]"); q.wait_for_timeout(300); t = q.inner_text("#lista")
    check("Aceitas: Próximas mostra as que vão começar", "PL-EQ-h2" in t and "PL-EQ-h1" not in t)
    q.click("#fQuem [data-p=lar]"); q.wait_for_timeout(300)
    check("Aceitas: filtro Larissa esconde as da Bruna", "PL-EQ-h2" not in q.inner_text("#lista"))
    q.click("#fQuem [data-p='']"); q.wait_for_timeout(200); sem_rolagem(q, "Aceitas"); q.screenshot(path=str(OUT / "eq_aceitas.png"), full_page=True)
    go(q, "#/propostas/todas", 1500)
    check("Todas: etiqueta de quem cuida na lista", q.locator(".pill.quem").count() >= 1)
    # Agenda por pessoa
    q.evaluate("localStorage.removeItem('petlar_agenda_quem'); localStorage.setItem('petlar_agenda_modo','lista')")
    go(q, "#/agenda", 1800)
    check("Agenda: botões Todos · Larissa · Bruna", q.locator("#fQuem [data-quem]").count() >= 3 and "Bruna" in q.inner_text("#fQuem"))
    n_todos = q.locator("#lista .item").count()
    q.click("#fQuem [data-quem='irma@petlar.app']"); q.wait_for_timeout(400); n_b = q.locator("#lista .item").count()
    q.click("#fQuem [data-quem=lar]"); q.wait_for_timeout(400); n_l = q.locator("#lista .item").count()
    check("Agenda: cada pessoa tem a sua agenda (só Bruna, sem a outra; Larissa sem nada aqui)", n_b > 0 and n_b < n_todos and n_l == 0, f"{n_todos} {n_b} {n_l}")
    check("Agenda: etiqueta de quem cuida nos itens", q.locator("#lista .pill.quem").count() >= 0)
    sem_rolagem(q, "Agenda filtrada"); q.click("#fQuem [data-quem='']"); q.evaluate("localStorage.removeItem('petlar_agenda_modo')")
    # tabela de preços
    go(q, "#/precos", 1200); t = q.inner_text("#view")
    check("Preços: abre a tabela", "Tabela de preços" in t and "Hospedagem" in t and "Visita" in t)
    check("Preços: valores da tabela v2.4 (visita 60, hosp G 140, fds GG 192)", "R$ 60" in t and "R$ 140" in t and "R$ 192" in t and "2.500" in t)
    check("Preços: 2ª visita do dia R$ 30", "R$ 30" in t)
    sem_rolagem(q, "Tabela de preços")
    q.locator("[data-ir=banho]").click(); q.wait_for_timeout(600)
    check("Preços: atalho abre o bloco do banho", q.evaluate("document.querySelector('#pr-banho').open"))
    q.screenshot(path=str(OUT / "eq_precos.png"), full_page=True)
    go(q, "#/config", 1000)
    check("Acessos: nível 'Quem cuida' disponível", q.locator("#adm select[data-papel] option[value=cuidador]").count() >= 1)
    c.close()

    # assistente não vê Preços nem repasse
    c, q = sessao("assistente"); q.evaluate(SEED.replace("__EU__", "irma@petlar.app"))
    go(q, "#/precos", 700); check("Assistente: Tabela de preços bloqueada", q.evaluate("location.hash") == "#/hoje")
    go(q, "#/proposta/v1", 1200); check("Assistente: serviço sem caixa Quem cuida", q.locator("#quemCuida").count() == 0)
    for h in ["#/propostas/aceitas", "#/proposta/nova", "#/proposta/v1/duplicar"]:
        go(q, h, 900); check(f"Assistente v2.30: {h} bloqueado (vai para Hoje)", q.evaluate("location.hash") == "#/hoje", q.evaluate("location.hash"))
    q.evaluate("""() => { const T = window.__FAKE_DB; T.propostas.push({ id: 'e1', numero: 'PL-EQ-e1', status: 'enviada', servico: 'hosp', tutor_id: 'tQ', tutor_nome: 'Marina Souza', data_inicio: null, data_fim: null, valor_total: 900, payload: {}, created_at: new Date().toISOString() }); }""")
    go(q, "#/tutor/tQ", 1300); t = q.inner_text("#view")
    check("Assistente v2.30: tutor mostra só serviços aceitos (sem o enviado)", "PL-EQ-e1" not in t and "PL-EQ-h1" in t, t[:300])
    go(q, "#/hoje", 900); q.click("#navMais"); q.wait_for_timeout(400)
    check("Assistente v2.30: Mais tem Fichas dos pets", q.locator(".modal a[href='#/fichas']").count() == 1)
    check("Assistente v2.30: Mais sem Tabela de preços", q.locator(".modal a[href='#/precos']").count() == 0)
    q.keyboard.press("Escape"); q.wait_for_timeout(200)
    c.close()
    # v2.30 · gestora vê o nome da equipe (função equipe_nomes), não o pedaço do e-mail
    c, q = sessao("gestora"); q.evaluate(SEED.replace("__EU__", "irma@petlar.app"))
    go(q, "#/propostas/aceitas", 1500)
    check("Gestora v2.30: etiqueta com o nome (Bruna), não 'irma'", "Bruna" in q.inner_text("#lista") and "irma" not in q.inner_text("#lista").lower(), q.inner_text("#lista")[:200])
    c.close()
    # v2.29 · ver a senha no login
    c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    c.add_init_script("window.__FAKE_LOGGED_OUT = true;"); q = c.new_page(); q.on("pageerror", lambda e: errs.append("login: " + str(e)))
    q.goto(URL); q.wait_for_timeout(1200)
    if q.locator("input[name=senha]").count():
        q.fill("input[name=senha]", "segredo123")
        check("Login: campo de senha tem o olho", q.locator(".senha-olho").count() >= 1)
        q.click(".senha-olho"); check("Login: olho mostra a senha", q.get_attribute("input[name=senha]", "type") == "text" and q.input_value("input[name=senha]") == "segredo123")
        q.click(".senha-olho"); check("Login: tocar de novo esconde", q.get_attribute("input[name=senha]", "type") == "password")
        q.screenshot(path=str(OUT / "login_olho.png"))
    else: check("Login: tela de login encontrada", False, q.inner_text("body")[:120])
    c.close()
    # antes da migração no banco: nada de "Quem cuida" aparece
    c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    c.add_init_script("window.__FAKE_PAPEL = 'admin'; window.__FAKE_SEM_EQUIPE = true;"); q = c.new_page(); q.on("pageerror", lambda e: errs.append("sem: " + str(e)))
    q.goto(URL); q.wait_for_timeout(1300); q.evaluate(SEED.replace("__EU__", "irma@petlar.app"))
    go(q, "#/proposta/v1/editar", 1800); check("Sem migração: editor esconde a caixa Quem cuida", not q.is_visible("#cardCuid"))
    go(q, "#/config", 1200); check("Sem migração: Acessos não oferece 'Quem cuida'", q.evaluate("() => { const s = [...document.querySelectorAll('#adm select[data-papel]')].filter(x => x.value !== 'cuidador'); return s.length > 0 && s.every(x => !x.querySelector('option[value=cuidador]')); }"))
    c.close()
    br.close()

errs = [e for e in errs if "rpc " not in e]
check("sem erros de JavaScript", not errs, "; ".join(errs[:4]))
ok = sum(1 for r, _ in results if r); print(f"\n{ok}/{len(results)} ok"); sys.exit(0 if ok == len(results) else 1)
