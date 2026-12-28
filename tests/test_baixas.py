"""v2.37 · regra da Pet Lar: sinal pago na reserva, restante pago na entrega.
Ao entrar, a gestão pede ao banco as baixas do dia (uma vez por dia no aparelho). Banco simulado, tela de celular.
Uso: python tests/test_baixas.py [webkit|chromium]"""
import sys, functools, http.server, socketserver, threading, pathlib, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
_s = socket.socket(); _s.bind(("127.0.0.1", 0)); PORT = _s.getsockname()[1]; _s.close()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=str(ROOT / "public"))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/"
results = []
def check(name, cond, extra=""):
    results.append((bool(cond), name)); print(("OK  " if cond else "ERR ") + name + (f"  [{extra}]" if extra else ""), flush=True)

SEED = """() => { const T = window.__FAKE_DB; const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString('sv-SE'); };
  const P = (id, ini, fim, total) => T.propostas.push({ id, numero: 'PL-B-' + id, status: 'aceita', servico: 'hosp', tutor_nome: 'Tutor ' + id, data_inicio: d(ini), data_fim: d(fim), valor_total: total, payload: {}, created_at: new Date().toISOString() });
  const G = (id, prop, desc, valor, venc, extra = {}) => T.pagamentos.push({ id, proposta_id: prop, descricao: desc, valor, vencimento: d(venc), pago_em: null, forma: null, auto_em: null, ...extra });
  P('pa', -5, -1, 400); G('pa1', 'pa', 'Sinal (50%)', 200, -8); G('pa2', 'pa', 'Saldo (50%)', 200, -1);
  P('pb', 3, 5, 200);   G('pb1', 'pb', 'Sinal (50%)', 100, -1); G('pb2', 'pb', 'Saldo (50%)', 100, 5);
  P('pc', -2, 0, 300);  G('pc1', 'pc', 'Sinal (50%)', 150, -4, { pago_em: d(-4), forma: 'pix' }); G('pc2', 'pc', 'Saldo (50%)', 150, 0);
  P('pd', -6, -3, 100); G('pd1', 'pd', 'Saldo (50%)', 50, -3, { auto_em: d(-2) });
  window.__d = d; }"""

engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, locale="pt-BR", timezone_id="America/Sao_Paulo")
    errs = []
    def entrar(papel, extra=""):
        c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        c.add_init_script(f"window.__FAKE_LOGGED_OUT = true; window.__FAKE_PAPEL = '{papel}'; {extra}")
        q = c.new_page(); q.on("pageerror", lambda e: errs.append(str(e)))
        q.goto(URL); q.wait_for_timeout(1200); q.evaluate(SEED)
        q.fill("input[name=email]", "teste@petlar.app"); q.fill("input[name=senha]", "senha123"); q.click("#fLogin button[type=submit]")
        q.wait_for_timeout(2500)
        return c, q
    G = lambda q, i: q.evaluate(f"window.__FAKE_DB.pagamentos.find(g => g.id === '{i}')")

    c, q = entrar("admin")
    check("Entrar (administrador): pede as baixas do dia uma vez", q.evaluate("window.__BAIXAS") == 1, str(q.evaluate("window.__BAIXAS")))
    check("Sinal em aberto de proposta aceita: pago (na reserva), com a data do vencimento", G(q, "pa1")["pago_em"] == q.evaluate("__d(-8)") and G(q, "pa1")["forma"] == "pix", str(G(q, "pa1")))
    check("Restante de quem já foi entregue (terminou ontem): pago no dia da entrega", G(q, "pa2")["pago_em"] == q.evaluate("__d(-1)"), str(G(q, "pa2")))
    check("Serviço que ainda vai acontecer: sinal pago, restante continua a receber", G(q, "pb1")["pago_em"] and not G(q, "pb2")["pago_em"])
    check("Entrega hoje: restante continua 'a receber' até amanhã", not G(q, "pc2")["pago_em"])
    check("Parcela que você desmarcou antes não volta a ser baixada sozinha", not G(q, "pd1")["pago_em"])
    check("Marca o dia no aparelho (não pede de novo hoje)", q.evaluate("localStorage.getItem('petlar_baixas_dia')") == q.evaluate("__d(0)"))
    check("O painel abre normalmente", q.locator(".bottomnav").count() >= 1)
    c.close()

    c, q = entrar("assistente")
    check("Entrar (assistente): não pede baixas", not q.evaluate("window.__BAIXAS"), str(q.evaluate("window.__BAIXAS")))
    c.close()

    c, q = entrar("admin", "window.__FAKE_SEM_BAIXA = true;")
    check("Banco sem a função: o painel abre mesmo assim", q.locator(".bottomnav").count() >= 1)
    check("Banco sem a função: não marca o dia (tenta de novo na próxima vez)", q.evaluate("localStorage.getItem('petlar_baixas_dia')") is None)
    check("Banco sem a função: nada é marcado como pago", not G(q, "pa1")["pago_em"] and not G(q, "pa2")["pago_em"])
    c.close()
    check("Sem erros de JavaScript", not errs, "; ".join(errs[:3]))
    br.close()
srv.shutdown()
ok = sum(1 for r in results if r[0]); print(f"\n{ok}/{len(results)} ok ({engine})")
sys.exit(0 if ok == len(results) else 1)
