// Enquadrar a foto do pet (v2.27): a foto aparece INTEIRA e um círculo fica por cima.
// Arraste o círculo até o pet; puxe a bolinha da borda, use dois dedos ou a barra para deixar o círculo maior (afastar)
// ou menor (aproximar). Dá para deixar o círculo maior que a foto (a sobra fica com fundo creme). Girar de 90 em 90°.
// Devolve um JPEG quadrado (o painel e a área do tutor mostram em círculo ou quadrado).
// Uso: const blob = await enquadrar(fileOuUrl); if (!blob) return; // null = cancelou
import * as U from "./ui.js";
import { ic } from "./icones.js";

function carregar(fonte) {
  return new Promise((res, rej) => {
    const img = new Image(); img.decoding = "async";
    const url = fonte instanceof Blob ? URL.createObjectURL(fonte) : fonte;
    if (!(fonte instanceof Blob)) img.crossOrigin = "anonymous";
    img.onload = () => res({ img, url, solta: fonte instanceof Blob });
    img.onerror = () => rej(new Error("Não consegui abrir essa foto."));
    img.src = url;
  });
}
// a foto girada vira um canvas (assim todo o resto trabalha com uma imagem "em pé")
function girada(img, rot) {
  const c = document.createElement("canvas"), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const lado = rot % 180 ? [h, w] : [w, h]; c.width = lado[0]; c.height = lado[1];
  const g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(img, -w / 2, -h / 2); return c;
}

// recorte que pode passar da borda da foto: desenha só a parte que existe (o Safari não desenha nada se a origem passar da borda)
function recortar(g, src, sx, sy, sw, sh, dw, dh) {
  const W = src.width, H = src.height, x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(W, sx + sw), y1 = Math.min(H, sy + sh);
  if (x1 <= x0 || y1 <= y0) return;
  const k = dw / sw; g.drawImage(src, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * k, (y0 - sy) * dh / sh, (x1 - x0) * k, (y1 - y0) * dh / sh);
}

