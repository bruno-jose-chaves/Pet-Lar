"""Tabela de preços v2.3 conferida no editor do app (banco simulado). Uso: python tests/test_precos.py"""
import threading, functools, http.server, socketserver, pathlib, socket, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; PUB = ROOT / "public"
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
s = socket.socket(); s.bind(("127.0.0.1", 0)); PORT = s.getsockname()[1]; s.close()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(H, directory=str(PUB))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
M = {"nome": "X", "porte": "M"}
CASOS = [
  ("Hospedagem 23→27/12 (5 diárias, 2 feriados), P", {"servico": "hosp", "h_in": "2026-12-23", "h_out": "2026-12-27"}, [{"nome": "Duque", "porte": "P"}], 540),
  ("Hospedagem 10→12/11 = 3 diárias", {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-12"}, [M], 360),
  ("Hospedagem mesmo dia = 1 diária", {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-10"}, [M], 120),
  ("Hospedagem 06/12→02/01 (28 diárias, -15%)", {"servico": "hosp", "h_in": "2026-12-06", "h_out": "2027-01-02"}, [M], 2855),
  ("Hospedagem com desconto especial 20%", {"servico": "hosp", "h_in": "2026-12-06", "h_out": "2027-01-02", "descManual": "20"}, [M], 2690),
  ("Hospedagem 06/12→03/01 = 29 diárias", {"servico": "hosp", "h_in": "2026-12-06", "h_out": "2027-01-03"}, [M], 2960),
  ("Visitas 6 dias, 2 gatos (Karina)", {"servico": "visitas", "v_ini": "2026-11-10", "v_fim": "2026-11-15"}, [{"nome": "A", "especie": "gato", "passeia": False}, {"nome": "B", "especie": "gato", "passeia": False}], 430),
  ("Visitas 7 dias (-5%)", {"servico": "visitas", "v_ini": "2026-11-10", "v_fim": "2026-11-16"}, [M], 400),
  ("Visitas 25 dias (-15%)", {"servico": "visitas", "v_ini": "2026-11-01", "v_fim": "2026-11-25"}, [M], 1275),
  ("Visitas 3 dias, 2 por dia (2ª -50%)", {"servico": "visitas", "v_ini": "2026-11-20", "v_fim": "2026-11-22", "v_dia": "2"}, [M], 270),
  ("Pacote 1x", {"servico": "pacote", "p_plano": "1"}, [M], 230),
  ("Pacote 3x", {"servico": "pacote", "p_plano": "3"}, [M], 700),
  ("Pacote 5x", {"servico": "pacote", "p_plano": "5"}, [M], 1070),
  ("Pacote outro 2x", {"servico": "pacote", "p_plano": "outro", "p_outro": "2"}, [M], 515),
  ("Pacote outro 4x", {"servico": "pacote", "p_plano": "outro", "p_outro": "4"}, [M], 920),
  ("Pacote outro 7x", {"servico": "pacote", "p_plano": "outro", "p_outro": "7"}, [M], 1530),
  ("Pacote outro 10x", {"servico": "pacote", "p_plano": "outro", "p_outro": "10"}, [M], 1860),
  ("Banho M quinzenal", {"servico": "banho", "b_plano": "quinzenal"}, [M], 215),
  ("Visita estendida em Itajaí (+R$ 30)", {"servico": "estendida", "e_qtd": 1, "cidade": "Itajaí"}, [M], 150),
  ("Outra cidade R$ 50 × 3 visitas", {"servico": "visitas", "cidade": "outra", "cidadeNome": "Navegantes", "deslocValor": 50, "v_ini": "2026-11-10", "v_fim": "2026-11-12"}, [M], 330),
  ("Adicional +15% em hospedagem de 5 dias", {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-14", "adds": [{"id": "a", "desc": "Cardíaco", "tipo": "pct", "valor": "15", "mostrar": True}]}, [M], 690),
  # v2.4 (10/12/2026): fim de semana +20%, nova tabela por porte, 2ª visita 50%, deslocamento opcional, estendida pela tabela da hospedagem
  ("Hospedagem sexta a domingo (fim de semana +20%), P", {"servico": "hosp", "h_in": "2026-12-11", "h_out": "2026-12-13"}, [{"nome": "P", "porte": "P"}], 360),
  ("Hospedagem sábado a segunda (fim de semana +20%), M", {"servico": "hosp", "h_in": "2026-12-12", "h_out": "2026-12-14"}, [M], 430),
  ("Hospedagem sexta a segunda (fim de semana +20%), G", {"servico": "hosp", "h_in": "2026-12-11", "h_out": "2026-12-14"}, [{"nome": "G", "porte": "G"}], 670),
  ("Hospedagem quinta a domingo NÃO é só fim de semana, P", {"servico": "hosp", "h_in": "2026-12-10", "h_out": "2026-12-13"}, [{"nome": "P", "porte": "P"}], 400),
  ("Hospedagem gigante 1 diária (terça)", {"servico": "hosp", "h_in": "2026-12-15", "h_out": "2026-12-15"}, [{"nome": "GG", "porte": "GG"}], 160),
  ("Visita 1 dia, 2 visitas (60 + 30)", {"servico": "visitas", "v_ini": "2026-12-15", "v_fim": "2026-12-15", "v_dia": "2"}, [M], 90),
  ("Visita estendida no sábado, M (120 +20%)", {"servico": "estendida", "e_qtd": 1, "e_data": "2026-12-12"}, [M], 145),
  ("Visita estendida terça, G + pet P (140 + 60%)", {"servico": "estendida", "e_qtd": 1, "e_data": "2026-12-15"}, [{"nome": "G", "porte": "G"}, {"nome": "P", "porte": "P"}], 200),
  ("Itajaí sem cobrar deslocamento", {"servico": "estendida", "e_qtd": 1, "cidade": "Itajaí", "cobrarDesloc": False}, [M], 120),
]
ok = 0
with sync_playwright() as p:
    br = p.chromium.launch(); ctx = br.new_context()
    ctx.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    pg = ctx.new_page(); pg.goto(f"http://127.0.0.1:{PORT}/#/proposta/nova"); pg.wait_for_function("window.G", timeout=30000)
    for nome, st, pets, exp in CASOS:
        got = pg.evaluate("""([st,pets])=>{ const S=Object.assign(G.blank(),st); S.pets=pets.map(x=>Object.assign(G.newPet(),x)); const o=G.S; G.S=S; const r=G.calc(); G.S=o; return r.final; }""", [st, pets])
        good = got == exp; ok += good
        print(("OK  " if good else "ERR ") + f"{nome}: R$ {got}" + ("" if good else f" (esperado {exp})"))
    # v2.4 · PDF: adicional e desconto escondidos do tutor (a soma das linhas continua batendo com o total)
    PDF = [
      ("PDF: adicional escondido não aparece e a soma bate", {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-14", "adds": [{"id": "a", "desc": "Cão bravo", "tipo": "pct", "valor": "20", "mostrar": False}]}, "Cão bravo", 720),
      ("PDF: desconto escondido some (sem 'de R$' e sem linha de desconto)", {"servico": "hosp", "h_in": "2026-12-06", "h_out": "2027-01-02", "mostrarDesc": False}, "Desconto", 2855),
      ("PDF: valor combinado escondido", {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-12", "valorFechado": "300", "mostrarDesc": False}, "Condição especial", 300),
      ("PDF: desconto visível continua aparecendo", {"servico": "hosp", "h_in": "2026-12-06", "h_out": "2027-01-02"}, None, 2855),
    ]
    for nome, st, some, total in PDF:
        r = pg.evaluate("""(st)=>{ G.S=Object.assign(G.blank(),st); G.S.pets=[Object.assign(G.newPet(),{nome:"X",porte:"M"})]; G.update(true);
          const det=document.querySelector("#page .det"); const txt=document.querySelector("#page").innerText;
          const soma=[...det.querySelectorAll("div > span:last-child")].reduce((a,e)=>{ const t=e.textContent; const v=Number(t.replace(/[^\d,]/g,"").replace(",","."))||0; return a+(t.includes("−")?-v:v); },0);
          return {txt, soma, de: !!document.querySelector("#page .from"), final: G.calc().final}; }""", st)
        if some: good = some not in r["txt"] and abs(r["soma"] - total) < 1 and r["final"] == total and (st.get("mostrarDesc", True) or not r["de"])
        else: good = "Desconto" in r["txt"] and r["de"] and abs(r["soma"] - total) < 5  # arredondamento de R$ 5 já existia
        ok += good; print(("OK  " if good else "ERR ") + f"{nome}: soma das linhas R$ {r['soma']:.2f}, total R$ {r['final']}")
    # v2.23 · pacote de banhos mostra o valor por banho (PDF e mensagem)
    r = pg.evaluate("""()=>{ G.S=Object.assign(G.blank(),{servico:"banho",b_plano:"semanal"}); G.S.pets=[Object.assign(G.newPet(),{nome:"X",porte:"M"})]; G.update(true);
      const R=G.calc(); return {final:R.final, por:R.porBanho, n:R.count, pdf:document.querySelector("#page .por-banho")?.innerText||""}; }""")
    good = r["n"] == 4 and abs(r["por"] - r["final"] / 4) < 0.01 and "por banho" in r["pdf"] and "4 banhos" in r["pdf"]
    ok += good; print(("OK  " if good else "ERR ") + f"Banho semanal: R$ {r['final']} = {r['pdf']}")
    # v2.23.1 · proposta com duas opções de banho (o caso da Rose) abre e mostra o valor por banho
    r = pg.evaluate("""()=>{ try { G.S=Object.assign(G.blank(),{servico:"banho",b_plano:"avulso"}); G.S.pets=[Object.assign(G.newPet(),{nome:"A",porte:"P"}),Object.assign(G.newPet(),{nome:"B",porte:"P"})];
      G.S.alt=Object.assign(G.blank(),{servico:"banho",b_plano:"quinzenal"}); delete G.S.alt.pets; G.update(true);
      return {ok:true, ops:document.querySelectorAll("#page .opt-price").length, txt:document.querySelector("#page").innerText}; } catch(e) { return {ok:false, erro:String(e)}; } }""")
    good = r.get("ok") and r.get("ops") == 2 and "por banho" in r.get("txt", "")
    ok += good; print(("OK  " if good else "ERR ") + f"Duas opções de banho abrem e mostram o valor por banho {r.get('erro','')}")
    br.close()
srv.shutdown()
TOT = len(CASOS) + 6
print(f"\n{ok}/{TOT} ok"); sys.exit(0 if ok == TOT else 1)
