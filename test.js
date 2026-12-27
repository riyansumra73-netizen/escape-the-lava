const {spawn}=require('child_process'),W=require('ws');
const s=spawn('node',['server.js'],{env:{...process.env,PORT:3456}});
s.stdout.once('data',()=>{globalThis.seen={};const mk=n=>{const w=new W('ws://localhost:3456');w.on('open',()=>w.send(JSON.stringify({t:'join',name:n,room:'abc'})));
w.on('message',d=>{const m=JSON.parse(d);seen[n+m.t]=m;if(n=='A'&&m.t=='lobby'&&m.players.length==2)w.send('{"t":"start"}');
if(m.t=='state'&&m.wait==0&&n=='A'&&!seen.moved){seen.moved=1;w.send(JSON.stringify({t:'pos',x:999,y:0,z:0,r:0}))}
if(n=='B'&&m.t=='state'&&m.wait==0&&!seen.fell){seen.fell=1;w.send(JSON.stringify({t:'pos',x:-3.5,y:-9,z:0,r:0}))}
if(n=='A'&&m.t=='end'){console.log('lobby+start:',!!seen.Bstart,'| speed cheat rejected:',!!seen.Afix,'| winner:',m.name);s.kill();process.exit()}})};mk('A');setTimeout(()=>mk('B'),200)});
setTimeout(()=>{console.log('TIMEOUT',Object.keys(seen));s.kill();process.exit(1)},9000);
