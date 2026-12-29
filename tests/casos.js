const fs=require('fs');require('./apoio.js')(async({p,w,pos,ir,cl,k,t,shot,st,c})=>{const log=(n,v,x='')=>console.log(v?'ok ':(process.exitCode=1,'XX '),n,x);
await k('Tab');await t('C');await k('Escape');await w();await cl('#furos [data-k=inicio]');await k('Escape');await w();let s=await st();log('clique liga Fim',s.ligs.length==2&&s.nos[2].txt=='Fim');
await p.evaluate(()=>{const d=novoNo('decisao',600,400,{txt:'Ok?'}),a=novoNo('processo',605,100,{txt:'Topo'}),b=novoNo('processo',605,250,{txt:'Meio'});doc.nos=[a,b,d];doc.ligs=[novaLig({n:a.id},{n:b.id}),novaLig({n:b.id},{n:d.id}),novaLig({n:d.id},{n:a.id},{txt:'Não'})];sel.clear();fechar();verTudo()});await w(150);await shot('b1');
for(const n of ['Fluxo teste','Processo entre áreas']){await p.fill('#nome',n);await p.keyboard.press('Enter');await k('Control+s');await p.check('[value=pdf]');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#okBaixa')]);console.log('nome:',d.suggestedFilename());await w(100)}
// emoji vai por imagem
await p.evaluate(()=>{doc.nos[0].txt='Enviar 🚀 → fim (ação)';fechar()});await k('Control+s');let [d]=await Promise.all([p.waitForEvent('download'),p.click('#okBaixa')]);await d.saveAs('/tmp/emoji.pdf');
// copiar imagem
await c.grantPermissions(['clipboard-read','clipboard-write']);await k('Control+s');await p.check('[value=png]');await p.click('#okCopia');await w(1500);log('copia',(await p.textContent('#aviso')).startsWith('Imagem copiada'));
// html exportado abre
await k('Control+s');await p.check('[value=html]');[d]=await Promise.all([p.waitForEvent('download'),p.click('#okBaixa')]);await d.saveAs('/tmp/exp2.html');const q=await c.newPage();q.on('pageerror',e=>console.log('ERR html',e.message));await q.goto('file:///tmp/exp2.html');await q.mouse.move(500,300);await q.mouse.wheel(0,-300);await q.waitForTimeout(100);await q.screenshot({path:'/tmp/b2.png'});
// arquivo malicioso e invalido
fs.writeFileSync('/tmp/mau.json',JSON.stringify({nome:'<img src=x onerror=alert(1)>',nos:[{id:'"><script>',k:'processo',x:0,y:0,f:'"/><script>window.X=1</script>',txt:'<b onload=1>'},{k:'constructor'}],ligs:[]}));await p.setInputFiles('#arq','/tmp/mau.json');await w(100);log('sanitiza',await p.evaluate(()=>!window.X&&doc.nos.length==1&&doc.nos[0].f=='#FFFFFF'));fs.writeFileSync('/tmp/ruim.json','oi');await p.setInputFiles('#arq','/tmp/ruim.json');await w(60);log('erro claro',(await p.textContent('#aviso')).includes('não é um fluxo'));
// todas as formas e setas + estilos
await p.evaluate(()=>{doc.nos=[];doc.ligs=[];Object.keys(FORMAS).filter(q=>!FORMAS[q].raia).forEach((q,i)=>doc.nos.push(novoNo(q,(i%7)*210,Math.floor(i/7)*150,{txt:FORMAS[q].nome})));doc.nos.forEach(caberTexto);const n=doc.nos;['elbow','straight','curve'].forEach((tt,i)=>doc.ligs.push(novaLig({n:n[i*2].id},{n:n[i*2+8].id},{t:tt,cs:i==1,dash:i==2?1:0,txt:'texto'})));fechar();verTudo()});await w(150);await shot('b3');
await k('Control+a');await w(100);console.log(await p.evaluate(()=>[document.activeElement.outerHTML.slice(0,60),sel.size,barra.hidden,document.hasFocus()].join()));await cl('[data-b=cor]');await cl('[data-c=azul]');await cl('[data-b=forma]');await shot('b4');await k('Escape');await w();await k('Control+z');
// editar rotulo
await p.evaluate(()=>{const e=doc.ligs[0];sel=new Set([e.id]);montarBarra();pintar();quadro.focus()});await k('Enter');await k('Control+a');await t('novo rótulo');await k('Enter');await w();log('rótulo',(await st()).ligs[0].txt=='novo rótulo');
await k('Control+a');await k('Delete');await w();log('apaga tudo',(await st()).nos.length==0);await shot('b5');await cl('#furos [data-k=processo]');await k('Escape');await w();log('volta do zero',(await st()).nos.length==1);
})
