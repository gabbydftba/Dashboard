'use strict';
/* The next five to-dos and the Google files Gabby is working on. She taps one button, signs in with her Gmail, and this page
   reads them straight from Google. Google's pass lasts about an hour and stays in this tab. What was read is kept in meta/work,
   which only her login can open, so every device shows the last copy. Never write a file name or link in this repo: it is public. */
const WORK='gabby-p-work',GMAIL='gabby-p-gmail',SCOPES=['https://www.googleapis.com/auth/spreadsheets','https://www.googleapis.com/auth/drive.metadata.readonly'];
const work={data:null,ready:false,live:false,failed:'',join:null,tick:null};
const goodWork=d=>d&&Array.isArray(d.todos)&&Array.isArray(d.files)?d:null;
try{work.data=goodWork(JSON.parse(localStorage.getItem(WORK)))}catch(e){}
/* lock.js hands over the pass when she signs in on a device that was connected before */
const PASS={get(){try{const p=JSON.parse(sessionStorage.getItem(GMAIL));return p&&p.until>Date.now()?p.t:''}catch(e){return ''}},
  set(t){try{t?sessionStorage.setItem(GMAIL,JSON.stringify({t,until:Date.now()+55*60000})):sessionStorage.removeItem(GMAIL)}catch(e){}}};
