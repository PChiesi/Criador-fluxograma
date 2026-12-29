'use strict';
const $ = s => document.querySelector(s);
const quadro = $('#quadro'), tela = $('#tela'), mundo = $('#mundo'), cimaG = $('#cima'), barra = $('#barra'), tira = $('#tira'), editor = $('#editor'), menu = $('#menu'), dlg = $('#dlg'), guia = $('#guia');
const TRACO = {
  menu: 'M4 6h16M4 12h16M4 18h16', desfaz: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6', refaz: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',
  organiza: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', novo: 'M12 5v14M5 12h14', pasta: 'M3 6h6l2 3h10v10H3z', ajuda: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18v.01',
  baixa: 'M12 4v11M7 11l5 5 5-5M4 20h16', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', duplica: 'M8 8h12v12H8zM4 16V4h12',
  forma: 'M3 13h8v8H3zM16 3l5 5-5 5-5-5z', texto: 'M5 6V4h14v2M12 4v16M9 20h6', negrito: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z', inverte: 'M4 8h14l-4-4M20 16H6l4 4', traco: 'M3 12h4M10 12h4M17 12h4',
  dobra: 'M5 5v7h14v7', reta: 'M5 5l14 14', curva: 'M5 5c0 12 14 2 14 14', pontas: 'M4 12h16M14 6l6 6-6 6', espessura: 'M4 6h16M4 11.5h16M4 11h16M4 17h16M4 18.5h16M4 20h16',
  alE: 'M4 3v18M8 7h12M8 16h7', alC: 'M12 3v18M6 7h12M8 16h8', alD: 'M20 3v18M4 7h12M9 16h7', alT: 'M3 4h18M7 8v12M16 8v7', alM: 'M3 12h18M7 6v12M16 8v8', alB: 'M3 20h18M7 4v12M16 9v7', distH: 'M4 4v16M20 4v16M9 8h6v8H9z', distV: 'M4 4h16M4 20h16M8 9h8v6H8z', liga: 'M3 5h6v6H3zM15 13h6v6h-6zM9 8h9v5', varias: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z', foto: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', imagem: 'M4 4h16v16H4zM4 16l5-5 5 5 2-2 4 4M15 9v.01', igual: 'M3 7h7v10H3zM14 7h7v10h-7z', offline: 'M4 5h16v11H4zM9 20h6M12 16v4', abre: 'M12 16V5M7 9l5-5 5 5M4 20h16'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACO[n]}"/></svg>`;
const rotula = (id, i, t) => $(id).innerHTML = ic(i) + (t ? `<span>${t}</span>` : '');
rotula('#btMenu', 'menu'); rotula('#btDesfaz', 'desfaz'); rotula('#btRefaz', 'refaz'); rotula('#btOrganiza', 'organiza', 'Organizar'); rotula('#btNovo', 'novo', 'Novo'); rotula('#btFluxos', 'pasta', 'Meus fluxos'); rotula('#btAjuda', 'ajuda'); rotula('#btSalva', 'baixa', 'Baixar'); rotula('#zMenos', 'menos'); rotula('#zMais', 'mais'); rotula('#btVarias', 'varias');
for (const [b, t] of [['#btOrganiza', 'Organizar'], ['#btNovo', 'Novo'], ['#btFluxos', 'Meus fluxos'], ['#btSalva', 'Baixar']]) $(b).setAttribute('aria-label', t);

// ===== Estado =====
let doc = { nos: [], ligs: [] }, sel = new Set(), cam = { x: 0, y: 0, z: 1 }, rotas = new Map(), arr = null, sobre = null, sobreLig = null, edit = null, plano = null, tiraCtx = null, guias = [], espaco = false;
let hist = [], hpos = -1, base = { atual: null, docs: {} };
const no = id => doc.nos.find(n => n.id === id), lig = id => doc.ligs.find(e => e.id === id), ehRaia = n => !!FORMAS[n.k].raia, ehSeta = n => n.k.startsWith('seta');
const selNos = () => doc.nos.filter(n => sel.has(n.id)), selLigs = () => doc.ligs.filter(e => sel.has(e.id));
const CHAVE = 'criador-de-fluxogramas:v1';
let gravou = true;
function gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(base)); gravou = true; } catch { if (gravou) aviso('O navegador não deixou salvar. Baixe o arquivo para não perder o fluxo.'); gravou = false; } $('#salvo').textContent = gravou ? 'Salvo neste navegador' : 'Não salvo'; }
function guardar() { const d = base.docs[base.atual]; d.nos = doc.nos; d.ligs = doc.ligs; d.em = Date.now(); gravar(); }
const foto = () => JSON.stringify([doc.nos, doc.ligs]);
function fechar() { // registra a mudança para o desfazer
  orgArrumar(doc);
  const f = foto(); if (f !== hist[hpos]) { hist.length = hpos + 1; hist.push(f); if (hist.length > 150) hist.shift(); hpos = hist.length - 1; guardar(); }
  montarBarra(); pintar();
}
function voltar(d) { if (edit) terminarEdicao(); if (!hist[hpos + d]) return; hpos += d; [doc.nos, doc.ligs] = JSON.parse(hist[hpos]); sel = new Set([...sel].filter(id => no(id) || lig(id))); sobre = sobreLig = null; fecharTira(); guardar(); montarBarra(); pintar(); }
let tAviso; function aviso(t) { const a = $('#aviso'); (dlg.open ? dlg : document.body).append(a); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3800); }

// ===== Câmera =====
const rect = () => quadro.getBoundingClientRect();
const paraMundo = (cx, cy) => { const r = rect(); return [(cx - r.left - cam.x) / cam.z, (cy - r.top - cam.y) / cam.z]; };
const paraTela = (x, y) => [x * cam.z + cam.x, y * cam.z + cam.y];
const sobraEsq = () => document.body.classList.contains('semRegua') || innerWidth < 720 ? 0 : 304;
function zoomEm(f, cx, cy) { const r = rect(); cx = cx ?? r.left + (r.width + sobraEsq()) / 2; cy = cy ?? r.top + r.height / 2; const [mx, my] = paraMundo(cx, cy); cam.z = Math.min(4, Math.max(.1, cam.z * f)); cam.x = cx - r.left - mx * cam.z; cam.y = cy - r.top - my * cam.z; pintar(); }
function verTudo(max = 1) { const r = rect(), l = limites(doc), e = sobraEsq(), W = r.width - e, H = r.height; cam.z = Math.min(max, Math.max(.1, Math.min((W - 80) / l.w, (H - 130) / l.h))); cam.x = e + (W - l.w * cam.z) / 2 - l.x * cam.z; cam.y = 66 + Math.max(0, (H - 130 - l.h * cam.z) / 2) - l.y * cam.z; pintar(); }
function mostrar(n) { // traz a forma para dentro da área visível
  const r = rect(), [x, y] = paraTela(n.x, n.y), w = n.w * cam.z, h = n.h * cam.z, e = sobraEsq() + 50; let dx = 0, dy = 0;
  if (x + w > r.width - 50) dx = r.width - 50 - x - w; if (x + dx < e) dx = e - x; if (y + h > r.height - 90) dy = r.height - 90 - y - h; if (y + dy < 70) dy = 70 - y;
  if (dx || dy) { cam.x += dx; cam.y += dy; pintar(); }
}

// ===== Pintura =====
let pedido = 0; const pintar = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; pintarJa(); }); };
function gNo(n) {
  const pr = desenhoNo(n).filter(p => !(edit === n.id && p.txt != null));
  return `<g data-no="${n.id}" transform="translate(${f1(n.x)} ${f1(n.y)})">${pr.map(svgPrim).join('')}${FORMAS[n.k].solto && !n.txt && edit !== n.id ? `<path class="vaga" d="${arred(n.w, n.h, 3)}"/>` : ''}</g>`;
}
let ultFoto = '', ultChave = '';
function pintarJa() {
  const f = foto(), igual = f === ultFoto; if (!igual || !rotas.size) rotas = arr?.t === 'mover' && arr.ns ? tracar(doc, rotas, new Set(arr.ns.map(q => q[0].id))) : tracar(doc); ultFoto = f;
  const chave = [...sel].join() + '|' + sobreLig + '|' + edit + '|' + (arr?.sobre || '') + '|' + imgs.size + '|' + cam.z + '|' + JSON.stringify(plano);
  if (!igual || chave !== ultChave) { ultChave = chave; pintarMundo(); }
  mundo.setAttribute('transform', `translate(${f1(cam.x)} ${f1(cam.y)}) scale(${cam.z})`); cimaG.innerHTML = pintarCima();
  const g = 20 * cam.z * (cam.z < .5 ? 2 : 1); quadro.style.backgroundSize = `${g}px ${g}px`; quadro.style.backgroundPosition = `${cam.x - g / 2}px ${cam.y - g / 2}px`;
  $('#zTudo').textContent = Math.round(cam.z * 100) + '%'; $('#btDesfaz').disabled = hpos <= 0; $('#btRefaz').disabled = hpos >= hist.length - 1;
  posBarra(); posEditor(); posGuia();
}
function pintarMundo() {
  let s = ''; naTela = true;
  doc.nos.filter(ehRaia).forEach(n => s += gNo(n));
  doc.ligs.forEach(e => { const r = rotas.get(e.id), p = desenhoLig(e, r); s += `<g data-lig="${e.id}">${sel.has(e.id) || sobreLig === e.id ? `<path d="${p[0]?.d || ''}" fill="none" stroke="${sel.has(e.id) ? '#9db6f2' : '#d5e0fa'}" stroke-width="${e.sw + 6}" stroke-linejoin="round"/>` : ''}${p.map(svgPrim).join('')}<path class="fio" d="${p[0]?.d || ''}" stroke-width="${16 / cam.z}"/></g>`; });
  doc.nos.filter(n => !ehRaia(n)).forEach(n => s += gNo(n));
  doc.ligs.forEach(e => { if (edit !== e.id) s += `<g data-lig="${e.id}" data-rot="${e.id}">${desenhoRotulo(e, rotas.get(e.id), doc).map(svgPrim).join('')}</g>`; });
  if (plano) s += fantasma(plano);
  naTela = false; if (arr?.sobre) { const n = no(arr.sobre); s += `<path transform="translate(${n.x} ${n.y})" d="${arred(n.w, n.h, 8)}" fill="#2b5bd722" stroke="#2b5bd7" stroke-width="3" pointer-events="none"/>`; }
  mundo.innerHTML = s; const vez = {};
  mundo.querySelectorAll('[data-img]').forEach(g => { const id = g.dataset.img, u = imgs.get(id), [x, y, w, h] = g.dataset.q.split(' '); vez[id] = (vez[id] || 0) + 1; const ch = id + vez[id]; let el = figuras.get(ch);
    if (!u) el = null; else if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'image'); el.setAttribute('href', u); el.setAttribute('preserveAspectRatio', 'none'); figuras.set(ch, el); }
    if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); el.setAttribute('fill', '#E9EDEF'); } for (const [a, v] of [['x', x], ['y', y], ['width', w], ['height', h]]) el.setAttribute(a, v); g.append(el); });
}
const figuras = new Map();
function fantasma(p) {
  const F = FORMAS[p.k], d = F.d(p.w, p.h).map(x => `<path d="${x[0]}" fill="${x[1]?.fill === false ? 'none' : '#e5ecfb'}" stroke="#2b5bd7" stroke-width="1.5" stroke-dasharray="5 4"/>`).join(''); let l = '';
  if (p.de && !p.lig) { const n = no(p.de), alvo = { ...novoNo(p.k, p.x, p.y), id: 'f', w: p.w, h: p.h }, e = novaLig({ n: n.id, s: p.lado, fix: true }, { n: 'f', s: OPOSTO[p.lado] }, { c: '#2b5bd7', id: 'fl' }), t = { nos: [...doc.nos, alvo], ligs: [e] }; l = desenhoLig(e, tracar(t).get('fl')).map(svgPrim).join(''); }
  return `<g pointer-events="none" opacity=".9">${l}<g transform="translate(${f1(p.x)} ${f1(p.y)})">${d}</g></g>`;
}
const DIST = 24;
function botaoMais(x, y, attr, t) { return `<g ${attr} style="cursor:pointer"><title>${t}</title><circle cx="${x}" cy="${y}" r="17" fill="transparent"/><circle cx="${x}" cy="${y}" r="11" fill="#2b5bd7" stroke="#fff" stroke-width="2"/><path d="M${x - 5} ${y}h10M${x} ${y - 5}v10" stroke="#fff" stroke-width="2" stroke-linecap="round" pointer-events="none"/></g>`; }
function noDoMais() { if (edit && no(edit)) return no(edit); if (sobre && no(sobre)) return no(sobre); return sel.size === 1 ? no([...sel][0]) : null; }
function pintarCima() {
  let s = '';
  const cx = n => { const [x, y] = paraTela(n.x, n.y); return [x, y, n.w * cam.z, n.h * cam.z]; };
  selNos().forEach(n => { const [x, y, w, h] = cx(n); s += `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" fill="none" stroke="#2b5bd7" stroke-width="1.5" rx="2" pointer-events="none"/>`; });
  guias.forEach(g => { const [a, b] = paraTela(g[0], g[1]), [c, d] = paraTela(g[2], g[3]); s += `<path d="M${a} ${b}L${c} ${d}" stroke="#d6336c" stroke-width="1" pointer-events="none"/>`; });
  if (arr?.t === 'caixa' && arr.r) { const r = arr.r, [x, y] = paraTela(r.x, r.y); s += `<rect x="${x}" y="${y}" width="${r.w * cam.z}" height="${r.h * cam.z}" fill="#2b5bd714" stroke="#2b5bd7"/>`; }
  if (arr && (arr.t === 'mais' || arr.t === 'ponta') && arr.mexeu) { const n = arr.alvo && no(arr.alvo.n); if (n) LADOS.forEach(l => { const [x, y] = paraTela(...porta(n, l)); s += `<circle cx="${x}" cy="${y}" r="${arr.alvo.s === l ? 7 : 4.5}" fill="${arr.alvo.s === l ? '#2b5bd7' : '#fff'}" stroke="#2b5bd7" stroke-width="2" pointer-events="none"/>`; }); }
  if (arr?.t === 'mais' && arr.mexeu) { const e = novaLig({ n: arr.no, s: arr.lado, fix: true }, arr.alvo || { x: arr.m[0], y: arr.m[1] }, { c: '#2b5bd7', id: 'fl' }); s += `<g pointer-events="none" transform="translate(${cam.x} ${cam.y}) scale(${cam.z})">${desenhoLig(e, tracar({ nos: doc.nos, ligs: [e] }).get('fl')).map(svgPrim).join('')}</g>`; }
  const ns = selNos(); if (ns.length > 1 && !edit && (!arr || arr.t === 'alcaG')) { const l = limites({ nos: ns, ligs: [] }), [x, y] = paraTela(l.x, l.y), w = l.w * cam.z, h = l.h * cam.z; s += `<rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + 18}" fill="none" stroke="#2b5bd7" stroke-dasharray="5 4" pointer-events="none"/>`;
    for (const [q, px, py, c] of [['nw', x - 9, y - 9, 'nwse'], ['ne', x + w + 9, y - 9, 'nesw'], ['sw', x - 9, y + h + 9, 'nesw'], ['se', x + w + 9, y + h + 9, 'nwse']]) s += `<g data-alcag="${q}" style="cursor:${c}-resize"><title>Mudar o tamanho de todas</title><rect x="${px - 14}" y="${py - 14}" width="28" height="28" fill="transparent"/><rect x="${px - 6}" y="${py - 6}" width="12" height="12" rx="2" fill="#fff" stroke="#2b5bd7" stroke-width="2"/></g>`; }
  if (arr && arr.t !== 'mais') { if (arr.t === 'ponta') s += pontas(arr.lig); return s; }
  if (sel.size === 1 && !edit) {
    const n = no([...sel][0]); if (n) { const [x, y, w, h] = cx(n); for (const [q, px, py, c] of [['nw', x - 3, y - 3, 'nwse'], ['ne', x + w + 3, y - 3, 'nesw'], ['sw', x - 3, y + h + 3, 'nesw'], ['se', x + w + 3, y + h + 3, 'nwse']]) s += `<rect data-alca="${q}" x="${px - 13}" y="${py - 13}" width="26" height="26" fill="transparent" style="cursor:${c}-resize"/><rect data-alca="${q}" x="${px - 5}" y="${py - 5}" width="10" height="10" rx="2" fill="#fff" stroke="#2b5bd7" stroke-width="1.5" style="cursor:${c}-resize"/>`; }
    const e = lig([...sel][0]); if (e) s += pontas(e.id);
  }
  const n = !arr && ns.length < 2 && noDoMais();
  if (n && !FORMAS[n.k].solto) { const [x, y, w, h] = cx(n), lados = ehRaia(n) ? [FORMAS[n.k].raia === 'h' ? 'b' : 'r'] : n.k === 'cargo' ? Object.keys(papeis(n)) : LADOS;
    lados.forEach(l => { const jaTem = n.k !== 'cargo' && ligDoLado(n, l); if (jaTem && jaTem.b.n === n.id && !ehRaia(n)) return; const v = VET[l], px = x + w / 2 + v[0] * (w / 2 + DIST), py = y + h / 2 + v[1] * (h / 2 + DIST); s += botaoMais(px, py, `data-mais="${l}" data-de="${n.id}"`, ehRaia(n) ? 'Incluir outra raia' : n.k === 'cargo' ? { sub: 'Incluir subordinado', par: 'Incluir colega do mesmo nível', chefe: 'Incluir superior' }[papeis(n)[l]] : jaTem ? 'Incluir uma forma no meio' : 'Incluir a próxima forma'); }); }
  if (!arr && sobreLig && !edit) { const e = lig(sobreLig), r = e && rotas.get(e.id); if (e && e.t !== 'org' && comprimento(r.pts) * cam.z > 110) { const [x, y] = paraTela(...pontoEm(r.pts, e.txt && (e.lp ?? .5) > .4 && (e.lp ?? .5) < .6 && no(e.a.n)?.k !== 'decisao' ? .75 : .5)); s += botaoMais(x, y, `data-meio="${e.id}"`, 'Incluir uma forma no meio'); } }
  return s;
}
const pontas = id => { const r = rotas.get(id); if (!r) return ''; return [['a', r.pts[0]], ['b', r.pts[r.pts.length - 1]]].map(([q, p]) => { const [x, y] = paraTela(...p); return `<circle data-ponta="${q}" cx="${x}" cy="${y}" r="6.5" fill="#fff" stroke="#2b5bd7" stroke-width="2.5" style="cursor:crosshair"/>`; }).join(''); };

