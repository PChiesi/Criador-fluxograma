'use strict';
// ===== Exportar =====
function svgTexto(doc, { margem = 24, fundo = '#FFFFFF', titulo = '' } = {}) {
  const { lista, rotas } = cena(doc), l = limites(doc, rotas), topo = titulo ? 44 : 0;
  const lt = titulo ? larguraTexto(titulo, 22, true) : 0, w = Math.ceil(Math.max(l.w, lt) + margem * 2), h = Math.ceil(l.h + margem * 2 + topo), x = l.x - margem, y = l.y - margem - topo;
  if (titulo) lista.push({ x: 0, y: 0, prim: [{ txt: titulo, x: x + margem + lt / 2, y: y + margem + 11, tam: 22, neg: true, cor: '#1B262B' }] });
  if (!fundo) lista.forEach(g => g.prim.forEach(p => { if (p.fundoRotulo) p.fill = '#FFFFFF'; }));
  const corpo = lista.filter(g => g.prim.length).map(g => `<g transform="translate(${f1(g.x)} ${f1(g.y)})">${g.prim.filter(p => !p.alvo).map(svgPrim).join('')}</g>`).join('\n');
  return { w, h, x, y, lista, svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${f1(x)} ${f1(y)} ${w} ${h}" font-family="${escx(FONTE)}">${fundo ? `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" fill="${fundo}"/>` : ''}\n${corpo}\n</svg>`.replace(/ data-(alvo|corpo)="1"/g, '') };
}
async function comoTela(doc, escala, op) {
  const s = svgTexto(doc, op), url = URL.createObjectURL(new Blob([s.svg], { type: 'image/svg+xml' })), im = new Image();
  try { await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('imagem')); im.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  const e = Math.min(escala, 12000 / s.w, 12000 / s.h, Math.sqrt(1e8 / (s.w * s.h))), c = document.createElement('canvas'); c.width = Math.round(s.w * e); c.height = Math.round(s.h * e);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.escala = e; return c;
}
const comoBlob = (c, tipo, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), tipo, q));

