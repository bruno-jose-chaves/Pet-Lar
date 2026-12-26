"""v2.30 · L-42b: o app se corrige quando o navegador guardou um app.js antigo no endereço da versão nova.
Roda uma cópia de public/ já carimbada (scripts/versionar.mjs), como no ar. Banco simulado, tamanho de celular.
Uso: python tests/test_versao.py [webkit|chromium]"""
import sys, re, shutil, subprocess, tempfile, functools, http.server, socketserver, threading, pathlib, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
TMP = pathlib.Path(tempfile.mkdtemp()) / "public"
shutil.copytree(ROOT / "public", TMP)
subprocess.run(["node", str(ROOT / "scripts" / "versionar.mjs"), str(TMP)], check=True, capture_output=True)
V = re.search(r"app\.js\?v=([0-9a-f]{10})", (TMP / "index.html").read_text()).group(1)
APP = (TMP / "js" / "app.js").read_text()
VELHO = APP.replace(f"?v={V}", "?v=0000000000")  # o app.js "antigo": imports com outro carimbo

_s = socket.socket(); _s.bind(("127.0.0.1", 0)); PORT = _s.getsockname()[1]; _s.close()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=str(TMP))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/"
results = []
def check(name, cond, extra=""):
    results.append((bool(cond), name)); print(("OK  " if cond else "ERR ") + name + (f"  [{extra}]" if extra else ""), flush=True)

engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, locale="pt-BR", timezone_id="UTC")
    errs = []
    def ctx(velho):
        c = br.new_context(**opts); c.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
        c.add_init_script("window.__FAKE_PAPEL = 'admin';")
        pedidos = {"app": 0, "doc": 0}
        def app_js(r):
            pedidos["app"] += 1
            r.fulfill(body=VELHO if velho else APP, content_type="application/javascript")
        c.route(f"**/js/app.js?v={V}", app_js)
        q = c.new_page(); q.on("pageerror", lambda e: errs.append(str(e)))
        q.on("framenavigated", lambda f: pedidos.__setitem__("doc", pedidos["doc"] + 1) if f == q.main_frame else None)
        return c, q, pedidos

    # 1) tudo certo: abre direto, sem recarregar
    c, q, n = ctx(False); q.goto(URL); q.wait_for_timeout(2500)
    check("Versão certa: abre sem recarregar", n["doc"] == 1 and n["app"] == 1, str(n))
    check("Versão certa: o painel aparece", q.locator(".bottomnav").count() >= 1)
    c.close()
    # 2) app.js antigo no endereço novo: baixa de novo e recarrega uma vez só (sem laço)
    c, q, n = ctx(True); q.goto(URL); q.wait_for_timeout(4000)
    check("App antigo: baixa o app.js de novo e recarrega uma vez", n["doc"] == 2 and n["app"] >= 2, str(n))
    check("App antigo: não fica recarregando sem parar", n["doc"] == 2, str(n))
    check("App antigo: depois da tentativa, o painel abre mesmo assim", q.locator(".bottomnav").count() >= 1)
    c.close()
    check("Sem erros de JavaScript", not errs, "; ".join(errs[:3]))
    br.close()
srv.shutdown(); shutil.rmtree(TMP.parent, ignore_errors=True)
ok = sum(1 for r in results if r[0]); print(f"\n{ok}/{len(results)} ok ({engine})")
sys.exit(0 if ok == len(results) else 1)