// ===== Próxima forma =====
function ligDoLado(n, l) { let ent = null; for (const e of doc.ligs) { const r = rotas.get(e.id); if (!r) continue; if (e.a.n === n.id && r.sa === l) return e; if (e.b.n === n.id && r.sb === l) ent = ent || e; } return ent; }
const toca = (a, m) => doc.nos.some(o => !ehRaia(o) && a.x < o.x + o.w + m && a.x + a.w > o.x - m && a.y < o.y + o.h + m && a.y + a.h > o.y - m);
const vao = l => l === 't' || l === 'b' ? 60 : 80;
function planejar(ctx, k) { // onde a nova forma vai ficar
  const F = FORMAS[k], w = F.w, h = F.h;
  if (ctx.solta) return { k, w, h, x: ctx.x - w / 2, y: ctx.y - h / 2, de: ctx.no, lado: ctx.lado };
  if (ctx.lig) { const e = lig(ctx.lig), r = rotas.get(e.id), a = no(e.a.n), b = no(e.b.n);
    if (a && b && r.sa) { const v = VET[r.sa], V = !!v[1], ini = V ? a.y + (v[1] > 0 ? a.h : 0) : a.x + (v[0] > 0 ? a.w : 0), fim = V ? b.y + (v[1] > 0 ? 0 : b.h) : b.x + (v[0] > 0 ? 0 : b.w), sinal = v[0] + v[1], livre = (fim - ini) * sinal, alt = V ? h : w, g = vao(r.sa);
      const perto = V ? Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < (a.w + b.w) / 2 : Math.abs(a.y + a.h / 2 - b.y - b.h / 2) < (a.h + b.h) / 2;
      if (livre > 0 && perto) { const falta = Math.max(0, alt + 2 * g - livre), c = ini + sinal * (falta ? g + alt / 2 : livre / 2); return { k, w, h, x: V ? a.x + a.w / 2 - w / 2 : c - w / 2, y: V ? c - h / 2 : a.y + a.h / 2 - h / 2, lig: e.id, lado: r.sa, falta: falta * sinal, V }; } }
    const [x, y] = pontoEm(r.pts, .5); return { k, w, h, x: x - w / 2, y: y - h / 2, lig: e.id, lado: r.sa || 'b', falta: 0 }; }
  const n = no(ctx.no), v = VET[ctx.lado], g = vao(ctx.lado), cx = n.x + n.w / 2 + v[0] * (n.w / 2 + g + w / 2), cy = n.y + n.h / 2 + v[1] * (n.h / 2 + g + h / 2), p = { k, w, h, x: cx - w / 2, y: cy - h / 2, de: n.id, lado: ctx.lado };
  for (const i of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const t = { ...p, x: p.x + (v[1] ? i * (w + 40) : 0), y: p.y + (v[0] ? i * (h + 30) : 0) }; if (!toca(t, 14)) return t; }
  return p;
}
const rotuloDecisao = id => { const n = no(id); if (!n || n.k !== 'decisao') return ''; const t = doc.ligs.filter(e => e.a.n === id).map(e => e.txt.toLowerCase()); return !t.includes('sim') ? 'Sim' : !t.includes('não') ? 'Não' : ''; };
function criarNo(k, x, y, w, h) { const m = [...doc.nos].reverse().find(n => n.k === k), n = novoNo(k, x, y, m ? { f: m.f, s: m.s, t: m.t, fs: m.fs, b: m.b } : {}); if (w) n.w = w, n.h = h;
  if (k === 'cargo' && m) n.b = false; if (k === 'inicio') n.txt = doc.nos.some(o => o.k === 'inicio') ? 'Fim' : 'Início'; doc.nos.push(n); return n; }
function incluir(ctx, k) {
  if (edit) terminarEdicao(true); const p = planejar(ctx, k), n = criarNo(k, p.x, p.y); let mov = [];
  if (p.lig) { const e = lig(p.lig), velho = e.b;
    if (p.falta) { const antes = new Set([e.a.n]), dep = new Set([velho.n]), b0 = no(velho.n); for (let m = true; m;) { m = false; doc.ligs.forEach(q => { if (dep.has(q.a.n) && q.b.n && !dep.has(q.b.n) && !antes.has(q.b.n)) { dep.add(q.b.n); m = true; } }); }
      const s = Math.sign(p.falta); mov = doc.nos.filter(o => dep.has(o.id) && (p.V ? (o.y + o.h / 2 - b0.y) * s >= (s > 0 ? 0 : -b0.h) : (o.x + o.w / 2 - b0.x) * s >= (s > 0 ? 0 : -b0.w))); mov.forEach(o => { if (p.V) o.y += p.falta; else o.x += p.falta; }); }
    e.b = { n: n.id, s: OPOSTO[p.lado] }; doc.ligs.push(novaLig({ n: n.id, s: p.lado }, velho, { t: e.t, c: e.c, sw: e.sw, dash: e.dash, ce: e.ce, txt: rotuloDecisao(n.id) }));
  } else doc.ligs.push(novaLig({ n: p.de, s: p.lado }, { n: n.id, s: OPOSTO[p.lado] }, { txt: rotuloDecisao(p.de) }));
  crescerRaias([n, ...mov], no(p.de || lig(p.lig).a.n)); aposIncluir(n);
}
// Organograma: o + de baixo inclui subordinado, os dos lados incluem colega, o de cima inclui o superior
function papeis(n) { const H = no(orgRaiz(doc, n.id)).org === 'h', c = orgChefe(doc, n.id), r = { [H ? 'r' : 'b']: 'sub' }; if (c) { r[H ? 't' : 'l'] = 'par'; r[H ? 'b' : 'r'] = 'par'; } else r[H ? 'l' : 't'] = 'chefe'; return r; }
function incluirCargo(ref, papel, lado) {
  if (edit) terminarEdicao(true); let n; const F = FORMAS.cargo, raiz = no(orgRaiz(doc, ref.id));
  if (papel === 'sub') { const fs = orgSubs(doc, ref.id).map(no), u = fs.length ? limites({ nos: fs, ligs: [] }) : null, H = raiz.org === 'h', col = u && fs.length > 1 && u.w < Math.max(...fs.map(f => f.w)) + 15; n = criarNo('cargo', H || col ? (u ? u.x : ref.x + ref.w + 70) : u ? u.x + u.w + 26 : ref.x + ref.w / 2 - F.w / 2, H || col ? (u ? u.y + u.h + 18 : ref.y) : ref.y + ref.h + 56); orgLigar(doc, ref.id, n.id); }
  else if (papel === 'par') { const e = orgChefe(doc, ref.id), v = VET[lado || 'r']; n = criarNo('cargo', ref.x + v[0], ref.y + v[1]); if (Math.abs(v[0])) n.x = ref.x + ref.w / 2 + v[0] - n.w / 2; else n.y = ref.y + ref.h / 2 + v[1] - n.h / 2; const irm = orgSubs(doc, e.a.n).map(no); if (irm.length > 1 && Math.max(...irm.map(f => f.x)) - Math.min(...irm.map(f => f.x)) < 15 && v[0]) { n.x = ref.x + ref.w / 2 - n.w / 2; n.y = ref.y + v[0]; } orgLigar(doc, e.a.n, n.id); }
  else { n = criarNo('cargo', raiz.x + raiz.w / 2 - F.w / 2, raiz.y - F.h - 56); if (raiz.org) { n.org = raiz.org; delete raiz.org; } orgLigar(doc, n.id, ref.id); }
  aposIncluir(n);
}
function aposIncluir(n) { plano = null; fecharTira(); sobre = sobreLig = null; sel = new Set([n.id]); fechar(); mostrar(n); if (!ehRaia(n) && !ehSeta(n) && n.k !== 'imagem') editar(n.id); }
const vizinhas = r => { const h = FORMAS[r.k].raia === 'h'; return doc.nos.filter(o => o.k === r.k && (h ? Math.abs(o.x - r.x) < 2 && Math.abs(o.w - r.w) < 2 : Math.abs(o.y - r.y) < 2 && Math.abs(o.h - r.h) < 2)); };
const dentro = (n, r) => { const x = n.x + n.w / 2, y = n.y + n.h / 2; return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; };
function crescerRaias(ns, de) { const r = de && doc.nos.find(o => ehRaia(o) && dentro(de, o)); if (!r) return; const h = FORMAS[r.k].raia === 'h', fim = Math.max(...ns.map(n => h ? n.x + n.w : n.y + n.h)) + 40, gr = vizinhas(r); if (fim > (h ? r.x + r.w : r.y + r.h)) gr.forEach(o => { if (h) o.w = fim - o.x; else o.h = fim - o.y; }); }
function outraRaia(r) { const h = FORMAS[r.k].raia === 'h', n = { ...r, id: novoId('n'), txt: 'Raia ' + (doc.nos.filter(ehRaia).length + 1) }, V = vizinhas(r);
  if (h) { n.y = r.y + r.h; n.h = 180; V.filter(o => o !== r && o.y >= n.y - 2).forEach(o => empurrarRaia(o, 0, n.h)); } else { n.x = r.x + r.w; n.w = 260; V.filter(o => o !== r && o.x >= n.x - 2).forEach(o => empurrarRaia(o, n.w, 0)); }
  doc.nos.push(n); sel = new Set([n.id]); fechar(); mostrar(n); editar(n.id); }
