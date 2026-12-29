require('./apoio.js')(async({p,w,pos,cl,ir,k,t,shot,st})=>{const log=(n,v,x='')=>console.log(v?'ok ':(process.exitCode=1,'XX '),n,x);
await cl('#btNovo');await cl('[data-m=org]');await w(150);await shot('o1');let s=await st();const id=x=>s.nos.find(n=>n.txt.includes(x))?.id,chefe=x=>s.ligs.find(e=>e.t=='org'&&e.b.n==id(x))?.a.n,bate=()=>p.evaluate(()=>{const c=doc.nos.filter(n=>n.k=='cargo');return c.some((a,i)=>c.some((b,j)=>j>i&&a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h))});log('modelo',s.nos.length==8&&!(await bate()));
// subordinado pelo + e nome/cargo com Enter
await cl(`[data-no=${id('Gerência 2')}]`);await ir('[data-mais=b]');await cl('[data-mais=b]');await t('Bia');await k('Enter');await t('Estagiária');await k('Enter');await w();s=await st();log('subordinado',s.nos.find(n=>n.txt=='Bia\nEstagiária')&&chefe('Bia')==id('Gerência 2'));
// colega
await cl('[data-mais=r]');await t('Caio');await k('Escape');await w();s=await st();log('colega',chefe('Caio')==id('Gerência 2')&&s.nos.find(n=>n.txt=='Caio').x>s.nos.find(n=>n.txt.includes('Bia')).x&&!(await bate()));
await cl('[data-mais=l]');await t('Davi');await k('Tab');await t('Eva');await k('Escape');await w();s=await st();log('Tab subordinado',chefe('Eva')==id('Davi')&&!(await bate()));await shot('o2');
// arrastar para outro chefe
let a=await pos(`[data-no=${id('Davi')}]`),b=await pos(`[data-no=${id('Gerência 3')}]`);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+30,a[1]-20,{steps:3});await p.mouse.move(...b,{steps:4});await w();await shot('o3');await p.mouse.up();await w();s=await st();log('troca de superior',chefe('Davi')==id('Gerência 3')&&chefe('Eva')==id('Davi')&&!(await bate()));
// excluir sobe os subordinados
await k('Control+0');await cl(`[data-no=${id('Davi')}]`);await k('Delete');await w();s=await st();log('excluir religa',chefe('Eva')==id('Gerência 3'));
// superior acima
await k('Escape');await cl(`[data-no=${id('Diretoria')}]`);await cl('[data-mais=t]');await t('Presidente');await k('Escape');await w();s=await st();log('superior',chefe('Diretoria')==id('Presidente'));
for(const m of ['c','h','v']){await cl('#btOrganiza');await cl(`[data-g=${m}]`);await w(150);log('arranjo '+m,!(await bate()));await shot('o_'+m)}
// foto
await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');x.fillStyle='#79b';x.fillRect(0,0,300,400);x.fillStyle='#fca';x.beginPath();x.arc(150,150,80,0,7);x.fill();sel=new Set([doc.nos[0].id]);await porImagem(await new Promise(r=>c.toBlob(r)))});await w(150);await shot('o4');log('foto',!!(await st()).nos[0].img);
await k('Control+s');await p.check('[value=pdf]');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#okBaixa')]);await d.saveAs(require('path').join(require('os').tmpdir(),'org.pdf'));
// lista do Excel
await cl('#btNovo');await cl('[data-m=lista]');let l='Nome\tCargo\tSuperior\nAna Souza\tDiretora\t\n';for(let g=1;g<=4;g++){l+=`Gestor ${g}\tGerente\tana souza\n`;for(let i=1;i<=g+2;i++)l+=`Pessoa ${g}.${i}\tAnalista de processos e projetos sênior\tGestor ${g}\n`}l+='Rui\tConsultor\tZeca\n';await p.fill('#listaOrg',l);await cl('#okLista');await w(200);s=await st();log('lista',s.nos.length==25&&s.ligs.length==23&&chefe('Pessoa 2.1')==id('Gestor 2')&&chefe('Rui')==id('Zeca')&&!(await bate()),s.nos.length+' '+s.ligs.length);await shot('o5');
const n0=s.nos.length;await k('Control+z');await k('Control+a');await k('Control+c');await k('Control+v');await w(200);log('duplica árvore',(await st()).nos.length==2*n0);
})
