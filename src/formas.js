'use strict';
// ===== Formas: cada desenho usa só M, L, C e Z, para servir ao SVG e ao PDF =====
const K = 0.5523;
const f1 = v => Math.round(v * 100) / 100;
const M = (x, y) => `M${f1(x)} ${f1(y)}`, L = (x, y) => `L${f1(x)} ${f1(y)}`;
const C = (a, b, c, d, e, f) => `C${f1(a)} ${f1(b)} ${f1(c)} ${f1(d)} ${f1(e)} ${f1(f)}`;
const poli = (...p) => p.map((q, i) => (i ? L : M)(q[0], q[1])).join('') + 'Z';
const elipse = (cx, cy, rx, ry) => M(cx + rx, cy) + C(cx + rx, cy + ry * K, cx + rx * K, cy + ry, cx, cy + ry) +
  C(cx - rx * K, cy + ry, cx - rx, cy + ry * K, cx - rx, cy) + C(cx - rx, cy - ry * K, cx - rx * K, cy - ry, cx, cy - ry) +
  C(cx + rx * K, cy - ry, cx + rx, cy - ry * K, cx + rx, cy) + 'Z';
const arred = (w, h, r, x = 0, y = 0) => {
  r = Math.min(r, w / 2, h / 2); const k = r * (1 - K);
  return M(x + r, y) + L(x + w - r, y) + C(x + w - k, y, x + w, y + k, x + w, y + r) + L(x + w, y + h - r) +
    C(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h) + L(x + r, y + h) + C(x + k, y + h, x, y + h - k, x, y + h - r) +
    L(x, y + r) + C(x, y + k, x + k, y, x + r, y) + 'Z';
};
const onda = (w, h, x = 0, y = 0) => { const a = Math.min(h * 0.16, 16);
  return M(x, y) + L(x + w, y) + L(x + w, y + h - a) + C(x + w * 0.72, y + h - a * 2.9, x + w * 0.4, y + h + a * 1.7, x, y + h - a * 0.6) + 'Z'; };
const incl = (w, h) => Math.min(w * 0.16, h * 0.4);
const LAPIS = { fill: false };