function empurrarRaia(r, dx, dy) { doc.nos.filter(n => !ehRaia(n) && dentro(n, r)).forEach(n => { n.x += dx; n.y += dy; }); r.x += dx; r.y += dy; }
function excluir() {
  if (!sel.size) return;
  for (const id of [...sel]) { if (no(id)?.k === 'cargo') { const c = orgChefe(doc, id), r = no(id).org; orgSubs(doc, id).forEach(f => { if (c) orgLigar(doc, c.a.n, f); else if (r) no(f).org = r; }); doc.ligs = doc.ligs.filter(e => e.a.n !== id && e.b.n !== id); doc.nos = doc.nos.filter(n => n.id !== id); continue; }
    if (!no(id)) { doc.ligs = doc.ligs.filter(e => e.id !== id); continue; }
    const ent = doc.ligs.filter(e => e.b.n === id), sai = doc.ligs.filter(e => e.a.n === id); // uma entrada e uma saída: o fluxo se religa
    if (ent.length === 1 && sai.length === 1 && ent[0] !== sai[0] && ent[0].a.n !== sai[0].b.n) { ent[0].b = sai[0].b; doc.ligs = doc.ligs.filter(e => e !== sai[0]); } else doc.ligs = doc.ligs.filter(e => e.a.n !== id && e.b.n !== id);
    doc.nos = doc.nos.filter(n => n.id !== id); }
  sel.clear(); sobre = sobreLig = null; fecharTira(); fechar();
}
const ladoFluxo = n => { const e = doc.ligs.find(q => q.b.n === n.id), r = e && rotas.get(e.id); return r?.sb ? OPOSTO[r.sb] : 'b'; };
function proxima(n) { if (ehRaia(n)) return outraRaia(n); if (n.k === 'cargo') return incluirCargo(n, 'sub'); if (FORMAS[n.k].solto) return; rotas = tracar(doc); const s = doc.ligs.find(e => e.a.n === n.id && e.b.n); if (s) { sel = new Set([s.b.n]); montarBarra(); pintar(); mostrar(no(s.b.n)); return; } incluir({ no: n.id, lado: ladoFluxo(n) }, 'processo'); }
function ligar(a, b) { if (a.n && a.n === b.n) return null; if (no(a.n)?.k === 'cargo' && no(b.n)?.k === 'cargo') { if (orgLigar(doc, a.n, b.n)) { delete no(b.n).org; return orgChefe(doc, b.n); } aviso('Esse cargo já está abaixo do outro.'); return null; } const e = novaLig(a, b, { txt: a.n ? rotuloDecisao(a.n) : '' }); doc.ligs.push(e); return e; }

// ===== Tira de formas ao lado do + =====
const mini = (k, W = 44, H = 28) => { const F = FORMAS[k], q = F.raia ? .5 : 1, w = F.raia ? (F.raia === 'h' ? 92 : 60) * q : F.w, h = F.raia ? (F.raia === 'h' ? 60 : 64) * q : F.h, e = Math.min(W / w, H / h), a = w * e, b = h * e; let g;
  if (F.raia) g = `<path class="f" d="${poli([0, 0], [a, 0], [a, b], [0, b])}"/><path class="f v" d="${F.raia === 'h' ? M(8, 0) + L(8, b) + M(0, b / 2) + L(a, b / 2) : M(0, 8) + L(a, 8) + M(a / 2, 0) + L(a / 2, b)}"/>`;
  else if (k === 'cargo') return `<svg viewBox="0 0 44 28" aria-hidden="true"><path class="f" d="${arred(42, 24, 3, 1, 2)}"/><path class="f" d="${elipse(10, 14, 5, 5)}"/><path class="f v" d="M20 11h18M20 17h12"/></svg>`;
  else if (k === 'imagem') return `<svg viewBox="0 0 44 28" aria-hidden="true"><path class="f" d="M4 2h36v24H4z"/><path class="f v" d="M4 21l10-9 9 8 5-5 12 9M31 9v.01"/></svg>`;
  else if (k === 'texto') return `<svg viewBox="0 0 44 28" aria-hidden="true"><path class="f v" d="M12 5h20M22 5v18"/></svg>`;
  else g = F.d(w, h).map(([d, o]) => `<path class="f${o?.fill === false ? ' v' : ''}" vector-effect="non-scaling-stroke" transform="scale(${e.toFixed(4)})" d="${d}"/>`).join('');
  return `<svg viewBox="${f1((a - W) / 2)} ${f1((b - H) / 2)} ${W} ${H}" aria-hidden="true">${g}</svg>`; };
let tTira;
function abrirTira(ctx, x, y, lado) {
  clearTimeout(tTira); const ch = JSON.stringify(ctx); if (tira.dataset.c === ch && !tira.hidden) return; tira.dataset.c = ch; tiraCtx = ctx;
  tira.innerHTML = RAPIDAS.map(k => `<button role="menuitem" data-k="${k}" title="${FORMAS[k].nome}" aria-label="${FORMAS[k].nome}">${mini(k, 34, 24)}</button>`).join(''); tira.hidden = false;
  const w = tira.offsetWidth, h = tira.offsetHeight, r = rect(), alt = FORMAS.decisao.h / 2 * cam.z;
  let X, Y; if (lado === 'livre') { X = x + 14; Y = y - h / 2; } else if (lado === 'b' || lado === 't') { X = x + 22; if (X + w + 6 > r.width) X = x - 22 - w; Y = y - h / 2 - (lado === 'b' ? 8 : -8); } else { X = lado === 'r' ? x - 10 : x + 10 - w; Y = y - Math.min(alt, 60) - h - 8; if (Y < 6) Y = y + Math.min(alt, 60) + 8; }
  tira.style.left = Math.max(6, Math.min(r.width - w - 6, X)) + 'px'; tira.style.top = Math.max(6, Math.min(r.height - h - 6, Y)) + 'px';
}
function fecharTira() { clearTimeout(tTira); tira.hidden = true; tira.dataset.c = ''; if (tiraCtx) { tiraCtx = null; plano = null; pintar(); } }
const adiarTira = () => { clearTimeout(tTira); if (!tira.hidden && !tiraCtx?.solta) tTira = setTimeout(fecharTira, 260); else if (plano && tira.hidden) { plano = null; pintar(); } };
tira.addEventListener('pointerover', e => { clearTimeout(tTira); const b = e.target.closest('[data-k]'); if (b && tiraCtx) { plano = planejar(tiraCtx, b.dataset.k); pintar(); } });
tira.addEventListener('pointerleave', adiarTira);
tira.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && tiraCtx) incluir(tiraCtx, b.dataset.k); });

