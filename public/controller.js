const el=id=>document.getElementById(id);
const f=el('change').elements;
let auth='',current=null,pending=null;
const money=n=>(n/100).toFixed(2);
async function call(path,body){
 const res=await fetch('/admin/'+path,{method:body?'POST':'GET',headers:{Authorization:auth,'Content-Type':'application/json'},body:body&&JSON.stringify(body),cache:'no-store'});
 const data=await res.json(); if(!res.ok)throw Object.assign(new Error(data.error || 'Request failed.'),{status:res.status}); return data;
}
function mode(){
 const a=f.action.value, selection=['remove','edit'].includes(a);
 el('select-row').hidden=!selection;el('ref-row').hidden=a!=='add';el('donor-row').hidden=!['edit','add'].includes(a);el('announce-row').hidden=a!=='add';
 const entry=current?.entries.find(d=>d.ref===f.entry.value);
 if(selection && entry){f.donor.value=entry.name;f.amount.value=entry.amount===null?'':money(entry.amount);}
 if(a==='add'){f.donor.value='';f.amount.value='';}
 el('save').disabled=selection && !entry;
}
function load(data){
 current=data;const s=data.state;
 f.raised.value=s.raised===null?'':money(s.raised);f.goal.value=s.goal===null?'':money(s.goal);
 f.entry.replaceChildren();el('history').replaceChildren();
 for(const d of data.entries){
  const label=d.ref+' · '+d.name+(d.amount===null?'':' · £'+money(d.amount));
  f.entry.add(new Option(label,d.ref));const li=document.createElement('li');li.textContent=label;el('history').append(li);
 }
 f.ref.value='';f.announce.checked=true;mode();pending=null;
}
el('login').onsubmit=async event=>{
 event.preventDefault();const fields=event.target.elements;
 try{auth='Basic '+btoa(fields.username.value+':'+fields.password.value);load(await call('state'));fields.password.value='';el('login').hidden=true;el('desk').hidden=false;el('message').textContent='Signed in.';}
 catch(e){auth='';el('message').textContent=e.message;}
};
el('logout').onclick=()=>location.reload();
el('reload').onclick=async()=>{try{load(await call('state'));el('message').textContent='Latest entries loaded.';}catch(e){el('message').textContent=e.message;}};
f.action.onchange=mode;f.entry.onchange=mode;
el('change').onsubmit=async event=>{
 event.preventDefault();
 const action=f.action.value;
 const cmd={version:current.state.version,action,raised:Math.round(Number(f.raised.value)*100),goal:Math.round(Number(f.goal.value)*100)};
 if(action!=='totals')cmd.ref=action==='add'?f.ref.value.trim().toLowerCase():f.entry.value;
 if(action==='add'||action==='edit'){cmd.name=f.donor.value.trim();cmd.amount=f.amount.value===''?null:Math.round(Number(f.amount.value)*100);}
 if(action==='add')cmd.announce=f.announce.checked;
 if(action==='remove' && !confirm('Remove '+cmd.ref+' from the overlay and recorded entries?'))return;
 const key=JSON.stringify(cmd);if(!pending||pending.key!==key)pending={key,id:crypto.randomUUID()};
 el('save').disabled=true;
 try{load(await call('save',{...cmd,id:pending.id}));el('message').textContent='Saved. Live overlays updated.';}
 catch(e){el('message').textContent=e.message;if(e.status===409){el('message').textContent+=' Check JustGiving, then use Reload entries.';}}
 finally{el('save').disabled=false;}
};
