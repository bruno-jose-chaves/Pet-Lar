"""v2.39 · Proposta: todos os campos, pet adicional e adicionais por pet (banco simulado).
Uso: python tests/test_proposta_campos.py [chromium|webkit]
"""
import sys, threading, functools, http.server, socketserver, pathlib, socket, itertools
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent; PUB = ROOT / "public"
FAKE = (ROOT / "tests" / "fake-supabase.js").read_text()
s = socket.socket(); s.bind(("127.0.0.1", 0)); PORT = s.getsockname()[1]; s.close()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(H, directory=str(PUB))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()

res = []
def check(nome, ok, extra=""):
    res.append(bool(ok)); print(("OK  " if ok else "ERR ") + nome + (f"  [{extra}]" if extra else ""), flush=True)

A = {"id": "pa", "nome": "Atena", "porte": "M"}
B = {"id": "pb", "nome": "Bolinha", "porte": "P"}
G1 = {"id": "pa", "nome": "Lili", "especie": "gato", "passeia": False}
G2 = {"id": "pb", "nome": "Negão", "especie": "gato", "passeia": False}
H3 = {"servico": "hosp", "h_in": "2026-11-10", "h_out": "2026-11-12"}  # 3 diárias, terça a quinta, sem feriado
V3 = {"servico": "visitas", "v_ini": "2026-11-10", "v_fim": "2026-11-12"}
def add(tipo, valor, para=None, mostrar=True, desc="Cuidado"):
    a = {"id": "a" + tipo + str(para), "desc": desc, "tipo": tipo, "valor": str(valor), "mostrar": mostrar}
    if para is not None: a["para"] = para
    return a

