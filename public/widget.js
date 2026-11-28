const $=id=>document.getElementById(id);
const demo=new URLSearchParams(location.search).get('test')==='1';
const goal=document.body.dataset.mode==='goal';
const roar=goal ? null : new Audio('dinosaur-rawr.mp3');
if(roar){
  roar.preload='auto';
  roar.volume=0.5;
}
const pounds=pence=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:pence%100?2:0}).format(pence/100);
let revision=null, retry=1000, busy=false;
const queue=[];
function draw(state){
  if(!goal)return;
  if(state.raised===null){$('status').textContent='AWAITING TOTAL';return;}
  const pct=Math.floor(state.raised*100/state.goal);
  $('raised').textContent=pounds(state.raised);
  $('target').textContent=pounds(state.goal);
  $('percent').textContent=pct+'%';
  $('fill').style.width=Math.min(pct,100)+'%';
  document.querySelector('.track').setAttribute('aria-valuenow',Math.min(pct,100));
  const d=state.latest;
  $('latest').textContent=d?'Latest: '+d.name+(d.amount===null?'':' · '+pounds(d.amount)):'Every donation makes a difference.';
  $('status').textContent=demo?'TEST MODE':'LIVE';
}
function next(){
  if(busy || !queue.length)return;
  busy=true;
  const d=queue.shift(), el=$('alert');
  $('test-label').textContent=demo?'TEST DONATION':'NEW DONATION';
  $('alert-name').textContent=d.name;
  $('alert-amount').textContent=d.amount===null?'Donation received':pounds(d.amount);
  el.hidden=false;
  roar.currentTime=0;
  roar.play().catch(()=>{}); // A muted or autoplay-blocked source still shows the alert.
  setTimeout(()=>{el.classList.add('leaving');
    setTimeout(()=>{el.hidden=true;el.classList.remove('leaving');busy=false;next()},400);
  },6500);
}
function connect(){
  const url=new URL('/api/live',location.href);
  url.protocol=location.protocol==='https:'?'wss:':'ws:';
  if(revision!==null)url.searchParams.set('since',revision);
  const ws=new WebSocket(url);
  ws.onmessage=event=>{
    const {state,alerts}=JSON.parse(event.data);
    if(!goal && revision!==null)for(const d of alerts)if(d.seq>revision)queue.push(d);
    revision=state.version;retry=1000;draw(state);next();
  };
  ws.onclose=()=>{
    if(goal)$('status').textContent=revision===null?'CONNECTING':'RECONNECTING';
    setTimeout(connect,retry+Math.random()*500);retry=Math.min(30000,retry*2);
  };
  ws.onerror=()=>ws.close();
}
if(demo){
  const donation={name:'Test supporter',amount:2500};
  if(goal)draw({raised:7500,goal:20000,latest:donation});
  else setTimeout(()=>{queue.push(donation);next()},1000);
}else connect();
