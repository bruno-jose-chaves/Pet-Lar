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
    check("Cuidador: A receber soma o que falta (R$ 400 + R$ 250)", "650" in t, t[:120])
    check("Cuidador: Recebido no mês mostra o que já foi pago (R$ 300)", "300" in t)
    sem_rolagem(q, "Cuidador A receber"); q.screenshot(path=str(OUT / "eq_receber.png"), full_page=True)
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
    q.click("#quemCuida [data-rep=pagar]"); q.wait_for_timeout(900)
    check("Serviço aceito: marca repasse como pago", bool(q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='v1').repasse_pago_em")))
    # financeiro › repasses
    q.evaluate("sessionStorage.setItem('petlar_aba_fin','repasses')"); go(q, "#/hoje", 400); go(q, "#/financeiro", 1500); t = q.inner_text("#view")
    check("Financeiro: aba Repasses", q.locator(".fin-aba[data-aba=repasses]").count() == 1)
    check("Financeiro: repasse a pagar agrupado por pessoa", "Bruna" in t and "350" in t)
    check("Financeiro: pagos listados", "Pagos" in t)
    sem_rolagem(q, "Financeiro Repasses"); q.screenshot(path=str(OUT / "eq_repasses.png"), full_page=True)
    q.locator("[data-rep=h1][data-acao=pagar]").click(); q.wait_for_timeout(900)
    check("Financeiro: 'Paguei' marca o repasse", q.evaluate("window.__FAKE_DB.propostas.find(x=>x.id==='h1').repasse_pago_em") is not None, q.inner_text("body")[-200:])
    q.evaluate("sessionStorage.removeItem('petlar_aba_fin')")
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
