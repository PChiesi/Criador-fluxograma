const fs=require('fs'),os=require('os'),path=require('path');require('./apoio.js')(async({p,w,pos,cl,k,t,shot,st,c})=>{const log=(n,v,x='')=>console.log(v?'ok ':(process.exitCode=1,'XX '),n,x),tmp=n=>path.join(os.tmpdir(),n);
await c.grantPermissions(['clipboard-read','clipboard-write']);
// imagem do sistema: copia um PNG com fundo transparente e cola
const copiaPng=()=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=800;c.height=500;const x=c.getContext('2d');x.fillStyle='#e60';x.beginPath();x.ellipse(400,250,390,240,0,0,7);x.fill();x.fillStyle='#fff';x.font='90px Arial';x.fillText('LOGO',270,280);await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise(r=>c.toBlob(r))})])});
await k('Escape');await copiaPng();await p.mouse.move(1000,450);await k('Control+v');await w(300);let s=await st(),im=s.nos.find(n=>n.k=='imagem');log('cola imagem',im&&Math.abs(im.w/im.h-1.6)<.02&&s.sel[0]==im.id);
// proporção ao puxar o canto
let a=await pos('[data-alca=se]');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]-100,a[1]-20,{steps:4});await p.mouse.up();await w();im=(await st()).nos.find(n=>n.k=='imagem');log('imagem proporcional',Math.abs(im.w/im.h-1.6)<.06,im.w+'x'+im.h);
// copiar e colar formas internas
await k('Control+c');await w(50);await k('Control+v');await w(100);s=await st();log('copia figura interna',s.nos.filter(n=>n.k=='imagem').length==2);await k('Control+z');
// + na imagem liga
await cl(`[data-no=${im.id}]`);await cl('[data-mais=b]');await t('Depois da figura');await k('Escape');await w();s=await st();log('liga figura',s.ligs.some(e=>e.a.n==im.id));
// grupo
await k('Control+a');await w(80);await shot('i1');const antes=(await st()).nos;a=await pos('[data-alcag=se] rect:last-child');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]-90,a[1]-120,{steps:5});await w();await shot('i2');await p.mouse.up();await w();let dep=(await st()).nos;const e0=dep[0].w/antes[0].w;log('grupo proporcional',e0<.95&&dep.every((n,i)=>Math.abs(n.w/antes[i].w-e0)<.01&&Math.abs(n.h/antes[i].h-e0)<.02&&Math.abs((n.x-dep[0].x)-(antes[i].x-antes[0].x)*e0)<2),e0.toFixed(2));
await k('Control+z');await w();log('desfaz grupo',Math.abs((await st()).nos[0].w-antes[0].w)<.1);
await k('Control+a');await cl('[data-b=igual]');dep=(await st()).nos;log('mesmo tamanho',new Set(dep.filter(n=>n.k!='imagem').map(n=>n.w+'x'+n.h)).size==1);await k('Control+z');
// seleção múltipla sem Shift
await k('Escape');await cl('#btVarias');const ids=(await st()).nos.map(n=>n.id);await cl(`[data-no=${ids[0]}]`);await cl(`[data-no=${ids[2]}]`);log('selecionar várias',(await st()).sel.length==2);await cl('#btVarias');
// recarrega e exporta
await p.reload();await w(400);log('imagem volta ao reabrir',await p.evaluate(()=>imgs.size==1&&document.querySelectorAll('#mundo image').length==1));
for(const tp of ['pdf','html','png','svg']){await k('Control+s');await p.check(`[value=${tp}]`);const [d]=await Promise.all([p.waitForEvent('download'),p.click('#okBaixa')]);await d.saveAs(tmp('img.'+tp));await w(60)}
await p.evaluate(()=>{imgs.clear();return noBanco('readwrite',s=>s.clear())});await p.setInputFiles('#arq',tmp('img.html'));await w(300);log('HTML traz a imagem',await p.evaluate(()=>imgs.size==1&&imgs.has(doc.nos.find(n=>n.k=='imagem').img)));await shot('i3');
await p.setInputFiles('#arqImg',tmp('img.png'));await w(300);log('escolhe do aparelho',(await st()).nos.filter(n=>n.k=='imagem').length==2);
// arquivo hostil
fs.writeFileSync(tmp('mau2.json'),JSON.stringify({nos:[{k:'imagem',img:'"><script>'},{k:'cargo',id:'a',img:'x" onload="1'},{k:'cargo',id:'b'}],ligs:[{a:{n:'a'},b:{n:'b'},t:'org'},{a:{n:'b'},b:{n:'a'},t:'org'}]}));await p.setInputFiles('#arq',tmp('mau2.json'));await w(100);s=await st();log('sanitiza',s.nos.every(n=>!n.img)&&s.ligs.length==1);
})
