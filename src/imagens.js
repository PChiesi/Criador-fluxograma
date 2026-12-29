'use strict';
// ===== Imagens: ficam no IndexedDB do navegador; as formas guardam só o código da imagem =====
const imgs = new Map(), IMG_OK = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/, IMG_ID = /^i[a-z0-9]{3,12}$/;
let bancoImg = null;
const abrirBanco = () => bancoImg || (bancoImg = new Promise((ok, no) => { const p = indexedDB.open('criador-de-fluxogramas', 1); p.onupgradeneeded = () => p.result.createObjectStore('imagens'); p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); }));
async function noBanco(modo, f) { const b = await abrirBanco(); return new Promise((ok, no) => { const t = b.transaction('imagens', modo), r = f(t.objectStore('imagens')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); }
function guardarImagem(url, id) { id = id || novoId('i'); imgs.set(id, url); noBanco('readwrite', s => s.put(url, id)).catch(() => aviso('O navegador não deixou guardar a imagem. Baixe o fluxo em HTML para não perder.')); return id; }
async function carregarImagens(usadas) { // traz as imagens dos fluxos salvos e apaga as que ninguém usa mais
  try { const ids = await noBanco('readonly', s => s.getAllKeys()); for (const id of ids) { if (usadas.has(id)) { const u = await noBanco('readonly', s => s.get(id)); if (IMG_OK.test(u)) imgs.set(id, u); } else if (!imgs.has(id)) await noBanco('readwrite', s => s.delete(id)); } } catch { /* sem banco: segue sem imagens */ }
}
const carregar = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('imagem')); im.src = src; });
const temFuro = (cx, w, h) => { const d = cx.getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; };
// Reduz a imagem para não pesar; "redonda" recorta a foto do cartão
async function prepararImagem(blob, redonda) {
  const u = URL.createObjectURL(blob); try {
    const im = await carregar(u), w0 = im.naturalWidth || 300, h0 = im.naturalHeight || 200, c = document.createElement('canvas'), cx = c.getContext('2d', { willReadFrequently: true });
    if (redonda) { const l = Math.min(w0, h0); c.width = c.height = 200; cx.beginPath(); cx.arc(100, 100, 100, 0, 7); cx.clip(); cx.drawImage(im, (w0 - l) / 2, (h0 - l) / 2.6, l, l, 0, 0, 200, 200); return { url: c.toDataURL('image/png'), w: 200, h: 200 }; }
    const e = Math.min(1, 1600 / Math.max(w0, h0)); c.width = Math.max(1, Math.round(w0 * e)); c.height = Math.max(1, Math.round(h0 * e)); cx.drawImage(im, 0, 0, c.width, c.height);
    let url = c.toDataURL('image/png'); if (url.length > 400000 && !temFuro(cx, c.width, c.height)) url = c.toDataURL('image/jpeg', .88); return { url, w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(u); }
}