export async function enquadrar(fonte, { saida = 1080, titulo = "Enquadrar a foto" } = {}) {
  const { img, url, solta } = await carregar(fonte);
  return new Promise(resolve => {
    let fim = false;
    const m = U.modal(`<h3>${U.esc(titulo)}</h3>
      <p class="muted rc-dica">Arraste o círculo até o pet. Para aumentar ou diminuir, puxe a bolinha da borda, use dois dedos ou a barra.</p>
      <div class="rc-palco" tabindex="0" aria-label="Foto: setas movem o círculo, + e − mudam o tamanho"><canvas></canvas></div>
      <div class="rc-ctrl"><span class="rc-prev" aria-hidden="true"><canvas width="128" height="128"></canvas></span>
        <button type="button" class="btn soft small" data-z="-" aria-label="Afastar (círculo maior)">−</button>
        <input type="range" min="0" max="1000" step="1" value="500" aria-label="Aproximar ou afastar">
        <button type="button" class="btn soft small" data-z="+" aria-label="Aproximar (círculo menor)">+</button>
        <button type="button" class="btn soft small" data-girar aria-label="Girar">${ic("voltar")}</button></div>
      <div class="rc-atalhos"><button type="button" class="chip" data-tudo>Mostrar a foto toda</button><button type="button" class="chip" data-centro>Centralizar</button></div>
      <div class="acts"><button class="btn primary" data-usar>${ic("check")} Usar esta foto</button><button class="btn soft" data-close>Cancelar</button></div>`,
      { onClose: () => { if (!fim) { fim = true; if (solta) URL.revokeObjectURL(url); resolve(null); } } });
    m.el.classList.add("rc-modal");
    const palco = m.el.querySelector(".rc-palco"), cv = palco.querySelector("canvas"), ctx = cv.getContext("2d");
    const prev = m.el.querySelector(".rc-prev canvas"), pctx = prev.getContext("2d");
    const range = m.el.querySelector("input[type=range]");
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    let rot = 0, src = girada(img, 0), W = src.width, H = src.height;
    let ux, uy, r; // centro e raio do círculo, em pixels da foto
    let esc = 1, ox = 0, oy = 0, BW = 300, BH = 300; // escala da foto no quadro e margem
    const rMin = () => Math.max(24, Math.min(W, H) * 0.06), rMax = () => Math.hypot(W, H) / 2; // máximo: a foto inteira dentro do círculo
    const inicio = () => { ux = W / 2; uy = H / 2; r = Math.min(W, H) / 2 * 0.92; };
    inicio();
    const limitar = () => { r = Math.max(rMin(), Math.min(rMax(), r)); ux = Math.max(0, Math.min(W, ux)); uy = Math.max(0, Math.min(H, uy)); syncRange(); };
    // a barra anda em escala logarítmica (fica suave tanto para aproximar quanto para afastar); direita = aproximar
    const syncRange = () => { const t = Math.log(rMax() / r) / Math.log(rMax() / rMin()); range.value = Math.round(t * 1000); };
    const deRange = v => { r = rMax() / Math.pow(rMax() / rMin(), v / 1000); limitar(); desenhar(); };

    function medir() {
      const larg = Math.round(palco.clientWidth) || 300, alt = Math.min(Math.round(window.innerHeight * 0.52), 520);
      esc = Math.min(larg / W, alt / H); BW = larg; BH = Math.max(160, Math.round(H * esc));
      ox = (BW - W * esc) / 2; oy = (BH - H * esc) / 2;
      cv.width = BW * dpr; cv.height = BH * dpr; cv.style.width = BW + "px"; cv.style.height = BH + "px"; palco.style.height = BH + "px";
      limitar(); desenhar();
    }
    const tela = (x, y) => [ox + x * esc, oy + y * esc];
    const alca = () => { const a = Math.PI / 4; return tela(ux + r * Math.cos(a), uy + r * Math.sin(a)); };
    function desenhar() {
      const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#30251F"; c.fillRect(0, 0, BW, BH);
      c.imageSmoothingQuality = "high"; c.drawImage(src, ox, oy, W * esc, H * esc);
      const [cx, cy] = tela(ux, uy), cr = r * esc;
      c.save(); c.beginPath(); c.rect(0, 0, BW, BH); c.arc(cx, cy, cr, 0, Math.PI * 2, true); c.fillStyle = "rgba(48,37,31,.58)"; c.fill("evenodd"); c.restore();
      c.beginPath(); c.arc(cx, cy, cr, 0, Math.PI * 2); c.lineWidth = 2.5; c.strokeStyle = "#fff"; c.stroke();
      const [hx, hy] = alca(); c.beginPath(); c.arc(hx, hy, 11, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#C7694A"; c.stroke();
      // prévia do resultado
      pctx.fillStyle = "#F9F3EC"; pctx.fillRect(0, 0, 128, 128);
      recortar(pctx, src, ux - r, uy - r, 2 * r, 2 * r, 128, 128);
    }

    // arrastar o círculo, puxar a alça, pinça
    const pts = new Map(); let modo = null, ini = null;
    const local = e => { const b = palco.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    palco.addEventListener("pointerdown", e => {
      palco.setPointerCapture(e.pointerId); const p = local(e); pts.set(e.pointerId, p); e.preventDefault();
      if (pts.size === 1) { const [hx, hy] = alca(); modo = Math.hypot(p[0] - hx, p[1] - hy) < 30 ? "alca" : "mover"; ini = null; }
      else { modo = "pinca"; ini = null; }
    });
    palco.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return; const ant = pts.get(e.pointerId), p = local(e); pts.set(e.pointerId, p);
      if (modo === "mover" && pts.size === 1) { ux += (p[0] - ant[0]) / esc; uy += (p[1] - ant[1]) / esc; }
      else if (modo === "alca") { const [cx, cy] = tela(ux, uy); r = Math.hypot(p[0] - cx, p[1] - cy) / esc; }
      else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (!ini) ini = { d, r }; else r = ini.r * ini.d / Math.max(10, d); } // abrir os dedos = aproximar (círculo menor)
      limitar(); desenhar();
    });
    const solta_ = e => { pts.delete(e.pointerId); ini = null; if (!pts.size) modo = null; else if (pts.size === 1) modo = "mover"; };
    palco.addEventListener("pointerup", solta_); palco.addEventListener("pointercancel", solta_);
    palco.addEventListener("wheel", e => { e.preventDefault(); r *= e.deltaY < 0 ? 1 / 1.08 : 1.08; limitar(); desenhar(); }, { passive: false });
    palco.addEventListener("keydown", e => { const p = 12 / esc, mapa = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] };
      if (mapa[e.key]) { ux += mapa[e.key][0]; uy += mapa[e.key][1]; limitar(); desenhar(); e.preventDefault(); }
      if (e.key === "+" || e.key === "=") { r /= 1.1; limitar(); desenhar(); } if (e.key === "-") { r *= 1.1; limitar(); desenhar(); } });
    range.addEventListener("input", () => deRange(Number(range.value)));
    m.el.querySelectorAll("[data-z]").forEach(b => b.addEventListener("click", () => { r *= b.dataset.z === "+" ? 1 / 1.18 : 1.18; limitar(); desenhar(); }));
    m.el.querySelector("[data-tudo]").addEventListener("click", () => { ux = W / 2; uy = H / 2; r = Math.max(W, H) / 2; limitar(); desenhar(); });
    m.el.querySelector("[data-centro]").addEventListener("click", () => { ux = W / 2; uy = H / 2; limitar(); desenhar(); });
    m.el.querySelector("[data-girar]").addEventListener("click", () => { rot = (rot + 90) % 360; src = girada(img, rot); W = src.width; H = src.height; inicio(); medir(); });
    m.el.querySelector("[data-usar]").addEventListener("click", () => {
      // tamanho final: até 1080 px, sem aumentar além da resolução real da foto
      const lado = Math.max(64, Math.round(Math.min(saida, 2 * r)));
      const c = document.createElement("canvas"); c.width = c.height = lado; const g = c.getContext("2d");
      g.fillStyle = "#F9F3EC"; g.fillRect(0, 0, lado, lado); g.imageSmoothingQuality = "high";
      recortar(g, src, ux - r, uy - r, 2 * r, 2 * r, lado, lado);
      c.toBlob(b => { fim = true; if (solta) URL.revokeObjectURL(url); m.close(); resolve(b); }, "image/jpeg", .9);
    });
    const aoRedim = () => { if (!palco.isConnected) { window.removeEventListener("resize", aoRedim); return; } medir(); };
    requestAnimationFrame(medir); window.addEventListener("resize", aoRedim);
  });
}