const wantsGmail=()=>{try{return localStorage.getItem(GMAIL)==='1'}catch(e){return false}};
function startWork(fs,db,auth,au){
  const ref=fs.doc(db,'meta','work');let last=0,busy=null,sent='',sentAt=0;
  const draw=()=>{work.live=!!PASS.get();dispatchEvent(new Event('work'))};
  const store=d=>{work.data=d;try{localStorage.setItem(WORK,JSON.stringify(d))}catch(e){}};
  async function api(u,o){
    const r=await fetch(u,{credentials:'omit',...o,headers:{Authorization:'Bearer '+PASS.get(),...(o?{'Content-Type':'application/json'}:{})}});
    if(r.ok)return r.json();
    const t=await r.text();if(r.status===401){PASS.set('');throw Error('pass')}
    throw Error(/SERVICE_DISABLED|has not been used in project/.test(t)?'enable':/SCOPE_INSUFFICIENT|insufficient authentication scopes/i.test(t)?'scope':'google '+r.status);
  }
  const drive=(q,n)=>api('https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q:q+" and trashed = false and 'me' in owners",orderBy:'modifiedTime desc',pageSize:n,fields:'files(id,name,mimeType,webViewLink,modifiedTime)'})).then(r=>r.files||[]);
  const KIND={document:'doc',spreadsheet:'sheet',presentation:'slides'},TYPE='application/vnd.google-apps.',SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
  async function grid(){
    const f=(await drive("mimeType = '"+TYPE+"spreadsheet' and name contains 'To Do List'",1))[0];if(!f)throw Error('nolist');
    const tab=(await api(SHEETS+f.id+'?fields=sheets.properties.title')).sheets[0].properties.title,at="'"+tab.replace(/'/g,"''")+"'!";
    const rows=(await api(SHEETS+f.id+'/values/'+encodeURIComponent(at+'A1:Z1000'))).values||[[]],head=rows[0].map(h=>h.trim().toLowerCase()),col=n=>head.indexOf(n);
    if(col('task')<0||col('status')<0)throw Error('columns');
    return{f,at,rows,col,cell:(r,n)=>col(n)<0?'':String(r[col(n)]||'').trim()};
  }
  /* the first five rows that aren't Done or Waiting, in the order of the sheet */
  const five=g=>g.rows.map((r,i)=>({row:i+1,task:g.cell(r,'task'),owner:g.cell(r,'owner'),due:g.cell(r,'due'),status:g.cell(r,'status')})).slice(1).filter(x=>x.task&&!/^(done|waiting)$/i.test(x.status)).slice(0,5);
  async function share(){
    const t=JSON.stringify({...work.data,at:0});if(t===sent&&Date.now()-sentAt<600000)return;
    sent=t;sentAt=Date.now();await fs.setDoc(ref,{text:JSON.stringify(work.data)});
  }
  function load(){
    if(!PASS.get()){if(work.live)draw();return Promise.resolve()}if(busy)return busy;last=Date.now();
    const since=new Date(Date.now()-30*864e5).toISOString().slice(0,19);
    return busy=Promise.all([grid(),drive('('+Object.keys(KIND).map(k=>"mimeType = '"+TYPE+k+"'").join(' or ')+") and modifiedTime > '"+since+"'",30)]).then(([g,files])=>{
      if(!auth.currentUser)return;
      store({at:Date.now(),sheet:g.f.webViewLink,todos:five(g),files:files.filter(f=>!/^archive\b/i.test(f.name)).slice(0,12).map(f=>({name:f.name,kind:KIND[f.mimeType.replace(TYPE,'')],url:f.webViewLink,at:Date.parse(f.modifiedTime)}))});
      work.failed='';share().catch(e=>console.warn(e));
    }).catch(e=>{console.warn(e);work.failed=e.message}).finally(()=>{busy=null;draw()});
  }
  /* called straight from a tap, or the browser blocks Google's window */
  work.join=async()=>{
    const g=new au.GoogleAuthProvider();SCOPES.forEach(s=>g.addScope(s));g.setCustomParameters({login_hint:auth.currentUser.email});
    const c=au.GoogleAuthProvider.credentialFromResult(await au.reauthenticateWithPopup(auth.currentUser,g));
    if(!c||!c.accessToken)throw Error('scope');PASS.set(c.accessToken);
    if(busy)await busy;work.failed='';await load();if(work.failed)throw Error(work.failed);
    try{localStorage.setItem(GMAIL,'1')}catch(e){}
  };
  work.tick=async(x,status)=>{
    if(!PASS.get())await work.join();if(busy)await busy;
    const g=await grid(),is=r=>r&&g.cell(r,'task')===x.task;let i=x.row-1;if(!is(g.rows[i]))i=g.rows.findIndex((r,k)=>k&&is(r)); /* the row moved */
    if(i<1)throw Error('gone');
    let c=g.col('status'),a='';for(c++;c>0;c=Math.floor((c-1)/26))a=String.fromCharCode(65+(c-1)%26)+a;
    const cell=g.at+a+(i+1);await api(SHEETS+g.f.id+'/values/'+encodeURIComponent(cell)+'?valueInputOption=RAW',{method:'PUT',body:JSON.stringify({range:cell,values:[[status]]})});
    await load();
  };
  fs.onSnapshot(ref,s=>{work.ready=true;let d=null;try{d=s.exists()&&goodWork(JSON.parse(s.data().text))}catch(e){}if(d&&(!work.data||d.at>(work.data.at||0)))store(d);draw()},e=>{console.warn(e);work.ready=true;draw()});
  load();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>15000)load()});
  addEventListener('online',load);setInterval(()=>{if(!document.hidden)load()},60000);
}
const goodLink=u=>/^https:\/\/docs\.google\.com\//.test(u)?u:'https://drive.google.com/drive/recent';
const dueLine=x=>{const t=Date.parse(x.due),late=t&&t<new Date().setHours(0,0,0,0);return[x.due&&(late?'Was due ':'Due ')+x.due.replace(', '+new Date().getFullYear(),''),/^claude$/i.test(x.owner)&&'Claude does this one'].filter(Boolean).join(' · ')};
/* The top square */
function nextFive(){
  const body=el('div',{className:'body'}),d=work.data;
  if(d){
    if(!d.todos.length)body.append(el('p',{className:'none',textContent:'All done. Nothing is waiting on your list.'}));
    d.todos.forEach((x,i)=>{
      const c=el('input',{type:'checkbox','aria-label':'Done: '+x.task}),s=el('span',{},x.task),note=dueLine(x);c.dataset.k='next'+i;
      if(note)s.append(el('small',{textContent:note}));
      const line=el('div',{className:'line'},c,s);
      c.onchange=async()=>{c.disabled=true;line.classList.add('off');
        try{await work.tick(x,'Done');
          toast('Marked done in your sheet',el('button',{textContent:'Undo',onclick:()=>{$('toast').hidden=true;work.tick(x,x.status==='Ready'?'Ready':'To do').catch(()=>toast("That didn't go through. Change it in the sheet."))}}));
        }catch(e){console.warn(e);render();toast("That didn't save. Check your internet and try again.")}};
      body.append(line)});
    if(!work.live&&work.ready){const b=el('button',{className:'dark',textContent:'Update',onclick:e=>{e.stopPropagation();joinGmail(b)}});body.append(el('div',{className:'asof'},el('small',{textContent:'From '+new Date(d.at||0).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'})}),b))}
    else if(work.failed)body.append(el('p',{className:'more',textContent:"Couldn't update just now. This is the last copy."}));
  }else body.append(el('p',{className:'none',textContent:work.ready?'Tap to sign in with your Gmail. Your To Do List and your Google files fill in by themselves.':'Loading your list…'}));
  const w=floatWin('My next 5','',body,0,()=>{if(work.data)window.open(goodLink(work.data.sheet),'_blank','noopener');else if(work.ready)openConnect()});
  if(work.data)w.querySelector('.head button').setAttribute('aria-label','Open my To Do List');
  return w;
}
/* One small square for each file */
const PAPER={doc:'Doc',sheet:'Spreadsheet',slides:'Slides'};
const ago=t=>{const n=Math.round((noon(today())-noon(stamp(new Date(t))))/864e5);return n<1?'Edited today':n===1?'Edited yesterday':n<7?'Edited '+n+' days ago':'Edited '+new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})};
function workTiles(){
  if(!work.data||!work.data.files.length)return null;
  return el('section',{id:'work','aria-label':'What I\u2019m working on'},...work.data.files.map((f,i)=>{
    const k=PAPER[f.kind]?f.kind:'doc',a=el('a',{className:'win tile',href:goodLink(f.url),target:'_blank',rel:'noopener'},el('i',{className:'paper '+k,'aria-hidden':'true'}),el('b',{textContent:f.name}),el('small',{textContent:PAPER[k]+' · '+ago(f.at)}));
    a.style.animationDelay=-((performance.now()/1000+i*1.7)%7)+'s';return a}));
}
/* Signing in with Gmail */
const WHY={enable:'Your sign-in worked, but Google needs your files switched on for this site first. Do step 1, wait a minute, then try again.',scope:'Google signed you in without the list permissions. Try again and tick both boxes.',nolist:"I couldn't find a Google Sheet with To Do List in its name.",columns:'Your To Do List needs a Task column and a Status column in its first tab.'};
const whyNot=e=>/popup-closed|cancelled-popup|user-cancelled/.test(e.code)?'':/user-mismatch/.test(e.code)?'Pick the same Gmail you open this dashboard with.':/popup-blocked/.test(e.code)?'Your browser blocked the Google window. Allow pop-ups for this site and try again.':WHY[e.message]||'Google didn\u2019t connect. If its window said access blocked, tell Claude exactly what it said.';
async function joinGmail(b){b.disabled=true;try{await work.join();toast('Up to date')}catch(e){console.warn(e);if(WHY[e.message])openConnect(whyNot(e));else{const t=whyNot(e);if(t)toast(t)}}b.disabled=false}
function openConnect(said){
  openId='connect';const msg=el('p',{role:'status',textContent:said||''}),go=el('button',{className:'dark',textContent:'Sign in with Gmail'}),b=t=>el('b',{textContent:t});
  go.onclick=async()=>{if(!work.join)return;go.disabled=true;msg.textContent='Waiting for Google…';try{await work.join();$('dlg').close();toast('Your lists are connected')}catch(e){console.warn(e);msg.textContent=whyNot(e)}go.disabled=false};
  show(el('div',{textContent:'Connect my Gmail'}),el('ol',{},
    el('li',{},b('Once only: '),el('a',{href:'https://console.cloud.google.com/flows/enableapi?apiid=drive.googleapis.com,sheets.googleapis.com&project='+encodeURIComponent(CLOUD.projectId||''),target:'_blank',rel:'noopener',textContent:'turn on Google Drive and Sheets'}),' for your site. Press ',b('Next'),' or ',b('Enable'),' until it says it\u2019s on, then come back here.'),
    el('li',{},'Sign in with the button below. Google may say the app isn\u2019t verified, because it\u2019s your own. Choose ',b('Advanced'),', then ',b('Go to'),', and tick both boxes.')),
    el('div',{className:'foot'},go),msg,el('p',{textContent:'This lets your dashboard read your sheets and see the names of your files, and mark a to-do done. Google\u2019s pass lasts about an hour, so after that you tap Update to refresh.'}));
}
addEventListener('work',()=>{if(window.DASH&&!$('dlg').open)render()});
