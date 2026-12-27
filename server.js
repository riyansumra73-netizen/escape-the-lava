const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,rooms=new Map();
const server=http.createServer((q,r)=>{const f=q.url.split('?')[0]=='/net.js'?'net.js':'index.html';
r.setHeader('content-type',(f=='net.js'?'text/javascript':'text/html')+';charset=utf-8');fs.createReadStream(path.join(__dirname,'public',f)).pipe(r)});
const wss=new WebSocketServer({server,maxPayload:1024});
const send=(p,m)=>p.ws.readyState==1&&p.ws.send(JSON.stringify(m));
const all=(R,m)=>R.players.forEach(p=>send(p,m));
const list=R=>[...R.players.values()].map(p=>({id:p.id,name:p.name,alive:p.alive,x:p.x,y:p.y,z:p.z,r:p.r}));
const lobby=R=>all(R,{t:'lobby',host:R.host,players:list(R)});
let next=1;
wss.on('connection',ws=>{let R,p,count=0;setInterval(()=>count=0,1000).unref();
ws.on('message',raw=>{if(++count>40)return;let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;
if(m.t=='join'&&!p){const code=String(m.room||'').toUpperCase().slice(0,8),name=String(m.name||'').trim().slice(0,14);
if(!code||!name)return;R=rooms.get(code)||{code,players:new Map(),state:'lobby'};
const error=R.state!='lobby'?'Match chal raha hai, thodi der baad aao.':R.players.size>=20?'Room full hai.':[...R.players.values()].some(o=>o.name==name)?'Ye naam room me pehle se hai.':null;
if(error)return ws.send(JSON.stringify({t:'error',error}));
p={id:next++,ws,name,alive:false,x:0,y:0,z:0,r:0};rooms.set(code,R);R.players.set(p.id,p);R.host??=p.id;send(p,{t:'joined',id:p.id});lobby(R)}
else if(!p)return;
else if(m.t=='start'&&p.id==R.host&&R.state=='lobby'&&R.players.size>=2){R.state='play';R.start=Date.now()+3000;let i=0;
R.players.forEach(o=>{const a=i++/R.players.size*6.283;Object.assign(o,{alive:true,x:Math.cos(a)*3.5,y:0,z:Math.sin(a)*3.5,at:R.start});send(o,{t:'start',x:o.x,z:o.z})})}
else if(m.t=='pos'&&R.state=='play'&&p.alive&&Date.now()>R.start&&[m.x,m.y,m.z,m.r].every(Number.isFinite)){
const now=Date.now(),dt=Math.min(1,(now-p.at)/1000);
if(Math.hypot(m.x-p.x,m.z-p.z)>14*dt+1.5||m.y-p.y>12*dt+1.5)return send(p,{t:'fix',x:p.x,y:p.y,z:p.z});
Object.assign(p,{x:m.x,y:m.y,z:m.z,r:m.r,at:now})}});
ws.on('close',()=>{if(!p)return;R.players.delete(p.id);if(!R.players.size)return rooms.delete(R.code);if(R.host==p.id)R.host=R.players.keys().next().value;if(R.state=='lobby')lobby(R)})});
setInterval(()=>rooms.forEach(R=>{if(R.state!='play')return;const t=(Date.now()-R.start)/1000,level=-4+Math.max(0,t-6)*.26;
const alive=[...R.players.values()].filter(o=>o.alive),dead=alive.filter(o=>o.y<level+.1).sort((a,b)=>a.y-b.y);
let last;for(const o of dead){o.alive=false;last=o}
const left=alive.filter(o=>o.alive);
if(left.length<=1){const w=left[0]||last;R.state='lobby';all(R,{t:'end',winner:w?w.id:0,name:w?w.name:'Koi nahi'});return lobby(R)}
all(R,{t:'state',level,wait:Math.max(0,-t),players:list(R)})}),66);
server.listen(PORT,()=>console.log('http://localhost:'+PORT));
