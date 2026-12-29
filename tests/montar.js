require('./apoio.js')(async({p,w,pos,ir,cl,k,t,shot,st})=>{ const log=(n,v)=>console.log(v?'ok ':(process.exitCode=1,'XX '),n);
// cadeia
for(const x of ['A','B','C']){await k('Tab');await t(x)}await k('Escape');await w();let s=await st();log('tab 4 formas',s.nos.length==4&&s.ligs.length==3);
const id=x=>s.nos.find(n=>n.txt==x).id;
// inserir no meio pela seta
const y0=s.nos.find(n=>n.txt=='C').y;await cl(`[data-no=${id('B')}]`);await ir('[data-mais=b]');await cl('#tira [data-k=decisao]');await t('D?');await k('Escape');await w();s=await st();log('insere no meio',s.nos.length==5&&s.ligs.length==4&&s.nos.find(n=>n.txt=='C').y>y0&&s.ligs.some(e=>e.a.n==id('D?')&&e.b.n==id('C')&&e.txt=='Sim'));await w(100);await shot('a1');
// arrastar + ate A
await cl(`[data-no=${id('D?')}]`);let a=await pos('[data-mais=r]'),b=await pos(`[data-no=${id('A')}]`);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+80,a[1]-50,{steps:4});await w();await p.mouse.move(b[0]+20,b[1],{steps:4});await w();await shot('a2');await p.mouse.up();await w();s=await st();log('puxa seta',s.ligs.some(e=>e.a.n==id('D?')&&e.b.n==id('A')&&e.txt=='Não'));await k('Escape');await w();await shot('a3');
// arrastar + no vazio
await cl(`[data-no=${id('D?')}]`);a=await pos('[data-mais=l]');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]-150,a[1]+60,{steps:5});await p.mouse.up();await w();await shot('a4');await cl('#tira [data-k=documento]');await t('Doc');await k('Escape');await w();s=await st();log('solta no vazio',s.nos.length==6);
// excluir religa
await cl(`[data-no=${id('B')}]`);await k('Delete');await w();s=await st();log('religa',!s.nos.some(n=>n.txt=='B')&&s.ligs.some(e=>e.a.n==id('A')&&e.b.n==id('D?')));await k('Control+z');await w();s=await st();log('desfaz',s.nos.some(n=>n.txt=='B'));
// arrastar da regua p/ seta
b=await p.evaluate(i=>{const e=doc.ligs.find(e=>e.a.n==i);const q=paraTela(...pontoEm(rotas.get(e.id).pts,.5)),r=quadro.getBoundingClientRect();return [q[0]+r.left,q[1]+r.top]},id('A'));a=await pos('#furos [data-k=banco]');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(b[0]-50,b[1],{steps:5});await p.mouse.move(...b,{steps:3});await w();await shot('a5');await p.mouse.up();await w();await t('BD');await k('Escape');await w();s=await st();log('solta na seta',s.nos.some(n=>n.k=='banco')&&s.ligs.some(e=>e.a.n==id('A')&&e.b.n==id('BD')));
// regua: soltar no vazio e clicar
a=await pos('#furos [data-k=nota]');console.log('nota y',a[1]);await p.locator('#furos [data-k=nota]').scrollIntoViewIfNeeded();a=await pos('#furos [data-k=nota]');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(1150,300,{steps:5});await p.mouse.up();await w();await t('Lembrar de conferir');await k('Escape');s=await st();log('nota',s.nos.some(n=>n.k=='nota'));
await k('Escape');await p.locator('#furos [data-s=direita]').scrollIntoViewIfNeeded();a=await pos('#furos [data-s=direita]');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(1150,480,{steps:5});await p.mouse.up();await w();s=await st();log('seta solta',s.ligs.some(e=>e.a.x!=null));await shot('a6');
// ponta para a nota
a=await pos('[data-ponta=b]');b=await pos(`[data-no=${s.nos.find(n=>n.k=='nota').id}]`);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(b[0]+5,b[1]+5,{steps:6});await p.mouse.up();await w();s=await st();log('encaixa ponta',s.ligs.some(e=>e.a.x!=null&&e.b.n));
// clicar na regua liga
await k('Control+0');await w();await cl(`[data-no=${id('C')}]`);await cl('#furos [data-k=inicio]');await k('Escape');await w();s=await st();log('clique liga Fim',s.ligs.some(e=>e.a.n==id('C')&&e.b.n==s.nos.find(n=>n.txt=='Fim')?.id));
await cl('#btOrganiza');await cl('[data-o=v]');await w(200);await shot('a7');await cl('#btOrganiza');await cl('[data-o=h]');await w(200);await shot('a8');
const n=await p.evaluate(()=>doc.nos.length);await p.reload();await w(300);log('recarrega',n==await p.evaluate(()=>doc.nos.length));
})