// d(w,h) devolve [[caminho, opções]]; txt = área do texto [esq, topo, dir, base] em fração do tamanho
const FORMAS = {
  inicio:     { nome: 'Início / Fim', w: 150, h: 52, d: (w, h) => [[arred(w, h, h / 2)]], txt: [.1, .06, .1, .06] },
  processo:   { nome: 'Processo', w: 160, h: 64, d: (w, h) => [[arred(w, h, 4)]], txt: [.06, .08, .06, .08] },
  decisao:    { nome: 'Decisão', w: 170, h: 100, d: (w, h) => [[poli([w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2])]], txt: [.2, .24, .2, .24] },
  dados:      { nome: 'Entrada / Saída', w: 170, h: 64, d: (w, h) => { const s = incl(w, h); return [[poli([s, 0], [w, 0], [w - s, h], [0, h])]]; }, txt: [.15, .08, .15, .08] },
  documento:  { nome: 'Documento', w: 160, h: 76, d: (w, h) => [[onda(w, h)]], txt: [.06, .06, .06, .26] },
  documentos: { nome: 'Vários documentos', w: 170, h: 88, d: (w, h) => [[onda(w - 16, h - 16, 16, 0)], [onda(w - 16, h - 16, 8, 8)], [onda(w - 16, h - 16, 0, 16)]], txt: [.05, .24, .15, .22] },
  subprocesso:{ nome: 'Subprocesso', w: 170, h: 64, d: (w, h) => [[arred(w, h, 3)], [M(12, 0) + L(12, h) + M(w - 12, 0) + L(w - 12, h), LAPIS]], txt: [.11, .08, .11, .08] },
  banco:      { nome: 'Banco de dados', w: 130, h: 88, d: (w, h) => { const r = Math.min(h * .15, 16), k = r * K, x = w / 2;
      return [[M(0, r) + C(0, r - k, x - x * K, 0, x, 0) + C(x + x * K, 0, w, r - k, w, r) + L(w, h - r) + C(w, h - r + k, x + x * K, h, x, h) + C(x - x * K, h, 0, h - r + k, 0, h - r) + 'Z'],
        [M(0, r) + C(0, r + k, x - x * K, 2 * r, x, 2 * r) + C(x + x * K, 2 * r, w, r + k, w, r), LAPIS]]; }, txt: [.07, .34, .07, .14] },
  manual:     { nome: 'Entrada manual', w: 160, h: 72, d: (w, h) => [[poli([0, h * .26], [w, 0], [w, h], [0, h])]], txt: [.06, .26, .06, .06] },
  operacao:   { nome: 'Operação manual', w: 170, h: 64, d: (w, h) => { const s = incl(w, h); return [[poli([0, 0], [w, 0], [w - s, h], [s, h])]]; }, txt: [.15, .08, .15, .08] },
  preparo:    { nome: 'Preparação', w: 170, h: 64, d: (w, h) => { const s = incl(w, h); return [[poli([s, 0], [w - s, 0], [w, h / 2], [w - s, h], [s, h], [0, h / 2])]]; }, txt: [.13, .08, .13, .08] },
  espera:     { nome: 'Espera', w: 150, h: 64, d: (w, h) => { const r = Math.min(h / 2, w / 2), k = r * K, x = w - r, m = h / 2;
      return [[M(0, 0) + L(x, 0) + C(x + k, 0, w, m - m * K, w, m) + C(w, m + m * K, x + k, h, x, h) + L(0, h) + 'Z']]; }, txt: [.06, .08, .14, .08] },
  exibicao:   { nome: 'Exibição', w: 170, h: 64, d: (w, h) => { const s = incl(w, h), r = Math.min(h * .45, w * .2), m = h / 2;
      return [[M(s, 0) + L(w - r, 0) + C(w - r * .35, 0, w, m * .5, w, m) + C(w, m * 1.5, w - r * .35, h, w - r, h) + L(s, h) + L(0, m) + 'Z']]; }, txt: [.14, .08, .14, .08] },
  arquivado:  { nome: 'Dados guardados', w: 160, h: 64, d: (w, h) => { const r = Math.min(14, w * .12), m = h / 2, q = m * K;
      return [[M(r, 0) + L(w, 0) + C(w - r * K, 0, w - r, m - q, w - r, m) + C(w - r, m + q, w - r * K, h, w, h) + L(r, h) + C(r - r * K, h, 0, m + q, 0, m) + C(0, m - q, r - r * K, 0, r, 0) + 'Z']]; }, txt: [.09, .08, .12, .08] },
  conector:   { nome: 'Conector', w: 48, h: 48, d: (w, h) => [[elipse(w / 2, h / 2, w / 2, h / 2)]], txt: [.12, .15, .12, .15] },
  pagina:     { nome: 'Outra página', w: 64, h: 64, d: (w, h) => [[poli([0, 0], [w, 0], [w, h * .62], [w / 2, h], [0, h * .62])]], txt: [.08, .06, .08, .34] },

  cargo:      { nome: 'Cargo', w: 190, h: 72, d: (w, h) => [[arred(w, h, 8)]], txt: [.05, .1, .05, .1] },
  imagem:     { nome: 'Imagem', w: 240, h: 160, d: (w, h) => [[poli([0, 0], [w, 0], [w, h], [0, h]), { invisivel: true }]], txt: [0, 0, 0, 0] },
  elipse:     { nome: 'Elipse', w: 150, h: 84, d: (w, h) => [[elipse(w / 2, h / 2, w / 2, h / 2)]], txt: [.15, .17, .15, .17] },
  redondo:    { nome: 'Cantos redondos', w: 160, h: 64, d: (w, h) => [[arred(w, h, 16)]], txt: [.07, .08, .07, .08] },
  triangulo:  { nome: 'Triângulo', w: 120, h: 100, d: (w, h) => [[poli([w / 2, 0], [w, h], [0, h])]], txt: [.25, .48, .25, .06] },
  nuvem:      { nome: 'Nuvem', w: 160, h: 96, d: (w, h) => [[M(w * .24, h * .9) + C(w * .02, h * .92, -w * .04, h * .55, w * .15, h * .47) + C(w * .1, h * .15, w * .36, h * .05, w * .45, h * .2) +
      C(w * .56, -h * .06, w * .87, h * .02, w * .84, h * .36) + C(w * 1.04, h * .42, w * 1.03, h * .9, w * .79, h * .9) + 'Z']], txt: [.17, .32, .17, .16] },
  pessoa:     { nome: 'Pessoa', w: 70, h: 84, d: (w, h) => { const r = Math.min(w, h) * .23, y = h * .56;
      return [[elipse(w / 2, r + 1, r, r)], [M(0, h) + C(0, y - h * .02, w * .22, y, w / 2, y) + C(w * .78, y, w, y - h * .02, w, h) + 'Z']]; }, txt: [.08, .68, .08, .02] },
  nota:       { nome: 'Nota', w: 150, h: 90, cor: 'amarelo', d: (w, h) => { const c = 18; return [[poli([0, 0], [w, 0], [w, h - c], [w - c, h], [0, h])], [M(w, h - c) + L(w - c, h - c) + L(w - c, h), LAPIS]]; }, txt: [.07, .08, .07, .14] },
  texto:      { nome: 'Texto livre', w: 160, h: 36, solto: true, d: (w, h) => [[arred(w, h, 2), { invisivel: true }]], txt: [.02, .05, .02, .05] },

  setaD:      { nome: 'Direita', w: 140, h: 70, d: (w, h) => { const p = Math.min(h * .5, w * .45); return [[poli([0, h * .22], [w - p, h * .22], [w - p, 0], [w, h / 2], [w - p, h], [w - p, h * .78], [0, h * .78])]]; }, txt: [.05, .25, .2, .25] },
  setaE:      { nome: 'Esquerda', w: 140, h: 70, d: (w, h) => { const p = Math.min(h * .5, w * .45); return [[poli([w, h * .22], [p, h * .22], [p, 0], [0, h / 2], [p, h], [p, h * .78], [w, h * .78])]]; }, txt: [.2, .25, .05, .25] },
  setaC:      { nome: 'Cima', w: 84, h: 110, d: (w, h) => { const p = Math.min(w * .5, h * .45); return [[poli([w * .22, h], [w * .22, p], [0, p], [w / 2, 0], [w, p], [w * .78, p], [w * .78, h])]]; }, txt: [.25, .3, .25, .05] },
  setaB:      { nome: 'Baixo', w: 84, h: 110, d: (w, h) => { const p = h - Math.min(w * .5, h * .45); return [[poli([w * .22, 0], [w * .22, p], [0, p], [w / 2, h], [w, p], [w * .78, p], [w * .78, 0])]]; }, txt: [.25, .05, .25, .3] },
  setaH:      { nome: 'Dois lados', w: 150, h: 70, d: (w, h) => { const p = Math.min(h * .5, w * .3); return [[poli([0, h / 2], [p, 0], [p, h * .22], [w - p, h * .22], [w - p, 0], [w, h / 2], [w - p, h], [w - p, h * .78], [p, h * .78], [p, h])]]; }, txt: [.2, .25, .2, .25] },
  setaV:      { nome: 'Cima e baixo', w: 84, h: 130, d: (w, h) => { const p = Math.min(w * .5, h * .3); return [[poli([w / 2, 0], [w, p], [w * .78, p], [w * .78, h - p], [w, h - p], [w / 2, h], [0, h - p], [w * .22, h - p], [w * .22, p], [0, p])]]; }, txt: [.25, .22, .25, .22] },

  raiaH:      { nome: 'Raia deitada', w: 900, h: 180, raia: 'h', d: (w, h) => [[poli([0, 0], [w, 0], [w, h], [0, h])], [poli([0, 0], [36, 0], [36, h], [0, h]), { faixa: true }]], txt: [0, 0, 0, 0] },
  raiaV:      { nome: 'Raia em pé', w: 260, h: 700, raia: 'v', d: (w, h) => [[poli([0, 0], [w, 0], [w, h], [0, h])], [poli([0, 0], [w, 0], [w, 36], [0, 36]), { faixa: true }]], txt: [0, 0, 0, 0] },
};
const GRUPOS = [
  ['Fluxo', ['inicio', 'processo', 'decisao', 'dados', 'documento', 'documentos', 'subprocesso', 'banco', 'manual', 'operacao', 'preparo', 'espera', 'exibicao', 'arquivado', 'conector', 'pagina']],
  ['Apoio', ['cargo', 'imagem', 'texto', 'nota', 'pessoa', 'redondo', 'elipse', 'triangulo', 'nuvem', 'raiaH', 'raiaV']],
  ['Setas largas', ['setaD', 'setaE', 'setaC', 'setaB', 'setaH', 'setaV']],
];
const RAPIDAS = ['processo', 'decisao', 'dados', 'documento', 'subprocesso', 'banco', 'inicio'];