// PDF vetorial próprio: as fontes padrão Helvetica têm as mesmas medidas da Arial
const CP = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const winansi = t => { let s = ''; for (const ch of t) { const c = CP[ch] || ch.codePointAt(0); if (c > 255 || (c > 126 && c < 160 && !CP[ch]) || c < 32) return null; s += c < 32 || c > 126 || '()\\'.includes(ch) ? '\\' + c.toString(8).padStart(3, '0') : ch; } return s; };
async function pdfBlob(doc, { folha = 'a4', margem = 24, titulo = '' } = {}) {
  const s = svgTexto(doc, { margem, titulo }), pt = .75; let W = s.w * pt, H = s.h * pt, e = pt, ox = 0, oy = 0;
  if (folha !== 'ajustar') { const [a, b] = folha === 'a3' ? [841.89, 1190.55] : [595.28, 841.89]; [W, H] = s.w > s.h ? [b, a] : [a, b]; e = Math.min(1, (W - 24) / s.w, (H - 24) / s.h); ox = (W - s.w * e) / 2; oy = (H - s.h * e) / 2; }
  const rgb = c => [1, 3, 5].map(i => f1(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
  const vetor = s.lista.every(g => g.prim.every(p => p.txt == null || winansi(p.txt) != null)); let ops; const fotos = [], usadas = new Map();
  const pondo = async (c, furo) => { const f = { w: c.width, h: c.height, b: new Uint8Array(await (await comoBlob(c, 'image/jpeg', .93)).arrayBuffer()) }; if (furo) f.m = furo; return fotos.push(f) - 1; };
  if (vetor) {
    for (const p of s.lista.flatMap(g => g.prim)) if (p.img && !usadas.has(p.img)) { let k = -1; if (imgs.has(p.img)) { const im = await carregar(imgs.get(p.img)), c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); let m = null;
      if (temFuro(cx, w, h)) { const d = cx.getImageData(0, 0, w, h), a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) { a[i] = d.data[i * 4 + 3]; if (!a[i]) d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = 255; } cx.putImageData(d, 0, 0); m = new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } k = await pondo(c, m); } usadas.set(p.img, k); }
    ops = `q ${e.toFixed(5)} 0 0 ${(-e).toFixed(5)} ${f1(ox - s.x * e)} ${f1(H - oy + s.y * e)} cm 1 j\n`;
    for (const g of s.lista) for (const p of g.prim) {
      if (p.alvo) continue;
      if (p.img) { const k = usadas.get(p.img); if (k >= 0) ops += `q ${f1(p.w)} 0 0 ${f1(-p.h)} ${f1(g.x + p.x)} ${f1(g.y + p.y + p.h)} cm /I${k} Do Q\n`; continue; }
      if (p.txt != null) { const lw = larguraTexto(p.txt, p.tam, p.neg), by = p.tam * .35, X = g.x + p.x, Y = g.y + p.y;
        ops += `BT ${rgb(p.cor)} rg /F${p.neg ? 2 : 1} ${p.tam} Tf ${p.gira ? `0 -1 -1 0 ${f1(X + by)} ${f1(Y + lw / 2)}` : `1 0 0 -1 ${f1(X - lw / 2)} ${f1(Y + by)}`} Tm (${winansi(p.txt)}) Tj ET\n`; continue; }
      const d = p.d.replace(/([MLCZ])([^MLCZ]*)/g, (_, c, v) => { const n = v.trim().split(/\s+/).filter(Boolean).map((q, i) => f1(+q + (i % 2 ? g.y : g.x))).join(' '); return c === 'Z' ? 'h ' : `${n} ${{ M: 'm', L: 'l', C: 'c' }[c]} `; });
      ops += (p.fill ? rgb(p.fill) + ' rg ' : '') + (p.stroke ? `${rgb(p.stroke)} RG ${p.sw} w ${p.dash ? `0 J [${p.dash.join(' ')}] 0 d ` : '1 J [] 0 d '}` : '') + d + (p.fill && p.stroke ? 'B' : p.fill ? 'f' : p.stroke ? 'S' : 'n') + '\n';
    }
    ops += 'Q';
  } else { // texto com emoji ou outro alfabeto: vai como imagem em alta resolução
    await pondo(await comoTela(doc, 3, { margem, titulo }));
    ops = `q ${f1(s.w * e)} 0 0 ${f1(s.h * e)} ${f1(ox)} ${f1(H - oy - s.h * e)} cm /I0 Do Q`;
  }
  const enc = t => Uint8Array.from(t, c => c.charCodeAt(0) & 255), partes = [], pos = []; let tam = 0; const poe = b => { b = typeof b === 'string' ? enc(b) : b; partes.push(b); tam += b.length; };
  const obj = (n, t, b) => { pos[n] = tam; poe(`${n} 0 obj\n${t}`); if (b) { poe('\nstream\n'); poe(b); poe('\nendstream'); } poe('\nendobj\n'); };
  poe('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f1(W)} ${f1(H)}]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>${fotos.length ? `/XObject<<${fotos.map((_, i) => `/I${i} ${7 + i * 2} 0 R`).join('')}>>` : ''}>>>>`);
  const cont = enc(ops); obj(4, `<</Length ${cont.length}>>`, cont);
  obj(5, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'); obj(6, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
  fotos.forEach((f, i) => { const t = `/Type/XObject/Subtype/Image/Width ${f.w}/Height ${f.h}/BitsPerComponent 8`; obj(7 + i * 2, `<<${t}/ColorSpace/DeviceRGB/Filter/DCTDecode${f.m ? `/SMask ${8 + i * 2} 0 R` : ''}/Length ${f.b.length}>>`, f.b);
    if (f.m) obj(8 + i * 2, `<<${t}/ColorSpace/DeviceGray/Filter/FlateDecode/Length ${f.m.length}>>`, f.m); else obj(8 + i * 2, 'null'); });
  const ini = tam, N = pos.length; poe(`xref\n0 ${N}\n0000000000 65535 f \n${pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${ini}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}
// Página que abre em qualquer navegador, com zoom, e que o programa consegue reabrir para editar
function htmlTexto(doc, nome, op) {
  const s = svgTexto(doc, op).svg, dados = JSON.stringify({ app: 'fluxogramas', v: 1, nome, nos: doc.nos, ligs: doc.ligs }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escx(nome)}</title>
<style>html,body{margin:0;height:100%;background:#fff;font-family:Arial,sans-serif;color:#1b262b}#v{position:fixed;inset:0;overflow:hidden;cursor:grab;touch-action:none}#v:active{cursor:grabbing}#v svg{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none}
#b{position:fixed;right:16px;bottom:16px;display:flex;gap:4px;background:#fff;border:1px solid #c3ced3;border-radius:8px;padding:4px}#b button{font:inherit;font-size:15px;min-width:38px;height:36px;border:0;background:none;border-radius:5px;cursor:pointer;color:inherit}#b button:hover{background:#e9edef}
@media print{#b{display:none}#v{position:static;overflow:visible}#v svg{position:static;transform:none!important;width:100%;height:auto;max-height:95vh}}</style></head>
<body><div id="v">${s}</div><div id="b"><button id="m" aria-label="Diminuir">−</button><button id="t">Ver tudo</button><button id="p" aria-label="Aumentar">+</button></div>
<script type="application/json" id="fluxo-dados">${dados}</script>
<script>(function(){var v=document.getElementById('v'),s=v.querySelector('svg'),W=+s.getAttribute('width'),H=+s.getAttribute('height'),z=1,x=0,y=0,P=new Map(),d=0;
function a(){s.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'}function f(){z=Math.min(1.5,innerWidth/W,innerHeight/H);x=(innerWidth-W*z)/2;y=(innerHeight-H*z)/2;a()}
function g(k,cx,cy){var n=Math.min(6,Math.max(.05,z*k));x=cx-(cx-x)*n/z;y=cy-(cy-y)*n/z;z=n;a()}
v.addEventListener('wheel',function(e){e.preventDefault();g(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
v.addEventListener('pointerdown',function(e){v.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);d=0});
v.addEventListener('pointermove',function(e){var o=P.get(e.pointerId);if(!o)return;if(P.size==1){x+=e.clientX-o[0];y+=e.clientY-o[1];a()}P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size==2){var q=Array.from(P.values()),n=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);if(d)g(n/d,(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2);d=n}});
['pointerup','pointercancel'].forEach(function(t){v.addEventListener(t,function(e){P.delete(e.pointerId);d=0})});
document.getElementById('p').onclick=function(){g(1.25,innerWidth/2,innerHeight/2)};document.getElementById('m').onclick=function(){g(.8,innerWidth/2,innerHeight/2)};document.getElementById('t').onclick=f;addEventListener('resize',f);f()})()</script></body></html>`;
}
