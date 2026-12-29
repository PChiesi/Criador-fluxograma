'use strict';
// ===== Texto: medir e quebrar linhas =====
const FONTE = 'Arial, Helvetica, "Liberation Sans", sans-serif';
const lapisMedida = document.createElement('canvas').getContext('2d');
const larguraTexto = (t, tam, neg) => { lapisMedida.font = `${neg ? 'bold ' : ''}${tam}px ${FONTE}`; return lapisMedida.measureText(t).width; };
const memoTexto = new Map();
function quebrar(texto, tam, neg, max) {
  const chave = `${tam}|${neg ? 1 : 0}|${Math.round(max)}|${texto}`;
  if (memoTexto.has(chave)) return memoTexto.get(chave);
  const saida = [];
  for (const par of String(texto).split('\n')) {
    let linha = '';
    for (let pal of par.split(/\s+/)) {
      const teste = linha ? linha + ' ' + pal : pal;
      if (larguraTexto(teste, tam, neg) <= max) { linha = teste; continue; }
      if (linha) saida.push(linha);
      while (pal.length > 1 && larguraTexto(pal, tam, neg) > max) {
        let i = pal.length - 1; while (i > 1 && larguraTexto(pal.slice(0, i), tam, neg) > max) i--;
        saida.push(pal.slice(0, i)); pal = pal.slice(i);
      }
      linha = pal;
    }
    saida.push(linha);
  }
  if (memoTexto.size > 4000) memoTexto.clear();
  memoTexto.set(chave, saida); return saida;
}
const areaTexto = n => { if (n.k === 'cargo') { const f = n.img ? fotoCargo(n).l + 18 : 10; return { x: f, y: 8, w: Math.max(20, n.w - f - 10), h: n.h - 16 }; } const t = FORMAS[n.k].txt; return { x: n.w * t[0], y: n.h * t[1], w: n.w * (1 - t[0] - t[2]), h: n.h * (1 - t[1] - t[3]) }; };
const fotoCargo = n => { const l = Math.min(n.h - 16, 56, n.w * .4); return { l, x: 10, y: (n.h - l) / 2 }; };
// Linhas já quebradas; no cartão de cargo, a primeira é o nome (negrito) e as outras são menores
function linhasNo(n) {
  const w = areaTexto(n).w; if (n.k !== 'cargo') return quebrar(n.txt, n.fs, n.b, w).map(t => ({ t, tam: n.fs, neg: n.b }));
  const [nome, ...resto] = n.txt.split('\n'); return [...quebrar(nome, n.fs, true, w).map(t => ({ t, tam: n.fs, neg: true })), ...(resto.length ? quebrar(resto.join('\n'), n.fs - 1, n.b, w).map(t => ({ t, tam: n.fs - 1, neg: n.b })) : [])];
}
const alturaLinhas = ls => ls.reduce((s, l) => s + l.tam * 1.25, 0);
// A forma cresce para o texto caber
function caberTexto(n) {
  if (FORMAS[n.k].raia || !n.txt) return 0;
  const antes = n.h;
  for (let i = 0; i < 300; i++) { const a = areaTexto(n); if (alturaLinhas(linhasNo(n)) <= a.h + 1) break; n.h += 4; if (n.k === 'decisao' && n.w < 260) n.w += 4, n.x -= 2; if (n.k === 'conector') n.w += 4, n.x -= 2; }
  return n.h - antes;
}

// ===== Geometria e caminho das setas =====
const VET = { t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0] }, OPOSTO = { t: 'b', b: 't', l: 'r', r: 'l' }, LADOS = ['b', 'r', 'l', 't'];
const memoPorta = new Map();
// Ponto onde a seta encosta: anda da borda para dentro até tocar o desenho
function porta(n, lado) {
  const ch = `${n.k}|${n.w}|${n.h}|${lado}`; let p = memoPorta.get(ch);
  if (!p) {
    const [vx, vy] = VET[lado], tr = new Path2D(FORMAS[n.k].d(n.w, n.h).filter(x => !x[1] || x[1].fill !== false).map(x => x[0]).join(''));
    let x = n.w / 2 + vx * n.w / 2, y = n.h / 2 + vy * n.h / 2, i = 0; const lim = (vx ? n.w : n.h) / 2;
    while (i < lim && !lapisMedida.isPointInPath(tr, x - vx * .5, y - vy * .5, 'nonzero')) { x -= vx; y -= vy; i++; }
    p = i >= lim ? [n.w / 2 + vx * n.w / 2, n.h / 2 + vy * n.h / 2] : [x, y]; if (memoPorta.size > 5000) memoPorta.clear(); memoPorta.set(ch, p);
  }
  return [n.x + p[0], n.y + p[1]];
}
const bate = (a, b, r) => { // segmento reto contra retângulo
  const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
  return x1 < r.x + r.w && x2 > r.x && y1 < r.y + r.h && y2 > r.y; };
