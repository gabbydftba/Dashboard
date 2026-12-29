'use strict';
/* Keeps Gabby's lists the same on every device. The shared copy is meta/lists, which only the coach login can open.
   BASE is the last copy this device and the shared one agreed on. Comparing both sides with it shows what each one
   changed, so two devices can both add things and nothing is lost. */
const canonDash=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
const sameDash=(a,b)=>{if(a===b)return true;try{return canonDash(JSON.parse(a))===canonDash(JSON.parse(b))}catch(e){return false}};
function mergeDash(bt,lt,rt){
  const parse=t=>{try{const o=JSON.parse(t);return o&&Array.isArray(o.lists)?o:null}catch(e){return null}},L=parse(lt),R=parse(rt),B=parse(bt);
  if(!R)return lt||'';if(!L)return rt;
  /* a new device takes the shared copy as it is */
  if(!B&&!L.lists.some(l=>l.items.length)&&!(L.lessons||[]).length)return rt;
  const eq=(a,b)=>canonDash(a)===canonDash(b),pick=(b,l,r)=>eq(l,b)?r:l;
  /* a new day unticks the to-do list, so bring all three to the same day first */
  const day=[L.day,R.day].sort().pop();
  for(const o of [B,L,R])if(o&&o.day<day)for(const l of o.lists)if(l.id==='todo')l.items.forEach(x=>x.done=false);
  const index=(a,key)=>{const n={},m=new Map();for(const x of a){const k=key(x);n[k]=(n[k]||0)+1;m.set(k+'\u0000'+n[k],x)}return m};
  /* one: joins an entry both sides have. keep: an entry one side deleted stays if the other side changed it */
  function weave(b,l,r,key,one,keep){
    const mb=index(b||[],key),ml=index(l,key),mr=index(r,key),out=new Map();
    const stays=(k,x,other)=>other.has(k)||!mb.has(k)||keep&&!eq(x,mb.get(k));
    const first=b&&eq([...ml.keys()],[...mb.keys()])?mr:ml,second=first===ml?mr:ml;
    for(const [k,x] of first)if(stays(k,x,second))out.set(k,x);
    let order=[...out.keys()],prev=null;
    for(const [k,x] of second){if(!out.has(k)&&stays(k,x,first)){out.set(k,x);order.splice(prev===null?0:order.indexOf(prev)+1,0,k)}if(out.has(k))prev=k}
    return order.map(k=>ml.has(k)&&mr.has(k)?one(mb.get(k),ml.get(k),mr.get(k)):out.get(k));
  }
  const items=(b,l,r)=>weave(b,l,r,x=>x.t,(b,l,r)=>({t:l.t,done:b?pick(b.done,l.done,r.done):l.done||r.done,sub:b?pick(b.sub,l.sub,r.sub):l.sub}));
  const out={...L};
  for(const k of ['key','still','theme','seeded','music'])out[k]=B?pick(B[k],L[k],R[k]):L[k]||R[k];
  out.day=day;
  out.full=weave(B&&B.full,L.full||[],R.full||[],String,(b,l)=>l).sort();
  out.lessons=weave(B&&B.lessons,L.lessons||[],R.lessons||[],canonDash,(b,l)=>l);
  const lb=B&&B.learn||{},ll=L.learn||{},lr=R.learn||{};out.learn={};
  for(const w of new Set([...Object.keys(ll),...Object.keys(lr)])){const v=B?pick(lb[w],ll[w],lr[w]):ll[w]||lr[w];if(v)out.learn[w]=v}
  out.lists=weave(B&&B.lists,L.lists,R.lists,l=>l.id,(b,l,r)=>({id:l.id,name:b?pick(b.name,l.name,r.name):l.name,kind:b?pick(b.kind,l.kind,r.kind):l.kind,items:items(b&&b.items,l.items,r.items)}),true);
  return JSON.stringify(out);
}
/* script.js offers window.DASH once it has loaded: text(), apply(text), busy() while a window is open, say(message) */
function startDash(fs,db){
  const KEY='gabby-p-dashboard',BASE='gabby-p-synced',ref=fs.doc(db,'meta','lists'),D=()=>window.DASH;
  const get=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  let base=get(BASE),old='',owed=null,running=null,again=false,timer,told=false,stop=null;
  const local=()=>D()?D().text():get(KEY),busy=()=>!!D()&&D().busy(),agree=t=>{base=t;put(BASE,t)};
  const apply=t=>{put(KEY,t);if(D())D().apply(t)};
  const soon=ms=>{clearTimeout(timer);timer=setTimeout(sync,ms)};
  /* from: what this device sent. to: what is shared now. Never swaps the lists under an open window. */
  function land(from,to){
    const now=local();owed=null;
    if(sameDash(from,to)||sameDash(now,to)){agree(to);if(!sameDash(now,to))soon(300);return}
    if(busy()){owed={from,to};return}
    const m=mergeDash(from,now,to);agree(to);apply(m);if(!sameDash(m,to))soon(300);
  }
  async function once(){
    if(owed){if(busy())return;land(owed.from,owed.to)}
    const at=local();
    const got=await fs.runTransaction(db,async t=>{
      const d=await t.get(ref),r=d.exists()?d.data().text:old,m=mergeDash(base,at,r);
      if(!m||busy()&&!sameDash(m,at))return null;
      if(!d.exists()||!sameDash(m,r))t.set(ref,{text:m});return m;
    });
    if(got!==null)land(at,got);told=false;
  }
  function sync(){
    clearTimeout(timer);if(running){again=true;return running}
    return running=once().catch(e=>{console.warn(e);soon(15000);
      if(!told&&D()){told=true;D().say("Can't reach your other devices right now. It's saved here, and I'll keep trying.")}
    }).finally(()=>{running=null;if(again){again=false;soon(50)}});
  }
  addEventListener('dash-save',()=>{put(BASE,base);soon(600)});
  addEventListener('dash-closed',()=>soon(0));
  addEventListener('online',()=>soon(0));
  addEventListener('storage',e=>{if(e.key===KEY&&!busy())base=get(BASE)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden?!sameDash(local(),base):true)sync()});
  return {sync,stop:()=>{if(stop)stop();stop=null},
    /* meta/dash is the backup older versions of this page kept. It is only read, to start the shared copy. */
    async begin(){const d=await fs.getDoc(fs.doc(db,'meta','dash'));old=d.exists()?d.data().text:'';await sync()},
    watch(){if(stop)return;stop=fs.onSnapshot(ref,s=>{if(!s.exists()||s.metadata&&s.metadata.hasPendingWrites)return;const r=s.data().text;if(sameDash(r,local())){owed=null;agree(r)}else sync()},e=>{stop=null;console.warn(e)})}};
}
