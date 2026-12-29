'use strict';
// ===== Organograma: cartões de cargo ligados de chefe para subordinado, sempre alinhados =====
const orgChefe = (doc, id) => doc.ligs.find(e => e.t === 'org' && e.b.n === id);
const orgSubs = (doc, id) => doc.ligs.filter(e => e.t === 'org' && e.a.n === id).map(e => e.b.n);
function orgRaiz(doc, id) { const v = new Set(); for (let e; !v.has(id) && (e = orgChefe(doc, id));) { v.add(id); id = e.a.n; } return id; }
function orgAbaixo(doc, id, s = new Set()) { for (const f of orgSubs(doc, id)) if (!s.has(f)) { s.add(f); orgAbaixo(doc, f, s); } return s; }
const ligOrg = (a, b) => novaLig({ n: a, s: 'b', fix: true }, { n: b, s: 't', fix: true }, { t: 'org', ce: false });
function orgLigar(doc, chefe, sub) { // troca o chefe; não deixa formar círculo
  if (chefe === sub || orgAbaixo(doc, sub).has(chefe)) return false; doc.ligs = doc.ligs.filter(e => !(e.t === 'org' && e.b.n === sub)); doc.ligs.push(ligOrg(chefe, sub)); return true; }
function orgLimpar(doc) { // garante um chefe por cartão e nenhum círculo
  const ids = new Set(doc.nos.filter(n => n.k === 'cargo').map(n => n.id)), org = doc.ligs.filter(e => e.t === 'org'); if (!org.length) return; const ok = { nos: doc.nos, ligs: [] };
  for (const e of org) if (ids.has(e.a.n) && ids.has(e.b.n) && e.a.n !== e.b.n && !orgChefe(ok, e.b.n) && !orgAbaixo(ok, e.b.n).has(e.a.n)) ok.ligs.push(e);
  doc.ligs = doc.ligs.filter(e => e.t !== 'org' || ok.ligs.includes(e));
}
function orgArrumar(doc) {
  const cards = doc.nos.filter(n => n.k === 'cargo'); if (!cards.length) return; orgLimpar(doc);
  const por = new Map(cards.map(n => [n.id, n])), lig = new Map(), subs = new Map(cards.map(n => [n.id, []])); doc.ligs.forEach(e => { if (e.t === 'org') { subs.get(e.a.n).push(por.get(e.b.n)); lig.set(e.b.n, e); } });
  for (const raiz of cards) {
    if (lig.has(raiz.id)) continue; const modo = raiz.org || 'v', H = modo === 'h', T = H ? 'h' : 'w', A = H ? 'w' : 'h', X = H ? 'y' : 'x', Y = H ? 'x' : 'y', VAO = H ? 18 : 26, NIVEL = H ? 70 : 56;
    if (modo === 'l') { orgAbaixo(doc, raiz.id).forEach(id => { const e = lig.get(id); e.a.s = 'b'; e.b.s = 't'; }); continue; }
    const px = raiz.x, py = raiz.y, alt = [], medida = new Map();
    const medir = (n, prof) => {
      alt[prof] = Math.max(alt[prof] || 0, n[A]); const fs = subs.get(n.id), meio = o => o[X] + o[T] / 2, xs = fs.map(meio), coluna = fs.length > 1 && Math.max(...xs) - Math.min(...xs) < 15;
      fs.sort((a, b) => coluna ? a[Y] - b[Y] : meio(a) - meio(b)); const pilha = modo === 'c' && fs.length > 1 && fs.every(f => !subs.get(f.id).length); let m;
      if (!fs.length) m = { t: n[T], c: n[T] / 2 };
      else if (pilha) m = { pilha, c: n.w / 2, t: Math.max(n.w, n.w / 2 + 24 + Math.max(...fs.map(f => f.w))) };
      else { let p = 0; const of = fs.map(f => { const q = medir(f, prof + 1), i = p; p += q.t + VAO; return [i, i + q.c]; }), larg = p - VAO, c = (of[0][1] + of[of.length - 1][1]) / 2, sobra = Math.max(0, n[T] / 2 - c); m = { of: of.map(o => o[0] + sobra), c: c + sobra, t: Math.max(larg + sobra, c + sobra + n[T] / 2) }; }
      medida.set(n.id, m); return m; };
    medir(raiz, 0); const nivel = [0]; alt.forEach((a, i) => nivel[i + 1] = nivel[i] + a + NIVEL);
    const por2 = (n, ini, prof) => { const m = medida.get(n.id), fs = subs.get(n.id); n[X] = ini + m.c - n[T] / 2; n[Y] = nivel[prof];
      if (m.pilha) { let y = n.y + n.h + 24; fs.forEach(f => { f.x = ini + m.c + 24; f.y = y; y += f.h + 14; const e = lig.get(f.id); e.a.s = 'b'; e.b.s = 'l'; e.a.fix = e.b.fix = true; }); }
      else fs.forEach((f, i) => { por2(f, ini + m.of[i], prof + 1); const e = lig.get(f.id); e.a.s = H ? 'r' : 'b'; e.b.s = H ? 'l' : 't'; e.a.fix = e.b.fix = true; }); };
    por2(raiz, 0, 0); const dx = px - raiz.x, dy = py - raiz.y; [raiz.id, ...orgAbaixo(doc, raiz.id)].forEach(id => { const n = por.get(id); n.x = Math.round((n.x + dx) * 2) / 2; n.y = Math.round((n.y + dy) * 2) / 2; });
  }
}
function rotaOrg(p, sa, q, sb) {
  if (sa === 'r' || sa === 'l') { const m = q[0] - (sa === 'r' ? 35 : -35); return limpar([p, [m, p[1]], [m, q[1]], q]); }
  if (sb === 'l' || sb === 'r') return limpar([p, [p[0], q[1]], q]);
  const m = q[1] - 28; return limpar([p, [p[0], m], [q[0], m], q]);
}
// Lista colada do Excel ou digitada: Nome; Cargo; Superior
function orgDaLista(texto) {
  const linhas = texto.split(/\r?\n/).filter(l => l.trim()); if (!linhas.length) return null; const sep = linhas.some(l => l.includes('\t')) ? '\t' : linhas.some(l => l.includes(';')) ? ';' : ',';
  const cel = linhas.map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, ''))), ch = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  if (/^(nome|colaborador|funcionario|pessoa)\b/.test(ch(cel[0][0]))) cel.shift(); const d = { nos: [], ligs: [] }, nomes = new Map(); let x = 0;
  const cria = (nome, cargo) => { const n = novoNo('cargo', x, 0, { txt: nome + (cargo ? '\n' + cargo : '') }); x += 250; caberTexto(n); d.nos.push(n); if (!nomes.has(ch(nome))) nomes.set(ch(nome), n); return n; };
  const pares = cel.filter(c => c[0]).slice(0, 500).map(c => [cria(c[0], c[1]), c[2]]), faltou = [];
  for (const [n, sup] of pares) if (sup) { let c = nomes.get(ch(sup)); if (!c) { c = cria(sup, ''); faltou.push(sup); } orgLigar(d, c.id, n.id); }
  if (!d.nos.length) return null; const raizes = d.nos.filter(n => !orgChefe(d, n.id)); raizes.forEach(r => { if (d.nos.length > 12) r.org = 'c'; });
  orgArrumar(d); let px = 0; raizes.forEach(r => { const ids = new Set([r.id, ...orgAbaixo(d, r.id)]), l = limites({ nos: d.nos.filter(n => ids.has(n.id)), ligs: [] }); d.nos.forEach(n => { if (ids.has(n.id)) { n.x += px - l.x; n.y -= l.y; } }); px += l.w + 60; }); return { d, faltou, raizes: raizes.length };
}