// ===== Mouse e toque =====
const alvoDe = e => { const t = e.target.closest?.('[data-alcag],[data-mais],[data-meio],[data-alca],[data-ponta],[data-rot],[data-no],[data-lig]'); return t ? t.dataset : null; };
const noEm = (x, y, fora) => [...doc.nos].reverse().find(n => !ehRaia(n) && n.id !== fora && x >= n.x - 6 / cam.z && x <= n.x + n.w + 6 / cam.z && y >= n.y - 6 / cam.z && y <= n.y + n.h + 6 / cam.z);
function encaixe(x, y, fora) { const n = noEm(x, y, fora); if (!n) return null; let m = null, md = 16 / cam.z; LADOS.forEach(l => { const p = porta(n, l), d = Math.hypot(p[0] - x, p[1] - y); if (d < md) md = d, m = l; }); return m ? { n: n.id, s: m, fix: true } : { n: n.id }; }
const dedos = new Map(); let ultClique = { t: 0 };
quadro.addEventListener('contextmenu', e => e.preventDefault());
quadro.addEventListener('pointerdown', e => {
  fecharMenu(); if (edit) terminarEdicao(); quadro.focus({ preventScroll: true }); const d = alvoDe(e) || {}, m = paraMundo(e.clientX, e.clientY); quadro.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { arr = { t: 'pinca' }; return; } }
  if (tiraCtx?.solta) fecharTira();
  const b0 = { m0: m, m, c0: [e.clientX, e.clientY], mexeu: false };
  if (e.button === 1 || e.button === 2 || espaco) { arr = { ...b0, t: 'pan', cam: { ...cam } }; return; } if (e.button) return;
  if (d.mais) { arr = { ...b0, t: 'mais', no: d.de, lado: d.mais }; return; }
  if (d.meio) { arr = { ...b0, t: 'meio', lig: d.meio }; return; }
  if (d.alca) { const n = no([...sel][0]); arr = { ...b0, t: 'alca', q: d.alca, n, o: { ...n }, gr: ehRaia(n) ? vizinhas(n).map(o => [o, { ...o }]) : [] }; return; }
  if (d.alcag) { arr = { ...b0, t: 'alcaG', q: d.alcag }; prepararMover(); arr.o = arr.ns.map(([n]) => [n, { ...n }]); arr.cx = limites({ nos: selNos(), ligs: [] }); return; }
  if (d.ponta) { arr = { ...b0, t: 'ponta', q: d.ponta, lig: [...sel][0] }; return; }
  const id = d.no || d.lig, dup = id && ultClique.id === id && Date.now() - ultClique.t < 380; ultClique = { id, t: Date.now() };
  if (dup && !varias) { ultClique = { t: 0 }; arr = null; sel = new Set([id]); montarBarra(); editar(id); e.preventDefault(); return; }
  if (id) {
    const mais = e.shiftKey || e.ctrlKey || e.metaKey; if (varias && !mais) { if (sel.has(id)) b0.tirar = id; else sel.add(id); } else if (mais) { if (sel.has(id)) { sel.delete(id); arr = null; montarBarra(); pintar(); return; } sel.add(id); } else if (!sel.has(id)) sel = new Set([id]); else b0.soEste = id;
    montarBarra(); fecharTira();
    if (d.rot) arr = { ...b0, t: 'rot', lig: d.rot }; else arr = { ...b0, t: 'mover' }; if (e.altKey && d.no) arr.copiar = true; pintar(); return;
  }
  arr = e.pointerType === 'touch' && !varias ? { ...b0, t: 'pan', cam: { ...cam }, limpa: true } : { ...b0, t: 'caixa', antes: e.shiftKey || varias ? new Set(sel) : new Set() };
  if (!e.shiftKey && !varias && arr.t === 'caixa' && sel.size) { sel.clear(); montarBarra(); } pintar();
});
function prepararMover() {
  if (arr.copiar) { const c = copiarSel(); colar(c, 0); }
  const ns = new Set(selNos()); selNos().filter(ehRaia).forEach(r => doc.nos.forEach(n => { if (!ehRaia(n) && dentro(n, r)) ns.add(n); }));
  selNos().filter(n => n.k === 'cargo').forEach(n => { if (no(orgRaiz(doc, n.id)).org !== 'l') orgAbaixo(doc, n.id).forEach(f => ns.add(no(f))); });
  arr.ns = [...ns].map(n => [n, n.x, n.y]); arr.es = selLigs().map(e => [e, { ...e.a }, { ...e.b }]); arr.cx = arr.ns.length ? limites({ nos: [...ns], ligs: [] }) : null; arr.fixos = doc.nos.filter(n => !ns.has(n) && !ehRaia(n)); arr.raiaSo = arr.ns.every(([n]) => ehRaia(n) || selNos().some(r => ehRaia(r) && dentro(n, r))); 
}
function grudar(c, dx, dy) { // guias de alinhamento
  const lim = 6 / cam.z, xs = [c.x + c.w / 2, c.x, c.x + c.w], ys = [c.y + c.h / 2, c.y, c.y + c.h]; let mx = null, my = null;
  for (const o of arr.fixos) { const X = [o.x + o.w / 2, o.x, o.x + o.w], Y = [o.y + o.h / 2, o.y, o.y + o.h];
    xs.forEach((a, i) => X.forEach((b, j) => { if ((i === 0) !== (j === 0)) return; const d = b - a - dx; if (Math.abs(d) < lim && (!mx || Math.abs(d) < Math.abs(mx.d) - .01)) mx = { d, v: b, o }; }));
    ys.forEach((a, i) => Y.forEach((b, j) => { if ((i === 0) !== (j === 0)) return; const d = b - a - dy; if (Math.abs(d) < lim && (!my || Math.abs(d) < Math.abs(my.d) - .01)) my = { d, v: b, o }; })); }
  guias = []; dx = mx ? dx + mx.d : Math.round((c.x + dx) / 5) * 5 - c.x; dy = my ? dy + my.d : Math.round((c.y + dy) / 5) * 5 - c.y;
  if (mx) guias.push([mx.v, Math.min(c.y + dy, mx.o.y) - 12, mx.v, Math.max(c.y + dy + c.h, mx.o.y + mx.o.h) + 12]); if (my) guias.push([Math.min(c.x + dx, my.o.x) - 12, my.v, Math.max(c.x + dx + c.w, my.o.x + my.o.w) + 12, my.v]);
  return [dx, dy];
}
quadro.addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) { const o = [...dedos.values()].map(p => [...p]); dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (arr?.t === 'pinca') { const n = [...dedos.values()]; if (n.length < 2) return; const dist = p => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), c = p => [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; cam.x += c(n)[0] - c(o)[0]; cam.y += c(n)[1] - c(o)[1]; zoomEm(dist(n) / (dist(o) || 1), ...c(n)); return; } }
  const m = paraMundo(e.clientX, e.clientY);
  if (!arr) return flutuar(e, m);
  if (!arr.mexeu) { if (Math.hypot(e.clientX - arr.c0[0], e.clientY - arr.c0[1]) < 4) return; arr.mexeu = true; if (arr.t === 'mover') prepararMover(); if (arr.t === 'mais' || arr.t === 'ponta') { plano = null; fecharTira(); } }
  arr.m = m; const dx = m[0] - arr.m0[0], dy = m[1] - arr.m0[1];
  if (arr.t === 'pan') { cam.x = arr.cam.x + e.clientX - arr.c0[0]; cam.y = arr.cam.y + e.clientY - arr.c0[1]; }
  else if (arr.t === 'caixa') { const r = arr.r = { x: Math.min(m[0], arr.m0[0]), y: Math.min(m[1], arr.m0[1]), w: Math.abs(dx), h: Math.abs(dy) }; sel = new Set(arr.antes);
    doc.nos.forEach(n => { if (ehRaia(n) ? n.x > r.x && n.y > r.y && n.x + n.w < r.x + r.w && n.y + n.h < r.y + r.h : n.x < r.x + r.w && n.x + n.w > r.x && n.y < r.y + r.h && n.y + n.h > r.y) sel.add(n.id); });
    doc.ligs.forEach(l => { if ((l.a.n && sel.has(l.a.n) && l.b.n && sel.has(l.b.n)) || rotas.get(l.id)?.pts.every(p => p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h)) sel.add(l.id); }); }
  else if (arr.t === 'mover') { let D = [dx, dy]; if (e.shiftKey) D = Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy]; if (arr.cx && !e.ctrlKey && !e.metaKey) D = grudar(arr.cx, ...D); else guias = [];
    arr.ns.forEach(([n, x, y]) => { n.x = Math.round((x + D[0]) * 2) / 2; n.y = Math.round((y + D[1]) * 2) / 2; }); arr.es.forEach(([l, a, b]) => { if (!a.n) l.a = { x: a.x + D[0], y: a.y + D[1] }; if (!b.n) l.b = { x: b.x + D[0], y: b.y + D[1] }; });
    if (selNos().length === 1 && selNos()[0].k === 'cargo') { const fora = new Set(arr.ns.map(q => q[0].id)), a = [...doc.nos].reverse().find(n => n.k === 'cargo' && !fora.has(n.id) && m[0] > n.x && m[0] < n.x + n.w && m[1] > n.y && m[1] < n.y + n.h); arr.sobre = a?.id; } }
  else if (arr.t === 'alcaG') escalar(dx, dy, e.shiftKey);
  else if (arr.t === 'alca') redimensionar(dx, dy, e.shiftKey);
  else if (arr.t === 'mais') arr.alvo = encaixe(...m, arr.no);
  else if (arr.t === 'ponta') { const l = lig(arr.lig), outra = arr.q === 'a' ? l.b : l.a; arr.alvo = encaixe(...m, outra.n); let p = { x: m[0], y: m[1] }; if (!arr.alvo) { const o = outra.n ? rotas.get(l.id).pts[arr.q === 'a' ? rotas.get(l.id).pts.length - 1 : 0] : [outra.x, outra.y]; if (Math.abs(o[0] - p.x) < 8 / cam.z) p.x = o[0]; if (Math.abs(o[1] - p.y) < 8 / cam.z) p.y = o[1]; } l[arr.q] = arr.alvo || p; }
  else if (arr.t === 'rot') { const pts = rotas.get(arr.lig).pts; let mf = .5, md = 1e9; for (let i = 0; i <= 100; i++) { const p = pontoEm(pts, i / 100), d = Math.hypot(p[0] - m[0], p[1] - m[1]); if (d < md) md = d, mf = i / 100; } lig(arr.lig).lp = mf; }
  pintar();
});
// Várias formas: a posição, o tamanho e o texto mudam na mesma proporção
function escalar(dx, dy, livre) {
  const { q, cx: c, o } = arr, e = q.includes('e'), s = q.includes('s'); let sx = (c.w + (e ? dx : -dx)) / c.w, sy = (c.h + (s ? dy : -dy)) / c.h; if (!livre) sx = sy = (sx * c.w * c.w + sy * c.h * c.h) / (c.w * c.w + c.h * c.h);
  const men = Math.min(...o.map(([, a]) => Math.min(a.w, a.h, a.txt ? a.fs * 3.2 : 999))); sx = Math.min(12, Math.max(16 / men, sx)); sy = Math.min(12, Math.max(16 / men, sy)); const ax = e ? c.x : c.x + c.w, ay = s ? c.y : c.y + c.h, T = (x, y) => [ax + (x - ax) * sx, ay + (y - ay) * sy];
  o.forEach(([n, a]) => { [n.x, n.y] = T(a.x, a.y); n.w = a.w * sx; n.h = a.h * sy; if (!livre) n.fs = Math.min(90, Math.max(5, Math.round(a.fs * sx * 10) / 10)); else { const h = n.h; caberTexto(n); if (n.h !== h) n.y -= (n.h - h) / 2; } });
  arr.es.forEach(([l, a, b]) => { if (!a.n) { const p = T(a.x, a.y); l.a = { x: p[0], y: p[1] }; } if (!b.n) { const p = T(b.x, b.y); l.b = { x: p[0], y: p[1] }; } });
}
function redimensionar(dx, dy, prop) {
  if (arr.n.k === 'imagem') prop = !prop;
  const { n, o, q } = arr, mw = ehRaia(n) ? 120 : 30, mh = ehRaia(n) ? 80 : 24; let w = o.w + (q.includes('e') ? dx : -dx), h = o.h + (q.includes('s') ? dy : -dy); if (prop) { const e = Math.max(w / o.w, h / o.h); w = o.w * e; h = o.h * e; }
  w = Math.max(mw, Math.round(w / 5) * 5); h = Math.max(mh, Math.round(h / 5) * 5); n.w = w; n.h = h; caberTexto(n); n.x = q.includes('w') ? o.x + o.w - n.w : o.x; n.y = q.includes('n') ? o.y + o.h - n.h : o.y;
  if (ehRaia(n)) { const H = FORMAS[n.k].raia === 'h'; arr.gr.forEach(([r, a]) => { if (r === n) return; if (H) { r.x = n.x; r.w = n.w; if (a.y >= o.y + o.h - 2) r.y = a.y + n.y + n.h - o.y - o.h; } else { r.y = n.y; r.h = n.h; if (a.x >= o.x + o.w - 2) r.x = a.x + n.x + n.w - o.x - o.w; } }); }
}
function soltar(e) {
  dedos.delete(e.pointerId); if (!arr) return; const a = arr; if (a.t === 'mover' && a.mexeu) ultFoto = ''; if (a.t === 'pinca') { if (!dedos.size) arr = null; return; } arr = null; guias = [];
  if (e.type === 'pointercancel') { fechar(); return; }
  if (a.t === 'mais') { if (!a.mexeu) { const n = no(a.no); if (n) ehRaia(n) ? outraRaia(n) : n.k === 'cargo' ? incluirCargo(n, papeis(n)[a.lado], a.lado) : incluir(ctxMais(n, a.lado), plano && tiraCtx ? plano.k : 'processo'); return; }
    if (a.alvo) { const l = ligar({ n: a.no, s: a.lado, fix: true }, a.alvo); if (l) sel = new Set([l.id]); fechar(); return; }
    if (no(a.no).k === 'cargo') return incluirCargo(no(a.no), papeis(no(a.no))[a.lado], a.lado);
    if (!ehRaia(no(a.no))) { const ctx = { solta: true, no: a.no, lado: a.lado, x: a.m[0], y: a.m[1] }, [x, y] = paraTela(...a.m); abrirTira(ctx, x, y, 'livre'); plano = planejar(ctx, 'processo'); } pintar(); return; }
  if (a.t === 'meio') { if (!a.mexeu) incluir({ lig: a.lig }, 'processo'); return; }
  if (a.sobre) { ligar({ n: a.sobre }, { n: [...sel].find(no) }); aviso('Cargo movido para o novo superior.'); }
  if (a.t === 'mover' && !a.mexeu && a.tirar) sel.delete(a.tirar);
  if (a.t === 'mover' && !a.mexeu && a.soEste && sel.size > 1) sel = new Set([a.soEste]);
  if (a.t === 'pan' && a.limpa && !a.mexeu) sel.clear();
  if (a.mexeu && a.t !== 'pan' && a.t !== 'caixa') { if (a.t === 'mover') selNos().length && a.ns.forEach(([n]) => { const r = doc.nos.find(o => ehRaia(o) && dentro(n, o)); if (r && !ehRaia(n)) crescerRaias([n], n); }); fechar(); } else { montarBarra(); pintar(); }
}
quadro.addEventListener('pointerup', soltar); quadro.addEventListener('pointercancel', soltar);
const ctxMais = (n, l) => { const e = ligDoLado(n, l); return e && e.a.n && e.b.n ? { lig: e.id } : { no: n.id, lado: l }; };
function flutuar(e, m) { // passar o mouse mostra os + e a prévia
  if (e.pointerType === 'touch' || edit) return; const d = alvoDe(e) || {}, a0 = sobre, l0 = sobreLig;
  if (d.mais) { const n = no(d.de); if (n && n.k === 'cargo') return adiarTira(); if (n && !ehRaia(n)) { const ctx = ctxMais(n, d.mais); if (JSON.stringify(ctx) !== tira.dataset.c) { plano = planejar(ctx, 'processo'); const [x, y] = paraTela(n.x + n.w / 2, n.y + n.h / 2), v = VET[d.mais]; abrirTira(ctx, x + v[0] * (n.w * cam.z / 2 + DIST), y + v[1] * (n.h * cam.z / 2 + DIST), d.mais); pintar(); } else clearTimeout(tTira); } return; }
  if (d.meio) { const ctx = { lig: d.meio }; if (JSON.stringify(ctx) !== tira.dataset.c) { plano = planejar(ctx, 'processo'); const r = rect(); abrirTira(ctx, e.clientX - r.left, e.clientY - r.top, 'b'); pintar(); } else clearTimeout(tTira); return; }
  adiarTira(); if (tiraCtx) return;
  const n = d.no && no(d.no); if (n && !ehRaia(n)) { sobre = n.id; sobreLig = null; } else { const s = sobre && no(sobre), f = (DIST + 20) / cam.z, perto = s && m[0] > s.x - f && m[0] < s.x + s.w + f && m[1] > s.y - f && m[1] < s.y + s.h + f;
    if (d.lig && !(perto && sobreLig !== d.lig && Math.hypot(Math.max(s.x - m[0], 0, m[0] - s.x - s.w), Math.max(s.y - m[1], 0, m[1] - s.y - s.h)) < 40 / cam.z)) { sobreLig = d.lig; sobre = null; } else { if (!perto) sobre = null; if (!d.lig) sobreLig = null; } if (n) sobre = null; }
  if (a0 !== sobre || l0 !== sobreLig) pintar();
}
quadro.addEventListener('pointerleave', e => { if (!arr && e.pointerType !== 'touch') { adiarTira(); } });
quadro.addEventListener('wheel', e => { e.preventDefault(); if (edit) terminarEdicao(); if (e.ctrlKey || e.metaKey) zoomEm(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * (Math.abs(e.deltaY) < 40 ? .01 : .0022)), e.clientX, e.clientY); else { const p = e.deltaMode ? 30 : 1; cam.x -= (e.shiftKey ? e.deltaY : e.deltaX) * p; cam.y -= (e.shiftKey ? 0 : e.deltaY) * p; pintar(); } }, { passive: false });

