'use strict';
/* The next five to-dos and the Google files Gabby is working on. bridge.gs runs inside her To Do List sheet and sends them.
   Its address is kept in meta/google, which only her login can open. Never write it, a file name or a file link in this repo: it is public. */
const WORK='gabby-p-work',BRIDGE=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
const work={on:null,data:null,failed:'',ask:null,save:null};
try{const d=JSON.parse(localStorage.getItem(WORK));if(d&&Array.isArray(d.todos)&&Array.isArray(d.files)){work.data=d;work.on=true}}catch(e){}
function startWork(fs,db,auth){
  const ref=fs.doc(db,'meta','google');let url='',last=0,busy=null;
  const draw=()=>dispatchEvent(new Event('work'));
  async function call(to,body){
    /* text/plain on purpose: Apps Script can't answer the check a browser sends before JSON */
    const r=await fetch(to,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify({...body,token:await auth.currentUser.getIdToken()})});
    const o=await r.json();if(o.error)throw Error(o.error);if(!Array.isArray(o.todos))throw Error('answer');return o;
  }
  const keep=o=>{if(!auth.currentUser)return;work.data={...work.data,...o};work.failed='';try{localStorage.setItem(WORK,JSON.stringify(work.data))}catch(e){}draw()};
  function load(){
    if(!url||busy)return busy;last=Date.now();
    return busy=call(url,{}).then(keep).catch(e=>{console.warn(e);work.failed=e.message;draw()}).finally(()=>{busy=null});
  }
  work.ask=async b=>{if(!url)throw Error('off');if(busy)await busy;keep(await call(url,b))};
  work.save=async to=>{const o=await call(to,{});await fs.setDoc(ref,{url:to});url=to;work.on=true;keep(o)};
  fs.getDoc(ref).then(d=>{const u=d.exists()?String(d.data().url):'';url=BRIDGE.test(u)?u:'';work.on=!!url;if(!url){work.data=null;try{localStorage.removeItem(WORK)}catch(e){}}draw();load()}).catch(e=>{console.warn(e);work.failed='offline';draw()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>15000)load()});
  addEventListener('online',load);
  setInterval(()=>{if(!document.hidden)load()},120000);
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
        try{await work.ask({do:'status',row:x.row,task:x.task,status:'Done'});
          toast('Marked done in your sheet',el('button',{textContent:'Undo',onclick:()=>{$('toast').hidden=true;work.ask({do:'status',row:x.row,task:x.task,status:x.status==='Ready'?'Ready':'To do'}).catch(()=>toast("That didn't go through. Change it in the sheet."))}}));
        }catch(e){console.warn(e);render();toast("That didn't save. Check your internet and try again.")}};
      body.append(line)});
    if(work.failed)body.append(el('p',{className:'more',textContent:work.failed==='account'?'Not updating: sign in here with the Google account that owns your To Do List.':"Couldn't update just now. This is the last copy."}));
  }else body.append(el('p',{className:'none',textContent:work.on===false?'Tap to connect your To Do List and your Google files. You only do this once.':work.failed?"Couldn't load your list. Check your internet.":'Loading your list…'}));
  const w=floatWin('My next 5','',body,0,()=>{if(work.on===false)openConnect();else if(work.data)window.open(goodLink(work.data.sheet),'_blank','noopener')});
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
/* Setting it up, once */
function openConnect(){
  openId='connect';const url=el('input',{type:'text',id:'bridge',className:'box',autocomplete:'off',placeholder:'https://script.google.com/macros/s/…/exec'}),msg=el('p',{role:'status'}),go=el('button',{className:'dark',textContent:'Connect'});
  const cp=el('button',{type:'button',className:'dark',textContent:'Copy the code',onclick:async()=>{
    try{const r=await fetch('bridge.gs?v=1');if(!r.ok)throw 0;await navigator.clipboard.writeText((await r.text()).replace('DASHBOARD_KEY',CLOUD.apiKey));cp.textContent='Copied'}catch(e){msg.textContent="The code didn't copy. Tap the button again."}}});
  const li=(...k)=>el('li',{},...k),b=t=>el('b',{textContent:t});
  const form=el('form',{},el('label',{htmlFor:'bridge',textContent:'Web app URL'}),url,el('div',{className:'foot'},go));
  form.onsubmit=async e=>{e.preventDefault();const u=url.value.trim();
    if(!BRIDGE.test(u)){msg.textContent='That needs to be the Web app URL. It starts with https://script.google.com/macros/s/ and ends with /exec.';return}
    if(!work.save){msg.textContent='Still signing you in. Try again in a few seconds.';return}
    go.disabled=true;msg.textContent='Connecting. This can take a few seconds.';
    try{await work.save(u);$('dlg').close();toast('Connected')}
    catch(x){console.warn(x);msg.textContent=x.message==='account'?'It works, but this dashboard is signed in with a different Google account than your To Do List.':/fetch|JSON|Load failed|NetworkError/i.test(x.message)?'No answer. In the deployment, check that Who has access is set to Anyone, then try again.':'It answered with a problem: '+x.message}
    go.disabled=false};
  show(el('div',{textContent:'Connect my Google files'}),el('p',{textContent:'Do this once, on a computer. After that it updates by itself on every device.'}),
    el('ol',{},li('Copy the code. ',cp),li('Open your To Do List in Google Sheets. At the top, choose ',b('Extensions'),', then ',b('Apps Script'),'.'),li('Delete what is in the box, paste the code and press ',b('Save'),'.'),
      li('Choose ',b('Deploy'),', then ',b('New deployment'),'. Tap the gear and pick ',b('Web app'),'.'),li('Set Execute as to ',b('Me'),' and Who has access to ',b('Anyone'),'. Press ',b('Deploy'),'.'),
      li('Press ',b('Authorize access'),' and pick your account. Google says the app isn\u2019t verified, because it\u2019s your own. Choose ',b('Advanced'),', then ',b('Go to'),' your project, and allow it.'),li('Copy the ',b('Web app URL'),' and paste it here.')),
    form,msg,el('p',{textContent:'Anyone only means Google lets the request through. The code answers nobody but you, signed in here. Google\u2019s permission screen is broad, but this code only reads your To Do List and the names of your recent files, and marks to-dos done.'}));
}
addEventListener('work',()=>{if(window.DASH&&!$('dlg').open)render()});
