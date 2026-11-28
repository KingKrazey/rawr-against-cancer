import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../public/widget.js',import.meta.url),'utf8');
function session(mode,search=''){
 const sockets=[], elements=new Map(),timers=[],sounds=[];
 class Audio {
   constructor(file){this.file=file;this.plays=0;sounds.push(this);}
   play(){this.plays++;return Promise.resolve();}
 }
 function field(id){
   if(!elements.has(id))elements.set(id,{style:{},hidden:true,setAttribute(){},classList:{add(){},remove(){}}});
   return elements.get(id);
 }
 class Socket{constructor(url){this.url=url;sockets.push(this);}}
 const location=new URL('https://example.org/'+search);
 vm.runInNewContext(script,{document:{body:{dataset:{mode}},getElementById:field,querySelector:field},location,URL,URLSearchParams,Intl,Audio,WebSocket:Socket,setTimeout:(fn,ms)=>timers.push({fn,ms})});
 return {sockets,field,timers,sounds};
}
const state={version:8,raised:4000,goal:20000,latest:{name:'Fixture',amount:500}};
const first={...state,version:9};
const send=(ws,s,alerts=[])=>ws.onmessage({data:JSON.stringify({state:s,alerts})});
test('separate test goal and test alert sessions never open a live connection or affect another source',()=>{
 const live=session('alerts'), demo=session('alerts','?test=1'),goal=session('goal','?test=1');
 send(live.sockets[0],state);
 assert.equal(goal.field('raised').textContent,'£75');assert.equal(demo.sockets.length+goal.sockets.length,0);
 demo.timers.shift().fn();assert.equal(demo.field('alert').hidden,false);assert.equal(live.field('alert').hidden,true);
 assert.equal(demo.sounds[0].plays,1);assert.equal(live.sounds[0].plays,0);assert.equal(goal.sounds.length,0);
 demo.timers.shift().fn();demo.timers.shift().fn();assert.equal(demo.field('alert').hidden,true);
});
test('initial snapshot silent, reconnect cursor retained, duplicate packets silent',()=>{
 const a=session('alerts'),sock=a.sockets[0];send(sock,state,[{seq:8,name:'Old',amount:500}]);assert.equal(a.timers.length,0);
 assert.equal(a.sounds[0].plays,0);
 sock.onclose();a.timers.shift().fn();assert.equal(a.sockets[1].url.searchParams.get('since'),'8');
 const d={seq:9,name:'Anonymous',amount:null};send(a.sockets[1],first,[d]);send(a.sockets[1],first,[d]);
 assert.equal(a.field('alert-name').textContent,'Anonymous');assert.equal(a.field('alert-amount').textContent,'Donation received');
 a.timers.shift().fn();a.timers.shift().fn();assert.equal(a.timers.length,0);
 assert.equal(a.sounds[0].plays,1);
});
