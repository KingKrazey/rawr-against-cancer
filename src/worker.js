import {install,snapshot,entries,catchup,apply,expireAddresses,InputError} from './ledger.js';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(v,status=200)=>Response.json(v,{status,headers});
const fail=(s,m)=>json({error:m},s);
async function digest(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));}
export async function authorised(req,env){
  if(!env.REBEL_PASSWORD)return false;
  const expected='Basic '+btoa('RAWRRebel:'+env.REBEL_PASSWORD);
  const [left,right]=await Promise.all([digest(req.headers.get('Authorization') || ''),digest(expected)]);
  let delta=0;for(let i=0;i<left.length;i++)delta|=left[i]^right[i];
  return delta===0;
}
export default {
  async fetch(req,env){
    const url=new URL(req.url), path=url.pathname;
    if(path==='/' || path==='/admin' || path==='/admin/'){
      url.pathname=path==='/'?'/index.html':'/controller.html';
      return env.ASSETS.fetch(new Request(url,req));
    }
    const isAdmin=path==='/admin/state' || path==='/admin/save';
    if(!isAdmin && !['/api/live','/api/state'].includes(path))return fail(404,'Unknown route.');
    if(req.method!==(path==='/admin/save'?'POST':'GET'))return fail(405,'Method not allowed.');
    if(isAdmin){
      if(!env.REBEL_PASSWORD)return fail(503,'The organiser must configure the controller password.');
      const ip=req.headers.get('CF-Connecting-IP') || 'unknown';
      const {success}=await env.LOGIN_LIMIT.limit({key:ip});
      if(!success)return fail(429,'Too many controller requests. Try again in a minute.');
      if(!await authorised(req,env))return fail(401,'Check the shared Rebel login.');
      if(req.method==='POST' && (req.headers.get('Origin')!==url.origin || !req.headers.get('Content-Type')?.startsWith('application/json')))return fail(403,'Open the controller on this site.');
    }
    if(path==='/api/live' && req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail(426,'WebSocket required.');
    const room=env.EVENT.get(env.EVENT.idFromName('rawr-november-2026'));
    return room.fetch(req);
  }
};
export class EventRoom{
  constructor(ctx){this.ctx=ctx;this.sql=ctx.storage.sql; install(this.sql);}
  async alarm(){
    const stamp=expireAddresses(this.sql);
    if(stamp!==null)await this.ctx.storage.setAlarm(stamp+7*86400000+1000);
  }
  async fetch(req){
    const url=new URL(req.url);
    if(url.pathname==='/api/state')return json(snapshot(this.sql));
    if(url.pathname==='/admin/state')return json({state:snapshot(this.sql),entries:entries(this.sql)});
    if(url.pathname==='/api/live'){
      const pair=new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      const state=snapshot(this.sql), raw=url.searchParams.get('since');
      const alerts=raw!==null && /^\d{1,12}$/.test(raw)?catchup(this.sql,Number(raw)):[];
      pair[1].send(JSON.stringify({state,alerts}));
      return new Response(null,{status:101,webSocket:pair[0]});
    }
    if(url.pathname!=='/admin/save')return fail(404,'Unknown route.');
    try{
      if(Number(req.headers.get('content-length'))>4096)return fail(413,'Change is too large.');
      const body=await req.text();
      if(body.length>4096)return fail(413,'Change is too large.');
      const cmd=JSON.parse(body);
      if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+7*86400000+1000);
      const result=this.ctx.storage.transactionSync(()=>apply(this.sql,cmd,req.headers.get('CF-Connecting-IP')));
      if(!result.repeat){
        const packet=JSON.stringify({state:result.state,alerts:result.alert?[result.alert]:[]});
        for(const client of this.ctx.getWebSockets()){try{client.send(packet)}catch{try{client.close(1011,'Reconnect')}catch{}}}
      }
      return json({state:snapshot(this.sql),entries:entries(this.sql)});
    }catch(e){
      if(e instanceof InputError)return fail(e.status,e.message);
      if(e instanceof SyntaxError)return fail(400,'Invalid JSON.');
      throw e;
    }
  }
  webSocketMessage(ws){ws.close(1008,'Read-only stream');}
  webSocketClose(ws,code){try{ws.close(code===1006?1000:code)}catch{}}
  webSocketError(ws){try{ws.close(1011,'Reconnect')}catch{}}
}
