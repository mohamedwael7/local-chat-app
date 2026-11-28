const HTML = "<!doctype html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>شات</title><style>\nbody{margin:0;font-family:system-ui;background:#ece5dd;height:100vh;display:flex;flex-direction:column}\n#login,#app{display:none;flex:1;flex-direction:column}header{background:#075e54;color:#fff;padding:10px;display:flex;gap:8px;align-items:center}\n#msgs{flex:1;overflow:auto;padding:8px}.m{background:#fff;border-radius:8px;padding:6px 10px;margin:4px 0;max-width:80%;width:fit-content;word-wrap:break-word}\n.me{background:#dcf8c6;margin-right:0;margin-left:auto}.m b{font-size:12px;color:#075e54;display:block}\nform{display:flex;padding:6px;gap:6px;background:#f0f0f0}input{flex:1;padding:10px;font-size:16px;border:1px solid #ccc;border-radius:20px}\nbutton{padding:8px 14px;border:0;border-radius:18px;background:#128c7e;color:#fff;font-size:15px}\n#users{background:#fff;padding:6px;display:flex;gap:6px;overflow:auto}#users button{background:#34b7f1;white-space:nowrap}\n#call{display:none;position:fixed;inset:0;background:#000d;color:#fff;align-items:center;justify-content:center;flex-direction:column;gap:14px;font-size:20px}\n#login{align-items:center;justify-content:center;gap:10px}</style></head><body>\n<div id=\"login\"><div id=\"nr\"><h2>غرفة خاصة</h2><p>اعمل غرفة جديدة وابعت اللينك للناس اللي عايزهم</p><button onclick=\"newRoom()\">إنشاء غرفة جديدة</button></div><div id=\"jn\" style=\"display:none;flex-direction:column;gap:10px;align-items:center\"><h2>اكتب اسمك</h2><input id=\"nm\" maxlength=\"20\"><button onclick=\"join()\">دخول</button></div><p id=\"er\" style=\"color:red\"></p></div>\n<div id=\"app\"><header><span id=\"me\"></span><span id=\"cnt\"></span><button onclick=\"inv()\" style=\"margin-right:auto\">🔗 دعوة</button></header><div id=\"users\"></div><div id=\"msgs\"></div>\n<form onsubmit=\"return sendMsg()\"><input id=\"tx\" placeholder=\"اكتب رسالة\" autocomplete=\"off\"><button>إرسال</button></form></div>\n<div id=\"call\"><div id=\"cs\"></div><div id=\"cb\"></div><audio id=\"au\" autoplay></audio></div>\n<script>\nconst room=()=>location.hash.slice(1);const okRoom=c=>/^[A-Za-z0-9_-]{16,64}$/.test(c);\nfunction newRoom(){const a=new Uint8Array(18);crypto.getRandomValues(a);const c=btoa(String.fromCharCode(...a)).replace(/\\+/g,'-').replace(/\\//g,'_');location.hash=c;showJoin()}\nfunction showJoin(){const ok=okRoom(room());$('nr').style.display=ok?'none':'block';$('jn').style.display=ok?'flex':'none'}\nfunction inv(){const u=location.href;if(navigator.share)navigator.share({url:u,title:'غرفة شات'}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>alert('اللينك اتنسخ'))}\naddEventListener('hashchange',showJoin);\nlet ws,me,ICE=[],pc,peer,ls,pend;const $=id=>document.getElementById(id);\n$('login').style.display='flex';$('nm').value=localStorage.nm||'';showJoin();\nfunction conn(){ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws?room='+encodeURIComponent(room()));\n ws.onopen=()=>ws.send(JSON.stringify({t:'join',name:me}));\n ws.onclose=()=>{if(me)setTimeout(conn,2000)};\n ws.onmessage=async e=>{const m=JSON.parse(e.data);\n  if(m.t=='err'){me=null;$('er').textContent=m.msg;$('login').style.display='flex';$('app').style.display='none'}\n  else if(m.t=='hist'){ICE=m.ice;$('login').style.display='none';$('app').style.display='flex';$('me').textContent=me;$('msgs').innerHTML='';m.h.forEach(add)}\n  else if(m.t=='msg'){add(m.m);if(m.m.n!=me&&navigator.vibrate)navigator.vibrate(80)}\n  else if(m.t=='online'){$('cnt').textContent='متصل: '+m.u.length;$('users').innerHTML='';m.u.filter(u=>u!=me).forEach(u=>{const b=document.createElement('button');b.textContent='📞 '+u;b.onclick=()=>call(u);$('users').appendChild(b)})}\n  else if(m.t=='offer'){if(pc){tx({t:'hangup',to:m.from});return}pend=m;peer=m.from;ui(m.from+' بيتصل بيك','<button onclick=\"accept()\">رد</button> <button onclick=\"end()\">رفض</button>')}\n  else if(m.t=='answer'&&pc){await pc.setRemoteDescription(m.sdp);ui('متصل مع '+peer,'<button onclick=\"end()\">إنهاء</button>')}\n  else if(m.t=='ice'&&pc&&m.c){try{await pc.addIceCandidate(m.c)}catch{}}\n  else if(m.t=='hangup'){cleanup()}}}\nfunction join(){if(!okRoom(room()))return;me=$('nm').value.trim();if(!me)return;localStorage.nm=me;$('er').textContent='';conn()}\nfunction tx(o){ws.send(JSON.stringify(o))}\nfunction add(m){const d=document.createElement('div');d.className='m'+(m.n==me?' me':'');const b=document.createElement('b');b.textContent=m.n;const s=document.createElement('span');s.textContent=m.x;d.append(b,s);$('msgs').appendChild(d);$('msgs').scrollTop=1e9}\nfunction sendMsg(){const v=$('tx').value.trim();if(v)tx({t:'msg',x:v});$('tx').value='';return false}\nfunction ui(s,b){$('call').style.display='flex';$('cs').textContent=s;$('cb').innerHTML=b}\nfunction mk(){pc=new RTCPeerConnection({iceServers:ICE});pc.onicecandidate=e=>e.candidate&&tx({t:'ice',to:peer,c:e.candidate});\n pc.ontrack=e=>$('au').srcObject=e.streams[0];pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))cleanup()};\n ls.getTracks().forEach(t=>pc.addTrack(t,ls))}\nasync function mic(){try{ls=await navigator.mediaDevices.getUserMedia({audio:true});return 1}catch{alert('لازم تسمح للميكروفون (والموقع لازم https)');return 0}}\nasync function call(u){if(pc)return;if(!await mic())return;peer=u;mk();const o=await pc.createOffer();await pc.setLocalDescription(o);tx({t:'offer',to:u,sdp:pc.localDescription});ui('بيرن على '+u+'...','<button onclick=\"end()\">إلغاء</button>')}\nasync function accept(){if(!await mic())return end();mk();await pc.setRemoteDescription(pend.sdp);const a=await pc.createAnswer();await pc.setLocalDescription(a);tx({t:'answer',to:peer,sdp:pc.localDescription});ui('متصل مع '+peer,'<button onclick=\"end()\">إنهاء</button>')}\nfunction end(){if(peer)tx({t:'hangup',to:peer});cleanup()}\nfunction cleanup(){if(pc)pc.close();pc=null;if(ls)ls.getTracks().forEach(t=>t.stop());ls=null;peer=null;pend=null;$('call').style.display='none'}\n</script></body></html>\n";
export class Room {
  constructor(state, env) { this.state = state; this.users = new Map(); this.history = null; this.env = env; }
  async fetch(req) {
    if (this.history === null) this.history = (await this.state.storage.get("hist")) || [];
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    server.accept(); let name = null;
    const send = (w, o) => { try { w.send(JSON.stringify(o)); } catch (e) {} };
    const bcast = o => this.users.forEach(w => send(w, o));
    server.addEventListener("message", async ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === "join") {
        const n = String(m.name || "").trim().slice(0, 20);
        if (!n || this.users.has(n)) return send(server, { t: "err", msg: "الاسم مستخدم أو فاضي" });
        name = n; this.users.set(n, server);
        send(server, { t: "hist", h: this.history.slice(-100), ice: this.ice() });
        bcast({ t: "online", u: [...this.users.keys()] }); return;
      }
      if (!name) return;
      if (m.t === "msg") {
        const x = String(m.x || "").slice(0, 2000); if (!x) return;
        const item = { n: name, x, ts: Date.now() };
        this.history.push(item); this.history = this.history.slice(-500);
        await this.state.storage.put("hist", this.history);
        bcast({ t: "msg", m: item });
      } else if (["offer", "answer", "ice", "hangup", "ring"].includes(m.t)) {
        const to = this.users.get(m.to); if (to) send(to, { ...m, from: name });
      }
    });
    const bye = () => { if (name && this.users.get(name) === server) { this.users.delete(name); bcast({ t: "online", u: [...this.users.keys()] }); } };
    server.addEventListener("close", bye); server.addEventListener("error", bye);
    return new Response(null, { status: 101, webSocket: client });
  }
  ice() {
    const a = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }];
    if (this.env.TURN_URL) a.push({ urls: this.env.TURN_URL.split(","), username: this.env.TURN_USER, credential: this.env.TURN_PASS });
    return a;
  }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
      const room = u.searchParams.get("room") || "";
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(room)) return new Response("forbidden", { status: 403 });
      return env.ROOM.get(env.ROOM.idFromName("r:" + room)).fetch(req);
    }
    return new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
  },
};