CASOS = [
    # (nome, estado, pets, total esperado)
    ("Hospedagem 2 cães sem adicional (120 + 60% = 180/dia)", H3, [A, B], 540),
    ("R$ 20 por dia para cada pet (× 2 pets × 3 dias)", {**H3, "adds": [add("unit", 20, "todos")]}, [A, B], 660),
    ("R$ 20 por dia uma vez só (adicional antigo, sem escolha)", {**H3, "adds": [add("unit", 20)]}, [A, B], 600),
    ("R$ 20 por dia só para o Bolinha", {**H3, "adds": [add("unit", 20, "pb")]}, [A, B], 600),
    ("R$ 50 valor fixo para cada pet", {**H3, "adds": [add("fixo", 50, "todos")]}, [A, B], 640),
    ("R$ 50 valor fixo uma vez só", {**H3, "adds": [add("fixo", 50, "uma")]}, [A, B], 590),
    ("+10% sobre todos os pets", {**H3, "adds": [add("pct", 10, "todos")]}, [A, B], 595),
    ("+10% só sobre o Bolinha (60 de 180 por dia)", {**H3, "adds": [add("pct", 10, "pb")]}, [A, B], 560),
    ("+10% adicional antigo (sem escolha) continua sobre tudo", {**H3, "adds": [add("pct", 10)]}, [A, B], 595),
    ("Pet adicional combinado: Bolinha R$ 80 a diária", {**H3, "extraPet": {"pb": "80"}}, [A, B], 600),
    ("Pet adicional combinado vazio volta para a tabela", {**H3, "extraPet": {"pb": ""}}, [A, B], 540),
    ("Pet adicional combinado R$ 0 (não cobra o 2º pet)", {**H3, "extraPet": {"pb": "0"}}, [A, B], 360),
    ("Visitas 2 gatos (2º gato pela tabela: R$ 15)", V3, [G1, G2], 225),
    ("Visitas 2 gatos com o 2º combinado em R$ 30", {**V3, "extraPet": {"pb": "30"}}, [G1, G2], 270),
    ("Visitas: R$ 10 por visita para cada pet", {**V3, "adds": [add("unit", 10, "todos")]}, [G1, G2], 285),
    ("Pacote 3x, 2 cães, 2º cão combinado em R$ 40", {"servico": "pacote", "p_plano": "3", "extraPet": {"pb": "40"}}, [dict(A, passeia=True), dict(B, passeia=True)], 1170),
    ("Visita estendida 2 cães, 2º combinado em R$ 50", {"servico": "estendida", "e_qtd": 1, "e_data": "2026-12-15", "extraPet": {"pb": "50"}}, [A, B], 170),
    ("Adicional de um pet que não está mais na proposta vale para todos", {**H3, "adds": [add("unit", 20, "pzz")]}, [A, B], 660),
]

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
with sync_playwright() as p:
    br = getattr(p, engine).launch()
    opts = dict(viewport={"width": 430, "height": 932}, device_scale_factor=2, has_touch=True, locale="pt-BR", timezone_id="UTC")
    ctx = br.new_context(**opts)
    ctx.route("**/vendor/supabase.js", lambda r: r.fulfill(body=FAKE, content_type="application/javascript"))
    ctx.add_init_script("try{localStorage.setItem('petlar_aj_aberto','1')}catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{PORT}/#/proposta/nova"); pg.wait_for_function("window.G", timeout=30000)

    def estado(st, pets):
        return pg.evaluate("""([st,pets])=>{ G.S=Object.assign(G.blank(),JSON.parse(JSON.stringify(st))); G.S.pets=pets.map(x=>Object.assign(G.newPet(),x)); G.renderAdds(); G.update(true);
          const R=G.calc(); const det=document.querySelector('#page .det');
          const soma=[...det.querySelectorAll('div > span:last-child')].reduce((a,e)=>{ const t=e.textContent; const v=Number(t.replace(/[^\\d,]/g,'').replace(',','.'))||0; return a+(t.includes('−')?-v:v); },0);
          return {final:R.final, soma, det:det.innerText, calc:document.querySelector('#calcTot').textContent, pdf:document.querySelector('#page .big .val')?.textContent||''}; }""", [st, pets])

    # ---------- 1 · valores ----------
    for nome, st, pets, exp in CASOS:
        r = estado(st, pets)
        check(f"{nome}: R$ {r['final']}", r["final"] == exp, f"esperado {exp}")

    # ---------- 2 · PDF ----------
    r = estado({**H3, "adds": [add("pct", 20, "pb", mostrar=False, desc="Cardíaco")]}, [A, B])
    linhas = r["det"].split("\n")
    check("PDF: adicional escondido de um pet entra só na linha desse pet", "Cardíaco" not in r["det"] and any("Bolinha" in l for l in linhas) and abs(r["soma"] - r["final"]) < 0.02, r["det"].replace("\n", " | "))
    a_val = pg.evaluate("[...document.querySelectorAll('#page .det > div')].find(d=>d.innerText.includes('Atena')).innerText")
    check("PDF: a linha do outro pet fica igual (só o arredondamento)", "360" in a_val or "359" in a_val, a_val)
    r = estado({**H3, "adds": [add("unit", 20, "todos")]}, [A, B])
    check("PDF: adicional por pet diz por pet × dias × pets", "por dia por pet × 3 × 2 pets" in r["det"], r["det"].replace("\n", " | "))
    r = estado({**H3, "adds": [add("pct", 10, "pb")]}, [A, B])
    check("PDF: adicional de um pet diz o nome dele", "Cuidado (+10%) · Bolinha" in r["det"], r["det"].replace("\n", " | "))
    r = estado({**V3, "extraPet": {"pb": "30"}}, [G1, G2])
    check("PDF: pet adicional combinado aparece com o valor novo", "Negão (pet adicional) · + R$ 30 por visita" in r["det"], r["det"].replace("\n", " | "))
    r = estado({**H3, "extraPet": {"pb": "80"}}, [A, B])
    check("PDF: hospedagem com valor combinado não diz mais 60%", "60%" not in r["det"] and "R$ 80" in r["det"], r["det"].replace("\n", " | "))
    notas = pg.inner_text("#calcInt")
    check("Conta: avisa que o pet adicional foi combinado (e o da tabela)", "combinado em R$ 80" in notas and "tabela R$ 60" in notas, notas)

    # ---------- 3 · campo do pet adicional e "para quais pets" na tela ----------
    estado(H3, [A])
    check("Campo do pet adicional some com 1 pet", pg.is_hidden("#extraBox"))
    estado(H3, [A, B])
    check("Campo do pet adicional aparece com 2 pets (um campo, com a tabela)", pg.is_visible("#extraBox") and pg.locator("#extraBox [data-extra]").count() == 1 and "tabela R$ 60" in pg.inner_text("#extraBox"))
    pg.locator("#extraBox [data-extra]").click(); pg.keyboard.type("75"); pg.wait_for_timeout(200)
    foco = pg.evaluate("document.activeElement && document.activeElement.dataset.extra")
    check("Digitar o valor do pet adicional muda o total e não perde o foco", pg.inner_text("#calcTot") == "R$ 585" and foco == "pb", pg.inner_text("#calcTot"))
    pg.fill("#extraBox [data-extra]", ""); pg.wait_for_timeout(200)
    check("Apagar o valor volta para a tabela", pg.inner_text("#calcTot") == "R$ 540")
    estado({**H3, "servico": "banho", "b_plano": "avulso"}, [A, B])
    check("Banho não mostra o campo do pet adicional (2º pet já tem −10%)", pg.is_hidden("#extraBox"))
    estado(H3, [A, B])
    pg.click("#addPresets [data-preset=cuidado]"); pg.wait_for_timeout(200)
    ops = pg.eval_on_selector_all("#addList select[data-ak=para] option", "o => o.map(x => x.textContent)")
    check("Adicional novo com 2 pets: escolhe para quem (todos, cada pet)", ops[:3] == ["Sobre todos os pets", "Só Atena", "Só Bolinha"], str(ops))
    pg.select_option("#addList select[data-ak=tipo]", "unit"); pg.wait_for_timeout(200)
    ops = pg.eval_on_selector_all("#addList select[data-ak=para] option", "o => o.map(x => x.textContent)")
    check("Adicional em R$ por dia: opções 'cada pet' e 'uma vez só'", ops[0] == "Para cada pet (× 2)" and ops[-1] == "Uma vez só (não multiplica)", str(ops))
    pg.fill("#addList [data-ak=valor]", "20"); pg.wait_for_timeout(200)
    check("R$ 20 por dia para cada pet na tela: R$ 660", pg.inner_text("#calcTot") == "R$ 660", pg.inner_text("#calcTot"))
    pg.select_option("#addList select[data-ak=para]", "pb"); pg.wait_for_timeout(200)
    check("Trocar para 'Só Bolinha': R$ 600", pg.inner_text("#calcTot") == "R$ 600", pg.inner_text("#calcTot"))
    pg.locator("#petList .pet").last.locator("[data-rm]").click(); pg.wait_for_timeout(300)
    check("Remover o pet do adicional: o adicional volta para todos", pg.evaluate("G.S.adds[0].para") == "todos" and pg.is_hidden("#extraBox"))
    sw = pg.evaluate("document.documentElement.scrollWidth")
    estado({**H3, "adds": [add("unit", 20, "todos")]}, [A, B, dict(G1, id="pc")])
    sw = pg.evaluate("document.documentElement.scrollWidth")
    check("Celular: passo 4 com 3 pets sem rolagem lateral", sw <= 431, f"{sw}px")
    check("3 pets: um campo para cada pet adicional", pg.locator("#extraBox [data-extra]").count() == 2)

    # ---------- 4 · ilustração por espécie (sem foto) ----------
    estado(V3, [dict(A, especie="cao"), dict(G1, id="pc"), {"id": "pe", "nome": "Kiwi", "especie": "outro", "raca": "calopsita"}])
    ed = pg.eval_on_selector_all("#petList .ph", "els => els.map(e => e.innerHTML)")
    pdf = pg.eval_on_selector_all("#page .pcard .pimg", "els => els.map(e => e.innerHTML)")
    cao, gato, exo = "#EBD2B7", "#E9B9A0", "#F2DFA6"
    check("Editor: cão, gato e exótico com ilustrações diferentes", len(ed) == 3 and gato not in ed[0] and exo not in ed[0] and gato in ed[1] and exo in ed[2])
    check("PDF: cão, gato e exótico com ilustrações diferentes", len(pdf) == 3 and gato not in pdf[0] and gato in pdf[1] and exo in pdf[2])
    pg.locator("#petList .pet").first.locator("[data-pc=especie][data-v=gato]").click(); pg.wait_for_timeout(200)
    check("Trocar para Gato muda a ilustração na hora", gato in pg.locator("#petList .ph").first.inner_html() and gato in pg.locator("#page .pcard .pimg").first.inner_html())
    estado(V3, [dict(G1)])
    check("PDF com 1 gato: ilustração de gato no cartão grande", gato in pg.locator("#page .pcard.solo .pimg").inner_html())

    # ---------- 5 · todos os campos: serviço × cidade × deslocamento × desconto × valor combinado ----------
    SERV = [V3, {"servico": "pacote", "p_plano": "3"}, {"servico": "estendida", "e_qtd": 2}, H3, {"servico": "banho", "b_plano": "quinzenal", "b_data": "2026-11-10"}]
    CID = [{"cidade": "BC"}, {"cidade": "Itajaí", "h_leva": True}, {"cidade": "outra", "cidadeNome": "Navegantes", "deslocValor": 45}, {"cidade": "Itajaí", "cobrarDesloc": False}]
    AJ = [{}, {"descManual": "12"}, {"mostrarDesc": False, "descManual": "8"}, {"valorFechado": "999"}, {"adds": [add("pct", 15, "pb", mostrar=False)]}, {"adds": [add("unit", 10, "todos")], "extraPet": {"pb": "33"}}]
    PETS = [dict(A, passeia=True), dict(G2)]
    ruins = []
    for sv, cd, aj in itertools.product(SERV, CID, AJ):
        st = {**sv, **cd, **aj, "tutor": "Ana Teste", "obs": "Recado de teste", "validade": 10}
        r = estado(st, PETS)
        oculto = aj.get("mostrarDesc") is False or any(a.get("mostrar") is False for a in aj.get("adds", []))
        bate = abs(r["soma"] - r["final"]) < (0.02 if oculto or aj.get("valorFechado") else 5.01)
        if not (r["final"] > 0 and bate and r["calc"] == r["pdf"] and (not aj.get("valorFechado") or r["final"] == 999)):
            ruins.append(f"{sv['servico']}/{cd['cidade']}/{list(aj)}: total {r['final']} soma {r['soma']:.2f} conta {r['calc']} pdf {r['pdf']}")
    check(f"Todas as combinações ({len(SERV)*len(CID)*len(AJ)}): total > 0, PDF = conta, linhas somam o total", not ruins, "; ".join(ruins[:4]))
    txt = pg.inner_text("#page")
    check("PDF: nome do tutor, recado e validade", "Olá, Ana Teste!" in txt and "Recado de teste" in txt and "Válida até" in txt)
    r = estado({**H3, "cidade": "outra", "cidadeNome": "Navegantes", "deslocValor": 45, "h_leva": True}, [A])
    check("Outra cidade: deslocamento com o valor digitado (2 × R$ 45)", "Navegantes" in r["det"] and "R$ 90" in r["det"], r["det"].replace("\n", " | "))
    r = estado({**H3, "cidade": "Itajaí", "h_leva": True, "cobrarDesloc": False}, [A])
    check("Itajaí sem cobrar deslocamento: total sem deslocamento", r["final"] == 360, str(r["final"]))

    # ---------- 6 · salvar e reabrir: ids dos pets, pet adicional e adicional de um pet ----------
    pg.evaluate("""()=>{ G.S=Object.assign(G.blank(),{servico:'hosp',h_in:'2026-11-10',h_out:'2026-11-12',tutor:'Rita Salva',extraPet:{},adds:[]});
      G.S.pets=[Object.assign(G.newPet(),{id:'x1',nome:'Atena',porte:'M'}),Object.assign(G.newPet(),{id:'x2',nome:'Bolinha',porte:'P'})];
      G.S.extraPet={x2:'70'}; G.S.adds=[{id:'q',desc:'Remédio',tipo:'unit',valor:'10',mostrar:true,para:'x2'}]; G.renderAdds(); G.update(true); }""")
    antes = pg.evaluate("G.calc().final")
    pg.evaluate("G.save()"); pg.wait_for_timeout(1500)
    pid = pg.evaluate("G.META.id")
    pg.evaluate("location.hash='#/propostas'"); pg.wait_for_timeout(500)
    pg.evaluate(f"location.hash='#/proposta/{pid}/editar'"); pg.wait_for_function("window.G && G.S && G.S.tutor==='Rita Salva'", timeout=10000); pg.wait_for_timeout(600)
    depois = pg.evaluate("G.calc().final")
    ids = pg.evaluate("G.S.pets.map(p=>p.id).join(',')")
    check("Salvar e reabrir: mesmo total (pet adicional e adicional de um pet continuam)", antes == depois == 600, f"{antes} → {depois}")
    check("Salvar e reabrir: os pets mantêm o mesmo id (opções e adicionais não se perdem)", ids == "x1,x2", ids)
    check("Reabrir: o campo do pet adicional mostra o valor combinado", pg.locator("#extraBox [data-extra]").count() == 1 and pg.input_value("#extraBox [data-extra]") == "70", pg.evaluate("document.querySelector(\"#extraBox\")?.outerHTML.slice(0,200)"))

    check("Sem erros de JavaScript", not errs, "; ".join(errs[:3]))
    br.close()

print(f"\n{sum(res)}/{len(res)} ok")
sys.exit(0 if all(res) else 1)
