/* Stand-in for Firestore with the same access rules as firestore.rules, shared between tabs through localStorage. */
const K='fakeDB',COACH='coach@example.com',W=new Set();
const load=()=>JSON.parse(localStorage.getItem(K)||'{}'),me=()=>window.__user,mail=()=>(me()?.email||'').toLowerCase(),coach=()=>mail()===COACH;
const no=()=>{const e=new Error('permission-denied');e.code='permission-denied';throw e},C=JSON.stringify;
export const initializeFirestore=()=>({}),persistentLocalCache=()=>({}),persistentMultipleTabManager=()=>({});
export const doc=(d,c,id)=>({c,id}),collection=(d,c)=>({c,w:[]}),where=(f,o,v)=>({f,o,v}),query=(q,...w)=>({c:q.c,w});
export const serverTimestamp=()=>({$t:1}),arrayUnion=(...v)=>({$add:v}),arrayRemove=(...v)=>({$cut:v});
const canon=x=>C(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
const val=(v,o)=>v?.$add?[...(o||[]),...v.$add.filter(x=>!(o||[]).some(y=>canon(y)===canon(x)))]:v?.$cut?(o||[]).filter(y=>!v.$cut.some(x=>canon(x)===canon(y))):v?.$t?Date.now():v;
const mine=p=>me()&&p&&(p.emails||[]).includes(mail());
function read(c,id,d,list){if(coach())return;
  if(c==='site'&&(id==='prices'||me()))return;if(c==='players'&&mine(d))return;if(c==='requests'&&me()&&d&&d.email===mail())return;if(c==='signups'&&!list&&me()?.uid===id)return;no()}
function write(c,id,was,now,db){
  if(c==='signups'&&now&&!coach()||c==='signups'&&now&&me()?.uid===id){if(me()?.uid!==id||now.email!==mail()||Object.keys(now).some(k=>!['email','name','player','date'].includes(k)))no();return}
  if(coach())return;
  if(c==='players'&&was&&now&&mine(was)){const ch=[...new Set([...Object.keys(was),...Object.keys(now)])].filter(k=>canon(was[k])!==canon(now[k]));if(ch.every(k=>k==='practice'))return}
  if(c==='requests'&&!was&&now&&now.email===mail()&&mine(db.players?.[now.pid])&&Object.keys(now).every(k=>['pid','date','msg','email','pay'].includes(k)))return;
  no();
}
function commit(ops){const db=load();for(const o of ops){const t=db[o.c]=db[o.c]||{},was=t[o.id];let now=null;
    if(o.k==='set')now=Object.fromEntries(Object.entries(o.d).map(([k,v])=>[k,val(v)]));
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
  if(!coach()&&!q.w.length)no();
  const l=Object.entries(t).filter(([,d])=>q.w.every(w=>w.o==='array-contains'?(d[w.f]||[]).includes(w.v):d[w.f]===w.v));l.forEach(([id,d])=>read(q.c,id,d,true));
  return{docs:l.map(([id,d])=>snap(id,d)),metadata:{fromCache:false}}}
function tell(){W.forEach(w=>setTimeout(()=>{if(W.has(w))try{w.f(get(w.q))}catch(e){w.e&&w.e(e)}},5))}
addEventListener('storage',e=>{if(e.key===K)tell()});
export const getDoc=async q=>{await wait();return get(q)},getDocs=getDoc,getDocsFromServer=getDoc;
export const onSnapshot=(q,o,f,e)=>{const w={q,f,e};W.add(w);setTimeout(()=>{if(W.has(w))try{f(get(q))}catch(x){e&&e(x)}},25);return()=>W.delete(w)};
const one=k=>async(r,d)=>{commit([{k,c:r.c,id:r.id,d}])};
export const setDoc=one('set'),updateDoc=one('update'),deleteDoc=one('delete');
export const writeBatch=()=>{const o=[],a=k=>(r,d)=>o.push({k,c:r.c,id:r.id,d});return{set:a('set'),update:a('update'),delete:a('delete'),commit:async()=>commit(o)}};
export const waitForPendingWrites=async()=>{},terminate=async()=>{},clearIndexedDbPersistence=async()=>{};
