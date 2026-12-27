'use strict';
/* Google sign-in and shared data (Firebase Auth and Firestore, free Spark plan).
   This file only moves data. The pages are in app.js. Who may see what is decided by firestore.rules.

   players/{id}    one player, plus emails:[the Google addresses that may open it]
   requests/{id}   "can't make it" notes from a client
   site/prices     what lessons cost, public. site/pay: the coach's Venmo and Zelle, signed-in people only
   signups/{uid}   someone who signed in but isn't connected to a player yet
   meta/app        {v: data version, since: first calendar sync}
   backups/{day}   daily copy, kept 30 days                                                      */
const Cloud=(()=>{
  const SDK='https://www.gstatic.com/firebasejs/13.4.0/firebase-',KEEP=30;
  /* Data version. To change the shape of a player: add a step here that turns the old shape into the new one, then raise V.
     The coach's browser saves a full backup before it runs the steps. Never change a shape without a step. */
  const V=1,STEPS={/* 2:p=>({...p,newField:''}) */};
  let au,fs,auth,db,h,user=null,role='',meta={},stops=[],raw=new Map(),reqs=new Map(),live=false;
  const doc=(...a)=>fs.doc(db,...a),col=n=>fs.collection(db,n),email=()=>(user?.email||'').toLowerCase();
  const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  /* same text for the same data, whatever order the keys come back in */
  const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
  const say=e=>{console.warn(e);h.error(e?.code||'')};

  async function start(handlers){
    h=handlers;h.state('load');
    try{
      const[a,b,c]=await Promise.all(['app','auth','firestore'].map(n=>import(SDK+n+'.js')));au=b;fs=c;
      const x=a.initializeApp(CLOUD);auth=au.getAuth(x);
      db=fs.initializeFirestore(x,{ignoreUndefinedProperties:true,localCache:fs.persistentLocalCache({tabManager:fs.persistentMultipleTabManager()})});
    }catch(e){console.warn(e);return h.state('offline')}
    fs.onSnapshot(doc('site','prices'),d=>h.prices(d.exists()?d.data():null),e=>console.warn(e));
    au.onAuthStateChanged(auth,u=>enter(u).catch(e=>{console.warn(e);h.state('offline')}));
  }
  async function enter(u){
    stops.forEach(f=>f());stops=[];raw=new Map();reqs=new Map();live=false;user=u;role='';
    if(!u)return h.state('out');
    h.state('load');
    /* only the coach may read meta, so the rules decide who is the coach and no address is stored here */
    try{const d=await fs.getDoc(doc('meta','app'));meta=d.exists()?d.data():{};role='coach'}
    catch(e){if(e.code==='permission-denied')role='client';else{let r='';try{r=localStorage.getItem('academy-role')||''}catch(x){}if(!r.startsWith(u.uid+':'))return h.state('offline');role=r.split(':')[1]}}
    if(user!==u)return;
    try{localStorage.setItem('academy-role',u.uid+':'+role)}catch(x){}
    if(role==='coach'&&(meta.v||0)>V)return h.state('old');
    watch(doc('site','pay'),d=>h.till(d.exists()?d.data():null));
    if(role==='coach')await coach();else client();
  }
  const watch=(q,fn,bad=say)=>stops.push(fs.onSnapshot(q,{includeMetadataChanges:true},fn,bad));
  /* Hold the first page until the server has answered, so an old copy is never saved over newer data. Offline, use the copy on this device. */
  function players(q,then){
    let last='',slow=setTimeout(()=>{slow=0;if(held)held()},navigator.onLine?6000:600),held=null;
    stops.push(()=>clearTimeout(slow));
    watch(q,s=>{
      const go=()=>{held=null;clearTimeout(slow);const list=s.docs.map(d=>({...d.data(),id:d.id}));raw=new Map(list.map(p=>[p.id,p]));const c=canon(list.map(({at,...p})=>p));if(live&&c===last)return;last=c;const first=!live;live=true;then(list,first)};
      if(!live&&s.metadata.fromCache&&slow)held=go;else go();
    },e=>{live?say(e):(console.warn(e),h.state('offline'))});
  }
  const requests=q=>watch(q,s=>{const l=s.docs.map(d=>({...d.data(),id:d.id}));reqs=new Map(l.map(r=>[r.id,r]));h.requests(l)});

  async function coach(){
    if(meta.v&&meta.v<V)await upgrade();
    if(!meta.v){meta={v:V,since:''};fs.setDoc(doc('meta','app'),meta).catch(say)}
    players(col('players'),(l,first)=>{h.players(l,meta.since||'');if(first){h.state('coach');if(l.length)daily()}});
    requests(col('requests'));
    watch(col('signups'),s=>h.signups(s.docs.map(d=>({...d.data(),id:d.id}))));
  }
  async function upgrade(){
    const s=await fs.getDocsFromServer(col('players')),list=s.docs.map(d=>({...d.data(),id:d.id}));
    await copy('before-v'+(meta.v+1),list);
    for(const p of list){let q=p;for(let v=meta.v+1;v<=V;v++)if(STEPS[v])q=STEPS[v](q);const{id,...rest}=q;await fs.setDoc(doc('players',id),rest)}
    meta={...meta,v:V};await fs.setDoc(doc('meta','app'),meta);
  }
  function client(){
    players(fs.query(col('players'),fs.where('emails','array-contains',email())),l=>{h.players(l,'');h.state(l.length?'client':'new')});
    requests(fs.query(col('requests'),fs.where('email','==',email())));
    watch(doc('signups',user.uid),d=>h.waiting(d.exists()?d.data():null));
  }

  /* ---------- backups ---------- */
  /* one document holds up to 1 MB, so a long list is split */
  async function copy(name,list){
    const t=JSON.stringify({since:meta.since||'',players:list.map(({at,...p})=>p)}),n=Math.ceil(t.length/300000);
    for(let i=0;i<n;i++)await fs.setDoc(doc('backups',name+(i?'_'+i:'')),{name,i,n,count:list.length,text:t.slice(i*300000,(i+1)*300000)});
  }
  async function daily(){
    try{
      if((await fs.getDoc(doc('backups',day(0)))).exists())return;
      await copy(day(0),[...raw.values()]);
      for(let i=1;i<=10;i++)fs.deleteDoc(doc('backups',day(-KEEP-i))).catch(()=>{});
    }catch(e){console.warn(e)}
  }
  async function backups(){
    const s=await fs.getDocs(col('backups')),m={};s.docs.forEach(d=>{const x=d.data();(m[x.name]=m[x.name]||[])[x.i]=x});
    return Object.entries(m).filter(([,a])=>a.filter(Boolean).length>=a[0]?.n).map(([name,a])=>({name,count:a[0].count,data:JSON.parse(a.slice(0,a[0].n).map(x=>x.text).join(''))})).sort((a,b)=>a.name<b.name?1:-1);
  }

  /* ---------- saving ---------- */
  /* Sends only the parts of a player that changed. was(id) gives the player as it looked before, cleaned the same way.
     drop lists the only players this save may delete, so a bug can't wipe anyone. */
  const LISTS=['log','updates','skip','extra','scores','emails'];
  function push(S,was,drop=[]){
    if(role!=='coach'||!live)return;
    const W=[];
    for(const p of S.players){
      const{id,...now}=p,old=raw.get(id),b=old&&was(id),ref=doc('players',id);
      if(!old){W.push(x=>x.set(ref,{...now,at:fs.serverTimestamp()}));continue}
      const up={},more={};
      for(const k in now){
        const a=now[k],c=b[k];
        /* practice days belong to the client: only ever add to them */
        if(k==='practice'){const n=a.filter(d=>!(old.practice||[]).includes(d));if(n.length)up[k]=fs.arrayUnion(...n);continue}
        if(canon(a)===canon(c))continue;
        const A=LISTS.includes(k)?a.map(canon):[],C=LISTS.includes(k)?c.map(canon):[];
        /* add and remove single entries, so two devices can't overwrite each other's list */
        if(LISTS.includes(k)&&canon(c)===canon(old[k])&&new Set(A).size===A.length&&new Set(C).size===C.length){
          const add=a.filter((_,i)=>!C.includes(A[i])),cut=c.filter((_,i)=>!A.includes(C[i]));
          if(cut.length)up[k]=fs.arrayRemove(...cut);
          if(add.length)(cut.length?more:up)[k]=fs.arrayUnion(...add);
        }else up[k]=a;
      }
      if(Object.keys(up).length)W.push(x=>x.update(ref,{...up,at:fs.serverTimestamp()}));
      if(Object.keys(more).length)W.push(x=>x.update(ref,more));
    }
    for(const id of drop)if(raw.has(id)&&!S.players.some(p=>p.id===id))W.push(x=>x.delete(doc('players',id)));
    for(const r of S.requests)if(!reqs.has(r.id)){const{id,...x}=r;W.push(w=>w.set(doc('requests',id),x))}
    for(const id of reqs.keys())if(!S.requests.some(r=>r.id===id))W.push(w=>w.delete(doc('requests',id)));
    if((S.since||'')!==(meta.since||'')){meta={...meta,since:S.since};W.push(x=>x.set(doc('meta','app'),meta))}
    for(let i=0;i<W.length;i+=400){const b=fs.writeBatch(db);W.slice(i,i+400).forEach(f=>f(b));b.commit().catch(say)}
  }
  return{
    on:!!CLOUD,start,push,copy:n=>copy(n,[...raw.values()]),backups,canon,
    user:()=>user,email,
    /* must run straight from a tap, or Safari blocks the Google window */
    signIn(){if(!auth)return;const g=new au.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});au.signInWithPopup(auth,g).catch(e=>{if(!/popup-closed|cancelled-popup|user-cancelled/.test(e.code))say(e)})},
    /* leaves nothing behind on a shared phone. Returns false if changes are still waiting to upload */
    async signOut(){
      if(!await Promise.race([fs.waitForPendingWrites(db).then(()=>true),new Promise(r=>setTimeout(r,5000,false))]))return false;
      stops.forEach(f=>f());stops=[];await au.signOut(auth);try{localStorage.removeItem('academy-role');await fs.terminate(db);await fs.clearIndexedDbPersistence(db)}catch(e){console.warn(e)}return true;
    },
    practice:(id,d,yes)=>fs.updateDoc(doc('players',id),{practice:yes?fs.arrayUnion(d):fs.arrayRemove(d)}).catch(say),
    ask:r=>{const{id,...x}=r;return fs.setDoc(doc('requests',id),{...x,email:email()}).catch(say)},
    saveShop:(p,t)=>{fs.setDoc(doc('site','prices'),p).catch(say);fs.setDoc(doc('site','pay'),t).catch(say)},
    join:player=>fs.setDoc(doc('signups',user.uid),{email:email(),name:(user.displayName||'').slice(0,80),player:player.slice(0,80),date:day(0)}).catch(say),
    joined:id=>fs.deleteDoc(doc('signups',id)).catch(say)
  };
})();
