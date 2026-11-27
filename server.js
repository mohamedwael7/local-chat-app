const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000, FILE=path.join(__dirname,'history.json');
let history=[];try{history=JSON.parse(fs.readFileSync(FILE))}catch{}
const save=()=>fs.writeFile(FILE,JSON.stringify(history.slice(-500)),()=>{});
const srv=http.createServer((q,r)=>{
  const f=q.url==='/'||q.url.startsWith('/?')?'index.html':null;
  if(!f){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(fs.readFileSync(path.join(__dirname,f)));
});
const wss=new WebSocketServer({server:srv});const users=new Map();// name->ws
const send=(w,o)=>w.readyState===1&&w.send(JSON.stringify(o));
const online=()=>[...users.keys()];
const bcast=o=>users.forEach(w=>send(w,o));
wss.on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>ws.alive=true);
  ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}
    if(m.t==='join'){const n=String(m.name||'').trim().slice(0,20);
      if(!n||users.has(n)){return send(ws,{t:'err',msg:'الاسم مستخدم أو فاضي'})}
      ws.name=n;users.set(n,ws);send(ws,{t:'hist',h:history.slice(-100),ice:ICE});bcast({t:'online',u:online()});return}
    if(!ws.name)return;
    if(m.t==='msg'){const x={n:ws.name,x:String(m.x||'').slice(0,2000),ts:Date.now()};if(!x.x)return;history.push(x);save();bcast({t:'msg',m:x})}
    else if(['offer','answer','ice','hangup','ring'].includes(m.t)){const to=users.get(m.to);if(to)send(to,{...m,from:ws.name})}
  });
  ws.on('close',()=>{if(ws.name&&users.get(ws.name)===ws){users.delete(ws.name);bcast({t:'online',u:online()})}});
});
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),30000);
// optional TURN: set TURN_URL, TURN_USER, TURN_PASS env vars (free tier from metered.ca / Cloudflare)
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
if(process.env.TURN_URL)ICE.push({urls:process.env.TURN_URL.split(','),username:process.env.TURN_USER,credential:process.env.TURN_PASS});
srv.listen(PORT,()=>console.log('http://localhost:'+PORT));
