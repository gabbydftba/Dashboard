/* Stand-in for Firestore with the same access rules as firestore.rules, shared between tabs through localStorage. */
const K='fakeDB',COACH='coach@example.com',W=new Set();
const load=()=>JSON.parse(localStorage.getItem(K)||'{}'),me=()=>window.__user,mail=()=>(me()?.email||'').toLowerCase(),coach=()=>mail()===COACH;
const no=()=>{const e=new Error('permission-denied');e.code='permission-denied';throw e},C=JSON.stringify;
export const initializeFirestore=()=>({}),persistentLocalCache=()=>({}),persistentMultipleTabManager=()=>({});
export const doc=(d,...p)=>({c:p.slice(0,-1).join('/'),id:p[p.length-1]}),collection=(d,...p)=>({c:p.join('/'),w:[]}),where=(f,o,v)=>({f,o,v}),query=(q,...w)=>({c:q.c,w});
export const serverTimestamp=()=>({$t:1}),arrayUnion=(...v)=>({$add:v}),arrayRemove=(...v)=>({$cut:v});
const canon=x=>C(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
const val=(v,o)=>v?.$add?[...(o||[]),...v.$add.filter(x=>!(o||[]).some(y=>canon(y)===canon(x)))]:v?.$cut?(o||[]).filter(y=>!v.$cut.some(x=>canon(x)===canon(y))):v?.$t?Date.now():v;
const mine=p=>me()&&p&&(p.emails||[]).includes(mail());
const uid=()=>me()?.uid,keys=(d,k)=>Object.keys(d).every(x=>k.includes(x));
/* coaches/{cid}/players is the same as players, but only that coach is let in, and only while they are turned on */
function space(c,db){const m=c.match(/^coaches\/([^/]+)\/(\w+)$/);if(!m)return{n:c,boss:coach(),at:''};const on=db.coaches?.[m[1]]?.ok===true;return{n:m[2],boss:on&&uid()===m[1],at:'coaches/'+m[1]+'/',on}}
function read(c,id,d,list){
  if(c==='people'){if(!list&&uid()===id)return;no()}
  if(c==='coaches'){if(coach()||!list&&uid()===id)return;no()}
  const s=space(c,load());if(s.boss)return;
  if(s.n==='site'&&(id==='prices'||s.at&&id==='who'||me()))return;if(s.n==='players'&&mine(d))return;if(s.n==='requests'&&me()&&d&&d.email===mail())return;if(s.n==='signups'&&!list&&uid()===id)return;no()}
function write(c,id,was,now,db){
  if(c==='people'){if(uid()===id&&(!now||keys(now,['coach'])))return;no()}
  if(c==='coaches'){
    if(!was&&now){if(uid()===id&&now.ok===false&&now.email===mail()&&keys(now,['email','name','date','ok']))return;no()}
    if(!now){if(coach()||uid()===id&&!was?.ok&&!('off'in(was||{})))return;no()}
    if(coach()&&[...new Set([...Object.keys(was),...Object.keys(now)])].filter(k=>canon(was[k])!==canon(now[k])).every(k=>k==='ok'||k==='off'))return;no()}
  const s=space(c,db);
  if(s.n==='signups'&&now){if(uid()!==id||now.email!==mail()||!keys(now,['email','name','player','date'])||s.at&&!s.on)no();return}
  if(s.boss)return;
  if(s.n==='players'&&was&&now&&mine(was)){const ch=[...new Set([...Object.keys(was),...Object.keys(now)])].filter(k=>canon(was[k])!==canon(now[k]));if(ch.every(k=>k==='practice'))return}
  if(s.n==='requests'&&!was&&now&&now.email===mail()&&mine(db[s.at+'players']?.[now.pid])&&keys(now,['pid','date','msg','email','pay']))return;
  no();
}
function commit(ops){const db=load();for(const o of ops){const t=db[o.c]=db[o.c]||{},was=t[o.id];let now=null;
    if(o.k==='set')now={...(o.m?was:null),...Object.fromEntries(Object.entries(o.d).map(([k,v])=>[k,val(v,o.m?was?.[k]:undefined)]))};
    if(o.k==='update'){if(!was)no();now={...was};for(const k in o.d)now[k]=val(o.d[k],was[k])}
    if(C(now)&&/undefined/.test(C(now)))throw Error('undefined');
    /* the real one refuses a list directly inside a list */
    (function chk(v,inA){if(Array.isArray(v)){if(inA)throw Error('nested array');v.forEach(x=>chk(x,true))}else if(v&&typeof v==='object')Object.values(v).forEach(x=>chk(x,false))})(now,false);
    write(o.c,o.id,was,now,db);window.WRITES=(window.WRITES||[]).concat({k:o.k,c:o.c,id:o.id,f:o.d&&Object.keys(o.d)});
    if(now)t[o.id]=now;else delete t[o.id]}
  localStorage.setItem(K,C(db));tell()}
const snap=(id,d)=>({id,exists:()=>!!d,data:()=>d&&JSON.parse(C(d))});
const wait=()=>new Promise(r=>setTimeout(r,15));
function get(q){const db=load(),t=db[q.c]||{};
  if(q.id!==undefined){read(q.c,q.id,t[q.id]);return snap(q.id,t[q.id])}
  if(!q.w.length&&!(q.c==='coaches'||q.c==='people'?coach():space(q.c,db).boss))no();
  const l=Object.entries(t).filter(([,d])=>q.w.every(w=>w.o==='array-contains'?(d[w.f]||[]).includes(w.v):d[w.f]===w.v));l.forEach(([id,d])=>read(q.c,id,d,true));
  return{docs:l.map(([id,d])=>snap(id,d)),metadata:{fromCache:false}}}
function tell(){W.forEach(w=>setTimeout(()=>{if(W.has(w))try{w.f(get(w.q))}catch(e){w.e&&w.e(e)}},5))}
addEventListener('storage',e=>{if(e.key===K)tell()});
export const getDoc=async q=>{await wait();return get(q)},getDocs=getDoc,getDocsFromServer=getDoc;
export const onSnapshot=(q,o,f,e)=>{if(typeof o==='function'){e=f;f=o}const w={q,f,e};W.add(w);setTimeout(()=>{if(W.has(w))try{f(get(q))}catch(x){e&&e(x)}},25);return()=>W.delete(w)};
const one=k=>async(r,d)=>{commit([{k,c:r.c,id:r.id,d}])};
export const setDoc=one('set'),updateDoc=one('update'),deleteDoc=one('delete');
export const writeBatch=()=>{const o=[],a=k=>(r,d,x)=>o.push({k,c:r.c,id:r.id,d,m:x?.merge});return{set:a('set'),update:a('update'),delete:a('delete'),commit:async()=>commit(o)}};
export const waitForPendingWrites=async()=>{},terminate=async()=>{},clearIndexedDbPersistence=async()=>{};
export const runTransaction=async(d,f)=>{if(window.OFFLINE)throw Error('unavailable');const o=[];await wait();const r=await f({get:async q=>get(q),set:(r,d)=>o.push({k:'set',c:r.c,id:r.id,d})});if(o.length)commit(o);return r};
