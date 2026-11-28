import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {install,snapshot,entries,catchup,apply,expireAddresses} from '../src/ledger.js';
import worker,{EventRoom} from '../src/worker.js';
function db(file=':memory:'){
 const handle=new DatabaseSync(file);
 const sql={exec(q,...args){if(q.includes('CREATE TABLE')){handle.exec(q);return []}return handle.prepare(q).all(...args);}};
 install(sql);return {sql,handle};
}
const add=(version,ref,overrides={})=>({id:crypto.randomUUID(),version,action:'add',ref,name:'Test supporter',amount:500,raised:500,goal:20000,announce:true,...overrides});
test('absolute totals, historical seed, retries, concurrent Rebels, edits and removals',()=>{
 const {sql}=db();assert.equal(snapshot(sql).raised,null);
 const first=add(0,'jg-1',{announce:false});apply(sql,first,'192.0.2.1',1000);
 assert.deepEqual(catchup(sql,0),[]);assert.ok(apply(sql,first).repeat);
 assert.throws(()=>apply(sql,add(0,'jg-2')),/Another Rebel/);
 assert.throws(()=>apply(sql,add(1,'jg-1')),/already/);
 const second=add(1,'jg-2',{amount:null,name:' ',raised:800});apply(sql,second,'192.0.2.2',2000);
 assert.equal(snapshot(sql).raised,800);assert.deepEqual({...catchup(sql,1)[0]},{name:'Anonymous',amount:null,seq:2});
 assert.equal(catchup(sql,2).length,0);
 apply(sql,add(2,'jg-2',{action:'edit',raised:800,name:'Correct name'}),null);
 assert.equal(snapshot(sql).latest.name,'Correct name');assert.equal(catchup(sql,2).length,0);
 apply(sql,add(3,'jg-2',{action:'remove',raised:500}),null);
 assert.equal(entries(sql).length,1);assert.equal(catchup(sql,0).length,0);
 assert.throws(()=>apply(sql,add(4,'jg-3',{amount:-2})),/valid amount/);
 assert.equal(expireAddresses(sql,604802000),null);
 assert.equal(sql.exec('SELECT COUNT(*) AS n FROM audit')[0].n,4);
 assert.doesNotMatch(JSON.stringify(snapshot(sql)),/192\.0|address|ref|audit/);
});
test('data survives a reopened SQLite database',()=>{
 const dir=mkdtempSync(join(tmpdir(),'rawr-')),path=join(dir,'test.db');
 try{const first=db(path);apply(first.sql,add(0,'jg-001'),null);first.handle.close();
 const second=db(path);assert.equal(snapshot(second.sql).raised,500);second.handle.close();}
 finally{rmSync(dir,{recursive:true});}
});
test('room broadcasts once to all 100 overlay connections and survives a disconnected client',async()=>{
 const {sql}=db();const messages=[];const ctx={storage:{sql,transactionSync:f=>f(),getAlarm:async()=>1},getWebSockets:()=>[{send(){throw Error()},close(){}},...Array.from({length:100},()=>({send:body=>messages.push(JSON.parse(body))}))]};
 const room=new EventRoom(ctx), cmd=add(0,'ref-one');
 const request=()=>new Request('https://example.org/admin/save',{method:'POST',body:JSON.stringify(cmd)});
 assert.equal((await room.fetch(request())).status,200);assert.equal(messages.length,100);
 assert.ok(messages.every(m=>m.alerts[0].seq===1 && m.state.raised===500));await room.fetch(request());assert.equal(messages.length,100);
});
test('controller routes reject missing secret, wrong login, foreign origin and throttled clients',async()=>{
 const env={REBEL_PASSWORD:'fixture-only',LOGIN_LIMIT:{limit:async()=>({success:true})},EVENT:{idFromName:()=>1,get:()=>({fetch:()=>new Response('ok')})}};
 const req=(path,options)=>new Request('https://example.org'+path,options);
 assert.equal((await worker.fetch(req('/admin/state'),{...env,REBEL_PASSWORD:''})).status,503);
 assert.equal((await worker.fetch(req('/admin/state'),env)).status,401);
 const headers={Authorization:'Basic '+btoa('RAWRRebel:fixture-only'),'Content-Type':'application/json'};
 assert.equal((await worker.fetch(req('/admin/state',{headers}),env)).status,200);
 assert.equal((await worker.fetch(req('/admin/save',{method:'POST',headers}),env)).status,403);
 assert.equal((await worker.fetch(req('/api/state',{method:'POST'}),env)).status,405);
 assert.equal((await worker.fetch(req('/api/live'),env)).status,426);
 assert.equal((await worker.fetch(req('/admin/state',{headers}),{...env,LOGIN_LIMIT:{limit:async()=>({success:false})}})).status,429);
});