// ===== Edição de texto =====
function editar(id) {
  const o = no(id) || lig(id); if (!o || o.k === 'imagem') return; if ((o.fs || 13) * cam.z < 9) { const r = rect(), n = no(id), c = n ? [n.x + n.w / 2, n.y + n.h / 2] : pontoEm(rotas.get(id).pts, .5); cam.z = .9; cam.x = (r.width + sobraEsq()) / 2 - c[0] * .9; cam.y = r.height * .4 - c[1] * .9; } // longe demais para ler: aproxima
  edit = id; fecharTira(); editor.value = o.txt; editor.classList.toggle('rot', !no(id)); editor.hidden = false; editor.placeholder = o.k === 'cargo' ? 'Nome\nCargo' : ''; editor.style.color = o.t && o.t.startsWith('#') ? o.t : '#1b262b';
  pintarJa(); montarBarra(); editor.focus({ preventScroll: true }); editor.select();
}
function posEditor() {
  if (!edit) return; const n = no(edit), e = lig(edit); if (!n && !e) { edit = null; editor.hidden = true; return; } let x, y, w, fs, nl;
  if (n) { fs = n.fs * cam.z; editor.style.fontWeight = n.b ? 700 : 400; if (ehRaia(n)) { w = Math.max(120, (FORMAS[n.k].raia === 'h' ? 170 : n.w) * cam.z); nl = 1; [x, y] = paraTela(FORMAS[n.k].raia === 'h' ? n.x : n.x + n.w / 2, FORMAS[n.k].raia === 'h' ? n.y + n.h / 2 : n.y + 18); if (FORMAS[n.k].raia === 'h') x += w / 2 + 2; editor.style.background = '#fff'; }
    else { const a = areaTexto(n); w = a.w * cam.z; nl = n.k === 'cargo' ? Math.max(editor.value ? 1 : 2, alturaLinhas(linhasNo({ ...n, b: true, fs: n.fs, txt: editor.value })) / n.fs / 1.25 + .3) : quebrar(editor.value || ' ', n.fs, n.b, a.w).length; [x, y] = paraTela(n.x + a.x + a.w / 2, n.y + a.y + a.h / 2); editor.style.background = ''; } }
  else { fs = 13 * cam.z; editor.style.fontWeight = 400; editor.style.background = ''; const r = rotas.get(e.id), c = caixaRotulo({ ...e, txt: editor.value || 'Texto' }, r, doc); w = Math.max(70, c.w + 16) * cam.z; nl = c.ls.length; [x, y] = paraTela(c.cx, c.cy); }
  const h = nl * fs * 1.25; Object.assign(editor.style, { fontSize: fs + 'px', width: w + 'px', height: h + 2 + 'px', left: x - w / 2 + 'px', top: y - h / 2 + 'px' });
}
editor.addEventListener('input', () => { const n = no(edit), e = lig(edit); if (n) { n.txt = editor.value; const h0 = n.h; if (caberTexto(n)) { const d = n.h - h0; abrirEspaco(n, d); } } else if (e) e.txt = editor.value; pintar(); });
function abrirEspaco(n, d) { // a forma cresceu: empurra a de baixo se ficou perto demais
  const b = doc.ligs.filter(e => e.a.n === n.id && rotas.get(e.id)?.sa === 'b' && no(e.b.n)).map(e => no(e.b.n)).find(q => q.y >= n.y + n.h - d && q.y - n.y - n.h < 45); if (!b) return;
  doc.nos.forEach(o => { if (!ehRaia(o) && o.y >= b.y - 1) o.y += d; }); }
function terminarEdicao(semPintar) { if (!edit) return; const o = no(edit) || lig(edit); edit = null; editor.hidden = true; if (o) o.txt = o.txt.replace(/\s+$/, ''); if (!semPintar) { quadro.focus({ preventScroll: true }); fechar(); } }
editor.addEventListener('keydown', e => { e.stopPropagation(); const cg = no(edit)?.k === 'cargo'; if (cg && e.key === 'Enter' && editor.value.trim() && !editor.value.includes('\n')) return; if (cg && e.key === 'Tab' && e.shiftKey) { e.preventDefault(); const n = no(edit); terminarEdicao(); return incluirCargo(n, orgChefe(doc, n.id) ? 'par' : 'sub', 'r'); } if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); terminarEdicao(); } else if (e.key === 'Tab') { e.preventDefault(); const n = no(edit); terminarEdicao(); if (n && !e.shiftKey) proxima(n); } else if (e.altKey && e.shiftKey && SETA_LADO[e.key]) { e.preventDefault(); const n = no(edit); if (n && !FORMAS[n.k].solto) { terminarEdicao(); porTeclado(n, SETA_LADO[e.key]); } } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); terminarEdicao(); abrirSalvar(); } });
editor.addEventListener('blur', () => setTimeout(() => { if (edit && document.activeElement !== editor && !barra.contains(document.activeElement) && !menu.contains(document.activeElement) && document.hasFocus()) terminarEdicao(); }, 0));

// ===== Barra da seleção =====
function montarBarra() {
  const ns = selNos(), es = selLigs(); if (!ns.length && !es.length) { barra.hidden = true; return; } const b = (id, i, t, on) => `<button class="ico${on ? ' on' : ''}" data-b="${id}" title="${t}" aria-label="${t}">${ic(i)}</button>`, sep = '<span class="sep"></span>'; let h = '';
  if (ns.length) { const n = ns[0], so = ns.length === 1, formas = ns.some(trocavel), figura = ns.every(x => x.k === 'imagem');
    if (formas) h += b('forma', 'forma', 'Trocar a forma'); if (so && n.k === 'cargo') h += b('foto', 'foto', 'Foto do cartão'); if (!figura) { h += `<button class="ico" data-b="cor" title="Cor" aria-label="Cor"><span class="pinta" style="background:${n.f};border-color:${n.s}"></span></button>` + sep;
    if (so) h += b('texto', 'texto', 'Escrever (Enter)'); h += b('fs-', 'menos', 'Diminuir o texto') + `<span class="num">${Math.round(n.fs)}</span>` + b('fs+', 'mais', 'Aumentar o texto') + b('neg', 'negrito', 'Negrito', n.b) + sep; }
    if (ns.length > 1) { h += b('alE', 'alE', 'Alinhar à esquerda') + b('alC', 'alC', 'Centralizar na vertical') + b('alD', 'alD', 'Alinhar à direita') + b('alT', 'alT', 'Alinhar pelo topo') + b('alM', 'alM', 'Centralizar na horizontal') + b('alB', 'alB', 'Alinhar pela base'); if (ns.length > 2) h += b('distH', 'distH', 'Espaçar igual na horizontal') + b('distV', 'distV', 'Espaçar igual na vertical'); h += b('igual', 'igual', 'Deixar do mesmo tamanho'); if (ns.length === 2) h += b('liga', 'liga', 'Ligar com uma seta'); h += sep; }
  } else { const e = es[0]; h += (es.some(q => q.t === 'org') ? '' : b('t:elbow', 'dobra', 'Com dobras', e.t === 'elbow') + b('t:straight', 'reta', 'Reta', e.t === 'straight') + b('t:curve', 'curva', 'Curva', e.t === 'curve') + sep + b('pontas', 'pontas', 'Direção da seta') + b('inverte', 'inverte', 'Inverter a direção')) + b('dash', 'traco', 'Tracejada', e.dash) + b('sw', 'espessura', 'Espessura') + `<button class="ico" data-b="corl" title="Cor" aria-label="Cor"><span class="pinta" style="background:${e.c};border-color:${e.c}"></span></button>` + sep + (es.length === 1 ? b('texto', 'texto', 'Escrever na seta (Enter)') : ''); }
  if (ns.length) h += b('dup', 'duplica', 'Duplicar (Ctrl+D)'); h += b('del', 'lixo', 'Excluir (Delete)'); if (barra.innerHTML !== h) barra.innerHTML = h; barra.hidden = false;
}
function posBarra() { // fica presa no topo: não cobre as formas vizinhas
  if (barra.hidden) return; const r = rect(), e = sobraEsq(); barra.style.visibility = arr && arr.mexeu ? 'hidden' : '';
  barra.style.left = Math.max(8, Math.max(e + 8, e + (r.width - e - barra.offsetWidth) / 2)) + 'px'; barra.style.top = '10px';
}
barra.addEventListener('pointerdown', e => { if (edit) e.preventDefault(); });
barra.addEventListener('click', ev => {
  const t = ev.target.closest('[data-b]'); if (!t) return; const a = t.dataset.b, ns = selNos(), es = selLigs(), l = limites({ nos: ns, ligs: [] });
  if (a === 'del') { if (edit) terminarEdicao(); return excluir(); } if (a === 'dup') { if (edit) terminarEdicao(); return colar(copiarSel(), 30); } if (a === 'texto') return edit ? editor.focus() : editar([...sel][0]);
  if (a === 'foto') { const n = ns[0]; return abrirMenu(t, menuImagem('foto') + (n.img ? '<button class="op" data-i="tira">Tirar a foto</button>' : ''), e => { const q = e.closest('[data-i]')?.dataset.i; if (!q) return; fecharMenu(); if (q === 'tira') { delete n.img; fechar(); } else pedirImagem(q); }); }
  if (a === 'forma') return abrirMenu(t, `<h3>Trocar a forma</h3><div class="trocas">${GRUPOS.flatMap(g => g[1]).filter(k => trocavel({ k })).map(k => `<button data-k="${k}" class="${ns[0].k === k ? 'on' : ''}" title="${FORMAS[k].nome}" aria-label="${FORMAS[k].nome}">${mini(k, 34, 24)}</button>`).join('')}</div>`, e => { const k = e.closest('[data-k]')?.dataset.k; if (!k) return; ns.filter(trocavel).forEach(n => { const cx = n.x + n.w / 2, cy = n.y + n.h / 2, F = FORMAS[k], v = FORMAS[n.k]; if (n.w === v.w && n.h === v.h || k === 'decisao' || k === 'conector') { n.w = F.w; n.h = F.h; } n.k = k; caberTexto(n); n.x = cx - n.w / 2; n.y = cy - n.h / 2; }); fecharMenu(); fechar(); });
  if (a === 'cor' || a === 'corl') { const no1 = a === 'cor', um = no1 ? ns[0] : es[0];
    abrirMenu(t, `<h3>Cor</h3><div class="cores">${Object.entries(CORES).map(([k, c]) => no1 ? `<button data-c="${k}" title="${c.nome}" aria-label="${c.nome}" style="background:${c.f};border-color:${c.s};color:${c.t}">A</button>` : `<button data-c="${k}" title="${c.nome}" aria-label="${c.nome}" style="background:${c.s};border-color:${c.s}"></button>`).join('')}</div><div class="livre">${no1 ? `<label>Fundo<input type="color" data-l="f" value="${um.f}"></label><label>Borda<input type="color" data-l="s" value="${um.s}"></label><label>Texto<input type="color" data-l="t" value="${um.t}"></label>` : `<label>Outra cor<input type="color" data-l="c" value="${um.c}"></label>`}</div>`,
      e => { const k = e.closest('[data-c]')?.dataset.c; if (!k) return; const c = CORES[k]; if (no1) ns.forEach(n => { n.f = c.f; n.s = c.s; n.t = c.t; }); else es.forEach(q => q.c = c.s); fecharMenu(); fechar(); }, e => { const p = e.dataset.l; if (p) { (no1 ? ns : es).forEach(n => n[p] = e.value); pintar(); } }); return; }
  if (a === 'pontas') return abrirMenu(t, [['fim', 'Só no fim', 0, 1], ['ini', 'Só no começo', 1, 0], ['duas', 'Nos dois lados', 1, 1], ['nada', 'Sem ponta', 0, 0]].map(([k, n, s, f]) => `<button class="op${!!es[0].cs === !!s && !!es[0].ce === !!f ? ' on' : ''}" data-p="${s}${f}">${n}</button>`).join(''), e => { const p = e.closest('[data-p]')?.dataset.p; if (!p) return; es.forEach(q => { q.cs = p[0] === '1'; q.ce = p[1] === '1'; }); fecharMenu(); fechar(); });
  if (a === 'fs+' || a === 'fs-') ns.forEach(n => { n.fs = Math.max(6, Math.min(90, Math.round(n.fs) + (a === 'fs+' ? 2 : -2))); caberTexto(n); }); else if (a === 'neg') { const v = !ns[0].b; ns.forEach(n => { n.b = v; caberTexto(n); }); }
  else if (a.startsWith('t:')) es.forEach(e => e.t = a.slice(2)); else if (a === 'inverte') es.forEach(e => { [e.a, e.b] = [e.b, e.a]; if (e.lp != null) e.lp = 1 - e.lp; }); else if (a === 'dash') { const v = es[0].dash ? 0 : 1; es.forEach(e => e.dash = v); } else if (a === 'sw') { const v = { 1: 2, 2: 3, 3: 5 }[es[0].sw] || 1; es.forEach(e => e.sw = v); }
  else if (a === 'liga') { const e = ligar({ n: [...sel].find(no) }, { n: [...sel].filter(no)[1] }); if (e) sel = new Set([e.id]); }
  else if (a === 'igual') { const W = Math.max(...ns.map(n => n.w)), H = Math.max(...ns.map(n => n.h)); ns.forEach(n => { if (ehRaia(n)) return; const e = n.k === 'imagem' ? Math.min(W / n.w, H / n.h) : 0, w = e ? n.w * e : W, h = e ? n.h * e : H; n.x += (n.w - w) / 2; n.y += (n.h - h) / 2; n.w = w; n.h = h; }); }
  else if (a.startsWith('al')) ns.forEach(n => { if (a === 'alE') n.x = l.x; if (a === 'alC') n.x = l.x + l.w / 2 - n.w / 2; if (a === 'alD') n.x = l.x + l.w - n.w; if (a === 'alT') n.y = l.y; if (a === 'alM') n.y = l.y + l.h / 2 - n.h / 2; if (a === 'alB') n.y = l.y + l.h - n.h; });
  else if (a.startsWith('dist')) { const H = a === 'distH', p = H ? 'x' : 'y', s = H ? 'w' : 'h', o = [...ns].sort((u, v) => u[p] - v[p]), tot = o.reduce((q, n) => q + n[s], 0), g = (l[s] - tot) / (o.length - 1); let c = l[p]; o.forEach(n => { n[p] = c; c += n[s] + g; }); }
  fechar();
});