const limpar = pts => { const s = [];
  for (const p of pts) { const u = s[s.length - 1]; if (u && Math.abs(u[0] - p[0]) < .5 && Math.abs(u[1] - p[1]) < .5) continue;
    const v = s[s.length - 2]; if (v && ((Math.abs(v[0] - u[0]) < .5 && Math.abs(u[0] - p[0]) < .5) || (Math.abs(v[1] - u[1]) < .5 && Math.abs(u[1] - p[1]) < .5))) s.pop(); s.push(p); }
  return s; };
function custo(pts, obst) {
  let c = 0, bat = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; c += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    if (i > 1) { const z = pts[i - 2], d = (a[0] - z[0]) * (b[0] - a[0]) + (a[1] - z[1]) * (b[1] - a[1]); if (d < 0) c += 3000; else if (d === 0) c += 45; }
    for (const o of obst) if (bate(a, b, o)) { bat++; } }
  return [c + bat * 2500, bat];
}
const infla = (n, m) => ({ x: n.x - m, y: n.y - m, w: n.w + 2 * m, h: n.h + 2 * m });

function dobras(p, sp, q, sq, na, nb, obst, saida = 22) {
  const vp = sp ? VET[sp] : [0, 0], vq = sq ? VET[sq] : [0, 0]; let m = 22, ma = saida;
  if (sp && sq && OPOSTO[sp] === sq) { const g = (q[0] - p[0]) * vp[0] + (q[1] - p[1]) * vp[1]; if (g > 0 && g < 44) m = ma = g / 2; else if (g > 0) ma = Math.min(ma, g - 22); }
  const a = [p[0] + vp[0] * ma, p[1] + vp[1] * ma], b = [q[0] + vq[0] * m, q[1] + vq[1] * m];
  const cx = [(a[0] + b[0]) / 2], cy = [(a[1] + b[1]) / 2], cs = [];
  const ex = [na, nb].filter(Boolean);
  if (ex.length) { cx.push(Math.min(...ex.map(n => n.x)) - saida, Math.max(...ex.map(n => n.x + n.w)) + saida); cy.push(Math.min(...ex.map(n => n.y)) - 22, Math.max(...ex.map(n => n.y + n.h)) + 22); }
  cs.push([[b[0], a[1]]], [[a[0], b[1]]]); for (const x of cx) cs.push([[x, a[1]], [x, b[1]]]); for (const y of cy) cs.push([[a[0], y], [b[0], y]]);
  let melhor = null;
  for (const meio of cs) { const pts = limpar([p, a, ...meio, b, q]); let [c, bat] = custo(pts, obst); if (saida > 22 && pts.length > 2 && Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) < 50) c += 90; if (!melhor || c < melhor.c) melhor = { pts, c, bat }; }
  melhor.a = a; melhor.b = b; return melhor;
}
// Procura um desvio quando o caminho simples passa por cima de outra forma
function desvio(p, a, b, q, obst) {
  const zona = { x: Math.min(a[0], b[0]) - 400, y: Math.min(a[1], b[1]) - 400, w: Math.abs(a[0] - b[0]) + 800, h: Math.abs(a[1] - b[1]) + 800 };
  const obs = obst.filter(o => o.x < zona.x + zona.w && o.x + o.w > zona.x && o.y < zona.y + zona.h && o.y + o.h > zona.y).slice(0, 60);
  const uni = v => [...new Set(v.map(Math.round))].sort((x, y) => x - y);
  const xs = uni([a[0], b[0], (a[0] + b[0]) / 2, ...obs.flatMap(o => [o.x - 14, o.x + o.w + 14])]), ys = uni([a[1], b[1], (a[1] + b[1]) / 2, ...obs.flatMap(o => [o.y - 14, o.y + o.h + 14])]);
  const X = xs.length, Y = ys.length, ini = [xs.indexOf(Math.round(a[0])), ys.indexOf(Math.round(a[1]))], fim = [xs.indexOf(Math.round(b[0])), ys.indexOf(Math.round(b[1]))];
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], dist = new Float64Array(X * Y * 4).fill(Infinity), pai = new Int32Array(X * Y * 4).fill(-1), fila = [];
  const poe = (c, e) => { fila.push([c, e]); let i = fila.length - 1; while (i) { const j = (i - 1) >> 1; if (fila[j][0] <= fila[i][0]) break; [fila[i], fila[j]] = [fila[j], fila[i]]; i = j; } };
  const tira = () => { const t = fila[0], u = fila.pop(); if (fila.length) { fila[0] = u; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= fila.length) break; if (j + 1 < fila.length && fila[j + 1][0] < fila[j][0]) j++; if (fila[i][0] <= fila[j][0]) break; [fila[i], fila[j]] = [fila[j], fila[i]]; i = j; } } return t; };
  const sent = (u, v) => Math.abs(v[0] - u[0]) + Math.abs(v[1] - u[1]) < 1 ? -1 : Math.abs(v[0] - u[0]) > Math.abs(v[1] - u[1]) ? (v[0] > u[0] ? 1 : 3) : (v[1] > u[1] ? 2 : 0);
  const d0 = sent(p, a), df = sent(b, q);
  for (let d = 0; d < 4; d++) if (d0 < 0 || d === d0) { const e = (ini[1] * X + ini[0]) * 4 + d; dist[e] = 0; poe(0, e); }
  while (fila.length) {
    const [c, e] = tira(); if (c > dist[e]) continue; const d = e & 3, k = e >> 2, x = k % X, y = (k / X) | 0;
    if (x === fim[0] && y === fim[1] && (df < 0 || (d + 2) % 4 !== df)) { const pts = [q, b]; let g = e; while (g >= 0) { const h = g >> 2; pts.push([xs[h % X], ys[(h / X) | 0]]); g = pai[g]; } pts.push(a, p); return limpar(pts.reverse()); }
    for (let n = 0; n < 4; n++) { if ((n + 2) % 4 === d) continue; const nx = x + D[n][0], ny = y + D[n][1]; if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
      const u = [xs[x], ys[y]], v = [xs[nx], ys[ny]]; if (obs.some(o => bate(u, v, o))) continue;
      const nc = c + Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) + (n === d ? 0 : 45), ne = (ny * X + nx) * 4 + n; if (nc < dist[ne]) { dist[ne] = nc; pai[ne] = e; poe(nc, ne); } }
  }
  return null;
}

