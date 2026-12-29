// Junta src/ em um único index.html, que funciona sozinho e sem internet
import { readFileSync as ler, writeFileSync as gravar } from 'node:fs';
const s = n => ler(new URL('src/' + n, import.meta.url), 'utf8');
const fontes = [400, 500, 600].map(p => `@font-face{font-family:Barlow;font-weight:${p};font-display:swap;src:url(data:font/woff2;base64,${ler(new URL(`src/barlow-latin-${p}-normal.woff2`, import.meta.url)).toString('base64')}) format("woff2")}`).join('\n');
let h = s('modelo.html');
for (const [m, v] of Object.entries({ '/*ESTILO*/': fontes + '\n' + s('estilo.css'), '/*FORMAS*/': s('formas.js'), '/*NUCLEO*/': s('nucleo.js'), '/*IMAGENS*/': s('imagens.js'), '/*ORGANOGRAMA*/': s('organograma.js'), '/*EXPORTAR*/': s('exportar.js'), '/*APP*/': s('app.js') })) h = h.replace(m, () => m === '/*ESTILO*/' ? v : v.replace(/<\/script/g, '<\\/script'));
gravar(new URL('index.html', import.meta.url), h);
console.log('index.html', Math.round(h.length / 1024), 'KB');