// ===== Menus =====
let acaoMenu, donoMenu;
function abrirMenu(bt, html, clique, entrada) { if (donoMenu === bt && !menu.hidden) return fecharMenu(); donoMenu = bt; menu.innerHTML = html; menu.hidden = false; const r = bt.getBoundingClientRect(); menu.style.left = Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.left)) + 'px'; menu.style.top = Math.max(8, r.bottom + 6 + menu.offsetHeight > innerHeight ? r.top - menu.offsetHeight - 6 : r.bottom + 6) + 'px'; acaoMenu = clique; menu.oninput = entrada ? e => entrada(e.target) : null; menu.onchange = entrada ? () => fechar() : null; menu.querySelector('button')?.focus({ preventScroll: true }); }
function fecharMenu() { menu.hidden = true; donoMenu = null; }
menu.addEventListener('click', e => acaoMenu?.(e.target));
menu.addEventListener('keydown', e => { const bs = [...menu.querySelectorAll('button')], i = bs.indexOf(document.activeElement); if (e.key === 'Escape') { const d = donoMenu; fecharMenu(); d?.focus(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); bs[(i + 1) % bs.length]?.focus(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length]?.focus(); } e.stopPropagation(); });
document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !donoMenu?.contains(e.target)) fecharMenu(); }, true);