// Calcula o caminho de todas as setas do documento
// (antes + mexidos: durante o arraste, só refaz as setas que podem ter mudado)
function tracar(doc, antes, mexidos) {
  const nos = new Map(doc.nos.map(n => [n.id, n])), feitas = new Map(), uso = new Map(); // uso: id|lado -> {sai, entra}
  const obst = doc.nos.filter(n => !FORMAS[n.k].raia && !FORMAS[n.k].solto);
  const inf = new Map(obst.map(n => [n.id, infla(n, 7)])), cru = new Map(obst.map(n => { const x = porta(n, 'l')[0] + 2, y = porta(n, 't')[1] + 2; return [n.id, { x, y, w: porta(n, 'r')[0] - x - 2, h: porta(n, 'b')[1] - y - 2 }]; }));
  const zonas = mexidos && [...mexidos].map(id => inf.get(id)).filter(Boolean);
  const marca = (id, l, q) => { const k = id + l, u = uso.get(k) || { sai: 0, entra: 0 }; u[q]++; uso.set(k, u); };
  for (const e of doc.ligs) {
    const v = antes && antes.get(e.id);
    if (e.t === 'org' && nos.has(e.a.n) && nos.has(e.b.n)) { const sa = e.a.s || 'b', sb = e.b.s || 't'; feitas.set(e.id, { pts: rotaOrg(porta(nos.get(e.a.n), sa), sa, porta(nos.get(e.b.n), sb), sb), sa, sb, c: 0, bat: 0 }); continue; }
    if (v && e.a.n && e.b.n && !mexidos.has(e.a.n) && !mexidos.has(e.b.n) && !v.desviou && !zonas.some(z => v.pts.some((p, i) => i && bate(v.pts[i - 1], p, z)))) { marca(e.a.n, v.sa, 'sai'); marca(e.b.n, v.sb, 'entra'); feitas.set(e.id, v); continue; }
    const na = e.a.n ? nos.get(e.a.n) : null, nb = e.b.n ? nos.get(e.b.n) : null;
    const la = na ? (e.a.fix ? [e.a.s] : LADOS) : [null], lb = nb ? (e.b.fix ? [e.b.s] : LADOS) : [null];
    const ob = obst.map(n => n === na || n === nb ? cru.get(n.id) : inf.get(n.id));
    const ca = na ? [na.x + na.w / 2, na.y + na.h / 2] : [e.a.x, e.a.y], cb = nb ? [nb.x + nb.w / 2, nb.y + nb.h / 2] : [e.b.x, e.b.y];
    let m = null;
    for (const sa of la) for (const sb of lb) {
      const p = na ? porta(na, sa) : ca, q = nb ? porta(nb, sb) : cb; let r;
      if (e.t === 'elbow') r = dobras(p, sa, q, sb, na, nb, ob, e.txt && na?.k === 'decisao' && (sa === 'l' || sa === 'r') ? 56 : 22);
      else { const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); let c = len;
        if (sa && dx * VET[sa][0] + dy * VET[sa][1] <= 0) c += 400; if (sb && dx * VET[sb][0] + dy * VET[sb][1] >= 0) c += 400; r = { pts: [p, q], c, bat: 0 }; }
      if (e.t === 'elbow' && na && e.txt && na.k === 'decisao' && r.pts.length > 2 && Math.abs(r.pts[1][0] - r.pts[0][0]) + Math.abs(r.pts[1][1] - r.pts[0][1]) < 50) r.c += 70;
      if (na && !e.a.fix) { const u = uso.get(na.id + sa); if (e.a.s === sa) r.c -= 70; if (u && u.entra) r.c += 90; if (u && u.sai && na.k === 'decisao') r.c += 160; }
      if (nb && !e.b.fix) { const u = uso.get(nb.id + sb); if (e.b.s === sb) r.c -= 40; if (u && u.sai) r.c += 90; }
      if (!m || r.c < m.c - .01) m = { ...r, sa, sb, p, q };
    }
    if (m.bat && e.t === 'elbow') { const d = desvio(m.p, m.a, m.b, m.q, ob); if (d) m.pts = d; m.desviou = true; }
    if (na) marca(na.id, m.sa, 'sai'); if (nb) marca(nb.id, m.sb, 'entra');
    if (e.t === 'curve') { const [p, q] = m.pts, d = Math.max(40, Math.hypot(q[0] - p[0], q[1] - p[1]) * .45);
      const va = m.sa ? VET[m.sa] : Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? [Math.sign(q[0] - p[0]), 0] : [0, Math.sign(q[1] - p[1])], vb = m.sb ? VET[m.sb] : [-va[0], -va[1]];
      m.bez = [p, [p[0] + va[0] * d, p[1] + va[1] * d], [q[0] + vb[0] * d, q[1] + vb[1] * d], q];
      m.pts = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [0, 1].map(k => u * u * u * m.bez[0][k] + 3 * u * u * t * m.bez[1][k] + 3 * u * t * t * m.bez[2][k] + t * t * t * m.bez[3][k]); }); }
    feitas.set(e.id, m);
  }
  return feitas;
}
function pontoEm(pts, f) {
  const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
  let r = tot * f; for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const t = seg[i] ? r / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } r -= seg[i]; }
  return pts[0];
}
const comprimento = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);