// Setas de ligação do menu: v = vetor desenhado
const SETAS = {
  direita:  { nome: 'Direita', v: [130, 0], lado: 'r' },
  esquerda: { nome: 'Esquerda', v: [-130, 0], lado: 'l' },
  cima:     { nome: 'Cima', v: [0, -110], lado: 't' },
  baixo:    { nome: 'Baixo', v: [0, 110], lado: 'b' },
  duplaH:   { nome: 'Dois lados', v: [130, 0], lado: 'r', cs: true },
  duplaV:   { nome: 'Cima e baixo', v: [0, 110], lado: 'b', cs: true },
  sobe:     { nome: 'Diagonal, sobe', v: [110, -80], t: 'straight', lado: 'r' },
  desce:    { nome: 'Diagonal, desce', v: [110, 80], t: 'straight', lado: 'r' },
  dobra:    { nome: 'Com dobra', v: [110, 90], lado: 'r' },
  curva:    { nome: 'Curva', v: [120, 80], t: 'curve', lado: 'r' },
  tracejada:{ nome: 'Tracejada', v: [130, 0], lado: 'r', dash: 1 },
  linha:    { nome: 'Sem ponta', v: [130, 0], lado: 'r', ce: false },
};

const CORES = {
  branco:  { nome: 'Branco', f: '#FFFFFF', s: '#33424A', t: '#1B262B' },
  cinza:   { nome: 'Cinza', f: '#E9EDEF', s: '#64757E', t: '#1B262B' },
  azul:    { nome: 'Azul', f: '#DCE8FC', s: '#2B5BD7', t: '#14306F' },
  verde:   { nome: 'Verde', f: '#D9F0E2', s: '#23794F', t: '#114029' },
  amarelo: { nome: 'Amarelo', f: '#FFF1BF', s: '#A87A00', t: '#4F3A00' },
  laranja: { nome: 'Laranja', f: '#FFE2CC', s: '#C2560C', t: '#5E2803' },
  vermelho:{ nome: 'Vermelho', f: '#FCDDDD', s: '#C22F36', t: '#661419' },
  roxo:    { nome: 'Roxo', f: '#EADFFA', s: '#7441BC', t: '#3A1C68' },
  petroleo:{ nome: 'Petróleo', f: '#17453B', s: '#17453B', t: '#FFFFFF' },
  marinho: { nome: 'Marinho', f: '#1D3461', s: '#1D3461', t: '#FFFFFF' },
};