// ===== Régua de formas =====
const miniSeta = s => { const w = 42, h = 30, esc = Math.min(32 / Math.max(1, Math.abs(s.v[0])), 22 / Math.max(1, Math.abs(s.v[1]))), v = s.v.map(q => q * esc), a = { x: (w - v[0]) / 2, y: (h - v[1]) / 2 }, e = novaLig(a, { x: a.x + v[0], y: a.y + v[1] }, { t: s.t || 'elbow', cs: !!s.cs, ce: s.ce !== false, dash: s.dash || 0, sw: 1.6, c: '#17453b', pt: 8 }); return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${desenhoLig(e, tracar({ nos: [], ligs: [e] }).get(e.id)).map(p => svgPrim(p)).join('')}</svg>`; };
function montarRegua() {
  const f = k => `<button class="furo" data-k="${k}" title="${FORMAS[k].nome}">${mini(k)}<span>${FORMAS[k].nome}</span></button>`, g = ([n, l]) => `<h2>${n}</h2><div class="furos">${l.map(f).join('')}</div>`;
  $('#furos').innerHTML = g(GRUPOS[0]) + `<h2>Setas de ligação</h2><div class="furos setas">${Object.entries(SETAS).map(([k, s]) => `<button class="furo" data-s="${k}" title="${s.nome}">${miniSeta(s)}<span>${s.nome}</span></button>`).join('')}</div>` + g(GRUPOS[1]) + g(GRUPOS[2]);
}
const centroVisivel = () => { const r = rect(); return paraMundo(r.left + (r.width + sobraEsq()) / 2, r.top + r.height / 2); };
function porClique(k) {
  if (k === 'imagem') return menuFigura();
  if (edit) terminarEdicao(); const u = sel.size === 1 && no([...sel][0]);
  if (u && u.k === 'cargo' && k === 'cargo') return incluirCargo(u, 'sub');
  if (u && u.k !== 'cargo' && k !== 'cargo' && !ehRaia(u) && !FORMAS[u.k].solto && !['raiaH', 'raiaV', 'texto', 'nota'].includes(k) && !k.startsWith('seta')) { let l = ladoFluxo(u); if (ligDoLado(u, l)) l = ['b', 'r', 'l', 't'].find(q => !ligDoLado(u, q)) || l; return incluir({ no: u.id, lado: l }, k); }
  const F = FORMAS[k], c = centroVisivel(); let x = c[0] - F.w / 2, y = c[1] - F.h / 2; if (F.raia) { const l = limites(doc); if (doc.nos.some(n => !ehRaia(n)) && !doc.nos.some(ehRaia)) { x = l.x - 80; y = l.y - 60; } } else for (let i = 0; i < 20 && toca({ x, y, w: F.w, h: F.h }, 10); i++) { x += 30; y += 30; } porForma(k, x, y); }
function porForma(k, x, y) {
  const n = criarNo(k, Math.round(x / 5) * 5, Math.round(y / 5) * 5); if (ehRaia(n)) { n.txt = 'Raia ' + doc.nos.filter(ehRaia).length; const l = limites({ nos: doc.nos.filter(o => !ehRaia(o)), ligs: [] }); if (doc.nos.length > 1 && doc.nos.filter(ehRaia).length === 1 && l.x < n.x + n.w && l.x + l.w > n.x && l.y < n.y + n.h && l.y + l.h > n.y) { const m = 40; const X = Math.min(n.x, l.x - m - 36), Y = Math.min(n.y, l.y - m - 36); n.w = Math.max(n.k === 'raiaV' ? l.x + l.w + m - X : n.x + n.w - X, l.x + l.w + m - X); n.h = Math.max(l.y + l.h + m - Y, n.k === 'raiaH' ? 180 : 300); n.x = X; n.y = Y; } } aposIncluir(n); }
function porSeta(k, x, y, drop) {
  if (edit) terminarEdicao(); const s = SETAS[k], ex = { t: s.t || 'elbow', cs: !!s.cs, ce: s.ce !== false, dash: s.dash || 0 }, ns = [...sel].map(no).filter(n => n && !ehRaia(n)); let a, b;
  if (!drop && ns.length === 2) { a = { n: ns[0].id }; b = { n: ns[1].id }; ex.txt = rotuloDecisao(ns[0].id); }
  else if (!drop && ns.length === 1) { const p = porta(ns[0], s.lado); a = { n: ns[0].id, s: s.lado, fix: true }; b = { x: p[0] + s.v[0], y: p[1] + s.v[1] }; ex.txt = rotuloDecisao(ns[0].id); }
  else { const c = drop ? [x, y] : centroVisivel(); a = { x: c[0] - s.v[0] / 2, y: c[1] - s.v[1] / 2 }; b = { x: a.x + s.v[0], y: a.y + s.v[1] }; if (drop) { a = encaixe(a.x, a.y) || a; const z = encaixe(b.x, b.y, a.n); b = z || b; } }
  const e = novaLig(a, b, ex); doc.ligs.push(e); sel = new Set([e.id]); fechar(); quadro.focus({ preventScroll: true });
}
let puxa = null;
$('#furos').addEventListener('pointerdown', e => { const b = e.target.closest('.furo'); if (!b || e.button) return; puxa = { k: b.dataset.k, s: b.dataset.s, x: e.clientX, y: e.clientY, b }; b.setPointerCapture(e.pointerId); });
$('#furos').addEventListener('pointermove', e => {
  if (!puxa) return; if (!puxa.g) { if (Math.hypot(e.clientX - puxa.x, e.clientY - puxa.y) < 6) return;
    if (e.pointerType === 'touch' && Math.abs(e.clientY - puxa.y) > Math.abs(e.clientX - puxa.x)) { puxa.rola = true; } if (puxa.rola) { $('#furos').scrollTop -= e.clientY - puxa.y; puxa.y = e.clientY; puxa.x = e.clientX; return; }
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'fant'); let w, h; if (puxa.k) { const F = FORMAS[puxa.k]; w = F.w; h = F.h; s.innerHTML = F.d(w, h).map(([d, o]) => `<path d="${d}" fill="${o?.fill === false ? 'none' : '#e5ecfb'}" stroke="#2b5bd7" stroke-width="2"/>`).join(''); } else { const v = SETAS[puxa.s].v; w = Math.abs(v[0]) || 2; h = Math.abs(v[1]) || 2; s.innerHTML = `<path d="M${v[0] < 0 ? w : 0} ${v[1] < 0 ? h : 0}l${v[0]} ${v[1]}" stroke="#2b5bd7" stroke-width="3"/>`; }
    s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.style.width = w * cam.z + 'px'; s.style.height = h * cam.z + 'px'; puxa.w = w; puxa.h = h; document.body.append(s); puxa.g = s; if (edit) terminarEdicao(); }
  puxa.g.style.left = e.clientX - puxa.w * cam.z / 2 + 'px'; puxa.g.style.top = e.clientY - puxa.h * cam.z / 2 + 'px';
  if (puxa.k) { const m = paraMundo(e.clientX, e.clientY), l = !noEm(...m) && !FORMAS[puxa.k].raia && puxa.k !== 'cargo' && ligPerto(m); if (l !== sobreLig) { sobreLig = l || null; pintar(); } }
});
const ligPerto = m => { let r = null, md = 22 / cam.z; doc.ligs.forEach(e => { if (!e.a.n || !e.b.n) return; if (e.t === 'org') return; const p = rotas.get(e.id).pts; for (let i = 0; i <= 40; i++) { const q = pontoEm(p, i / 40), d = Math.hypot(q[0] - m[0], q[1] - m[1]); if (d < md) md = d, r = e.id; } }); return r; };
$('#furos').addEventListener('pointerup', e => {
  const p = puxa; puxa = null; if (!p || p.rola) return; p.g?.remove(); sobreLig = null;
  if (!p.g) { ultFuro = Date.now(); if (innerWidth < 720) document.body.classList.add('semRegua'); p.k ? porClique(p.k) : porSeta(p.s); return; }
  const r = document.body.classList.contains('semRegua') ? { right: 0 } : $('#regua').getBoundingClientRect(), a = rect(); if (e.clientX < r.right && e.clientY > a.top || e.clientY < a.top) return pintar(); const m = paraMundo(e.clientX, e.clientY);
  if (p.k === 'imagem') { pontoImg = m; return menuFigura(); } if (p.k === 'cargo') { const a = noEm(...m); if (a?.k === 'cargo') return incluirCargo(a, 'sub'); }
  if (p.s) return porSeta(p.s, ...m, true); const F = FORMAS[p.k], l = !F.raia && !F.solto && p.k !== 'cargo' && !noEm(...m) && ligPerto(m); if (l) return incluir({ lig: l }, p.k); porForma(p.k, m[0] - F.w / 2, m[1] - F.h / 2);
});
$('#furos').addEventListener('pointercancel', () => { puxa?.g?.remove(); puxa = null; });
let ultFuro = 0; $('#furos').addEventListener('click', e => { if (e.detail) return; const b = e.target.closest('.furo'); if (b && Date.now() - ultFuro > 300) b.dataset.k ? porClique(b.dataset.k) : porSeta(b.dataset.s); });

// ===== Copiar e colar =====
const copiarSel = () => { const ns = new Set(selNos()); selNos().filter(ehRaia).forEach(r => doc.nos.forEach(n => { if (!ehRaia(n) && dentro(n, r)) ns.add(n); })); const ids = new Set([...ns].map(n => n.id)); return JSON.parse(JSON.stringify({ nos: [...ns], ligs: doc.ligs.filter(e => (ids.has(e.a.n) && ids.has(e.b.n)) || (sel.has(e.id) && !e.a.n && !e.b.n)) })); };
// Copiar e colar usam a área do sistema: vale entre abas e aceita imagem de qualquer programa
let colagens = 0, varias = false, pontoImg = null, mouse = null;
const TIPO_AREA = 'application/x-fluxograma', trocavel = n => !FORMAS[n.k].raia && n.k !== 'cargo' && n.k !== 'imagem';
const livreParaColar = e => !dlg.open && e.target !== $('#nome') && !edit && (document.activeElement === quadro || document.activeElement === document.body);
function aoCopiar(e) { if (!livreParaColar(e) || !sel.size) return; const c = copiarSel(); c.imgs = {}; c.nos.forEach(n => { if (n.img && imgs.has(n.img)) c.imgs[n.img] = imgs.get(n.img); }); e.clipboardData.setData(TIPO_AREA, JSON.stringify(c)); e.clipboardData.setData('text/plain', c.nos.map(n => n.txt).filter(Boolean).join('\n')); e.preventDefault(); colagens = 0; if (e.type === 'cut') excluir(); }
document.addEventListener('copy', aoCopiar); document.addEventListener('cut', aoCopiar);
document.addEventListener('paste', e => {
  const d = e.clipboardData, f = [...d.files].find(q => q.type.startsWith('image/')), noTexto = e.target === editor; if (dlg.open || (!noTexto && !livreParaColar(e)) || (noTexto && (!f || d.getData('text/plain')))) return;
  const t = d.getData(TIPO_AREA); if (t) { e.preventDefault(); try { const c = JSON.parse(t); for (const [id, u] of Object.entries(c.imgs || {})) if (IMG_ID.test(id) && !imgs.has(id) && IMG_OK.test(u)) guardarImagem(u, id); colar(c, 30 * ++colagens); } catch { aviso('Não deu para colar.'); } return; }
  if (f) { e.preventDefault(); if (noTexto) terminarEdicao(); porImagem(f, mouse); }
});
quadro.addEventListener('pointermove', e => { mouse = e.pointerType === 'touch' ? null : paraMundo(e.clientX, e.clientY); }); quadro.addEventListener('pointerleave', () => { mouse = null; });
quadro.addEventListener('dragstart', e => e.preventDefault());
async function porImagem(blob, pos, naFoto) {
  const n = sel.size === 1 && no([...sel][0]); try {
    if (n && n.k === 'cargo' && !(pos && pos !== mouse)) { const r = await prepararImagem(blob, true); if (!no(n.id)) return; n.img = guardarImagem(r.url); caberTexto(n); fechar(); return aviso('Foto incluída no cartão.'); }
    if (naFoto) return; const r = await prepararImagem(blob), e = Math.min(1, 360 / r.w, 360 / r.h), w = Math.max(16, r.w * e), h = Math.max(16, r.h * e), c = pos || centroVisivel(); let x = c[0] - w / 2, y = c[1] - h / 2; for (let i = 0; !pos && i < 20 && toca({ x, y, w, h }, 10); i++) { x += 30; y += 30; }
    const o = novoNo('imagem', Math.round(x), Math.round(y), { w, h, img: guardarImagem(r.url) }); doc.nos.push(o); aposIncluir(o); quadro.focus({ preventScroll: true });
  } catch (x) { console.warn(x); aviso('Não deu para abrir esta imagem. Use PNG ou JPG.'); }
}
const menuImagem = () => `<button class="op" data-i="cola"><span>Colar imagem copiada<small>Ou aperte Ctrl+V</small></span></button><button class="op" data-i="arq"><span>Escolher do aparelho<small>PNG, JPG, GIF, WebP ou SVG</small></span></button>`;
function menuFigura() { if (edit) terminarEdicao(); sel.clear(); montarBarra(); pintar(); abrirMenu($('#furos [data-k=imagem]'), menuImagem(), e => { const q = e.closest('[data-i]')?.dataset.i; if (!q) return; fecharMenu(); pedirImagem(q); }); }
async function pedirImagem(q) {
  if (q === 'arq') return $('#arqImg').click(); const p = pontoImg; pontoImg = null;
  try { for (const it of await navigator.clipboard.read()) { const t = it.types.find(z => z.startsWith('image/')); if (t) return porImagem(await it.getType(t), p); } aviso('Não há imagem copiada. Copie uma imagem e tente de novo.'); } catch { aviso('O navegador não deixou ler a imagem copiada. Use Ctrl+V ou escolha do aparelho.'); }
}
$('#arqImg').addEventListener('change', e => { const f = e.target.files[0], p = pontoImg; pontoImg = null; if (f) porImagem(f, p); e.target.value = ''; });
$('#btVarias').onclick = () => { if (edit) terminarEdicao(); varias = !varias; $('#btVarias').classList.toggle('on', varias); $('#btVarias').setAttribute('aria-pressed', varias); if (varias) aviso('Toque nas formas ou arraste em volta delas.'); quadro.focus({ preventScroll: true }); };
function abrirLista() {
  janela('Organograma por lista', `<p>Uma pessoa por linha: nome, cargo e superior. Copie as três colunas do Excel e cole aqui, ou digite separando com ponto e vírgula.</p><textarea class="lista-org" id="listaOrg" aria-label="Lista de pessoas" placeholder="Ana Souza; Diretora;&#10;Bruno Lima; Gerente; Ana Souza&#10;Carla Dias; Analista; Bruno Lima"></textarea><div class="pe"><button class="bt forte" id="okLista">Montar organograma</button></div>`); $('#listaOrg').focus();
  $('#okLista').onclick = () => { const r = orgDaLista($('#listaOrg').value); if (!r) return aviso('Cole ou digite pelo menos uma pessoa.'); dlg.close(); criarDoc('Organograma', r.d); aviso(r.faltou.length ? `Criei também ${r.faltou.length === 1 ? 'o cartão de ' + r.faltou[0] + ', que só aparecia' : r.faltou.length + ' cartões de pessoas que só apareciam'} como superior.` : `${r.d.nos.length} cartões montados.`); };
}
function colar(c, d) { if (!c || !(c.nos.length || c.ligs.length)) return; const n = normalizar(c); n.nos.forEach(o => { o.x += d; o.y += d; }); n.ligs.forEach(e => { ['a', 'b'].forEach(q => { if (!e[q].n) { e[q].x += d; e[q].y += d; } }); }); doc.nos.push(...n.nos); doc.ligs.push(...n.ligs); sel = new Set([...n.nos, ...n.ligs].map(o => o.id)); if (d) fechar(); }

// ===== Teclado =====
const SETA_LADO = { ArrowUp: 't', ArrowDown: 'b', ArrowLeft: 'l', ArrowRight: 'r' };
const porTeclado = (n, l) => ehRaia(n) ? outraRaia(n) : n.k === 'cargo' ? (papeis(n)[l] && incluirCargo(n, papeis(n)[l], l)) : (rotas = tracar(doc), incluir(ctxMais(n, l), 'processo'));
addEventListener('keydown', e => {
  if (dlg.open || e.target === $('#nome') || e.target === editor) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), noQuadro = document.activeElement === quadro || document.activeElement === document.body;
  if (c && k === 's') { e.preventDefault(); return abrirSalvar(); } if (c && k === 'z') { e.preventDefault(); return voltar(e.shiftKey ? 1 : -1); } if (c && k === 'y') { e.preventDefault(); return voltar(1); }
  if (c && k === '0') { e.preventDefault(); return verTudo(); } if (c && (k === '=' || k === '+')) { e.preventDefault(); return zoomEm(1.2); } if (c && k === '-') { e.preventDefault(); return zoomEm(1 / 1.2); }
  if (!noQuadro) return; const u = sel.size === 1 ? [...sel][0] : null, n = u && no(u);
  if (c && k === 'a') { e.preventDefault(); sel = new Set([...doc.nos, ...doc.ligs].map(o => o.id)); montarBarra(); return pintar(); }
  if (c && k === 'd') { e.preventDefault(); return colar(copiarSel(), 30); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return excluir(); } if (e.key === 'Escape') { sel.clear(); fecharTira(); montarBarra(); return pintar(); }
  if (e.key === ' ') { e.preventDefault(); espaco = true; quadro.classList.add('pan'); return; }
  if (e.key === 'Tab' && n?.k === 'cargo' && e.shiftKey) { e.preventDefault(); return incluirCargo(n, orgChefe(doc, u) ? 'par' : 'sub', 'r'); }
  if (e.key === 'Tab' && n && !e.shiftKey) { e.preventDefault(); return proxima(n); } if ((e.key === 'Enter' || e.key === 'F2') && u) { e.preventDefault(); return editar(u); }
  if (SETA_LADO[e.key] && sel.size) { e.preventDefault(); const l = SETA_LADO[e.key]; if (e.altKey && e.shiftKey) { if (n && !FORMAS[n.k].solto) porTeclado(n, l); return; } const p = e.shiftKey ? 20 : 5; const v = VET[l]; arr = {}; prepararMover(); arr.ns.forEach(([o]) => { o.x += v[0] * p; o.y += v[1] * p; }); arr.es.forEach(([o]) => ['a', 'b'].forEach(q => { if (!o[q].n) { o[q] = { x: o[q].x + v[0] * p, y: o[q].y + v[1] * p }; } })); arr = null; return fechar(); }
  if (!c && !e.altKey && e.key.length === 1) { if (n && n.k !== 'imagem') { e.preventDefault(); editar(u); editor.value = e.key; editor.dispatchEvent(new Event('input')); } else if (e.key === '?') abrirAjuda(); }
});
addEventListener('keyup', e => { if (e.key === ' ') { espaco = false; quadro.classList.remove('pan'); } }); addEventListener('blur', () => { espaco = false; quadro.classList.remove('pan'); }); addEventListener('resize', pintar);

// ===== Modelos =====
function montar(passos, ligs, op = {}) { // passos: {id:[forma,texto,cor?]}
  const d = { nos: [], ligs: [] }, ids = {}; (op.raias || []).forEach((t, i) => { const n = novoNo('raiaV', i * 280, 0, { txt: t, w: 280, f: CORES.cinza.f, s: CORES.cinza.s }); d.nos.push(n); });
  let y = 60; for (const [id, [k, txt, c, r]] of Object.entries(passos)) { const n = novoNo(k, r != null ? r * 280 + 60 : 0, y, { txt, ...(c && { f: CORES[c].f, s: CORES[c].s, t: CORES[c].t }) }); caberTexto(n); ids[id] = n.id; d.nos.push(n); y += 120; }
  ligs.forEach(([a, b, t]) => d.ligs.push(novaLig({ n: ids[a] }, { n: ids[b] }, { txt: t || '' }))); organizar(d, op.sentido || 'v'); return d;
}
const MODELOS = {
  vazio: ['Em branco', 'Só a forma de início', () => { const n = novoNo('inicio', 0, 0, { txt: 'Início' }); return { nos: [n], ligs: [] }; }],
  aprovacao: ['Pedido com aprovação', 'Uma decisão e um retorno para correção', () => montar({ i: ['inicio', 'Início', 'verde'], a: ['dados', 'Receber o pedido'], b: ['processo', 'Conferir os dados'], c: ['decisao', 'Está tudo certo?', 'amarelo'], d: ['processo', 'Aprovar o pedido'], e: ['processo', 'Pedir correção'], f: ['documento', 'Enviar a resposta'], g: ['inicio', 'Fim', 'vermelho'] }, [['i', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd', 'Sim'], ['c', 'e', 'Não'], ['e', 'b'], ['d', 'f'], ['f', 'g']])],
  raias: ['Processo entre áreas', 'Raias com o responsável de cada etapa', () => montar({ i: ['inicio', 'Início', 'verde', 0], a: ['processo', 'Abrir a solicitação', null, 0], b: ['processo', 'Analisar a solicitação', null, 1], c: ['decisao', 'Aprovada?', 'amarelo', 1], d: ['processo', 'Executar o serviço', null, 2], e: ['documento', 'Avisar o motivo', null, 0], f: ['processo', 'Confirmar a entrega', null, 0], g: ['inicio', 'Fim', 'vermelho', 0] }, [['i', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd', 'Sim'], ['c', 'e', 'Não'], ['d', 'f'], ['e', 'g'], ['f', 'g']], { raias: ['Solicitante', 'Análise', 'Execução'] })],
  org: ['Organograma', 'Cartões com nome, cargo e foto', () => { const d = { nos: [], ligs: [] }, c = (t, x, y, k) => { const n = novoNo('cargo', x, y, { txt: t, ...(k && { f: CORES[k].f, s: CORES[k].s, t: CORES[k].t }) }); d.nos.push(n); return n.id; }, a = c('Nome\nDiretoria', 0, 0, 'petroleo'), g = ['Nome\nGerência 1', 'Nome\nGerência 2', 'Nome\nGerência 3'].map((t, i) => c(t, i * 220, 130, 'verde')); g.forEach(i => d.ligs.push(ligOrg(a, i))); [[0, 0], [0, 1], [2, 0], [2, 1]].forEach(([p, i]) => d.ligs.push(ligOrg(g[p], c('Nome\nAnalista', p * 220 + i * 100, 260)))); orgArrumar(d); return d; }],
  linha: ['Etapas em sequência', 'Da esquerda para a direita', () => montar({ i: ['inicio', 'Início', 'verde'], a: ['processo', 'Etapa 1'], b: ['processo', 'Etapa 2'], c: ['processo', 'Etapa 3'], g: ['inicio', 'Fim', 'vermelho'] }, [['i', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'g']], { sentido: 'h' })],
};
function criarDoc(nome, d) { if (edit) terminarEdicao(); const id = novoId('d'), usados = new Set(Object.values(base.docs).map(q => q.nome)); let nm = nome; for (let i = 2; usados.has(nm); i++) nm = `${nome} ${i}`; base.docs[id] = { nome: nm, nos: d.nos, ligs: d.ligs, em: Date.now() }; abrirDoc(id); if (doc.nos.length === 1) { sel = new Set([doc.nos[0].id]); cam.y = 110 - doc.nos[0].y; montarBarra(); pintar(); } }
function abrirDoc(id) { if (edit) terminarEdicao(); base.atual = id; const d = base.docs[id]; doc = { nos: d.nos, ligs: d.ligs }; rotas = new Map(); ultFoto = ''; sel.clear(); sobre = sobreLig = plano = null; fecharTira(); hist = [foto()]; hpos = 0; $('#nome').value = d.nome; document.title = d.nome + ' · Criador de Fluxogramas'; montarBarra(); verTudo(); gravar(); }
$('#nome').addEventListener('change', e => { const v = e.target.value.trim() || 'Fluxograma'; e.target.value = v; base.docs[base.atual].nome = v; document.title = v + ' · Criador de Fluxogramas'; guardar(); }); $('#nome').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.target.blur(); quadro.focus(); } });
function posGuia() { const n = doc.nos.length === 1 && !doc.ligs.length && !edit && !arr ? doc.nos[0] : null; const mostra = n && n.k === 'inicio'; guia.hidden = !mostra; if (!mostra) return; const [x, y] = paraTela(n.x + n.w / 2, n.y + n.h); guia.style.left = Math.min(rect().width - 300, x - 145) + 'px'; guia.style.top = y + 46 + 'px'; guia.style.visibility = plano ? 'hidden' : ''; guia.textContent = 'Clique no + azul para incluir a próxima forma. Ou aperte Tab: escreva, Tab, escreva, Tab.'; }

// ===== Janelas =====
function janela(t, corpo) { document.body.append($('#aviso')); dlg.innerHTML = `<div class="cab"><h2>${t}</h2><button class="ico" data-x aria-label="Fechar">${ic('x')}</button></div><div class="corpo">${corpo}</div>`; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); }); dlg.addEventListener('close', () => { document.body.append($('#aviso')); quadro.focus({ preventScroll: true }); });
function baixar(b, nome) { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
const nomeArq = () => ($('#nome').value.trim() || 'Fluxograma').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
const TIPOS = { png: ['Imagem PNG', 'Para colar no PowerPoint, Word ou e-mail'], pdf: ['PDF', 'Para imprimir ou anexar, sem perder qualidade'], html: ['HTML', 'Abre em qualquer navegador, com zoom, e volta a ser editado aqui'], jpg: ['Imagem JPG', 'Arquivo menor, fundo branco'], svg: ['SVG', 'Imagem vetorial para outros programas'] };
const pref = { tipo: 'png', escala: 2, transp: false, titulo: false, folha: 'a4' };
function abrirSalvar() {
  if (edit) terminarEdicao(); if (!doc.nos.length && !doc.ligs.length) return aviso('Inclua uma forma antes de baixar.');
  const opc = () => ({ titulo: pref.titulo ? $('#nome').value : '', fundo: pref.transp && (pref.tipo === 'png' || pref.tipo === 'svg') ? null : '#FFFFFF' });
  janela('Baixar o fluxograma', `<div class="salvar"><form id="fs"><fieldset class="tipos">${Object.entries(TIPOS).map(([k, [n, d]]) => `<label><input type="radio" name="tipo" value="${k}"${pref.tipo === k ? ' checked' : ''}><span>${n}<small>${d}</small></span></label>`).join('')}</fieldset><div id="ops"></div><div class="pe"><button class="bt forte" id="okBaixa">${ic('baixa')}Baixar</button><button type="button" class="bt linha" id="okCopia">Copiar imagem</button></div></form><div class="previa" id="previa"></div></div>`);
  let url; const atual = () => { const t = pref.tipo, img = t === 'png' || t === 'jpg'; $('#okCopia').hidden = t !== 'png';
    $('#ops').innerHTML = (img ? `<label class="campo">Tamanho<select name="escala">${[[1, 'Normal'], [2, 'Grande'], [4, 'Muito grande']].map(([v, n]) => `<option value="${v}"${pref.escala === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : '') + (t === 'pdf' ? `<label class="campo">Página<select name="folha">${[['a4', 'A4'], ['a3', 'A3'], ['ajustar', 'Do tamanho do fluxo']].map(([v, n]) => `<option value="${v}"${pref.folha === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : '') + (t === 'png' || t === 'svg' ? `<label class="campo">Fundo transparente<input type="checkbox" name="transp"${pref.transp ? ' checked' : ''}></label>` : '') + `<label class="campo">Mostrar o nome no topo<input type="checkbox" name="titulo"${pref.titulo ? ' checked' : ''}></label>`;
    URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([svgTexto(doc, opc()).svg], { type: 'image/svg+xml' })); $('#previa').innerHTML = `<img alt="Prévia do arquivo" src="${url}">`; $('#previa').classList.toggle('xadrez', !opc().fundo); };
  const f = $('#fs'); f.addEventListener('change', e => { const x = e.target; pref[x.name] = x.type === 'checkbox' ? x.checked : x.name === 'escala' ? +x.value : x.value; atual(); }); atual();
  $('#okCopia').onclick = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': tela2(opc()).then(c => comoBlob(c, 'image/png')) })]); dlg.close(); aviso('Imagem copiada. Cole com Ctrl+V.'); } catch (x) { console.warn(x); aviso('O navegador não deixou copiar. Use Baixar.'); } };
  const tela2 = o => comoTela(doc, pref.escala, o);
  f.addEventListener('submit', async e => { e.preventDefault(); const t = pref.tipo, o = opc(), n = nomeArq(), bt = $('#okBaixa'); bt.disabled = true; try { let b;
    if (t === 'svg') b = new Blob([svgTexto(doc, o).svg], { type: 'image/svg+xml' }); else if (t === 'html') b = new Blob([htmlTexto(doc, $('#nome').value, o)], { type: 'text/html' }); else if (t === 'pdf') b = await pdfBlob(doc, { folha: pref.folha, titulo: o.titulo }); else b = await comoBlob(await tela2(o), t === 'jpg' ? 'image/jpeg' : 'image/png', .93);
    baixar(b, `${n}.${t}`); dlg.close(); aviso(`${n}.${t} baixado.`); } catch (x) { console.error(x); bt.disabled = false; aviso('Não deu para gerar o arquivo. Tente um tamanho menor.'); } });
}
function abrirFluxos() {
  if (edit) terminarEdicao(); const li = Object.entries(base.docs).sort((a, b) => b[1].em - a[1].em).map(([id, d]) => `<li><button class="abre" data-abre="${id}">${escx(d.nome)}${id === base.atual ? ' (aberto)' : ''}<small>${d.nos.length} ${d.nos.length === 1 ? 'forma' : 'formas'}, alterado em ${new Date(d.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></button><button class="ico" data-dup="${id}" title="Duplicar" aria-label="Duplicar ${escx(d.nome)}">${ic('duplica')}</button><button class="bt perigo" data-exc="${id}" aria-label="Excluir ${escx(d.nome)}">${ic('lixo')}</button></li>`).join('');
  janela('Meus fluxos', `<p>Os fluxos ficam salvos só neste navegador. Para levar a outro computador, baixe em HTML e abra lá.</p><ul class="lista">${li}</ul><div class="pe"><button class="bt linha" data-arq>${ic('abre')}Abrir um HTML baixado</button>${location.protocol.startsWith('http') ? `<button class="bt linha" data-off>${ic('offline')}Baixar o programa para usar sem internet</button>` : ''}</div>`);
}
dlg.addEventListener('click', e => { const q = s => e.target.closest(`[data-${s}]`); let b;
  if ((b = q('abre'))) { abrirDoc(b.dataset.abre); dlg.close(); } else if ((b = q('dup'))) { const d = base.docs[b.dataset.dup]; criarDoc(d.nome + ' (cópia)', normalizar(d)); dlg.close(); }
  else if ((b = q('exc'))) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Excluir mesmo?'; return; } delete base.docs[b.dataset.exc]; const r = Object.entries(base.docs).sort((x, y) => y[1].em - x[1].em); if (!r.length) criarDoc('Meu fluxograma', MODELOS.vazio[2]()); else if (b.dataset.exc === base.atual) abrirDoc(r[0][0]); else gravar(); abrirFluxos(); }
  else if (q('arq')) $('#arq').click(); else if (q('off')) fetch(location.href).then(r => r.ok ? r.blob() : Promise.reject()).then(b2 => { baixar(b2, 'criador-de-fluxogramas.html'); aviso('Programa baixado. Abra o arquivo no navegador.'); }).catch(() => aviso('Não deu para baixar agora. Confira a internet.')); });
async function lerArquivo(f) { try { const t = await f.text(), m = t.match(/<script type="application\/json" id="fluxo-dados">([\s\S]*?)<\/script>/), d = JSON.parse(m ? m[1] : t); if (m) { const novo = {}; for (const [, id, u] of t.matchAll(/data-i="(i[a-z0-9]{3,12})" xlink:href="(data:image\/[^"]+)"/g)) if (!novo[id] && IMG_OK.test(u)) novo[id] = guardarImagem(u); (d.nos || []).forEach(n => { if (n && novo[n.img]) n.img = novo[n.img]; }); } criarDoc(String(d.nome || f.name.replace(/\.\w+$/, '')).slice(0, 80), normalizar(d)); if (dlg.open) dlg.close(); aviso('Fluxo aberto.'); } catch { aviso('Este arquivo não é um fluxo baixado por aqui. Escolha o HTML gerado em Baixar.'); } }
$('#arq').addEventListener('change', e => { if (e.target.files[0]) lerArquivo(e.target.files[0]); e.target.value = ''; }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const im = [...(e.dataTransfer?.files || [])].filter(f => f.type.startsWith('image/')); if (im.length) { const m = paraMundo(e.clientX, e.clientY); im.forEach((f, i) => porImagem(f, [m[0] + i * 40, m[1] + i * 40])); return; } if (e.dataTransfer?.files[0]) lerArquivo(e.dataTransfer.files[0]); });
function abrirAjuda() { if (edit) terminarEdicao(); janela('Atalhos e ajuda', `<dl class="atalhos">${[['+ azul', 'Inclui a próxima forma já ligada. Passe o mouse para escolher outra forma.'], ['Arrastar o +', 'Puxa uma seta até outra forma. Se soltar no vazio, você escolhe a forma nova.'], ['Tab', 'Inclui a próxima forma na direção do fluxo, ou vai até ela'], ['Alt + Shift + setas', 'Inclui a próxima forma naquele lado'], ['Clique duplo ou Enter', 'Escreve na forma ou na seta'], ['Shift + Enter', 'Quebra a linha do texto'], ['Shift + clique', 'Seleciona várias formas. Arrastar no vazio também seleciona.'], ['Setas do teclado', 'Move 5 pontos; com Shift, 20'], ['Ctrl + V', 'Cola uma imagem copiada de qualquer lugar. Com um cargo selecionado, vira a foto dele.'], ['Puxar o canto da seleção', 'Com várias formas selecionadas, muda o tamanho de todas na mesma proporção. Shift deforma livre.'], ['Organograma', 'Tab inclui subordinado; Shift + Tab, um colega. Solte um cartão sobre outro para trocar o superior.'], ['Alt + arrastar', 'Copia a forma'], ['Ctrl + Z / Ctrl + Y', 'Desfaz e refaz'], ['Ctrl + C, V, X, D, A', 'Copia, cola, recorta, duplica, seleciona tudo'], ['Delete', 'Exclui. Se a forma estava no meio, o fluxo se religa.'], ['Espaço + arrastar', 'Move a tela. A roda do mouse também.'], ['Ctrl + roda', 'Aumenta e diminui o zoom'], ['Ctrl + S', 'Abre a janela Baixar']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`); }

// ===== Botões do topo =====
$('#btMenu').onclick = () => { document.body.classList.toggle('semRegua'); pintar(); }; $('#btDesfaz').onclick = () => voltar(-1); $('#btRefaz').onclick = () => voltar(1); $('#btSalva').onclick = abrirSalvar; $('#btFluxos').onclick = abrirFluxos; $('#btAjuda').onclick = abrirAjuda; $('#zMais').onclick = () => zoomEm(1.2); $('#zMenos').onclick = () => zoomEm(1 / 1.2); $('#zTudo').onclick = () => verTudo();
$('#btOrganiza').onclick = e => { if (edit) terminarEdicao(); const org = doc.nos.some(n => n.k === 'cargo'), fl = !org || doc.ligs.some(q => q.t !== 'org' && q.a.n && q.b.n); abrirMenu(e.currentTarget, (org ? `<h3>Organograma</h3>${[['v', 'De cima para baixo', 'Cada nível em uma linha'], ['c', 'Compacto', 'O último nível fica em lista, embaixo do superior'], ['h', 'Da esquerda para a direita', 'Cada nível em uma coluna'], ['l', 'Livre', 'Você posiciona os cartões']].map(([k, n, t]) => `<button class="op${doc.nos.some(q => q.k === 'cargo' && !orgChefe(doc, q.id) && orgSubs(doc, q.id).length && (q.org || 'v') === k) ? ' on' : ''}" data-g="${k}"><span>${n}<small>${t}</small></span></button>`).join('')}` : '') + (fl ? (org ? '<h3>Fluxo</h3>' : '') + `<button class="op" data-o="v"><span>De cima para baixo<small>Alinha e espaça todas as formas</small></span></button><button class="op" data-o="h"><span>Da esquerda para a direita<small>Bom para apresentações</small></span></button>` : ''), x => { const g = x.closest('[data-g]')?.dataset.g; if (g) { fecharMenu(); doc.nos.forEach(n => { if (n.k === 'cargo' && !orgChefe(doc, n.id)) n.org = g; }); fechar(); if (g !== 'l') verTudo(); return; } const o = x.closest('[data-o]')?.dataset.o; if (!o) return; fecharMenu(); if (organizar(doc, o)) { fechar(); verTudo(); aviso(doc.nos.some(ehRaia) ? 'Fluxo organizado na direção das raias.' : 'Fluxo organizado. Ctrl+Z desfaz.'); } else aviso('Ligue pelo menos duas formas para organizar.'); }); };
$('#btNovo').onclick = e => abrirMenu(e.currentTarget, '<h3>Começar com</h3>' + Object.entries(MODELOS).map(([k, [n, d]]) => `<button class="op" data-m="${k}"><span>${n}<small>${d}</small></span></button>`).join('') + '<button class="op" data-m="lista"><span>Organograma por lista<small>Cole do Excel: nome, cargo e superior</small></span></button>', x => { const k = x.closest('[data-m]')?.dataset.m; if (!k) return; fecharMenu(); if (k === 'lista') return abrirLista(); criarDoc(k === 'vazio' ? 'Novo fluxograma' : MODELOS[k][0], MODELOS[k][2]()); quadro.focus(); });

// ===== Início =====
montarRegua(); if (innerWidth < 720) document.body.classList.add('semRegua');
try { const b = JSON.parse(localStorage.getItem(CHAVE)); if (b?.docs) for (const [id, d] of Object.entries(b.docs)) { try { base.docs[id] = { nome: String(d.nome || 'Fluxograma'), em: +d.em || 0, ...normalizar(d) }; } catch { /* ignora o que não dá para ler */ } } if (b && base.docs[b.atual]) base.atual = b.atual; } catch { /* sem dados salvos */ }
carregarImagens(new Set(Object.values(base.docs).flatMap(d => d.nos.map(n => n.img).filter(Boolean)))).then(() => { ultFoto = ''; pintar(); });
const primeiro = base.atual || Object.keys(base.docs)[0]; if (primeiro) abrirDoc(primeiro); else criarDoc('Meu fluxograma', MODELOS.vazio[2]());
quadro.focus({ preventScroll: true });
// O foco é controlado pelo programa: no toque, o navegador tiraria o cursor do texto recém-aberto
for (const s of [quadro, tira, $('#furos')]) s.addEventListener('mousedown', e => e.preventDefault());