// ===== Desenho: lista de primitivas, usada na tela, no SVG e no PDF =====
function desenhoNo(n) {
  const F = FORMAS[n.k], prim = [];
  for (const [d, o = {}] of F.d(n.w, n.h)) {
    if (o.invisivel) { prim.push({ d, fill: null, stroke: null, alvo: true }); continue; }
    if (F.raia) prim.push({ d, fill: o.faixa ? n.f : n.f === '#FFFFFF' ? null : mistura(n.f, .35), stroke: n.s, sw: 1.5, corpo: !o.faixa });
    else prim.push({ d, fill: o.fill === false ? null : n.f, stroke: n.s, sw: 2 });
  }
  if (n.k === 'imagem') prim.push({ img: n.img, x: 0, y: 0, w: n.w, h: n.h });
  if (n.k === 'cargo' && n.img) { const f = fotoCargo(n); prim.push({ img: n.img, x: f.x, y: f.y, w: f.l, h: f.l }); }
  if (n.txt && n.k !== 'imagem') {
    if (F.raia) { const h = F.raia === 'h', linha = quebrar(n.txt.replace(/\n/g, ' '), n.fs, n.b, 9999)[0]; prim.push({ txt: linha, x: h ? 18 : n.w / 2, y: h ? n.h / 2 : 18, tam: n.fs, neg: n.b, cor: n.t, gira: h }); }
    else { const a = areaTexto(n), ls = linhasNo(n); let y = a.y + a.h / 2 - alturaLinhas(ls) / 2; ls.forEach(l => { const h = l.tam * 1.25; if (l.t) prim.push({ txt: l.t, x: a.x + a.w / 2, y: y + h / 2, tam: l.tam, neg: l.neg, cor: n.t }); y += h; }); }
  }
  return prim;
}
const mistura = (hex, q) => '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * q).toString(16).padStart(2, '0')).join('');
function ponta(p, de, tam) { // triângulo cheio em p, vindo de "de"
  const a = Math.atan2(p[1] - de[1], p[0] - de[0]), c = Math.cos(a), s = Math.sin(a), l = tam * .42;
  return { base: [p[0] - c * tam * .8, p[1] - s * tam * .8], d: poli([p[0], p[1]], [p[0] - c * tam - s * l, p[1] - s * tam + c * l], [p[0] - c * tam + s * l, p[1] - s * tam - c * l]) };
}
function desenhoLig(e, r) {
  const prim = [], tam = e.pt || 9 + e.sw * 2, pts = r.pts.map(p => [...p]), N = pts.length; let d;
  if (N < 2) return prim;
  const pf = e.ce && ponta(pts[N - 1], pts[N - 2], tam), pi = e.cs && ponta(pts[0], pts[1], tam);
  if (r.bez) { const b = r.bez, f = pf ? pf.base : b[3], i = pi ? pi.base : b[0]; d = M(...i) + C(...b[1], ...b[2], ...f); }
  else {
    if (pf) pts[N - 1] = pf.base; if (pi) pts[0] = pi.base; d = M(...pts[0]);
    for (let i = 1; i < N - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(e.t === 'org' ? 4 : 8, l1 / 2, l2 / 2);
      if (q < 1) { d += L(...b); continue; } const u = [b[0] + (a[0] - b[0]) * q / l1, b[1] + (a[1] - b[1]) * q / l1], v = [b[0] + (c[0] - b[0]) * q / l2, b[1] + (c[1] - b[1]) * q / l2];
      d += L(...u) + C(u[0] + (b[0] - u[0]) * K, u[1] + (b[1] - u[1]) * K, v[0] + (b[0] - v[0]) * K, v[1] + (b[1] - v[1]) * K, v[0], v[1]); }
    d += L(...pts[N - 1]);
  }
  prim.push({ d, fill: null, stroke: e.c, sw: e.sw, dash: e.dash ? [e.sw * 4, e.sw * 3] : null, linha: true });
  if (pf) prim.push({ d: pf.d, fill: e.c, stroke: null }); if (pi) prim.push({ d: pi.d, fill: e.c, stroke: null });
  return prim;
}
function caixaRotulo(e, r, doc) {
  if (!e.txt) return null;
  const ls = quebrar(e.txt, 13, false, 180), w = Math.max(...ls.map(l => larguraTexto(l, 13))) + 10, h = ls.length * 16 + 4; let f = e.lp;
  if (f == null) { const na = e.a.n && doc.nos.find(n => n.id === e.a.n), tot = comprimento(r.pts); f = na && na.k === 'decisao' && tot > 90 ? Math.min(.5, ((r.sa === 'l' || r.sa === 'r' ? w / 2 : h / 2) + 12) / tot) : .5; if (tot < 90 && tot > 0) f = Math.max(.2, .5 - 5 / tot); }
  const [x, y] = pontoEm(r.pts, f); return { x: x - w / 2, y: y - h / 2, w, h, ls, cx: x, cy: y };
}
function desenhoRotulo(e, r, doc) {
  const c = caixaRotulo(e, r, doc); if (!c) return [];
  return [{ d: arred(c.w, c.h, 3, c.x, c.y), fill: '#FFFFFF', stroke: null, fundoRotulo: true }, ...c.ls.map((t, i) => ({ txt: t, x: c.cx, y: c.cy + (i - (c.ls.length - 1) / 2) * 16, tam: 13, neg: false, cor: '#1B262B' }))];
}
const escx = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let naTela = false; // na tela a imagem entra depois, reaproveitada, para não piscar
const svgPrim = p => p.img
  ? naTela ? `<g data-img="${p.img}" data-q="${f1(p.x)} ${f1(p.y)} ${f1(p.w)} ${f1(p.h)}"></g>` : imgs.has(p.img) ? `<image x="${f1(p.x)}" y="${f1(p.y)}" width="${f1(p.w)}" height="${f1(p.h)}" preserveAspectRatio="none" data-i="${p.img}" xlink:href="${imgs.get(p.img)}"/>` : `<rect x="${f1(p.x)}" y="${f1(p.y)}" width="${f1(p.w)}" height="${f1(p.h)}" fill="#E9EDEF"/>`
  : p.txt != null
  ? `<text x="${f1(p.x)}" y="${f1(p.y + p.tam * .35)}" font-size="${p.tam}"${p.neg ? ' font-weight="bold"' : ''} fill="${p.cor}" text-anchor="middle"${p.gira ? ` transform="rotate(-90 ${f1(p.x)} ${f1(p.y)})"` : ''}>${escx(p.txt)}</text>`
  : `<path d="${p.d}" fill="${p.fill || 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.sw}" stroke-linejoin="round" stroke-linecap="${p.dash ? 'butt' : 'round'}"` : ''}${p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : ''}${p.alvo || p.fundoRotulo ? ' data-alvo="1"' : ''}${p.corpo ? ' data-corpo="1"' : ''}/>`;

// Lista completa, já em coordenadas do desenho: [{x,y,prim}]
function cena(doc) {
  const rotas = tracar(doc), raias = doc.nos.filter(n => FORMAS[n.k].raia), nos = doc.nos.filter(n => !FORMAS[n.k].raia), lista = [];
  raias.forEach(n => lista.push({ x: n.x, y: n.y, prim: desenhoNo(n) }));
  doc.ligs.forEach(e => lista.push({ x: 0, y: 0, prim: desenhoLig(e, rotas.get(e.id)) }));
  nos.forEach(n => lista.push({ x: n.x, y: n.y, prim: desenhoNo(n) }));
  doc.ligs.forEach(e => lista.push({ x: 0, y: 0, prim: desenhoRotulo(e, rotas.get(e.id), doc) }));
  return { lista, rotas };
}
function limites(doc, rotas) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const p = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); };
  doc.nos.forEach(n => { p(n.x, n.y); p(n.x + n.w, n.y + n.h); });
  rotas = rotas || tracar(doc); doc.ligs.forEach(e => { const r = rotas.get(e.id); r.pts.forEach(q => p(q[0], q[1])); const k = caixaRotulo(e, r, doc); if (k) { p(k.x, k.y); p(k.x + k.w, k.y + k.h); } });
  return a === Infinity ? { x: 0, y: 0, w: 200, h: 120 } : { x: a, y: b, w: Math.max(1, c - a), h: Math.max(1, d - b) };
}

// ===== Organizar: camadas de cima para baixo ou da esquerda para a direita =====
function organizar(doc, sentido) {
  const raias = doc.nos.filter(n => FORMAS[n.k].raia); if (raias.length) sentido = FORMAS[raias[0].k].raia === 'h' ? 'h' : 'v';
  const V = sentido !== 'h', ligados = new Set(); doc = { nos: doc.nos.filter(n => n.k !== 'cargo'), ligs: doc.ligs.filter(e => e.t !== 'org') }; doc.ligs.forEach(e => { if (e.a.n && e.b.n) { ligados.add(e.a.n); ligados.add(e.b.n); } });
  const nos = doc.nos.filter(n => ligados.has(n.id) && !FORMAS[n.k].raia); if (!nos.length) return false;
  const por = new Map(nos.map(n => [n.id, n])), sai = new Map(nos.map(n => [n.id, []])), entra = new Map(nos.map(n => [n.id, []]));
  const nomeSim = e => /^sim\b/i.test(e.txt || '') ? 0 : /^n[ãa]o\b/i.test(e.txt || '') ? 2 : 1;
  [...doc.ligs].sort((a, b) => nomeSim(a) - nomeSim(b)).forEach(e => { if (por.has(e.a.n) && por.has(e.b.n) && !sai.get(e.a.n).includes(e.b.n)) { sai.get(e.a.n).push(e.b.n); entra.get(e.b.n).push(e.a.n); } });
  const pos = n => V ? n.y : n.x, est = new Map(), volta = new Set(), ordem = [];
  const visita = id => { est.set(id, 1); for (const q of sai.get(id)) { if (est.get(q) === 1) volta.add(id + '>' + q); else if (!est.get(q)) visita(q); } est.set(id, 2); ordem.unshift(id); };
  const raizes = [...nos].sort((a, b) => (entra.get(a.id).length > 0) - (entra.get(b.id).length > 0) || pos(a) - pos(b)); raizes.forEach(n => est.get(n.id) || visita(n.id));
  const cam = new Map(); ordem.forEach(id => { let c = 0; entra.get(id).forEach(p => { if (!volta.has(p + '>' + id)) c = Math.max(c, (cam.get(p) ?? 0) + 1); }); cam.set(id, c); });
  const camadas = []; ordem.forEach(id => (camadas[cam.get(id)] = camadas[cam.get(id)] || []).push(id));
  const larg = n => V ? n.w : n.h, alt = n => V ? n.h : n.w, vaoC = V ? 60 : 80, vaoP = V ? 60 : 50, cen = new Map(), x0 = limites({ nos, ligs: [] });
  const raiaDe = new Map(); if (raias.length) nos.forEach(n => { const cx = n.x + n.w / 2, cy = n.y + n.h / 2; let m = null, md = 1e9; raias.forEach(r => { const d = V ? Math.abs(cx - r.x - r.w / 2) - r.w / 2 : Math.abs(cy - r.y - r.h / 2) - r.h / 2; if (d < md) md = d, m = r; }); raiaDe.set(n.id, m); });
  camadas.forEach((ids, i) => {
    if (raias.length) return;
    const desejo = new Map(); ids.forEach(id => { const ps = entra.get(id).filter(p => !volta.has(p + '>' + id) && cen.has(p)); if (!ps.length) { desejo.set(id, i ? 0 : null); return; }
      const prim = ps.find(p => sai.get(p).filter(q => !volta.has(p + '>' + q))[0] === id); if (prim) { desejo.set(id, cen.get(prim)); return; }
      const p = ps[0], fs = sai.get(p).filter(q => !volta.has(p + '>' + q)), k = fs.indexOf(id), sinal = k % 2 ? 1 : -1; desejo.set(id, cen.get(p) + sinal * Math.ceil(k / 2) * (larg(por.get(p)) / 2 + larg(por.get(id)) / 2 + vaoP)); });
    let fila = 0; ids.forEach(id => { if (desejo.get(id) == null) { desejo.set(id, fila); fila += larg(por.get(id)) + vaoP; } });
    const ord = [...ids].sort((a, b) => desejo.get(a) - desejo.get(b)); let fim = -Infinity; ord.forEach(id => { const l = larg(por.get(id)), c = Math.max(desejo.get(id), fim + vaoP + l / 2); cen.set(id, c); fim = c + l / 2; });
  });
  let cursor = V ? x0.y : x0.x; if (raias.length) cursor = (V ? Math.min(...raias.map(r => r.y)) : Math.min(...raias.map(r => r.x))) + 66;
  if (raias.length) { // largura de cada raia e centro das formas dentro dela
    const ord = [...raias].sort((a, b) => V ? a.x - b.x : a.y - b.y); let c0 = V ? ord[0].x : ord[0].y;
    for (const r of ord) { let max = 0; const grupos = camadas.map(ids => ids.filter(id => raiaDe.get(id) === r)); grupos.forEach(g => max = Math.max(max, g.reduce((s, id) => s + larg(por.get(id)) + 40, 40)));
      const t = Math.max(V ? r.w : r.h, max); if (V) { r.x = c0; r.w = t; } else { r.y = c0; r.h = t; }
      grupos.forEach(g => { const tot = g.reduce((s, id) => s + larg(por.get(id)) + 40, -40); let c = c0 + t / 2 - tot / 2; g.forEach(id => { const l = larg(por.get(id)); cen.set(id, c + l / 2); c += l + 40; }); }); c0 += t; }
  }
  camadas.forEach(ids => { const h = Math.max(...ids.map(id => alt(por.get(id)))); ids.forEach(id => { const n = por.get(id), m = cursor + h / 2; if (V) { n.x = Math.round(cen.get(id) - n.w / 2); n.y = Math.round(m - n.h / 2); } else { n.y = Math.round(cen.get(id) - n.h / 2); n.x = Math.round(m - n.w / 2); } }); cursor += h + vaoC; });
  if (raias.length) { const o = V ? Math.min(...raias.map(r => r.y)) : Math.min(...raias.map(r => r.x)), t = Math.max(cursor - vaoC + 40 - o, 400); raias.forEach(r => { if (V) { r.y = o; r.h = t; } else { r.x = o; r.w = t; } }); }
  doc.ligs.forEach(e => { if (por.has(e.a.n) && por.has(e.b.n)) { e.a = { n: e.a.n }; e.b = { n: e.b.n }; if (cam.get(e.b.n) === cam.get(e.a.n) + 1 && Math.abs(cen.get(e.a.n) - cen.get(e.b.n)) < 1) { e.a.s = V ? 'b' : 'r'; e.b.s = V ? 't' : 'l'; } } });
  // formas soltas que ficaram embaixo do fluxo vão para o lado
  const lim = limites({ nos, ligs: [] }); let yy = lim.y; if (!raias.length) doc.nos.filter(n => !por.has(n.id)).forEach(n => { if (nos.some(o => n.x < o.x + o.w && n.x + n.w > o.x && n.y < o.y + o.h && n.y + n.h > o.y)) { n.x = lim.x + lim.w + 60; n.y = yy; yy += n.h + 30; } });
  return true;
}

// ===== Leitura segura de arquivos: só passa o que é válido =====
const novoId = p => p + Math.random().toString(36).slice(2, 9);
const num = (v, pad, a = -1e6, b = 1e6) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : pad;
const cor = (v, pad) => /^#[0-9a-f]{6}$/i.test(v) ? v : pad;
const novoNo = (k, x, y, extra = {}) => { const F = FORMAS[k], c = CORES[F.cor || 'branco']; return { id: novoId('n'), k, x, y, w: F.w, h: F.h, txt: '', f: c.f, s: c.s, t: c.t, fs: F.raia ? 14 : 14, b: !!F.raia, ...extra }; };
const novaLig = (a, b, extra = {}) => ({ id: novoId('e'), a, b, t: 'elbow', cs: false, ce: true, dash: 0, c: '#33424A', sw: 2, txt: '', lp: null, ...extra });
function normalizar(d) {
  if (!d || !Array.isArray(d.nos) || !Array.isArray(d.ligs)) throw new Error('formato');
  const troca = new Map(), nos = d.nos.filter(n => n && Object.hasOwn(FORMAS, n.k)).map(n => { const id = novoId('n'); troca.set(n.id, id); const b = novoNo(n.k, 0, 0);
    return { id, k: n.k, x: num(n.x, 0), y: num(n.y, 0), w: num(n.w, b.w, 16, 20000), h: num(n.h, b.h, 16, 20000), txt: String(n.txt || '').slice(0, 5000), f: cor(n.f, b.f), s: cor(n.s, b.s), t: cor(n.t, b.t), fs: num(n.fs, 14, 5, 90), b: !!n.b, ...(IMG_ID.test(n.img) && (n.k === 'imagem' || n.k === 'cargo') && { img: n.img }), ...(n.k === 'cargo' && ['v', 'h', 'c', 'l'].includes(n.org) && { org: n.org }) }; });
  const pt = q => { if (q && troca.has(q.n)) { const s = 'trbl'.includes(q.s) && String(q.s).length === 1 ? q.s : undefined; return { n: troca.get(q.n), ...(s && { s }), ...(s && q.fix && { fix: true }) }; } return q && !q.n && Number.isFinite(q.x) && Number.isFinite(q.y) ? { x: num(q.x, 0), y: num(q.y, 0) } : null; };
  const ligs = d.ligs.map(e => { const a = pt(e && e.a), b = pt(e && e.b); return a && b && novaLig(a, b, { t: ['elbow', 'straight', 'curve', 'org'].includes(e.t) ? e.t : 'elbow', cs: !!e.cs, ce: !!e.ce, dash: e.dash ? 1 : 0, c: cor(e.c, '#33424A'), sw: num(e.sw, 2, 1, 8), txt: String(e.txt || '').slice(0, 500), lp: e.lp == null ? null : num(e.lp, .5, 0, 1) }); }).filter(Boolean);
  const r = { nos, ligs }; orgLimpar(r); return r;
}
