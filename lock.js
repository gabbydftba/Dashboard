'use strict';
/* Keeps the dashboard closed until Gabby signs in with Google, using the same login as the tennis page (academy/config.js).
   Only the coach may read meta/app, so the database rules decide who gets in and no address is written here.
   script.js, which draws the page, isn't loaded until then. Lists live on each device, and the latest copy is kept in
   meta/dash so a new device can start from it. Nothing personal may be written in this repo: it is public. */
(()=>{
  const SDK='https://www.gstatic.com/firebasejs/13.4.0/firebase-',KEY='gabby-p-dashboard',OK='gabby-p-open',ACAD='gabby-p-academy',box=document.getElementById('lock');
  let au,fs,auth,db,open=false,busy=false,stop=null;
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
  const show=(t,b,fn)=>{if(open)return;box.replaceChildren(Object.assign(document.createElement('h1'),{textContent:'Gabby P'}),Object.assign(document.createElement('p'),{textContent:t}));
    if(b){const x=Object.assign(document.createElement('button'),{textContent:b,className:'dark',onclick:fn});box.append(x)}};
  function enter(){
    if(open)return;open=true;box.remove();document.documentElement.classList.remove('locked');
    const s=document.createElement('script');s.src='script.js?v=9';document.body.append(s);
    document.getElementById('lockit').onclick=async()=>{put(OK,null);put(ACAD,null);if(stop)stop();try{if(auth)await au.signOut(auth)}catch(e){}location.reload()};
  }
  function signIn(){
    const g=new au.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});
    au.signInWithPopup(auth,g).catch(e=>{if(!/popup-closed|cancelled-popup|user-cancelled/.test(e.code))show('Google sign-in did not open. Try again.','Sign in with Google',signIn)});
  }
  /* Lessons on the dashboard come straight from the Academy schedule and change the moment it does. Only reads, never writes. */
  function lessons(){
    if(stop)return;const arr=v=>Array.isArray(v)?v:[],n=new Date(),d=new Date(n.getFullYear(),n.getMonth(),n.getDate()-2),from=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    stop=fs.onSnapshot(fs.collection(db,'players'),s=>{
      put(ACAD,JSON.stringify(s.docs.map(x=>x.data()).map(p=>({name:String(p.name||'').slice(0,80),start:p.start||'',slots:arr(p.slots),extra:arr(p.extra).filter(x=>x&&x.date>=from),skip:arr(p.skip).filter(x=>x>=from),log:arr(p.log).filter(x=>x&&x.date).map(x=>x.date+(x.time?'T'+x.time:'')).filter(x=>x>=from)}))));
      dispatchEvent(new Event('academy'));
    },e=>{stop=null;console.warn(e)});
  }
  async function check(u){
    if(!u){if(open){put(OK,null);put(ACAD,null);return location.reload()}return show('This page is private.','Sign in with Google',signIn)}
    if(busy)return;busy=true;
    try{
      await fs.getDoc(fs.doc(db,'meta','app'));
      const ref=fs.doc(db,'meta','dash'),d=await fs.getDoc(ref),kept=d.exists()?d.data().text:'',here=get(KEY),full=/"t":/.test(here||'');
      /* a device whose lists are all empty never replaces the copy, it takes it */
      if(full){if(here!==kept)fs.setDoc(ref,{text:here}).catch(e=>console.warn(e))}else if(kept&&!open)put(KEY,kept);
      put(OK,'1');enter();lessons();
    }catch(e){
      if(e.code!=='permission-denied'){if(!open)show('No connection. Check your internet.','Try again',()=>location.reload())}
      else{put(OK,null);put(ACAD,null);if(open)return location.reload();show('This page is private, and that Google account can\u2019t open it.','Use another account',signIn)}
    }finally{busy=false}
  }
  /* a device she already opened goes straight in, and is checked again behind the scenes */
  if(get(OK)==='1'&&get(KEY))enter();else show('Opening');
  Promise.all(['app','auth','firestore'].map(n=>import(SDK+n+'.js'))).then(([a,b,c])=>{
    au=b;fs=c;const x=a.initializeApp(CLOUD);auth=au.getAuth(x);db=fs.initializeFirestore(x,{});au.onAuthStateChanged(auth,check);
  }).catch(e=>{console.warn(e);show('No connection. Check your internet.','Try again',()=>location.reload())});
})();
