'use strict';
{
const KEY='academy-v1',$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* dates: always local, stored as YYYY-MM-DD */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const add=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date());
const gap=(a,b)=>Math.round((at(b)-at(a))/864e5);
const nice=(s,o={month:'short',day:'numeric'})=>at(s).toLocaleDateString('en-US',o);
const dayOf=s=>s===today()?'Today':s===add(today(),1)?'Tomorrow':nice(s,{weekday:'short',month:'short',day:'numeric'});
const clock=t=>{const[h,m]=t.split(':').map(Number);return(h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h<12?' am':' pm')};
const uid=()=>Math.random().toString(36).slice(2,9);
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const TC={orange:'#f0883e',beginner:'#3fb950',intermediate:'#58a6ff',advanced:'#bc8cff',none:'#9198a1'};
const lvl=p=>PLANS[p.track]||{name:'Level not set'};

/* ---------- saved data ---------- */
const str=(v,d='')=>typeof v==='string'?v.slice(0,2000):d, arr=v=>Array.isArray(v)?v:[], num=(v,a,b,d)=>Number.isFinite(+v)&&v!==''&&v!==null?Math.min(b,Math.max(a,+v)):d;
const okId=v=>typeof v==='string'&&/^[A-Za-z0-9]{1,40}$/.test(v), mails=v=>[...new Set(arr(v).map(x=>str(x).trim().toLowerCase()).filter(x=>/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(x)))].slice(0,8);
const isD=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v), isT=v=>typeof v==='string'&&/^\d\d:\d\d$/.test(v);
const skill=x=>({s:num(x.s,-1,4,-1),from:num(x.from,0,5,0),to:num(x.to,0,5,0)}),lines=v=>arr(v).map(x=>str(x)).filter(Boolean);
const kindOf=x=>KINDS[x.kind]?{kind:x.kind}:{};
const isSkip=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(v);
const spot=x=>({time:x.time,mins:num(x.mins,15,240,60),court:str(x.court),...kindOf(x),...(x.own?{own:true}:{})});
/* "Ann and Bo" is two people, "Ana, Ben and Cy" is three */
const guessKind=n=>{const c=n.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean).length;return c>2?'group':c===2?'semi':'private'};
/* ratings: UTR 1 to 16.5, ALTA level AA to C with a flight number, USTA NTRP 1.5 to 7.0 with C (computer) or S (self) */
function rate(o){o=o||{};const u=String(o.utr??'').trim(),a=String(o.alta??'').toUpperCase().replace(/[^A-C0-9]/g,''),n=String(o.ntrp??'').trim();
  return{utr:/^\d{1,2}(\.\d{1,2})?$/.test(u)&&+u>=1&&+u<=16.5?u:'',alta:/^(AA|A|B|C)([1-9]|10)?$/.test(a)?a:'',ntrp:/^\d(\.[05])?$/.test(n)&&+n>=1.5&&+n<=7?(+n).toFixed(1):'',ntrpType:/^[CS]$/.test(o.ntrpType)?o.ntrpType:''}}
function clean(o){
  if(!o||!Array.isArray(o.players))return null;
  const logs=a=>arr(a).filter(x=>x&&isD(x.date)).map(x=>({date:x.date,focus:num(x.focus,-1,4,0),note:str(x.note),...(isT(x.time)?{time:x.time}:{}),...kindOf(x)})).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
  return{sample:!!o.sample,since:isD(o.since)?o.since:'',players:o.players.filter(p=>p&&str(p.name)).map(p=>({
    id:okId(p.id)?p.id:uid(),name:str(p.name),age:num(p.age,3,110,''),track:PLANS[p.track]?p.track:'none',contact:str(p.contact),emails:mails(p.emails),kind:KINDS[p.kind]?p.kind:guessKind(str(p.name)),start:isD(p.start)?p.start:today(),
    duo:okId(p.duo)?p.duo:'',mate:str(p.mate),total:num(p.total,0,500,0),used:num(p.used,0,500,0),
    slots:arr(p.slots).filter(x=>x&&isT(x.time)).map(x=>({day:num(x.day,0,6,1),from:isD(x.from)?x.from:'',...spot(x)})),
    extra:arr(p.extra).filter(x=>x&&isD(x.date)&&isT(x.time)).map(x=>({date:x.date,...spot(x)})),
    skip:arr(p.skip).filter(isSkip),practice:arr(p.practice).filter(isD),work:arr(p.work).map(x=>str(x)).filter(Boolean),
    scores:(arr(p.scores).filter(x=>x&&isD(x.date)&&arr(x.v).length===5).map(x=>({date:x.date,v:x.v.map(n=>num(n,1,5,1))}))),
    goals:arr(p.goals).filter(x=>x&&str(x.t)).map(x=>({t:str(x.t),done:isD(x.done)?x.done:''})),
    /* mine: lessons someone had before they started sharing a package */
    log:logs(p.log),mine:logs(p.mine),
    /* priv and sum never go in the player's own record, because a client can open that. See cloud.js */
    priv:arr(p.priv).filter(x=>x&&isD(x.date)&&(str(x.text)||x.to)).map(x=>({id:okId(x.id)?x.id:uid(),date:x.date,text:str(x.text),...skill(x),les:!!x.les,on:!!x.on,r:okId(x.r)?x.r:''})),sum:str(p.sum),
    recaps:arr(p.recaps).filter(x=>x&&isD(x.date)).map(x=>({id:okId(x.id)?x.id:uid(),date:x.date,text:str(x.text),notes:arr(x.notes).filter(y=>y&&isD(y.date)).map(y=>({date:y.date,text:str(y.text),...skill(y)})),goals:lines(x.goals),next:lines(x.next),work:lines(x.work)})),
    told:num(p.told,0,9999,isD(p.sent)?arr(p.log).filter(x=>x&&isD(x.date)&&x.date<=p.sent).length:0),
    sent:isD(p.sent)?p.sent:'',rate:rate(p.rate),
    updates:arr(p.updates).filter(x=>x&&isD(x.date)&&(str(x.msg)||x.to)).map(x=>({id:okId(x.id)?x.id:uid(),date:x.date,msg:str(x.msg),s:num(x.s,-1,4,-1),from:num(x.from,0,5,0),to:num(x.to,0,5,0)}))})),
  busy:arr(o.busy).filter(x=>x&&isD(x.date)&&isT(x.time)).map(x=>({date:x.date,time:x.time,mins:num(x.mins,5,1439,60)})),
  requests:arr(o.requests).filter(r=>r&&isD(r.date)).map(r=>({id:okId(r.id)?r.id:uid(),pid:str(r.pid),date:r.date,msg:str(r.msg),email:str(r.email)}))};
}
function samples(){
  const t=today(),dow=at(t).getDay();
  const players=SAMPLES.map((s,i)=>{
    const day=(dow+s.slot[0])%7,last=s.slot[0]?add(t,s.slot[0]-7):add(t,-7),log=[],practice=[];
    for(let w=s.weeks-1;w>=0;w--)if((w*7+i*3)%5||!w)log.unshift({date:add(last,-7*w),focus:(w+i)%5,note:''});
    for(let d=0;d<s.weeks*7;d++)if(Math.abs(Math.sin((d+1)*12.9898+i*78.233)*43758.5453)%1<(i===3?.55:.32))practice.push(add(t,-d-1));
    return{id:'p'+(i+1),name:s.name,age:s.age,track:s.track,contact:s.contact,start:add(t,-7*s.weeks),total:s.total,used:s.used,slots:[{day,time:s.slot[1],mins:s.slot[2],court:s.slot[3]}],
      scores:[{date:add(t,-7*s.weeks),v:s.from},{date:add(t,-6),v:s.to}],goals:s.goals.map(g=>({t:g[0],done:g[1]?add(t,-9):''})),work:s.work,log,practice,priv:[{date:last,text:s.note,les:true}],sent:add(t,-s.sent),rate:s.rate,updates:[{date:last,msg:s.update[0],s:s.update[1],from:s.to[s.update[1]]-1,to:s.to[s.update[1]]}]}});
  return clean({sample:true,players,requests:[{pid:'p4',date:add(t,2),msg:'Tournament that day. Could we do Saturday morning?'}]});
}
let S=null,canSave=true;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
/* With logins on, everything lives in the shared database and this browser's older copy is only read once, to move it over.
   who: local (logins off), load, out, offline, old (newer version is live), new (not connected yet), asked (wants a coach account), client, coach */
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
/* the coach whose space is open: the head coach unless someone came in by another coach's link */
let boss=COACH,coaches=[],asked=null;
let who='local',joins=[],wait=null,base=new Map(),old=null,pend='';
if(Cloud.on){who='load';old=S&&!S.sample&&S.players.length&&!mem('academy-moved')?S:null;S={sample:false,since:'',players:[],requests:[]}}
S=S||samples();
let undo=null;
const mark=()=>{undo={b:JSON.stringify(S),a:''}};
function save(msg,noUndo,drop){
  share();
  if(Cloud.on){if(who!=='coach')return;S=clean(S);if(undo&&!undo.a)undo.a=JSON.stringify(S);Cloud.push(S,id=>base.get(id),drop)}
  else{if(undo&&!undo.a)undo.a=JSON.stringify(S);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){canSave=false}}
  render();if(!canSave)toast("This browser isn't saving. Turn off private browsing.");else if(msg)toast(msg,!noUndo);
}
let tt;
function toast(m,u){const b=$('#toast');b.innerHTML='<span>'+esc(m)+'</span>'+(u&&undo?'<button data-a="undo">Undo</button>':'');b.hidden=false;clearTimeout(tt);tt=setTimeout(()=>b.hidden=true,6000)}

/* ---------- lookups ---------- */
const P=id=>S.players.find(p=>p.id===id);
/* ---------- people who share a package ----------
   Ann and Bo is one player that holds the package, schedule and lesson dates. Ann and Bo each have a page of their own
   with duo set to its id, for notes, scores, goals, homework, recaps and login. share() copies the shared parts onto each page
   on every save, so a client's page needs nothing else. Lists of lessons and packages use solo(), so nothing counts twice. */
const mates=p=>S.players.filter(q=>q.duo&&q.duo===p.id),team=p=>p&&p.duo&&P(p.duo)||p,solo=()=>S.players.filter(p=>!p.duo),people=()=>S.players.filter(p=>!mates(p).length);
const splitName=n=>n.split(/\s*(?:,|&|\band\b)\s*/i).map(x=>x.trim()).filter(Boolean);
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
/* each lesson once: the pair's on the pair, and what someone did before pairing up on their own page */
const given=p=>p.duo?p.mine:p.log;
function share(){
  for(const p of S.players)if(p.duo){const g=P(p.duo);if(!g||g.duo||g===p){p.duo='';p.mate='';p.mine=[];continue}
    for(const k of['slots','extra','skip'])p[k]=JSON.parse(JSON.stringify(g[k]));
    /* old lesson notes could be about the other person, so only the dates are shared */
    p.log=[...p.mine,...g.log.map(l=>({...l,note:''}))].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);Object.assign(p,{total:g.total,used:g.used,kind:g.kind,start:p.mine.length&&p.start<g.start?p.start:g.start,mate:mates(g).filter(q=>q!==p).map(q=>q.name).join('|')})}
}
const each=p=>{const n=p.duo?p.mate.split('|').filter(Boolean).length+1:mates(p).length;if(n<2)return'';const c=cost(p.kind,'pack'),k=shop[p.kind]?.each;
  return`<p class="dim" style="margin-top:10px">${p.duo?'Shared with '+esc(andList(p.mate.split('|'))):'Shared by '+esc(andList(mates(p).map(q=>q.name)))}. ${n===2?'Each pays half':'The cost is split '+n+' ways'}${c?', '+usd(k?c:Math.round(c/n*100)/100)+' each for '+PACK+' lessons':''}.</p>`};
const first=p=>!p.duo&&mates(p).length?p.name:p.name.split(' ')[0], left=p=>Math.max(0,p.total-p.used), now=p=>p.scores.length?p.scores[p.scores.length-1].v:[1,1,1,1,1];
const contact=p=>p.contact||'';
/* skip holds a date (every weekly lesson that day) or a date and time (just that one) */
const off=(p,d,t)=>p.skip.includes(d)||p.skip.includes(d+'T'+t),has=(l,p,t)=>l.some(x=>x.p===p&&x.time===t);
function on(date,only){
  const w=at(date).getDay(),out=[];
  for(const p of only?[only]:solo()){
    if(date>=p.start)for(const s of p.slots)if(s.day===w&&date>=s.from&&!off(p,date,s.time)&&!has(out,p,s.time))out.push({p,date,...s});
    for(const s of p.extra)if(s.date===date&&!has(out,p,s.time))out.push({p,...s});
  }
  return out.sort((a,b)=>a.time<b.time?-1:1);
}
const next=(p,n=4)=>{const o=[];for(let i=0;i<60&&o.length<n;i++)o.push(...on(add(today(),i),p).filter(x=>!logged(x)));return o.slice(0,n)};
/* a log entry with a time belongs to that lesson, unless the lesson has since moved. One without a time covers the day */
const logged=x=>x.p.log.some(l=>l.date===x.date&&(!l.time||l.time===x.time||!on(x.date,x.p).some(y=>y.time===l.time)));
/* takes a lesson off the schedule, just that date or every week from then on. A calendar lesson is also remembered in skip, so the
   next calendar sync doesn't bring it back. Ending a weekly lesson keeps the earlier ones that aren't logged yet */
const weekly=(p,d,t)=>p.slots.some(x=>x.day===at(d).getDay()&&x.time===t&&d>=x.from);
function drop(p,d,t,all){
  const w=weekly(p,d,t),old=x=>x.day===at(d).getDay()&&x.time===t,cal=p.extra.some(x=>x.date===d&&x.time===t&&!x.own);
  if(all&&w)for(let e=add(d,-7),i=0;i<13&&S.since&&e>=S.since;e=add(e,-7),i++){const x=on(e,p).find(y=>y.time===t);if(x&&!logged(x)&&!off(p,e,t)&&!p.extra.some(y=>y.date===e&&y.time===t))p.extra.push({date:e,...spot(x),own:true})}
  p.extra=p.extra.filter(x=>x.date!==d||x.time!==t);
  if(all)p.slots=p.slots.filter(x=>!old(x));
  if((!all&&w||cal)&&!p.skip.includes(d+'T'+t))p.skip.push(d+'T'+t);
}
/* "can't make it" notes about a lesson that has now been moved or cancelled */
const settle=(ids,d)=>{if(!ids.some(i=>on(d,P(i)).length))S.requests=S.requests.filter(q=>q.date!==d||wish(q)||!ids.includes(team(P(q.pid))?.id))};
/* date of the last upcoming lesson the package still covers, or '' if it outlasts the next year */
const covers=p=>{let n=left(p),d='';if(!n)return'';for(let i=0;i<370;i++)for(const x of on(add(today(),i),p))if(!logged(x)){d=x.date;if(--n<=0)return d}return''};
const dur=m=>m===60?'1 hour':m%60?m+' min':m/60+' hours';
const kind=x=>x.kind||(x.p||x).kind, kindName=x=>KINDS[kind(x)].name;
/* prices and where to send money. Prices start from data.js; the coach edits both in the app */
let shop=PRICES,till={};
const usd=n=>'$'+(n%1?n.toFixed(2):n);
const cost=(k,w)=>shop[k]?.[w]||0;
const canPay=()=>!!(till.venmo||till.zelle);
const packLine=p=>p.total?left(p)+' of '+p.total+' left':'No package';
/* has a lesson coming up, or had one in the last 45 days */
/* taught since the first sync but not logged, so the package hasn't counted it yet */
function unlogged(){const o=[];if(!S.since)return o;for(let d=add(today(),-1),n=0;d>=S.since&&n<90;d=add(d,-1),n++)o.push(...on(d).filter(x=>!logged(x)&&!off(x.p,d,x.time)));return o}
const active=p=>next(p,1).length>0||p.log.some(l=>gap(l.date,today())<=45);
/* a recap is ready after this many lessons since the last one */
const EVERY=4,since=p=>Math.max(0,p.log.length-p.told),fresh=p=>p.priv.filter(x=>!x.r),due=p=>active(p)&&since(p)>=EVERY;
const sinceLine=p=>plural(since(p),'lesson')+(p.sent?' since the last recap':', no recap yet')+(fresh(p).length?', '+plural(fresh(p).length,'note')+' saved':'');
const streak=p=>{const d=new Set([...p.practice,...p.log.map(l=>l.date)]);let n=0,c=today();if(!d.has(c))c=add(c,-1);while(d.has(c)){n++;c=add(c,-1)}return n};

/* ---------- open times and booking ----------
   Clients can't see the schedule, so the coach's browser works out the open times and keeps only those in site/open:
   {on, from, to, first, off:[weekdays], days:{date:[times]}}. No names, and no reasons.
   A day with no lessons offers one time, the first lesson. After that only the hour before and the hour after each lesson are open,
   so days fill up from the middle. Times clients are waiting on, and other events the Shortcut sent, count as taken.
   A booking travels as an ordinary request whose message starts with [book 17:00 60] or [time 17:00 60]. */
const HOURS={on:true,from:'08:00',to:'21:00',first:'11:00',off:[],days:{}},AHEAD=28,NOTICE=120;
let hours=HOURS,heard=false,pubT;
const min=t=>{const[h,m]=t.split(':');return h*60+ +m},hhmm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const wish=r=>{const m=r.msg.match(/^\[(book|time) (\d\d:\d\d) (\d{2,3})\]\s*([\s\S]*)$/);return m&&isT(m[2])?{how:m[1],time:m[2],mins:+m[3],msg:m[4]}:null};
/* but leaves out a lesson that is being moved */
const clash=(d,t,n,skip,but)=>{const a=min(t),hit=x=>min(x.time)<a+n&&min(x.time)+x.mins>a;return on(d).find(x=>hit(x)&&!but?.(x))||S.busy.find(x=>x.date===d&&hit(x))||S.requests.filter(q=>q.id!==skip&&q.date===d).map(wish).find(w=>w?.how==='book'&&hit(w))};
function freeTimes(d){
  if(hours.off.includes(at(d).getDay()))return[];
  const L=on(d),lo=min(hours.from),hi=min(hours.to),fits=n=>n>=lo&&n+60<=hi&&!clash(d,hhmm(n),60);
  if(L.length)return[...new Set(L.flatMap(x=>[min(x.time)-60,min(x.time)+x.mins]))].filter(fits).sort((a,b)=>a-b).map(hhmm);
  let n=Math.max(lo,min(hours.first));const B=S.busy.filter(x=>x.date===d).sort((a,b)=>a.time<b.time?-1:1);
  for(const x of B)if(min(x.time)<n+60&&min(x.time)+x.mins>n)n=min(x.time)+x.mins;
  return fits(n)?[hhmm(n)]:[];
}
function openDays(){const o={};if(hours.on)for(let i=0;i<AHEAD;i++){const d=add(today(),i),f=freeTimes(d);if(f.length)o[d]=f}return o}
/* what can still be picked: nothing in the next two hours */
const soon=(d,t)=>{const n=new Date();return d===today()&&min(t)<n.getHours()*60+n.getMinutes()+NOTICE};
const canBook=()=>{const o=who==='client'?hours.days:openDays(),m={};for(const d in o)if(d>=today()){const l=o[d].filter(t=>!soon(d,t));if(l.length)m[d]=l}return m};
function publish(){clearTimeout(pubT);pubT=setTimeout(()=>{if(who!=='coach'||!heard)return;const o={...hours,days:openDays()};if(Cloud.canon(o)!==Cloud.canon(hours)||heard==='new'){hours=o;heard=true;Cloud.saveOpen(o)}},900)}
let bk={};
function picker(){
  const o=canBook(),t=today(),s=add(t,-at(t).getDay()),l=o[bk.d]||[];if(!l.includes(bk.t))bk.t='';
  return`<div class="cal" role="group" aria-label="Days with open times">${DAYS.map(d=>`<i>${d[0]}</i>`).join('')}${Array.from({length:35},(_,i)=>add(s,i)).filter(d=>gap(s,d)<Math.ceil((gap(s,t)+AHEAD)/7)*7).map(d=>`<button type="button" data-a="bkday" data-d="${d}" ${o[d]?'':'disabled'} aria-pressed="${d===bk.d}" aria-label="${nice(d,{weekday:'long',month:'long',day:'numeric'})}${o[d]?'':', nothing open'}">${d.slice(8)==='01'||d===s?`<small>${nice(d,{month:'short'})}</small>`:''}${+d.slice(8)}</button>`).join('')}</div>`
  +(l.length?`<div><p class="dim" style="margin-bottom:8px">${nice(bk.d,{weekday:'long',month:'long',day:'numeric'})}</p><div class="times" role="group" aria-label="Open times">${l.map(x=>`<button type="button" data-a="bktime" data-t="${x}" aria-pressed="${x===bk.t}">${clock(x)}</button>`).join('')}</div></div>`:`<p class="dim">${Object.keys(o).length?'Tap a day to see its times.':'No open times right now. You can still request one.'}</p>`);
}
const drawBook=()=>{const b=$('#book');if(!b)return;b.innerHTML=picker();const g=$('#dlg .go');g.disabled=!bk.t;g.textContent=bk.t?(who==='client'?'Ask for ':'Book ')+nice(bk.d,{weekday:'short'})+' at '+clock(bk.t):'Pick a time'};
function sendWish(p,how,d,t,n,note){
  if(S.requests.some(r=>r.pid===p.id&&r.date===d&&wish(r)?.time===t))return toast('You already asked for that time.');
  const x={id:uid()+uid(),pid:p.id,date:d,msg:`[${how} ${t} ${n}] ${note.trim()}`.trim()};
  if(who==='client'){Cloud.ask(x);return toast('Sent. '+boss+' will confirm it.')}mark();S.requests.push(x);save('Request added');
}

/* ---------- pieces ---------- */
const av=p=>`<span class="av" style="--c:${TC[p.track]}" aria-hidden="true">${esc(p.name.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</span>`;
const tag=(t,c)=>`<span class="tag" style="--c:${c}">${esc(t)}</span>`;
const track=p=>tag(lvl(p).name,TC[p.track]);
/* rating chips beside the name: UTR leads for juniors, ALTA for adults */
const chips=p=>{const R=p.rate,u=R.utr&&['UTR',R.utr],a=R.alta&&['ALTA',R.alta],n=R.ntrp&&['NTRP',R.ntrp+R.ntrpType];return(p.age&&p.age<18?[u,a,n]:[a,n,u]).filter(Boolean).map(x=>`<span class="rate"><i>${x[0]}</i>${esc(x[1])}</span>`).join('')};
const box=(t,body,btn='')=>`<section class="box"><header><h2>${t}</h2>${btn}</header>${body}</section>`;
const empty=t=>`<p class="empty">${t}</p>`;
const pips=p=>p.total&&p.total<=24?`<div class="pips ${left(p)<=2?'low':''}">${Array.from({length:p.total},(_,i)=>`<i class="${i<left(p)?'on':''}"></i>`).join('')}</div>`:'';
/* every package on Home, most recently seen first. Numbered steps: ticked = taught, outlined = the next lesson */
const seen=p=>p.log.reduce((d,l)=>l.date>d?l.date:d,'');
const ago=d=>{const n=gap(d,today());return n<=0?'today':n===1?'yesterday':n<14?n+' days ago':n<60?Math.round(n/7)+' weeks ago':Math.round(n/30)+' months ago'};
const stage=p=>{const l=left(p);return!l?'Finished, all '+p.total+' used':!p.used?'Not started, '+p.total+' to go':(l<=1?'Last lesson is next':'On lesson '+(Math.floor(p.used)+1)+' of '+p.total)};
const steps=p=>p.total<=10?`<div class="steps" aria-hidden="true">${Array.from({length:p.total},(_,i)=>`<i class="${i+1<=p.used?'done':i===Math.floor(p.used)?'now':''}">${i+1<=p.used?'\u2713':i+1}</i>`).join('')}</div>`:`<div class="meter" aria-hidden="true"><i style="width:${Math.min(100,p.used/p.total*100)}%"></i></div>`;
function packages(){
  const a=solo().filter(p=>p.total).sort((x,y)=>seen(y).localeCompare(seen(x))||x.name.localeCompare(y.name)),quiet=p=>!seen(p)||gap(seen(p),today())>30;
  const row=p=>`<div class="row pack"><div class="main"><a href="#player-${p.id}"><b>${esc(p.name)}</b></a><span class="stage ${left(p)<=1?'low':''}">${stage(p)}</span>${steps(p)}<small>${seen(p)?'Last seen '+nice(seen(p))+', '+ago(seen(p)):'No lessons yet'}</small></div>${left(p)<=1?`<button data-a="pack" data-id="${p.id}">Renew</button>`:''}</div>`;
  const i=a.findIndex(quiet);
  return a.length?box('Packages<span class="n">'+a.length+'</span>',(i<0?a:a.slice(0,i)).map(row).join('')+(i<0?'':'<p class="split">Haven\'t seen in a while</p>'+a.slice(i).map(row).join(''))):'';
}
function radar(p){
  const v=now(p),o=p.scores[0].v,pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/5;return[180+Math.cos(a)*r,150+Math.sin(a)*r]},poly=f=>SEGMENTS.map((_,i)=>pt(i,f(i)).map(n=>n.toFixed(1)).join()).join(' ');
  const an=['middle','start','middle','middle','end'];
  const lab=[[180,22],[283,112],[255,274],[105,274],[77,112]];
  return`<svg class="radar" viewBox="0 0 360 290" role="img" aria-label="${esc(SEGMENTS.map((s,i)=>s.name+' '+v[i]+' of 5').join(', '))}">
  ${[1,2,3,4,5].map(k=>`<polygon points="${poly(()=>k*20)}" fill="${k===5?'#161b22':'none'}" stroke="#30363d"/>`).reverse().join('')}
  ${SEGMENTS.map((_,i)=>{const[x,y]=pt(i,100);return`<path d="M180 150L${x} ${y}" stroke="#30363d"/>`}).join('')}
  <polygon points="${poly(i=>v[i]*20)}" fill="#d9f04a33" stroke="#d9f04a" stroke-width="2.5" stroke-linejoin="round"/>
  ${p.scores.length>1?`<polygon points="${poly(i=>o[i]*20)}" fill="none" stroke="#9198a1" stroke-width="1.5" stroke-dasharray="4 4"/>`:''}
  ${SEGMENTS.map((s,i)=>{const[x,y]=pt(i,v[i]*20),n=s.name.split(/[ -]/);return`<circle cx="${x}" cy="${y}" r="4.500" fill="${s.color}"/><text x="${lab[i][0]}" y="${lab[i][1]}" text-anchor="${an[i]}" fill="#e6edf3" font-size="14">${i===1||i===4?(i===4?'<tspan x="77">Self-</tspan><tspan x="77" dy="17">improve</tspan>':esc(s.name)):esc(s.name)}</text>`}).join('')}</svg>`;
}
const HC=['#21262d','#5c6b1c','#9db52c','#d9f04a'];
function heat(p){
  const W=26,t=today(),st=add(t,-(at(t).getDay()+7*(W-1))),pr=new Set(p.practice),le=new Set(p.log.map(l=>l.date));let c='',m='',pm=-1,lx=-9;
  for(let w=0;w<W;w++){const mo=at(add(st,w*7)).getMonth();if(mo!==pm){if(w-lx>2){m+=`<text x="${w*14}" y="10" fill="#9198a1" font-size="10">${nice(add(st,w*7),{month:'short'})}</text>`;lx=w}pm=mo}
    for(let d=0;d<7;d++){const x=add(st,w*7+d);if(x>t)break;const k=(pr.has(x)?1:0)+(le.has(x)?2:0);c+=`<rect x="${w*14}" y="${16+d*14}" width="11" height="11" rx="2.500" fill="${HC[k]}"><title>${nice(x)}${k?': '+['practice','lesson','lesson and practice'][k-1]:''}</title></rect>`}}
  return`<svg class="heat" viewBox="0 0 361 112" role="img" aria-label="Lessons and practice over the last 26 weeks">${m}${c}</svg><div class="key"><span><i style="background:${HC[1]}"></i>Practice</span><span><i style="background:${HC[2]}"></i>Lesson</span><span><i style="background:${HC[3]}"></i>Both</span></div>`;
}
const scores=p=>SEGMENTS.map((s,i)=>{const v=now(p)[i],d=v-p.scores[0].v[i];return`<div class="score" style="--c:${s.color}"><span>${s.name}</span><span class="b"><i style="width:${v*20}%"></i></span><em>${d?`<small${d<0?' style="color:#f85149"':''}>${d>0?'+':''}${d}</small>`:''}${v}/5</em></div>`}).join('');
const skills=(p,b='')=>!p.scores.length?box('Skill scores',empty('Not scored yet.'),b):box('Skill scores',`<div class="pad">${radar(p)}<div style="margin-top:8px">${scores(p)}</div>${p.scores.length>1?`<div class="key"><span>Dashed line and + show change since ${nice(p.scores[0].date)}</span></div>`:''}</div>`,b);
/* Homework is kept as plain lines. One picked from the free resources starts with USTA: (a link) or Free: (our own session). */
const LV=Object.keys(PLANS),lvOf=l=>/^Orange/.test(l)?['orange']:/^Beginner/.test(l)?LV.slice(1):/^Intermediate/.test(l)?LV.slice(2):LV;
const SHELF=[...TRAINING.map(x=>({key:'Free: '+x.t,t:x.t,s:x.s,lv:lvOf(x.l),d:x.m+' min, needs '+x.need.toLowerCase(),steps:x.d})),
  ...[...DRILLS,...LINKS.filter(x=>!/^More tips/.test(x.t)&&!DRILLS.some(y=>y.t===x.t))].map(x=>({key:'USTA: '+x.t,t:x.t,s:x.s,lv:x.lv||LV,d:x.d,u:x.u}))];
const shelf=w=>SHELF.find(x=>x.key===w),workName=w=>shelf(w)?.t||w.replace(/^USTA: /,'');
const task=w=>{const x=shelf(w);return!x?esc(w):x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a> <small>on usta.com</small>`:`<details class="how"><summary>${esc(x.t)} <small>${esc(x.d)}</small></summary><ol>${x.steps.map(y=>`<li>${esc(y)}</li>`).join('')}</ol></details>`};
/* the homework picker: everything free, grouped by the five skills, with the player's own score beside each */
let hw=null;
function hwlist(){
  const p=P(hw.id),v=p.scores.length?now(p):null,q=hw.q.toLowerCase(),a=SHELF.filter(x=>(hw.s<0||x.s===hw.s)&&(!hw.fit||x.lv.includes(p.track))&&(x.t+' '+x.d).toLowerCase().includes(q));
  return SEGMENTS.map((g,i)=>{const l=a.filter(x=>x.s===i),n=SHELF.filter(x=>x.s===i&&hw.on.has(x.key)).length;return l.length?`<h3 style="--c:${g.color}"><i></i>${g.name}<small>${[v&&v[i]+' of 5 now',n&&n+' picked'].filter(Boolean).join(' · ')}</small></h3>`+l.map(x=>`<div class="hwrow"><label><input type="checkbox" data-hw="${esc(x.key)}" ${hw.on.has(x.key)?'checked':''}><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></label>${x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener" aria-label="See ${esc(x.t)} on usta.com">See it</a>`:`<details><summary>See it</summary><ol>${x.steps.map(y=>`<li>${esc(y)}</li>`).join('')}</ol></details>`}</div>`).join(''):''}).join('')||empty('Nothing matches that.');
}
const hwpick=()=>[{name:'All'},...SEGMENTS].map((g,i)=>`<button type="button" data-a="hseg" data-n="${i-1}" aria-pressed="${hw.s===i-1}">${g.name}</button>`).join('');
const hwsave=()=>{const n=hw.on.size;return n?'Save, '+n+' picked':'Save'};
/* p is passed on the coach's own pages only, and adds the private notes */
const lesson=(l,who,p)=>`<div class="log"><b>${nice(l.date,{month:'short',day:'numeric',year:'numeric'})}</b> ${who||''}${SEGMENTS[l.focus]?tag(SEGMENTS[l.focus].name,SEGMENTS[l.focus].color):''}${l.note?`<div>${esc(l.note)}${p?`<small class="eye">${esc(first(p))} can see this</small>`:''}</div>`:''}${p?p.priv.filter(x=>x.les&&x.date===l.date&&x.text).map(x=>`<div>${esc(x.text)}<small class="eye">${x.r?'Sent in a recap':'Only you see this'}</small></div>`).join(''):''}</div>`;
const history=(p,mine)=>box('Lesson history'+(p.log.length?`<span class="n">${p.log.length}</span>`:''),p.log.length?`<div class="pad">${p.log.slice(0,8).map(l=>lesson(l,'',mine&&p)).join('')}${p.log.length>8?`<details class="more"><summary>Show all ${p.log.length}</summary>${p.log.slice(8).map(l=>lesson(l,'',mine&&p)).join('')}</details>`:''}</div>`:empty('Lessons show up here after you log them.'),mine&&p.log.some(l=>l.note)?`<button data-a="hidenotes" data-id="${p.id}">Hide old notes</button>`:'');
const sample=()=>S.sample?`<div class="sample"><span>These are sample players, so click anything.</span><button data-a="sync">Sync my calendar</button><button data-a="fresh">Start empty</button></div>`:'';

/* ---------- pages ---------- */
function home(){
    return`<div class="hero"><div class="in"><h1>Tennis training you can see working</h1><p>Lessons, goals and progress in one place, from a first orange ball to match day.</p>
  <div class="acts">${who==='local'?'<a class="btn go" href="#me">Player demo</a><a class="btn" href="#overview">Coach dashboard</a>':who==='coach'?'<a class="btn go" href="#overview">Open my dashboard</a><a class="btn" href="#training">Free training</a>':['client','new','asked'].includes(who)?'<a class="btn go" href="#me">Open my tennis</a><a class="btn" href="#training">Free training</a>':'<button class="go" data-a="signin">Sign in</button><a class="btn" href="#training">Free training</a>'}</div></div>
  ${show()}</div>
  <div class="wrap"><h2 style="font-size:24px">Five things we coach and track</h2><div class="seg">${[['Technique','Clean, repeatable strokes'],['Footwork','Balance, first step and recovery'],['Mental toughness','Routines that hold up under pressure'],['Confidence','Trusting your game and competing'],['Self-improvement','Goals, habits and home practice']].map((s,i)=>`<div style="--c:${SEGMENTS[i].color}"><i></i><span><b>${s[0]}</b><br><small>${s[1]}</small></span></div>`).join('')}</div>
  <div class="head"><div><h2 style="font-size:24px">Free training</h2><p class="dim">Do these at home. No account needed.</p></div><a class="btn" href="#training">See all</a></div>${cards(TRAINING.slice(0,3))}</div>`;
}
const cards=a=>`<div class="cards">${a.map(x=>`<article class="box"><div class="pad"><h3 style="font-size:18px;margin-bottom:8px">${esc(x.t)}</h3>${tag(SEGMENTS[x.s].name,SEGMENTS[x.s].color)}<p style="margin-top:8px"><small>${x.m} min · ${esc(x.l)} · ${esc(x.need)}</small></p><ol>${x.d.map(d=>`<li>${esc(d)}</li>`).join('')}</ol></div></article>`).join('')}</div>`;
/* home page slideshow: the list is SLIDES in data.js */
const show=()=>`<section class="show" id="show" aria-label="What you get" aria-roledescription="slideshow"><div class="reel" tabindex="0">${SLIDES.map((x,i)=>`<figure aria-label="${i+1} of ${SLIDES.length}"><picture>${x.phone?`<source media="(max-width:600px)" srcset="${esc(x.phone)}">`:''}<img src="${esc(x.photo)}" alt="${esc(x.alt||x.title)}" ${i?'loading="lazy"':''}></picture>${x.title?`<figcaption><b>${esc(x.title)}</b>${x.text?`<span>${esc(x.text)}</span>`:''}</figcaption>`:''}</figure>`).join('')}</div>
  <div class="ctl"><button data-s="-1" aria-label="Previous slide">\u2039</button><div class="dots">${SLIDES.map((_,i)=>`<button data-to="${i}" aria-label="Slide ${i+1}"></button>`).join('')}</div><button data-s="1" aria-label="Next slide">\u203a</button></div>
  ${INSTAGRAM?`<a class="btn" href="https://www.instagram.com/${esc(INSTAGRAM)}/" target="_blank" rel="noopener">See more on Instagram, @${esc(INSTAGRAM)}</a>`:''}</section>`;
function slideshow(root){
  const reel=root.querySelector('.reel'),dots=[...root.querySelectorAll('[data-to]')],n=dots.length;let at=0,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mark=()=>{at=Math.max(0,Math.min(n-1,Math.round(reel.scrollLeft/reel.clientWidth)));dots.forEach((d,i)=>i===at?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'))};
  const go=i=>reel.scrollTo({left:((i+n)%n)*reel.clientWidth,behavior:still?'auto':'smooth'});
  reel.addEventListener('scroll',mark,{passive:true});mark();
  /* plays by itself until someone touches it */
  const t=setInterval(()=>{if(!reel.isConnected)return clearInterval(t);if(!still&&!document.hidden)go(at+1)},5000),stop=()=>clearInterval(t);
  reel.addEventListener('pointerdown',stop);reel.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))stop()},{passive:true});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-s],[data-to]');if(!b)return;stop();go(b.dataset.to?+b.dataset.to:at+ +b.dataset.s)});
  reel.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();stop();go(at+k)}});
}
function overview(){
  const t=today(),td=on(t),left7=add(t,6),nop=solo().filter(p=>!p.total&&next(p,1).length),du=people().filter(due),un=unlogged();
  let wk=0,nx=null;for(let i=0;i<7;i++)wk+=on(add(t,i)).length;for(let i=1;i<60&&!nx;i++)nx=on(add(t,i))[0]||null;
  const fold=(title,rows)=>rows.length?box(title+`<span class="n">${rows.length}</span>`,rows.slice(0,3).join('')+(rows.length>3?`<details class="more rows"><summary>Show all ${rows.length}</summary>${rows.slice(3).join('')}</details>`:'')):'';
  const todo=[...S.requests.map(r=>{const p=P(r.pid),w=wish(r);if(p&&w){const c=clash(r.date,w.time,w.mins,r.id);return`<div class="ask2"><div><b>${esc(p.name)}</b> wants ${dayOf(r.date)}, ${clock(w.time)}${w.mins===60?'':' for '+dur(w.mins)}${c?`<p style="color:var(--bad)">${c.p?'You have '+esc(c.p.name)+' then':c.how?'Someone else asked for this time too':'You are busy then'}</p>`:''}${w.msg?`<p class="dim">${esc(w.msg)}</p>`:''}</div><div class="pair"><button data-a="no" data-id="${r.id}">Say no</button><button class="go" data-a="bookit" data-id="${r.id}">Book it</button></div></div>`}return !p?'':`<div class="ask2"><div><b>${esc(p.name)}</b> can't make ${dayOf(r.date)}<p class="dim">${esc(r.msg)}</p></div><div class="pair"><button data-a="no" data-id="${r.id}">Keep it</button><button class="go" data-a="ok" data-id="${r.id}">Cancel that lesson</button>${(l=>l?`<button style="grid-column:1/-1" data-a="move" data-id="${team(p).id}" data-d="${l.date}" data-t="${l.time}">Reschedule it</button>`:'')(on(r.date,team(p))[0])}</div></div>`}),
    ...un.map(x=>`<div class="ask2"><div>Did <a href="#player-${x.p.id}"><b>${esc(x.p.name)}</b></a> have a lesson?<p class="dim">${dayOf(x.date)}, ${clock(x.time)}</p></div><div class="pair"><button data-a="miss" data-id="${x.p.id}" data-d="${x.date}" data-t="${x.time}">No</button><button class="go" data-a="log" data-id="${x.p.id}" data-d="${x.date}" data-t="${x.time}">Yes, log it</button></div></div>`)].filter(Boolean);
  return`<div class="wrap">${sample()}<div class="head"><h1>${nice(t,{weekday:'long',month:'long',day:'numeric'})}</h1></div>
  ${coachBox()}${joinBox()}${!S.players.length&&!S.sample?box('Start here',go('Add your clients','From a spreadsheet, a calendar file or a list','#add')+(Cloud.on?go('Set your prices','And how clients pay you','#pricing'):'')+act('Add one player','Name, level and package','data-a="edit"'))+'<div style="height:16px"></div>':''}
  <div class="cols"><div class="stackd">
  <section class="box today"><header><h2>Today</h2></header>${td.map(x=>`<div class="row"><span class="time">${clock(x.time)}</span><div class="main"><a href="#player-${x.p.id}"><b>${esc(x.p.name)}</b></a><small>${kindName(x)} · ${dur(x.mins)}${x.court?' · '+esc(x.court):''}</small></div>${logged(x)?tag('Done','#3fb950'):`<button class="go" data-a="log" data-id="${x.p.id}" data-d="${x.date}" data-t="${x.time}">Log lesson</button>`}</div>`).join('')||'<p class="empty">No lessons today.</p>'}
  ${nx?`<a class="row next" href="#player-${nx.p.id}"><small>Next up</small><div class="main"><b>${esc(nx.p.name)}</b> <span class="dim">${dayOf(nx.date)}, ${clock(nx.time)}</span></div></a>`:''}</section>
  ${todo.length?box('Needs an answer<span class="n">'+todo.length+'</span>',todo.slice(0,4).join('')+(todo.length>4?`<details class="more rows"><summary>Show all ${todo.length}</summary>${todo.slice(4).join('')}</details>`:'')):''}
  <nav class="tiles" aria-label="At a glance"><a href="#schedule"><b>${wk}</b><small>Next 7 days</small></a><a href="#players"><b>${people().length}</b><small>Players</small></a><a href="#past"><b>${S.players.reduce((n,p)=>n+given(p).length,0)}</b><small>Lessons given</small></a></nav>
  </div><div class="stackd">
  ${oldBox()}${who==='coach'&&!canPay()?'<div class="sample" style="margin:0"><span>Add your Venmo or Zelle so clients get a button that opens it.</span><button data-a="shop">Set it up</button></div>':''}
  ${fold('Ready for a recap',du.map(p=>`<div class="row"><div class="main"><a href="#player-${p.id}"><b>${esc(p.name)}</b></a><small>${sinceLine(p)}</small></div><a class="btn" href="#recap-${p.id}">Recap</a></div>`))}
  ${packages()}
  ${fold('No package yet',nop.map(p=>`<div class="row"><div class="main"><a href="#player-${p.id}"><b>${esc(p.name)}</b></a><small>${next(p,1)[0]?'Next: '+dayOf(next(p,1)[0].date):'Nothing scheduled'}</small></div><button data-a="pack" data-id="${p.id}">Add one</button></div>`))}
  </div></div></div>`;
}
/* everything that isn't used every day, one tap from any page */
const icon={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',players:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M16 4a4 4 0 0 1 0 8M19 14c2 1 3 4 3 7"/>',add:'<path d="M12 5v14M5 12h14"/>',schedule:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',more:'<path d="M4 7h16M4 12h16M4 17h16"/>',prices:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M5.500 5.500c4 4 4 9 0 13M18.500 5.500c-4 4-4 9 0 13"/>',signin:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[k]}</svg>`;
const go=(t,d,h)=>`<a class="row big" href="${h}"><div class="main"><b>${t}</b><small>${d}</small></div></a>`, act=(t,d,a)=>`<button class="row big" ${a}><div class="main"><b>${t}</b><small>${d}</small></div></button>`;
const back=(t,h)=>['client','new','asked','out'].includes(who)?'':`<a class="back" href="#${h}">${t}</a>`;
const more=()=>`<div class="wrap"><div class="head"><h1>More</h1></div><div class="cols"><div class="stackd">
  ${box('Lessons and money',act('Open times','When clients can book you','data-a="hours"')+go('All lessons','Every lesson you have given','#past')+go('Prices and links','What you charge, your Venmo and Zelle','#pricing'))}
  ${box('Coaching',go('Lesson plans','Orange ball to advanced','#plans')+go('Drills','USTA drills by level and skill','#drills')+go('Free training','What anyone can do at home','#training'))}</div><div class="stackd">
  ${Cloud.head()?box('Coaches',go('Other coaches',coaches.length?coaches.filter(c=>c.ok).length+' using the app'+(waiting().length?', '+waiting().length+' waiting for you':''):'Each one gets their own private clients','#coaches')):''}
  ${box('Your clients',go('Add clients from a file','Spreadsheet, calendar file or a list','#add')+go('Help','Quick answers on how to do things','#help')+(Cloud.on?act('Send clients your link','They sign in, then you connect them','data-a="asklink" data-k="client"'):''))}
  ${box('Your app',(S.players.length?go('See what a client sees','Open any player\'s page','#me'):'')+go('Public home page','What people see before they sign in','#front')+act('Paste a lesson list','If your Shortcut isn\'t handy','data-a="sync"'))}
  ${box('Backup',`<p class="pad dim" style="padding-bottom:8px">${Cloud.on?'Everything is saved to your login. A copy is kept every day you open this, for 30 days.':'Everything is saved in this browser only. Download a backup each week.'}</p>`+(Cloud.on?act('Go back to an earlier day','Undo a big mistake','data-a="earlier"'):'')+act('Download a backup','Saves a file to this device','data-a="export"')+act('Restore from a file','Bring players back','data-a="import"')+'<input id="file" type="file" accept=".json,application/json" hidden>')}
  </div></div></div>`;
let q='';
const plist=()=>{const a=S.players.filter(p=>(p.name+' '+lvl(p).name+' '+(p.rate.utr&&'utr '+p.rate.utr)+' '+(p.rate.alta&&'alta '+p.rate.alta)+' '+(p.rate.ntrp&&'ntrp '+p.rate.ntrp)).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>active(b)-active(a)||a.name.localeCompare(b.name));return a.length?a.map(p=>{const n=next(p,1)[0];return`<a class="row" href="#player-${p.id}">${av(p)}<div class="main"><b>${esc(p.name)}</b> ${chips(p)} ${track(p)}<small>${n?'Next: '+dayOf(n.date)+', '+clock(n.time):p.log.length?'Last lesson: '+nice(p.log[0].date):'Nothing scheduled'}</small></div><div style="width:112px"><small>${packLine(p)}</small>${pips(p)}</div></a>`}).join(''):empty(S.players.length?'No player matches that.':'Add your first player to get started.')};
const players=()=>`<div class="wrap">${sample()}<div class="head"><h1>Players</h1><div class="pair"><a class="btn" href="#add">Import</a><button class="go" data-a="edit">Add player</button></div></div><input id="q" type="search" placeholder="Find a name, level or rating" aria-label="Find a name, level or rating" value="${esc(q)}" style="margin-bottom:16px"><section class="box" id="plist">${plist()}</section></div>`;
/* people who signed in and are waiting to be connected to a player */
const plain=e=>{const[a,b]=e.toLowerCase().split('@');return/^(gmail|googlemail)\.com$/.test(b)?a.split('+')[0].replace(/\./g,'')+'@gmail.com':a+'@'+b};
const guess=j=>S.players.find(p=>p.emails.some(e=>plain(e)===plain(j.email)))||match(j.player)||match(j.name);
const names=()=>S.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.id,p.name]);
const joinBox=()=>joins.length?`<div style="margin-bottom:16px">${box('New sign-ups<span class="n">'+joins.length+'</span>',joins.map(j=>{const g=guess(j);return`<div class="join"><div><b>${esc(j.player||j.name)}</b><small>${esc(j.name)}, ${esc(j.email)}</small></div><select id="j-${esc(j.id)}" aria-label="Player for ${esc(j.email)}">${opt([['','Choose a player'],...names(),['new','Add as a new player']],g?g.id:'')}</select><div class="end"><button class="quiet" data-a="nojoin" data-id="${esc(j.id)}">Dismiss</button><button class="go" data-a="connect" data-id="${esc(j.id)}">Connect</button></div></div>`}).join('')+'<p class="empty">Connect only people you know. They will see that player\'s schedule, recaps and progress.</p>')}</div>`:'';
/* ---------- other coaches (head coach only) ---------- */
const waiting=()=>coaches.filter(c=>!c.ok&&!c.off);
const coachBox=()=>waiting().length?`<div style="margin-bottom:16px">${box('New coaches<span class="n">'+waiting().length+'</span>',waiting().map(c=>`<div class="ask2"><div><b>${esc(c.name)}</b> wants a coach account<p class="dim">${esc(c.email)}. They get their own clients and can't see yours.</p></div><div class="pair"><button data-a="coachno" data-id="${esc(c.id)}">No</button><button class="go" data-a="coachok" data-id="${esc(c.id)}">Approve</button></div></div>`).join(''))}</div>`:'';
const coachList=()=>`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Other coaches</h1><p class="dim">Each coach has their own clients. They can't see yours, and the app doesn't show you theirs.</p></div><button data-a="asklink" data-k="coach">Invite a coach</button></div>${coachBox()}
  <section class="box">${coaches.filter(c=>c.ok||c.off).sort((a,b)=>a.name.localeCompare(b.name)).map(c=>`<div class="row"><div class="main"><b>${esc(c.name)}</b><small>${esc(c.email)}${c.off?', turned off':''}</small></div>${c.ok?`<button data-a="coachoff" data-id="${esc(c.id)}">Turn off</button>`:`<button data-a="coachok" data-id="${esc(c.id)}">Turn on</button>`}</div>`).join('')||empty('No other coaches yet.')}</section></div>`;
/* ---------- help ---------- */
const addTabs=k=>`<div class="pick">${[['add','Add clients'],['help','Help']].map(([h,n])=>`<a class="btn" href="#${h}" ${h===k?'aria-current="page"':''}>${n}</a>`).join('')}</div>`;
const FAQ={coach:[
  ['Adding clients',[
    ['How do I add one client?','Tap Add at the bottom, then Add a new player.'],
    ['How do I add a whole spreadsheet?','Tap Add, then Add clients from a file. Give one column the heading Name. Check the list, then tap the green button.'],
    ['How do I bring in my Google or Apple calendar?','Export the calendar file on a computer, then choose it on the Add clients page. The steps are written there. It is a copy, so add it again when your calendar changes. Nothing is doubled.'],
    ['What happens to lessons I add here when my iPhone calendar syncs?','They stay. If you move or cancel one calendar lesson here, the sync leaves it that way. To change every week of a calendar lesson, change it in your calendar.'],
    ['Will an upload erase what I typed?','No. People already here only get what was missing.']]],
  ['Lessons and packages',[
    ['How do I schedule a lesson?','Tap Add, then Schedule a lesson. Pick once or every week.'],
    ['How do clients book me?','They tap Book a lesson on their page and pick an open time, or Request a time for anything else. It waits on your Home page until you tap Book it. Set your hours under More, Open times.'],
    ['How do I log a lesson?','Tap Log lesson next to their name on Home, or tap Add, then Log a lesson.'],
    ['How do I reschedule a lesson?','Tap Log lesson, then Reschedule at the top, and pick the new day and time. Lessons still ahead also have a Reschedule button on your Schedule and on their page.'],
    ['How do I renew a package?','Tap Renew next to their name on Home.'],
    ['How do I cancel a lesson?','Tap Log lesson, then Cancel at the top. Lessons still ahead also have a Cancel button on your Schedule. Clients can\'t cancel. They can only send you a note.'],
    ['I made a mistake','Tap Undo at the bottom of the screen. For older mistakes, go to More, then Go back to an earlier day.']]],
  ['Clients and money',[
    ['How does a client see their page?','Go to More, then Send clients your link. They sign in with Gmail. Then tap Connect next to their name on Home.'],
    ['Can clients see my notes?','Not until you send them in a recap.'],
    ['How do I change prices, Venmo or Zelle?','Go to More, then Prices and links, then Edit prices and links.']]]],
client:[
  ['Using your page',[
    ['How do I sign in?','Tap Sign in and use your Gmail. Your coach then connects you.'],
    ['I can\'t see my lessons','Ask your coach to connect the Gmail you signed in with.'],
    ['How do I book a lesson?','Under Your lessons, tap Book a lesson, then pick a day and a time. If none work, tap Request a time. It is set once your coach confirms.'],
    ['How do I say I can\'t make it?','Under Your lessons, tap Can\'t make it.'],
    ['How do I pay?','Tap Pay at the bottom.'],
    ['How do I count home practice?','Tap I practiced today.']]]]};
function help(){
  const c=who==='coach'||who==='local';
  return`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Help</h1><p class="dim">Tap a question.</p></div></div>${c?addTabs('help'):''}<div class="stackd">${FAQ[c?'coach':'client'].map(([t,a])=>box(t,a.map(([q,x])=>`<details class="month old"><summary><b>${q}</b></summary><p class="pad">${x}</p></details>`).join(''))).join('')}</div></div>`;
}
/* ---------- adding many clients at once ---------- */
let imp=null;
const twin=n=>S.players.find(p=>{const a=words(n),b=words(p.name);return a.length===b.length&&a.every(w=>b.includes(w))}), known=x=>twin(x.name)||(imp.from==='calendar'?match(x.name):null);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function facts(x){
  const k=known(x),like=!k&&match(x.name);
  return[k?'Already here'+(k.name.toLowerCase()===x.name.toLowerCase()?'':' as '+esc(k.name))+', adds what is missing':like?'New. If this is '+esc(like.name)+', type the full name':'',x.total?x.used+' of '+x.total+' used':'',...x.slots.map(s=>DAYS[s.day]+'s '+clock(s.time)),x.extra.length?plural(x.extra.length,'lesson')+' coming up':'',x.log.length?plural(x.log.length,'past lesson'):'',esc(x.emails.join(', '))].filter(Boolean).join(' · ')||'Name only';
}
const addText=()=>{const n=imp.items.filter(x=>x.on).length;return n?'Add '+plural(n,'client'):'Tick who to add'};
function bring(){
  const top=(h,p)=>`<div class="wrap">${back('More','more')}<div class="head"><div><h1>${h}</h1><p class="dim">${p}</p></div></div>`;
  if(!imp)return top('Add your clients','You check the list before anything is saved.')+addTabs('add')+`<input id="cfile" type="file" accept=".xlsx,.csv,.tsv,.txt,.ics,.ical,.zip,text/csv,text/calendar,application/zip,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden><div class="cols"><div class="stackd">
  ${box('Spreadsheet','<div class="pad stack"><p>Excel or CSV. In the Google Sheets app: tap \u22ef, Share &amp; export, Save as, Excel.</p><button class="go wide" data-a="pickfile">Choose my spreadsheet</button><button class="wide" data-a="blankfile">Get a blank spreadsheet</button></div>')}
  ${box('Or paste a list','<div class="pad stack"><textarea id="cpaste" aria-label="Your list" placeholder="One name per line, or rows copied from a spreadsheet"></textarea><button data-a="readpaste">Read my list</button></div>')}</div><div class="stackd">
  ${box('Google Calendar','<div class="pad stack"><p>1. On a computer, open calendar.google.com.<br>2. Tap the gear, Settings, Import &amp; export, Export.<br>3. Come back here and choose the file it downloaded.</p><button class="wide" data-a="pickfile">Choose my Google file</button></div>')}
  ${box('Apple Calendar (iCal)','<div class="pad stack"><p>1. On a Mac, open Calendar and click your lesson calendar.<br>2. Click File, Export, Export.<br>3. Choose that file here.</p><button class="wide" data-a="pickfile">Choose my Apple file</button><small>Only have an iPhone? Paste your list instead.</small></div>')}</div></div></div>`;
  const cal=imp.from==='calendar',mail=!cal&&imp.items.some(x=>x.emails.length),cut=cal?imp.items.findIndex(x=>!x.sure):-1;
  return top('Check your list',cal?'These names came from your calendar. Untick anyone who isn\'t a client.':'Fix a name by tapping it. Untick anyone you don\'t want.')
  +`${mail?`<div class="sample"><span>Anyone whose Gmail is in your list will be able to open that player's page.</span></div>`:''}${imp.unused.length?`<div class="sample"><span>These columns aren't used here: ${esc(imp.unused.slice(0,6).join(', '))}${imp.unused.length>6?' and more':''}.</span></div>`:''}
  <section class="box"><header><h2>${plural(imp.items.length,'name')}</h2><button data-a="tickall">${imp.items.every(x=>x.on)?'Untick all':'Tick all'}</button></header>
  ${imp.items.map((x,i)=>`${i===cut?'<p class="split">Probably not clients</p>':''}<div class="row imp"><input type="checkbox" data-imp="${i}" aria-label="Add ${esc(x.name)}" ${x.on?'checked':''}><div class="main"><input data-impn="${i}" maxlength="80" aria-label="Name" value="${esc(x.name)}"><small>${facts(x)}</small></div></div>`).join('')}</section>
  <div class="stick"><button data-a="notnow">Start over</button><button class="go" id="addall" data-a="bringin">${addText()}</button></div></div>`;
}
async function found(read){
  let r;try{r=await read()}catch(e){console.warn(e);return toast(e.message==='kind'?'That kind of file won\'t work. Save it as Excel (.xlsx), CSV or .ics first.':"I couldn't read that file. Try saving it as CSV.")}
  if(!r.items.length)return toast(r.from==='calendar'?'No lessons in that calendar.':"I couldn't find any names. Give one column the heading Name.");
  imp={...r,items:r.items.slice(0,500)};imp.items.forEach(x=>x.on=x.sure=x.sure||!!known(x));imp.items.sort((a,b)=>b.sure-a.sure);if(route()==='add')render();else location.hash='add';scrollTo(0,0);
}
/* New people are added. People already here only get what they were missing, so nothing typed by hand is replaced. */
function bringIn(){
  const a=imp.items.filter(x=>x.on&&x.name.trim()).map(x=>({x,p:known(x)}));if(!a.length)return toast('Tick at least one client.');
  mark();if(S.sample)S={sample:false,since:'',players:[],requests:[]};const T=today(),mineToo=imp.from==='calendar'?{}:{own:true};S.since=S.since||T;let n=0;
  for(let{x,p}of a){
    p=p&&P(p.id)||twin(x.name);if(!p){p=clean({players:[{id:uid(),name:x.name.trim().replace(/(^|\s)([a-z])/g,(_,a,b)=>a+b.toUpperCase()).replace(/\s*&\s*| And /g,' and '),track:x.track,kind:x.kind}]}).players[0];S.players.push(p);n++}
    p.contact=p.contact||x.contact;p.age=p.age||x.age;if(p.track==='none'&&x.track)p.track=x.track;
    const r=rate({utr:x.rate.utr,alta:x.rate.alta,ntrp:(x.rate.ntrp||'').replace(/[^\d.]/g,''),ntrpType:(x.rate.ntrp||'').match(/[CS]$/i)?.[0].toUpperCase()});p.rate=rate(Object.fromEntries(Object.keys(r).map(k=>[k,p.rate[k]||r[k]])));
    if(Cloud.on)p.emails=mails([...p.emails,...x.emails]);if(!p.total&&x.total){p.total=x.total;p.used=x.used}
    for(const s of x.slots)if(!p.slots.some(y=>y.day===s.day&&y.time===s.time))p.slots.push({...s,...mineToo});
    for(const d of x.skip)if(!p.skip.includes(d))p.skip.push(d);
    for(const e of x.extra)if(!on(e.date,p).length)p.extra.push({...e,...mineToo});
    for(const d of x.log){if(!p.log.some(l=>l.date===d))p.log.push({date:d,focus:-1,note:''});if(d<p.start)p.start=d}
    p.log.sort((a,b)=>a.date<b.date?1:-1)}
  S=clean(S);imp=null;location.hash='players';const o=a.length-n;save([n?plural(n,'client')+' added':'',o?o+' already here, updated':''].filter(Boolean).join(', '));
}
/* players typed into this browser before logins existed */
const lost=()=>old&&Cloud.head()&&!mem('academy-moved')?old.players.filter(p=>!match(p.name)):[];
const oldBox=()=>(l=>l.length?`<div class="sample"><span>This device still has ${l.length===1?'1 player':l.length+' players'} from before you had a login: ${esc(l.slice(0,3).map(p=>p.name).join(', '))}${l.length>3?' and more':''}.</span><button data-a="addold">Add to my account</button><button class="quiet" data-a="skipold">Ignore</button></div>`:'')(lost());
const loginBox=p=>who!=='coach'?'':box('Login',p.emails.length?p.emails.map(e=>`<div class="row"><div class="main">${esc(e)}<small>Can open ${esc(first(p))}'s page</small></div><button class="quiet" data-a="unlink" data-id="${p.id}" data-e="${esc(e)}">Remove</button></div>`).join(''):empty('Nobody is connected yet. Send an invite, or add their Gmail in Edit.'),`<button data-a="invite" data-id="${p.id}">Invite</button>`);
const drafts={};
const news=(p,edit)=>p.updates.slice().reverse().slice(0,3).map(u=>`<div class="note"><div class="main">${u.msg?`<p>${esc(u.msg)}</p>`:''}<small>${nice(u.date)}${u.to?` · ${SEGMENTS[u.s].name} ${u.from&&u.from!==u.to?u.from+' to '+u.to:u.to}/5`:''}</small></div>${edit?`<button class="quiet" data-a="unup" data-id="${p.id}" data-u="${u.id}" aria-label="Delete this update">Delete</button>`:''}</div>`).join('');
/* ---------- private notes, and the recap a client gets ----------
   Notes are only for the coach. Ticked ones go in the next recap, and a client sees nothing until Send is tapped. */
const mark5=x=>x.to?`${SEGMENTS[x.s].name} ${x.from&&x.from!==x.to?x.from+' to '+x.to:x.to}/5`:SEGMENTS[x.s]?.name||'';
const nrow=(p,x)=>`<div class="note"><label class="main"><input type="checkbox" data-tick="${x.id}" data-id="${p.id}" ${x.on?'checked':''}><span>${x.text?esc(x.text):'Score only'}<small>${nice(x.date)}${mark5(x)?' · '+mark5(x):''}</small></span></label><button class="quiet" data-a="note" data-id="${p.id}" data-n="${x.id}" aria-label="Edit this note">Edit</button></div>`;
const nlist=p=>fresh(p).slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0).map(x=>nrow(p,x)).join('');
function quick(p){
  const d=drafts[p.id]||(drafts[p.id]={msg:'',s:-1,to:0}),was=d.s>=0&&p.scores.length?now(p)[d.s]:0,l=nlist(p),n=fresh(p).filter(x=>x.on).length,gone=p.priv.filter(x=>x.r).reverse();
  return box('Your notes<span class="n">'+fresh(p).length+'</span>',`<div class="pad quick">
  <textarea id="qm" data-id="${p.id}" maxlength="1500" rows="2" aria-label="Private note about ${esc(first(p))}" placeholder="Only you see this">${esc(d.msg)}</textarea>
  <div class="skills" role="group" aria-label="Skill this is about">${SEGMENTS.map((s,i)=>`<button data-a="qs" data-id="${p.id}" data-n="${i}" aria-pressed="${d.s===i}" style="--c:${s.color}">${s.name}</button>`).join('')}</div>
  ${d.s>=0?`<div class="five" role="group" aria-label="New ${SEGMENTS[d.s].name} score, if it changed">${[1,2,3,4,5].map(n=>`<button data-a="qt" data-id="${p.id}" data-n="${n}" aria-pressed="${d.to===n}">${n}</button>`).join('')}<small>${was?'Now '+was+' of 5':'Not scored yet'}</small></div>`:''}
  <div class="end"><button class="go" data-a="qsave" data-id="${p.id}">Save note</button></div></div>
  ${l?`<p class="split">Tick what goes in the next recap${n?', '+n+' ticked':''}</p>${l}`:''}
  ${gone.length?`<details class="more rows"><summary>Already sent, ${gone.length}</summary>${gone.map(x=>`<div class="note"><div class="main"><p>${esc(x.text)||'Score only'}</p><small>${nice(x.date)}${mark5(x)?' · '+mark5(x):''}</small></div></div>`).join('')}</details>`:''}`)
  +(p.recaps.length||p.updates.length?box('What '+esc(first(p))+' has from you',p.recaps.slice().reverse().map((r,i)=>`<details class="month old" ${i?'':'open'}><summary><b>Recap, ${nice(r.date)}</b></summary>${card(r)}<div class="end pad"><button class="quiet" data-a="unrecap" data-id="${p.id}" data-r="${r.id}">Take it back</button></div></details>`).join('')+news(p,true)):'');
}
/* one recap, as the client reads it */
const card=r=>`<div class="recap">${r.text?`<p class="say">${esc(r.text)}</p>`:''}${r.notes.length?`<h3>Notes from your lessons</h3><ul>${r.notes.map(x=>`<li>${esc(x.text)||''}${mark5(x)?`<small>${mark5(x)}</small>`:''}</li>`).join('')}</ul>`:''}${[['Goals reached',r.goals],['Working on next',r.next],['Homework',r.work.map(workName)]].map(([h,l])=>l.length?`<h3>${h}</h3><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'').join('')}</div>`;
const ex={},extras=p=>{const reached=p.goals.filter(g=>g.done&&g.done>=(p.sent||add(today(),-31))).map(g=>g.t);return[['goals','Goals reached',reached],['next','Working on next',p.goals.filter(g=>!g.done).map(g=>g.t)],['work','Homework',p.work]].filter(x=>x[2].length)};
/* lessons this recap covers: everything since the last one, or about a month the first time */
const span=p=>{if(p.sent)return p.log.slice(0,since(p));const m=p.log.filter(l=>l.date>=add(today(),-31));return m.length>=EVERY?m:p.log.slice(0,EVERY)};
function starter(p){
  const L=span(p),kid=!!contact(p),from=L.length?L[L.length-1].date:'',pr=from?p.practice.filter(d=>d>=from).length:0,c=SEGMENTS.map((s,i)=>[s.name.toLowerCase(),L.filter(l=>l.focus===i).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  if(!L.length)return'';
  return`${kid?first(p):'You'} had ${plural(L.length,'lesson')} since ${nice(from,{month:'long',day:'numeric'})}${pr?` and practiced on ${plural(pr,'day')}`:''}.`+(c.length?` We worked mostly on ${c.join(' and ')}.`:'');
}
const words2={};
const recapText=p=>words2[p.id]??(p.sum||starter(p));
function build(p){
  const x=ex[p.id]||{},g=Object.fromEntries(extras(p).filter(e=>x[e[0]]!==false).map(e=>[e[0],e[2]]));
  return{id:uid(),date:today(),text:recapText(p).trim(),notes:fresh(p).filter(n=>n.on).sort((a,b)=>a.date<b.date?-1:1).map(n=>({date:n.date,text:n.text,s:n.s,from:n.to&&p.scores.length?now(p)[n.s]:0,to:n.to})),goals:g.goals||[],next:g.next||[],work:g.work||[]};
}
function recap(p){
  const l=nlist(p),x=ex[p.id]||{},e=extras(p);
  return`<div class="wrap">${back(esc(first(p)),'player-'+p.id)}<div class="head"><div><h1>Recap for ${esc(first(p))}</h1><p class="dim">${sinceLine(p)}. ${esc(first(p))} sees nothing until you tap Send.</p></div></div>
  <div class="cols"><div class="stackd">
  ${box('1. Tick the notes to share',l||empty('No saved notes yet. You can still write a summary.'),l?`<button data-a="tickn" data-id="${p.id}">${fresh(p).every(n=>n.on)?'Untick all':'Tick all'}</button>`:'')}
  ${box('2. Write the summary',`<div class="pad"><textarea class="mid" id="sum" data-id="${p.id}" maxlength="1900" aria-label="Summary for ${esc(first(p))}" placeholder="How the month went">${esc(recapText(p))}</textarea></div>`)}
  ${e.length?box('Also include',e.map(([k,n,v])=>`<div class="note"><label class="main"><input type="checkbox" data-ex="${k}" data-id="${p.id}" ${x[k]===false?'':'checked'}><span>${n}<small>${esc(v.map(workName).join(', '))}</small></span></label></div>`).join('')):''}
  </div><div class="stackd">${box('What '+esc(first(p))+' will see',`<div id="seen">${card(build(p))}</div>`)}</div></div>
  <div class="stick"><a class="btn" href="#player-${p.id}">Finish later</a><button class="go" data-a="send" data-id="${p.id}">Send to ${esc(first(p))}</button></div></div>`;
}
/* the same recap as a text message */
const asText=(p,r)=>[`${contact(p)?first(p)+"'s":'Your'} tennis recap from ${boss}`,r.text,r.notes.length&&'Notes:\n'+r.notes.map(x=>'- '+[x.text,x.to&&mark5(x)].filter(Boolean).join(' ')).join('\n'),r.goals.length&&'Goals reached:\n'+r.goals.map(x=>'- '+x).join('\n'),r.next.length&&'Working on next:\n'+r.next.map(x=>'- '+x).join('\n'),r.work.length&&'Homework:\n'+r.work.map(w=>{const x=shelf(w);return'- '+(!x?w:x.u?x.t+': '+x.u:x.t+': '+x.steps.join(' '))}).join('\n'),p.emails.length&&mine()].filter(Boolean).join('\n\n');
function setScore(p,s,to){
  if(p.scores.length&&now(p)[s]===to)return;const v=now(p).slice(),l=p.scores[p.scores.length-1];v[s]=to;
  if(l&&l.date===today()&&p.scores.length>1)l.v=v;else p.scores.push({date:today(),v});
}
function player(p){
  const n=next(p,3),duo=mates(p),miss=unlogged().find(x=>x.p===team(p));
  return`<div class="wrap">${back('Players','players')}<div class="head who">${av(p)}<div><h1 class="named">${esc(p.name)} ${chips(p)}</h1><div>${track(p)} <small>${[KINDS[p.kind].name,p.age&&'Age '+p.age,contact(p)&&esc(contact(p))].filter(Boolean).join(' · ')}</small></div></div></div>
  <div class="doing"><button class="go" data-a="log" data-id="${p.id}" data-d="${miss?miss.date:today()}">Log a lesson</button><button data-a="slot" data-id="${p.id}">Schedule</button>${duo.length?'':`<a class="btn" href="#recap-${p.id}">Recap${since(p)>=EVERY?'<i class="dot" aria-label="ready"></i>':''}</a>`}<button data-a="edit" data-id="${p.id}">Edit</button></div>
  <div class="cols"><div class="stackd">
  ${duo.length?box('Their pages',duo.map(q=>`<a class="row" href="#player-${q.id}">${av(q)}<div class="main"><b>${esc(q.name)}</b><small>${[plural(fresh(q).length,'note')+' saved',plural(q.goals.filter(g=>!g.done).length,'goal'),plural(q.work.length,'homework task')].join(' · ')}</small></div></a>`).join('')+'<p class="pad dim" style="padding-top:12px">Notes, scores, goals and homework go on their own pages. The package and schedule here are shared.</p>'):splitName(p.name).length>1&&!p.duo?box('Two or more people here',`<div class="pad stack"><p class="dim">They can share this package and still have their own notes, scores and homework.</p><button class="wide" data-a="split" data-id="${p.id}">Give each their own page</button></div>`):''}
  ${!duo.length||p.priv.length?quick(p):''}
  ${box('Lessons and practice',`<div class="pad">${heat(p)}</div>`)}
  ${duo.length&&!p.goals.length?'':box('Goals',`${p.goals.map((g,i)=>`<button class="check" data-a="goal" data-id="${p.id}" data-i="${i}" aria-pressed="${!!g.done}">${esc(g.t)}</button>`).join('')||empty('Set one goal to aim for this month.')}`,`<button data-a="goaladd" data-id="${p.id}">Add</button>`)}
  ${history(p,true)}</div><div class="stackd">
  ${box('Package',p.total?`<div class="pad"><span class="big">${left(p)}</span> <span class="dim">of ${p.total} lessons left, 1 hour each</span>${pips(p)}${covers(p)?`<p class="dim" style="margin-top:10px">Covers lessons through ${nice(covers(p),{weekday:'short',month:'short',day:'numeric'})}</p>`:''}${each(p)}</div>`:empty('No package on file.'),`<button data-a="pack" data-id="${p.id}">${p.total?'Renew':'Add'}</button>`)}
  ${duo.length&&!p.scores.length?'':skills(p,`<button data-a="score" data-id="${p.id}">Update</button>`)}
  ${box('Coming up',n.length?n.map(x=>`<div class="row"><div class="main"><b>${dayOf(x.date)}, ${clock(x.time)}</b><small>${kindName({...x,p})} · ${dur(x.mins)}${x.court?' · '+esc(x.court):''}</small></div><div class="duo"><button data-a="move" data-id="${p.id}" data-d="${x.date}" data-t="${x.time}">Reschedule</button><button data-a="skip" data-id="${p.id}" data-d="${x.date}" data-t="${x.time}">Cancel</button></div></div>`).join(''):empty('Nothing scheduled.'),`<button data-a="slot" data-id="${p.id}">Add</button>`)}
  ${duo.length&&!p.work.length?'':box('Homework',p.work.length?`<ul class="bul">${p.work.map(w=>`<li>${task(w)}</li>`).join('')}</ul>`:empty('No homework set.'),`<button data-a="work" data-id="${p.id}">${p.work.length?'Edit':'Add'}</button>`)}
  ${duo.length&&!p.emails.length?'':loginBox(p)}
  </div></div></div>`;
}
let wkOff=0;
function schedule(){
  const s=add(today(),wkOff*7),d=Array.from({length:7},(_,i)=>add(s,i));
  return`<div class="wrap">${sample()}<div class="head"><div><h1>Schedule</h1><small>${nice(d[0])} to ${nice(d[6])}</small></div><button class="go" data-a="slot">Add lesson</button></div><div class="weeks"><button data-a="wk" data-n="-1">Earlier</button><button data-a="wk" data-n="0" aria-pressed="${!wkOff}">This week</button><button data-a="wk" data-n="1">Later</button></div>
  <div class="week">${d.map(x=>{const a=on(x);return`<section class="box ${x===today()?'now':''} ${a.length?'':'free'}"><header><h2>${nice(x,{weekday:'short'})} <span class="dim" style="font-weight:400">${nice(x)}</span></h2></header>${a.map(l=>`<div class="slot" style="--c:${TC[l.p.track]}"><b>${clock(l.time)}</b><a href="#player-${l.p.id}">${esc(l.p.name)}</a><small>${kind(l)==='private'?'':kindName(l)+' · '}${dur(l.mins)}${l.court?' · '+esc(l.court):''}</small>${logged(l)?'<small style="color:#3fb950">Done</small>':x<=today()?`<button data-a="log" data-id="${l.p.id}" data-d="${x}" data-t="${l.time}">Log</button>`:`<div class="duo"><button data-a="move" data-id="${l.p.id}" data-d="${x}" data-t="${l.time}">Reschedule</button><button class="quiet" data-a="skip" data-id="${l.p.id}" data-d="${x}" data-t="${l.time}">Cancel</button></div>`}</div>`).join('')||empty('Open')}</section>`}).join('')}</div></div>`;
}
let pl='orange';
/* every lesson ever logged, newest first, one fold per month */
let hq='';
const taught=()=>S.players.filter(p=>!hq||p.id===hq).flatMap(p=>(hq?p.log:given(p)).map(l=>({...l,p}))).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.p.name.localeCompare(b.p.name));
function past(){
  const a=taught(),m=new Map(),now=today().slice(0,7);for(const l of a){const k=l.date.slice(0,7);m.set(k,[...(m.get(k)||[]),l])}
  return`<div class="wrap">${back('More','more')}<div class="head"><div><h1>All lessons</h1><p class="dim">${a.length?'Everything you have taught since '+nice(a[a.length-1].date,{month:'long',day:'numeric',year:'numeric'}):'Every lesson you log lands here.'}</p></div>
  <select id="hq" aria-label="Player" style="width:auto"><option value="">Everyone</option>${opt(names(),hq)}</select></div>
  <div class="stats three"><div><b>${a.length}</b><small>Lessons given</small></div><div><b>${(m.get(now)||[]).length}</b><small>This month</small></div><div><b>${new Set(a.map(l=>l.p.id)).size}</b><small>Players taught</small></div></div>
  ${[...m].map(([k,l],i)=>`<details class="box month" ${i<2?'open':''}><summary><h2>${nice(k+'-01',{month:'long',year:'numeric'})}</h2><span class="n">${l.length}</span></summary><div class="pad">${l.map(x=>lesson(x,`<a href="#player-${x.p.id}">${esc(x.p.name)}</a> ${kind(x)==='private'?'':tag(kindName(x),'#9198a1')} `,x.p)).join('')}</div></details>`).join('')||`<section class="box">${empty('No lessons yet.')}</section>`}</div>`;
}
/* ---------- prices ---------- */
function pricing(){
  const c=who==='coach';
  return`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Lessons and prices</h1><p class="dim">Every lesson is 1 hour.</p></div>${c&&Cloud.on?'<button data-a="shop">Edit prices and links</button>':''}</div>
  ${who==='client'||c?(b=>b?`<div style="margin-bottom:16px">${box('Pay '+esc(boss),'<div class="pad">'+b+'</div>')}</div>`:'')(payLinks()):''}<div class="tiers">${Object.entries(KINDS).map(([k,v])=>{const a=cost(k,'one'),b=cost(k,'pack'),off=a&&b?a*PACK-b:0,e=shop[k]?.each?'<small> each</small>':'';return`<section class="box tier"><div class="pad"><h2>${v.name}</h2><p class="dim">${v.who}</p>
    ${a?`<div class="price"><span>1 lesson</span><b>${usd(a)}${e}</b></div>`:''}${b?`<div class="price"><span>${PACK} lessons${off>0?`<small>Save ${usd(off)}</small>`:''}</span><b>${usd(b)}${e}</b></div>`:''}${a||b?'':`<p class="ask">Ask ${esc(boss)} for the price.</p>`}</div></section>`}).join('')}</div></div>`;
}
/* Two plain links that leave this site. Nothing about a payment is sent, read or saved here. */
const ZELLE='https://www.zelle.com/get-started';
const payLinks=()=>canPay()?`<div class="paybtns">${till.venmo?`<a class="btn venmo" target="_blank" rel="noopener" href="https://venmo.com/${encodeURIComponent(till.venmo)}">Pay with Venmo</a>`:''}${till.zelle?`<a class="btn zelle" target="_blank" rel="noopener" href="${ZELLE}">Pay with Zelle</a><p class="dim">Zelle goes to <b>${esc(till.zelle)}</b>${till.name?', '+esc(till.name):''}. Send it from your bank app.</p>`:''}</div>`:'';
function plans(){
  const x=PLANS[pl],tot=x.blocks.reduce((a,b)=>a+b.m,0);let c=0;
  return`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Lesson plans</h1></div></div><div class="pick">${Object.entries(PLANS).map(([k,v])=>`<button data-a="plan" data-k="${k}" aria-pressed="${k===pl}">${v.name}</button>`).join('')}</div>
  <div class="cols"><section class="box"><div class="pad"><h2 style="font-size:22px">${x.name}, ${tot} minutes</h2><p class="dim">${esc(x.who)}</p><p style="margin-top:10px;font-size:17px">${esc(x.aim)}</p>
  <div class="mix" role="img" aria-label="Lesson split by minutes">${x.blocks.map(b=>`<i style="--c:${SEGMENTS[b.s].color};flex:${b.m}">${b.m}</i>`).join('')}</div></div>
  ${x.blocks.map(b=>{const f=c;c+=b.m;return`<div class="step"><b>${f}<small>${b.m} min</small></b><div><h3>${esc(b.t)} ${tag(SEGMENTS[b.s].name,SEGMENTS[b.s].color)}</h3><p>${esc(b.d)}</p></div></div>`}).join('')}</section>
  <div class="stackd">${box('Four-week focus',x.weeks.map((w,i)=>`<div class="row"><span class="time">Week ${i+1}</span><div class="main">${esc(w)}</div></div>`).join(''))}${box('Ready to move up when',`<ul class="bul">${x.up.map(u=>`<li>${esc(u)}</li>`).join('')}</ul>`)}
  ${box('USTA drills for this level',DRILLS.filter(d=>d.lv.includes(pl)).slice(0,5).map(drow).join(''),`<button data-a="dall" data-k="${pl}">See all</button>`)}
  ${box('Players on this plan',S.players.filter(p=>p.track===pl).map(p=>`<a class="row" href="#player-${p.id}">${av(p)}<b>${esc(p.name)}</b></a>`).join('')||empty('Nobody yet.'))}</div></div></div>`;
}
let dq='',ds=-1,dl='';
const drow=x=>`<div class="row drill"><div class="main"><a href="${esc(x.u)}" target="_blank" rel="noopener"><b>${esc(x.t)}</b></a> ${tag(SEGMENTS[x.s].name,SEGMENTS[x.s].color)}<small>${esc(x.d)}</small></div><button data-a="assign" data-t="${esc(x.t)}">Assign</button></div>`;
const dlist=()=>{const a=DRILLS.filter(x=>(ds<0||x.s===ds)&&(!dl||x.lv.includes(dl))&&(x.t+' '+x.d).toLowerCase().includes(dq.toLowerCase()));return a.map(drow).join('')||empty('No drill matches that.')};
const drills=()=>`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Drills</h1><p class="dim">From the USTA. Tap a name to open the full drill on usta.com.</p></div></div>
  <div class="find"><input id="dq" type="search" placeholder="Find a drill" aria-label="Find a drill" value="${esc(dq)}"><select id="dl" aria-label="Level"><option value="">All levels</option>${opt(Object.entries(PLANS).map(([k,v])=>[k,v.name]),dl)}</select></div>
  <div class="pick">${[{name:'All'},...SEGMENTS].map((s,i)=>`<button data-a="dseg" data-n="${i-1}" aria-pressed="${ds===i-1}">${s.name}</button>`).join('')}</div>
  <div class="cols"><section class="box" id="dlist">${dlist()}</section><div class="stackd">${box('Full USTA practice plans',MANUALS.map(m=>`<a class="row" href="${esc(m.u)}" target="_blank" rel="noopener"><div class="main"><b>${m.t}</b><small>Coach manual, PDF</small></div></a>`).join(''))}</div></div>
  <p style="margin-top:16px"><small>Drills belong to the USTA and open on its site. This academy is not affiliated with the USTA.</small></p></div>`;
const links=()=>`<h2 style="font-size:22px;margin:32px 0 12px">Learn more from the USTA</h2><section class="box">${LINKS.filter(x=>seg<0||x.s===seg).map(x=>`<a class="row" href="${esc(x.u)}" target="_blank" rel="noopener"><div class="main"><b>${esc(x.t)}</b> ${tag(SEGMENTS[x.s].name,SEGMENTS[x.s].color)}<small>${esc(x.d)}</small></div><small>${esc(x.by)}</small></a>`).join('')}</section><p style="margin-top:12px"><small>These open on usta.com. This academy is not affiliated with the USTA.</small></p>`;
let seg=-1;
const training=()=>`<div class="wrap">${back('More','more')}<div class="head"><div><h1>Free training</h1><p class="dim">Short sessions anyone can do between lessons.</p></div></div><div class="pick">${[{name:'All'},...SEGMENTS].map((s,i)=>`<button data-a="seg" data-n="${i-1}" aria-pressed="${seg===i-1}">${s.name}</button>`).join('')}</div>${cards(TRAINING.filter(x=>seg<0||x.s===seg))}${links()}</div>`;
const asBar=p=>{const pick=`<label style="display:block"><span hidden>Player</span><select id="as" aria-label="Player">${S.players.map(y=>`<option value="${y.id}" ${y===p?'selected':''}>${esc(y.name)}</option>`).join('')}</select></label>`;
  return who==='client'?(S.players.length>1?`<div class="sample"><span>Showing</span>${pick}</div>`:''):`<div class="sample"><span>You're previewing what ${esc(first(p))}${contact(p)?"'s family":''} ${Cloud.on?'sees':'would see'}.</span>${pick}<a class="btn" href="#more">Done</a></div>`};
/* ---------- signing in ---------- */
const G='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.600-.1-3.100-.4-4.500H24v8.500h11.800a10 10 0 0 1-4.400 6.600v5.500h7.100c4.200-3.800 6.600-9.500 6.600-16.100z"/><path fill="#34A853" d="M24 46c6 0 11-2 14.600-5.400l-7.100-5.500a13.300 13.300 0 0 1-19.800-7H4.300v5.700A22 22 0 0 0 24 46z"/><path fill="#FBBC05" d="M11.700 28.200a13.200 13.200 0 0 1 0-8.400v-5.700H4.300a22 22 0 0 0 0 19.800z"/><path fill="#EA4335" d="M24 10.800c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300A22 22 0 0 0 4.300 14.100l7.400 5.700c1.700-5.200 6.600-9 12.300-9z"/></svg>';
/* Google refuses to sign people in inside these apps' own browsers */
const inApp=/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Line\//.test(navigator.userAgent);
const door=(t,b)=>`<div class="wrap"><section class="box door">${t?`<h1>${t}</h1>`:''}${b}</section></div>`;
const GATE={
  load:()=>door('','<p class="dim" role="status">Opening your account</p>'),
  out:()=>door('Sign in',inApp?'<p>This app\'s browser can\'t sign in with Google. Open the page in Safari or Chrome instead, then sign in there.</p><button data-a="copylink">Copy the link</button>':`${pend?'<p>Your lesson list is ready. It goes in as soon as you sign in.</p>':''}<button class="google" data-a="signin">${G}Continue with Google</button><p class="dim">Coaches and players use the same button. For kids, a parent signs in.</p><small>Only your name and email are used, to connect you to your player.</small>`),
  offline:()=>door("Can't connect",'<p>Check your internet, then try again.</p><button class="go" data-a="reload">Try again</button>'),
  old:()=>door('There is a newer version','<p>Reload to get it. Nothing has been lost.</p><button class="go" data-a="reload">Reload</button>'),
  new:()=>applying||route()==='coach'?APPLY():wait?door("You're signed in",`<p>${esc(boss)} will connect you to <b>${esc(wait.player)}</b>. This page opens by itself when that's done.</p><a class="btn" href="#training">Try free training</a><button class="quiet" data-a="rename">Change the name</button>`)
    :door('Who takes lessons?',`<form id="join"><p>Type the player's name so ${esc(boss)} can connect you.</p>${F("Player's name",`<input name="player" required maxlength="80" autocomplete="off" value="${esc(Cloud.user()?.displayName)}">`)}<button class="go">Send</button></form>${Cloud.cid()?`<button class="quiet" data-a="nothere">${esc(boss)} isn't my coach</button>`:'<button data-a="iscoach">I\'m a coach</button>'}`),
  asked:()=>asked?.off?door('Your coach account is off',`<p>Ask ${esc(COACH)} to turn it back on. Your clients and lessons are still saved.</p>`)
    :door('Almost there',`<p>${esc(COACH)} will approve your coach account. This page opens by itself when that's done.</p><a class="btn" href="#training">Look around</a><button class="quiet" data-a="notcoach">I'm a player, not a coach</button>`)
};
const APPLY=()=>door('Set up your coach account',`<form id="apply"><p>You get your own clients, schedule, packages and prices. Other coaches can't see them.</p>${F('Your name, as clients see it',`<input name="name" required maxlength="80" autocomplete="name" value="${esc(Cloud.user()?.displayName)}">`)}<button class="go">Ask for a coach account</button></form><button class="quiet" data-a="isplayer">I'm a player</button>`);
function me(p){
  const n=next(p,4),x=n[0],did=p.practice.includes(today()),st=streak(p);
  return`<div class="wrap">${asBar(p)}
  <div class="head"><div><h1 class="named">Hi, ${esc(first(p))} ${chips(p)}</h1><div style="margin-top:6px">${track(p)}</div></div><button class="${did?'':'go'}" data-a="practice" data-id="${p.id}">${did?'Practiced today':'I practiced today'}</button></div>
  <div class="cols"><div class="stackd">
  ${p.recaps.length||p.updates.length?box('From your coach',p.recaps.slice().reverse().map((r,i)=>`<details class="month old" ${i?'':'open'}><summary><b>Recap, ${nice(r.date)}</b></summary>${card(r)}</details>`).join('')+news(p)):''}
  ${box('Your lessons',(n.length?`<div class="pad"><small>Next lesson</small><div style="font-size:26px;font-weight:600;line-height:1.2;margin:2px 0">${dayOf(x.date)}, ${clock(x.time)}</div><span class="dim">${dur(x.mins)}${x.court?' · '+esc(x.court):''}</span></div>${n.map(l=>`<div class="row"><div class="main">${nice(l.date,{weekday:'long',month:'short',day:'numeric'})}<small>${clock(l.time)}</small></div>${S.requests.some(r=>r.pid===p.id&&r.date===l.date&&!wish(r))?tag('Request sent','#d29922'):`<button data-a="ask" data-id="${p.id}" data-d="${l.date}">Can't make it</button>`}</div>`).join('')}`:empty('Nothing scheduled yet.'))+S.requests.filter(r=>r.pid===p.id&&wish(r)&&r.date>=today()&&!on(r.date,p).some(x=>x.time===wish(r).time)).sort((a,b)=>a.date<b.date?-1:1).map(r=>`<div class="row"><div class="main">${nice(r.date,{weekday:'long',month:'short',day:'numeric'})}<small>${clock(wish(r).time)}</small></div>${tag('Waiting for '+boss,'#d29922')}</div>`).join('')+`<div class="pad pair">${hours.on&&heard||who==='local'?`<button data-a="reqtime" data-id="${p.id}">Request a time</button><button class="go" data-a="book" data-id="${p.id}">Book a lesson</button>`:`<button data-a="reqtime" data-id="${p.id}" style="grid-column:1/-1">Request a time</button>`}</div>`)}
  ${box('Lessons left',`${p.total?`<div class="pad"><span class="big">${left(p)}</span> <span class="dim">of ${p.total}, 1 hour each</span>${pips(p)}${each(p)}</div>`:empty('No package on file.')}${who==='client'&&canPay()?`<div class="pad" style="padding-top:0">${payLinks()}</div>`:''}`)}
  ${box(st?`${st}-day streak`:'Lessons and practice',`<div class="pad">${heat(p)}</div>`)}
  ${history(p)}</div><div class="stackd">
  ${box('Goals',p.goals.map(g=>`<div class="row">${g.done?tag('Done','#bc8cff'):tag('Working on it','#3fb950')}<div class="main">${esc(g.t)}</div></div>`).join('')||empty('Your coach will set these with you.'))}
  ${box('Homework',p.work.length?`<ul class="bul">${p.work.map(w=>`<li>${task(w)}</li>`).join('')}</ul>`:empty('No homework this week.'))}
  ${skills(p)}</div></div></div>`;
}

/* ---------- shell ---------- */
let applying=false,role='home',shown,drawn,late=false,going=false;
/* Redraw after news from the database, but never while someone is typing on the page. */
function soft(){
  const a=document.activeElement,o=w=>['load','out','offline'].includes(w)?'out':w;
  if(['home','training'].includes(route())&&shown===route()&&o(drawn)===o(who))return;
  if(a&&$('#app').contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){late=true;return}
  render();
}
document.addEventListener('focusout',()=>setTimeout(()=>{if(late)soft()},400));
const route=()=>location.hash.slice(1)||'home';
function render(){
  let r=route(),h;const pid=r.split('-')[1],guest=who==='new'||who==='asked';let open=['home','front','training','pricing','help'].includes(r);
  /* the public page is for visitors; anyone signed in goes to their own home */
  if(r==='home'&&who==='coach')r='overview';if(r==='home'&&(who==='client'||guest))r='me';drawn=who;late=false;
  if(r==='me')open=false;if(Cloud.on&&!open&&GATE[who]){role=guest?'me':'home';h=GATE[who]();r=guest?'me':'signin'}
  else if(who==='client'&&!open&&!r.startsWith('me'))r='me';
  if(who==='client'||guest)role='me';else if(who==='coach'&&role==='home')role='coach';
  if(h){}
  else if(r==='home'||r==='front'){if(r==='home')role='home';h=home()}
  else if(r==='training')h=training();
  else if(r==='help')h=help();
  else if(r==='pricing')h=pricing();
  else if(r.startsWith('me')){role='me';const p=P(pid)||S.players[0];h=p?me(p):`<div class="wrap">${empty(who==='client'?'Nothing here yet.':'Add a player in the coach dashboard first.')}</div>`}
  else{role='coach';h=r==='players'?players():r==='schedule'?schedule():r==='past'?past():r==='more'?more():r==='plans'?plans():r==='drills'?drills():r==='add'?bring():r==='coaches'&&Cloud.head()?coachList():r.startsWith('player-')&&P(pid)?player(P(pid)):r.startsWith('recap-')&&P(pid)?recap(P(pid)):(r='overview',overview())}
  $('#app').innerHTML=h+(['coach','client','new','asked'].includes(who)&&['overview','more','me'].includes(r)?`<footer class="foot"><small>Signed in as ${who==='coach'?esc(boss)+(Cloud.head()?', head coach':', coach'):esc(Cloud.email())}</small><a class="btn quiet" href="#help">Help</a><button class="quiet" data-a="out">Sign out</button></footer>`:'');
  if($('#show'))slideshow($('#show'));
  const C=['coach','local'].includes(who)&&(who==='coach'||role==='coach'||role==='me'),M=who==='client'||guest;
  const T=C?[['overview','Home','home'],['players','Players','players'],['+','Add','add'],['schedule','Schedule','schedule'],['more','More','more']]:M?[['me','Home','home'],['pricing','Pay','prices'],['training','Training','ball']]:[['home','Home','home'],['pricing','Prices','prices'],['training','Training','ball'],Cloud.on?['signin','Sign in','signin']:['overview','Coach','signin']];
  const cur=C?(/^(player|recap)/.test(r)?'players':['overview','schedule'].includes(r)?r:'more'):r.startsWith('me')?'me':r==='front'?'home':r;
  const nav=T.map(([k,n,i])=>k==='+'?`<button class="plus" data-a="plus">${ico(i)}<span>${n}</span></button>`:k==='signin'&&who==='out'?`<button data-a="signin" ${cur===k?'aria-current="page"':''}>${ico(i)}<span>${n}</span></button>`:`<a href="#${k}" ${cur===k?'aria-current="page"':''}>${ico(i)}<span>${n}</span></a>`).join('');
  $('#top').innerHTML=`<div class="bar"><a class="brand" href="#${T[0][0]}"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#d9f04a"/><path d="M6 5c6 5 6 17 0 22M26 5c-6 5-6 17 0 22" fill="none" stroke="#0d1117" stroke-width="2.200"/></svg>${esc(ACADEMY)}</a><nav class="tabs" aria-label="Main">${nav}</nav></div>`;
  $('#dock').innerHTML=nav;
  if(shown!==r){shown=r;scrollTo(0,0)}
}
function fromLink(){const w=location.hash.match(/^#with-([A-Za-z0-9]{2,60})$/);if(w){window.history.replaceState(null,'','#me');if(Cloud.on)Cloud.with(w[1]);return}
  const m=location.hash.match(/^#lessons=(.*)$/s);if(!m)return;let t='';try{t=decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){}window.history.replaceState(null,'','#overview');
  if(!Cloud.on||who==='coach')return sync(t,true);pend=t;try{sessionStorage.setItem('academy-pending',t)}catch(e){}}
addEventListener('hashchange',()=>{if($('#dlg').open)$('#dlg').close();fromLink();render()});

/* ---------- forms ---------- */
let onsub=null;
function form(title,body,go,fn){
  $('#dlg').innerHTML=`<form><div class="cap"><h2>${esc(title)}</h2><button type="button" class="x" data-a="close" aria-label="Close"></button></div>${body}${go?`<div class="end main"><button class="go">${go}</button></div>`:''}</form>`;
  onsub=fn;if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0;
}
document.addEventListener('submit',e=>{if(e.target.id==='apply'){e.preventDefault();const n=new FormData(e.target).get('name').trim();if(n){document.activeElement?.blur();applying=false;window.history.replaceState(null,'','#me');Cloud.apply(n)}return}if(e.target.id!=='join')return;e.preventDefault();const n=new FormData(e.target).get('player').trim();if(n){document.activeElement?.blur();Cloud.join(n);wait={player:n};render()}});
$('#dlg').addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const fn=onsub;$('#dlg').close();if(fn)fn(f)});
const opt=(a,v)=>a.map(([k,n])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(n)}</option>`).join('');
/* the link this coach's clients use */
const mine=()=>location.href.split('#')[0]+(Cloud.cid()?'#with-'+Cloud.cid():'#me');
const F=(l,h)=>`<label>${l}${h}</label>`;

/* ---------- calendar sync ----------
   Lines pasted in, or sent by an iPhone Shortcut that opens this page with #lessons=<lines>. The part after # never leaves the browser.
   Lessons update                                   replaces the upcoming schedule instead of adding to it
   Lesson: every Tuesday 5pm-6pm Sam @ Park from 1/5/2027
   Lesson: 12/29/2026 12pm-1pm Sam
   Package: Sam, 1 of 5 used
   Done: Sam, 12/26/2026, 12/19/2026
   Client: Sam                                                                                    */
function readDate(s){const m=s.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);if(!m)return'';const y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):new Date().getFullYear();let d=new Date(y,m[1]-1,+m[2],12);if(d.getMonth()!==m[1]-1)return'';if(!m[3]&&iso(d)<add(today(),-60))d=new Date(y+1,m[1]-1,+m[2],12);return iso(d)}
function readTime(s,like){if(/^noon$/i.test(s))return'12:00';const m=s.match(/^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i);if(!m||+m[1]>23||+(m[2]||0)>59)return'';let h=+m[1];const p=(m[3]||like||'').toLowerCase();if(p&&h<=12)h=h%12+(p==='pm'?12:0);else if(!p&&h<8)h+=12;return String(h).padStart(2,'0')+':'+(m[2]||'00')}
/* What Shortcuts writes when dates keep their default look: "Dec 29, 2026 at 12:00 PM Dec 29, 2026 at 1:00 PM Sam" */
function readPlain(s){
  s=s.replace(/[\u00a0\u2009\u202f]/g,' ');
  const D='((?:[a-z]+,? )?[a-z]{3,9}\\.? \\d{1,2},? \\d{4}|\\d{1,2}/\\d{1,2}/\\d{2,4}),?(?: at)? (\\d{1,2}:\\d\\d(?::\\d\\d)?(?: ?[ap]m)?)',m=s.match(new RegExp('^'+D+'\\s*(?:-|\u2013|to)?\\s*'+D+'\\s+(.+)$','i'));if(!m)return null;
  const day=x=>{if(/\//.test(x))return readDate(x);const q=x.match(/([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i),k=q?'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(q[1].toLowerCase()):-1;return k<0||k%3?'':iso(new Date(+q[3],k/3,+q[2],12))};
  const tm=x=>{const q=x.match(/^(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap])?/i);let h=+q[1];if(q[3])h=h%12+(q[3].toLowerCase()==='p'?12:0);return String(h).padStart(2,'0')+':'+q[2]};
  const a=day(m[1]),b=day(m[3]),t=tm(m[2]),e=tm(m[4]),mn=x=>{const[h,i]=x.split(':');return h*60+ +i};if(!a||!b)return null;
  return{name:m[5].trim(),date:a,time:t,mins:gap(a,b)*1440+mn(e)-mn(t)||1440,court:'',weekly:false};
}
function readLesson(s){
  const T='noon|\\d{1,2}(?::\\d\\d)?\\s*(?:am|pm)?',m=s.match(new RegExp('^(every\\s+)?([a-z]+|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\s+(?:at\\s+)?('+T+')(?:\\s*(?:-|\u2013|to)\\s*('+T+'))?\\s+(.+)$','i'));if(!m)return null;
  let rest=m[5],from='',court='';rest=rest.replace(/\s+from\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*$/i,(_,d)=>{from=readDate(d);return''}).replace(/\s*@\s*(.+)$/,(_,p)=>{court=p.trim();return''});
  let date=readDate(m[2]);if(!date){const w=m[2].toLowerCase(),b=from||today();if(w==='today')date=b;else if(w==='tomorrow')date=add(b,1);else{const k=w.length>2?DAYS.findIndex(d=>d.toLowerCase().startsWith(w)):-1;if(k<0)return null;date=add(b,(k-at(b).getDay()+7)%7)}}
  const mer=(m[4]||'').match(/am|pm/i);let time=readTime(m[3],mer&&mer[0]);const end=m[4]?readTime(m[4]):'',mn=t=>{const[h,i]=t.split(':');return h*60+ +i};
  if(time&&end&&mn(time)>mn(end)&&!/[ap]m/i.test(m[3]))time=readTime(m[3],'am');
  if(!time||!rest.trim())return null;let mins=end?mn(end)-mn(time):60;if(mins<=0)mins+=1440;return{name:rest.trim(),date,time,mins,court,weekly:!!m[1]};
}
const words=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9\u00c0-\u024f]+/).filter(w=>w&&w!=='and');
/* Same words in any order, or a short name that fits exactly one player (Sam and Sam Lee). */
function close(n){const a=words(n),inn=(x,y)=>x.length&&x.every(w=>y.includes(w)),same=solo().filter(p=>{const b=words(p.name);return inn(a,b)&&inn(b,a)});return same.length?[same[0]]:solo().filter(p=>{const b=words(p.name);return inn(a,b)||inn(b,a)})}
const match=n=>{const l=close(n);return l.length===1?l[0]:null};
/* a first name on file grows into the full name, but never takes on words like "private lesson" */
function person(n){let p=match(n);if(!p){p=clean({players:[{id:uid(),name:n.replace(/(^|\s)([a-z])/g,(_,a,b)=>a+b.toUpperCase()).replace(/ And /g,' and ')}]}).players[0];S.players.push(p)}else{const w=Bring.who(n);if(words(w).length>words(p.name).length&&words(p.name).length===1&&!Bring.other(w))p.name=w}return p}
/* calendar events that aren't a person: paydays, babysitting, court reminders, all-day events */
const notName=(x,n)=>x.mins>=300||!n||!twin(x.name)&&(Bring.other(x.name)||/\b(business|client|birthday)\b/i.test(x.name)||words(n).length>4||/\d|\bwith\b/i.test(x.name)&&!Bring.taught(x.name)&&!match(n));
function sync(text,auto){
  text=text.replace(/^(\s*lessons? update)[ \t]*(?=lessons?:)/i,'$1\n');
  let skipped=0,unread=0;const both=[],busy=[],L=text.split(/\n+/).map(s=>s.trim()).filter(Boolean),bad=[],les=[],oth=[];let full=false;
  for(const l of L){
    if(/^lessons? update$/i.test(l)){full=true;continue}
    let m=l.match(/^lessons?:\s*(.+)$/i);if(m){const x=readPlain(m[1])||readLesson(m[1]);if(!x){auto?(skipped++,unread++):bad.push(l);continue}const n=twin(x.name)?x.name:Bring.who(x.name);if(auto&&notName(x,n)){skipped++;if(!x.weekly&&x.mins<1440&&x.date>=today())busy.push({date:x.date,time:x.time,mins:x.mins})}else les.push(auto?{...x,name:n}:x);continue}
    m=l.match(/^package:\s*(.+?),\s*(\d+)\s*of\s*(\d+)\s*used$/i);if(m){oth.push(()=>{const p=person(m[1]);p.used=+m[2];p.total=+m[3]});continue}
    m=l.match(/^done:\s*([^,]+),\s*(.+)$/i);if(m){const d=m[2].split(',').map(readDate).filter(Boolean);if(d.length){oth.push(()=>{const p=person(m[1]);for(const x of d){if(!p.log.some(y=>y.date===x))p.log.push({date:x,focus:-1,note:''});if(x<p.start)p.start=x}p.log.sort((a,b)=>a.date<b.date?1:-1)});continue}}
    m=l.match(/^client:\s*(.+)$/i);if(m){oth.push(()=>person(m[1]));continue}
    bad.push(l);
  }
  if(!les.length&&!oth.length&&full&&auto&&!unread&&!S.sample){
    /* an empty calendar could also mean the Shortcut lost access to it, so ask before clearing */
    const T=today(),clk=new Date().toTimeString().slice(0,5),keep=x=>x.own||x.date<T||x.date===T&&x.time<=clk,n=S.players.reduce((n,p)=>n+p.extra.filter(x=>!keep(x)).length+p.slots.filter(x=>!x.own).length,0);
    S.busy=busy;if(!n){save();return toast('No lessons in your calendar right now.')}
    return form('Your calendar has no lessons',`<p>${plural(n,'lesson')} from your calendar ${n===1?'is':'are'} still here. Clear ${n===1?'it':'them'}?</p><p class="dim">If your calendar does have lessons, close this and check that your Shortcut can still see it.</p>`,'Clear',()=>{mark();for(const p of S.players){p.extra=p.extra.filter(keep);p.slots=p.slots.filter(x=>x.own)}save('Calendar lessons cleared')});
  }
  if(!les.length&&!oth.length)return toast("I couldn't read any lessons in that. Nothing was changed.");
  mark();if(S.sample)S={sample:false,players:[],requests:[]};
  const T=today(),d=new Date(),clk=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),courts=new Map(S.players.map(p=>[p.id,([...p.slots,...p.extra].find(x=>x.court)||{}).court||'']));
  /* own marks a lesson the coach added here by hand (or from the dashboard). The calendar sync replaces everything else, never those.
     When the calendar has the same lesson at the same time, the calendar takes it over. */
  /* a Shortcut only sends what is still ahead, so keep the lessons that already started today */
  const past=les.some(x=>!x.weekly&&x.date<T),early=auto&&!past?on(T).filter(x=>x.time<=clk&&!x.own).map(x=>[x.p.id,{date:T,time:x.time,mins:x.mins,court:x.court}]):[];
  if(full&&les.length)for(const p of S.players){p.slots=p.slots.filter(x=>x.own);if(!p.slots.length)p.skip=p.skip.filter(d=>d<T||d.length>10);p.extra=p.extra.filter(x=>x.own||!past&&x.date<T)}
  if(full&&les.length)for(const[id,x]of early)P(id)?.extra.push(x);
  /* longest names first, so a short name finds its full one */
  const all=les.map(x=>({n:x.name,f(){const c=close(x.name);if(c.length>1){both.push(x.name+' could be '+c.slice(0,3).map(p=>p.name).join(' or '));return}const p=person(x.name),s={time:x.time,mins:x.mins,court:x.court||courts.get(p.id)||'',...(full?{}:{own:true})},same=p.extra.find(y=>y.date===x.date&&y.time===x.time);if(!full)p.skip=p.skip.filter(y=>y!==x.date+'T'+x.time);if(x.weekly){if(!p.slots.some(y=>y.day===at(x.date).getDay()&&y.time===x.time))p.slots.push({day:at(x.date).getDay(),from:x.date,...s})}else if(same){if(full)delete same.own}else if(full&&p.skip.includes(x.date+'T'+x.time));else if(!on(x.date,p).some(y=>y.time===x.time))p.extra.push({date:x.date,...s})}})).sort((a,b)=>words(b.n).length-words(a.n).length);
  all.forEach(x=>x.f());oth.forEach(f=>f());
  /* anything before the first sync is history: shown as taught, without touching the package count */
  S.since=S.since||T;if(full&&auto)S.busy=busy;
  for(const p of S.players){for(const x of p.extra)if(x.date<S.since&&!p.log.some(l=>l.date===x.date)){p.log.push({date:x.date,focus:-1,note:''});if(x.date<p.start)p.start=x.date}
    p.extra=p.extra.filter(x=>x.date>=S.since);p.log.sort((a,b)=>a.date<b.date?1:-1)}
  S=clean(S);wkOff=0;
  save((les.length-both.length)+' lessons synced'+(both.length?'. '+both[0]+', so add the last name in your calendar':'')+(skipped?', '+skipped+' other events skipped':'')+(bad.length?", but I couldn't read: "+bad[0]:''));
}
/* players for a quick pick: anyone with a lesson today or not logged yet first */
let pk='',pdo='';
const picks=()=>{const hot=new Map();for(const x of [...unlogged(),...on(today()).filter(x=>!logged(x))])hot.set(x.p.id,x);
  return (pdo==='log'?solo():people()).filter(p=>p.name.toLowerCase().includes(pk.toLowerCase())).sort((a,b)=>hot.has(b.id)-hot.has(a.id)||active(b)-active(a)||a.name.localeCompare(b.name)).map(p=>{const h=hot.get(p.id);return act(esc(p.name),h?dayOf(h.date)+', '+clock(h.time):packLine(p),`type="button" data-a="picked" data-id="${p.id}" data-d="${h?h.date:today()}"`)}).join('')||empty('No player matches that.')};
/* Log it, Reschedule or Cancel, on top of all three forms. Coach only: clients can only send a note. l means it was opened to log a lesson */
const three=(p,x,cur,l)=>x?.time?`<div class="three" role="group" aria-label="This lesson">${[['log','Log it'],['move','Reschedule'],['skip','Cancel']].filter(([k])=>k!=='log'||l||x.date<=today()).map(([k,n])=>`<button type="button" data-a="${k}" aria-pressed="${k===cur}" data-id="${p.id}" data-d="${k==='log'&&x.date>today()?today():x.date}" data-t="${k==='log'&&x.date>today()?'':x.time}" data-l="${l?1:''}" data-back="1">${n}</button>`).join('')}</div>`:'';
/* notes already typed are still there after a look at Reschedule or Cancel */
let memo={};
const hold=d=>{if(!d.back)memo={};const t=[...$('#dlg').querySelectorAll('textarea[name^=note]')];if(d.back&&t.length)memo={id:d.id,v:t.map(x=>x.value)}};
const calNote=x=>x.own?'':'<small>If this lesson is in your phone\'s calendar, change it there too.</small>';
const A={
  plus(){form('What do you want to do?','<div class="list">'+act('Log a lesson','You taught it, now save it','type="button" data-a="pick" data-do="log"')+act('Add a private note','Only you see it until you send a recap','type="button" data-a="pick" data-do="update"')+act('Book an open time','Pick from your calendar','type="button" data-a="book"')+act('Schedule a lesson','Any time, once or every week','type="button" data-a="slot"')+act('Add a new player','Name, level and package','type="button" data-a="edit"')+act('Pair people up','Semi-private or group, one package or separate','type="button" data-a="pair"')+`<a class="row big" href="#add"><div class="main"><b>Add clients from a file</b><small>Spreadsheet or calendar</small></div></a>`+'</div>')},
  pick(d){if(!S.players.length)return toast('Add a player first.');pdo=d.do;pk='';form(d.do==='log'?'Who did you teach?':'Who is it for?',(S.players.length>8?'<input id="pk" type="search" placeholder="Find a name" aria-label="Find a name">':'')+`<div class="list" id="picks">${picks()}</div>`)},
  picked(d){if(pdo==='log')return A.log(d);location.hash='player-'+d.id;setTimeout(()=>{const m=$('#qm');if(m){m.scrollIntoView({block:'center'});m.focus()}},80)},
  sync(){form('Sync calendar',F('Paste your lesson list',`<textarea class="tall" name="t" required placeholder="Lessons update&#10;Lesson: every Tuesday 5pm-6pm Sam from 1/5/2027&#10;Package: Sam, 1 of 5 used"></textarea>`)+'<small>Names are matched to your players. Scores, goals and notes stay as they are.</small>','Sync',f=>sync(f.t))},
  close(){$('#dlg').close()},
  /* Takes back only what the last action changed, so news from a client or another device since then stays. */
  undo(){
    if(!undo)return;const B=clean(JSON.parse(undo.b)),N=clean(JSON.parse(undo.a||undo.b)),C=Cloud.canon;undo=null;
    const gone=(a,b)=>a.filter(x=>!b.some(y=>C(y)===C(x))),mix=(c,b,n)=>C(c)===C(n)?b:[...c.filter(x=>!gone(n,b).some(y=>C(y)===C(x))),...gone(b,n)];
    const drop=N.players.filter(p=>!B.players.some(x=>x.id===p.id)).map(p=>p.id);
    if(B.sample)S=B;else{
      S.players=S.players.filter(p=>!drop.includes(p.id));
      for(const b of B.players){const n=N.players.find(p=>p.id===b.id),c=P(b.id);if(!n){if(!c)S.players.push(b);continue}if(!c)continue;
        for(const k in b)if(C(b[k])!==C(n[k]))c[k]=Array.isArray(b[k])?mix(c[k],b[k],n[k]):b[k];c.log.sort((x,y)=>x.date<y.date?1:x.date>y.date?-1:0)}
      const ids=l=>l.map(x=>x.id),nb=ids(B.requests),nn=ids(N.requests),here=ids(S.requests);
      S.requests=[...S.requests.filter(x=>nb.includes(x.id)||!nn.includes(x.id)),...B.requests.filter(x=>!nn.includes(x.id)&&!here.includes(x.id))];
      if(B.since!==N.since)S.since=B.since}
    save('Undone',1,drop)},
  signin(){going=true;if(who==='out'&&!inApp)Cloud.signIn();else if(who==='offline')location.reload();else location.hash='signin'},
  async out(){if(await Cloud.signOut()===false)return toast('Some changes are still saving. Get online, then sign out.');location.hash='home';location.reload()},
  reload(){location.reload()},
  copylink(d){navigator.clipboard?.writeText(location.href.split('#')[0]).then(()=>toast('Link copied'))},
  rename(){wait=null;render()},
  iscoach(){applying=true;render()},isplayer(){applying=false;if(route()==='coach')window.history.replaceState(null,'','#me');render()},
  notcoach(){Cloud.unapply()},nothere(){wait=null;Cloud.with('home')},
  coachok(d){const c=coaches.find(x=>x.id===d.id);Cloud.coachOk(d.id,true);toast(c.name+' can start adding clients now.')},
  coachoff(d){const c=coaches.find(x=>x.id===d.id);if(confirm('Turn off '+c.name+"'s coach account? Their clients stay saved, and you can turn it back on."))Cloud.coachOk(d.id,false)},
  coachno(d){const c=coaches.find(x=>x.id===d.id);if(confirm('Say no to '+c.name+'?'))Cloud.coachNo(d.id)},
  asklink(d){const u=location.href.split('#')[0],t=d.k==='coach'?`I use this app to run my tennis lessons. Sign in with Google to ask for your own coach account: ${u}#coach`:`Here's your tennis page with ${boss}. Tap Sign in and use your Gmail to see lessons, goals and progress: ${mine()}`;
    if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard?.writeText(t).then(()=>toast('Copied. Paste it in a text or email.'))},
  pickfile(){$('#cfile').click()},
  readpaste(){const t=$('#cpaste').value;if(!t.trim())return toast('Paste your list first.');found(()=>Bring.text(t))},
  blankfile(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['Name,Gmail,Parent,Age,Level,Lesson type,Package size,Lessons used,Day,Time\r\nExample Sam,sam@example.com,Dana (mom),12,Beginner,Private,5,2,Tuesday,5:00 PM\r\n'],{type:'text/csv'}));a.download='my-clients.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  notnow(){imp=null;render()},
  tickall(){const on=imp.items.some(x=>!x.on);imp.items.forEach(x=>x.on=on);render()},
  bringin(){bringIn()},
  connect(d){const j=joins.find(x=>x.id===d.id),v=$('#j-'+d.id).value;if(!v)return toast('Choose a player first.');
    let p=P(v);if(v==='new'){p=clean({players:[{id:uid(),name:j.player||j.name}]}).players[0];S.players.push(p)}
    p.emails=mails([...p.emails,j.email]);joins=joins.filter(x=>x!==j);const n=p.name;save(j.email+' can now see '+n,1);Cloud.joined(j.id)},
  nojoin(d){joins=joins.filter(x=>x.id!==d.id);Cloud.joined(d.id);render()},
  unlink(d){mark();const p=P(d.id);p.emails=p.emails.filter(e=>e!==d.e);save(d.e+' was disconnected')},
  invite(d){const p=P(d.id),t=`Hi! Here's ${contact(p)?first(p)+"'s":'your'} tennis page with ${boss}. Tap Sign in and use your Gmail to see lessons, goals and progress: ${mine()}`;
    if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard?.writeText(t).then(()=>toast('Invite copied. Paste it in a text or email.'))},
  addold(){const l=lost();S.players.push(...clean({players:l}).players);mem('academy-moved','1');save(l.length+' added to your account',1)},
  skipold(){mem('academy-moved','1');render()},
  async earlier(){toast('Getting your saved days');let l;try{l=await Cloud.backups()}catch(e){return toast("Couldn't reach your backups. Try again in a moment.")}
    if(!l.length)return toast('The first daily copy is made the next time you open this.');
    form('Go back to an earlier day',F('Day',`<select name="n">${opt(l.map(b=>[b.name,(isD(b.name)?nice(b.name,{weekday:'short',month:'short',day:'numeric'}):b.name.replace(/-/g,' '))+', '+b.count+' players']))}</select>`)+'<small>Players go back to how they were at the start of that day. Anyone added since then stays, and logins stay connected.</small>','Go back',f=>restore(l.find(b=>b.name===f.n).data))},
  fresh(){if(confirm('Remove the sample players and start with an empty academy?')){mark();S={sample:false,players:[],requests:[]};save('Ready for your players')}},
  qs(d){const x=drafts[d.id],n=+d.n,p=P(d.id);x.s=x.s===n?-1:n;x.to=x.s>=0&&p.scores.length?now(p)[n]:0;render()},
  qt(d){drafts[d.id].to=+d.n;render()},
  qsave(d){const p=P(d.id),x=drafts[d.id],text=x.msg.trim(),to=x.s>=0&&x.to>0&&!(p.scores.length&&now(p)[x.s]===x.to)?x.to:0;if(!text&&!to)return toast('Type a note or pick a new score first.');
    mark();p.priv.push({id:uid(),date:today(),text,s:x.s,from:to&&p.scores.length?now(p)[x.s]:0,to,les:false,on:false,r:''});delete drafts[d.id];save('Note saved. Only you can see it.')},
  unup(d){mark();const p=P(d.id);p.updates=p.updates.filter(u=>u.id!==d.u);save('Update deleted')},
  dseg(d){ds=+d.n;render()},dall(d){dl=d.k;ds=-1;dq='';location.hash='drills'},
  assign(d){if(!S.players.length)return toast('Add a player first.');form('Assign '+d.t,F('Player',`<select name="p">${opt(people().sort((a,b)=>active(b)-active(a)||a.name.localeCompare(b.name)).map(p=>[p.id,p.name]))}</select>`)+'<small>It goes in their homework with a link to the drill.</small>','Add to homework',f=>{const p=P(f.p),w='USTA: '+d.t;if(p.work.includes(w))return toast(first(p)+' already has that one.');mark();p.work.push(w);save('Added to homework for '+first(p))})},
  plan(d){pl=d.k;render()},seg(d){seg=+d.n;render()},wk(d){wkOff=+d.n?wkOff+ +d.n:0;render()},
  edit(d){const p=P(d.id);form(p?'Edit player':'Add player',F('Name',`<input name="name" required maxlength="80" value="${esc(p?.name)}">`)+`<div class="two">${F('Age',`<input name="age" type="number" min="3" max="110" value="${esc(p?.age)}">`)}${F('Level',`<select name="track">${opt(Object.entries(PLANS).map(([k,v])=>[k,v.name]).concat([['none','Not set']]),p?.track||'beginner')}</select>`)}</div>`+`<fieldset><legend>Ratings, if they have them</legend><div class="three">${F('UTR',`<input name="utr" inputmode="decimal" pattern="(?:[1-9]|1[0-5])(?:\\.\\d{1,2})?|16(?:\\.[0-4]\\d?|\\.50?)?" title="A number from 1 to 16.5, like 4.35" placeholder="4.35" value="${esc(p?.rate.utr)}">`)}${F('ALTA level',`<select name="al">${opt([['','None'],['AA','AA'],['A','A'],['B','B'],['C','C']],(p?.rate.alta||'').replace(/\d+/,''))}</select>`)}${F('ALTA flight',`<input name="af" type="number" min="1" max="10" placeholder="4" value="${esc((p?.rate.alta||'').replace(/\D+/,''))}">`)}</div><div class="two">${F('USTA NTRP',`<select name="ntrp">${opt([['','None'],...Array.from({length:12},(_,i)=>(1.5+i/2).toFixed(1)).map(n=>[n,n])],p?.rate.ntrp)}</select>`)}${F('NTRP type',`<select name="nt">${opt([['','Not set'],['C','C, computer'],['S','S, self-rated']],p?.rate.ntrpType)}</select>`)}</div></fieldset>`+(p?.duo?`<small>The package, lesson type and schedule are shared with ${esc(andList(p.mate.split('|')))}.</small>`:F('Lesson type',`<select name="kind">${opt(Object.entries(KINDS).map(([k,v])=>[k,v.name+', '+v.who]),p?.kind||'private')}</select>`))+F('Parent or guardian, if a child',`<input name="contact" maxlength="80" placeholder="Elena (mom)" value="${esc(p?.contact)}">`)+(Cloud.on?F('Gmail they sign in with',`<input name="emails" type="email" multiple maxlength="400" placeholder="Add a comma between two" value="${esc((p?.emails||[]).join(', '))}">`):'')+(p?.duo?'':`<div class="two">${F('1-hour lessons in package',`<input name="total" type="number" min="0" max="500" step="0.5" required value="${p?p.total:PACK}">`)}${F('Lessons used',`<input name="used" type="number" min="0" max="500" step="0.5" required value="${p?p.used:0}">`)}</div>`)+(p?`<button type="button" data-a="remove" data-id="${p.id}" style="color:var(--bad)">Remove player</button>`:''),p?'Save':'Add player',f=>{
      if(!f.name.trim())return;mark();const v={name:f.name.trim(),age:f.age?+f.age:'',track:f.track,kind:f.kind,contact:f.contact.trim(),total:+f.total,used:+f.used,...(Cloud.on?{emails:mails(f.emails.split(/[,;\s]+/))}:{}),rate:rate({utr:f.utr,alta:f.al?f.al+f.af:'',ntrp:f.ntrp,ntrpType:f.ntrp?f.nt:''})};if(f.utr&&!v.rate.utr)return toast('UTR should be a number from 1 to 16.5.');
      if(p)Object.assign(P(p.id),v);else{const n=clean({players:[{id:uid(),...v}]}).players[0];S.players.push(n);location.hash='player-'+n.id}
      save(p?'Saved':'Player added')})},
  split(d){const p=P(d.id);form('Give each their own page',`<p>${esc(p.name)} will keep one shared package and schedule. Each person gets their own notes, scores, goals, homework and recaps.</p>`+splitName(p.name).map((n,i)=>F('Name '+(i+1),`<input name="n${i}" required maxlength="80" value="${esc(n)}">`)).join(''),'Make their pages',f=>{
      const g=P(p.id),l=Object.keys(f).filter(k=>/^n\d+$/.test(k)).map(k=>f[k].trim()).filter(Boolean);if(!g||l.length<2)return toast('Each person needs a name.');
      const dup=l.find((n,i)=>S.players.some(q=>q.name.toLowerCase()===n.toLowerCase())||l.findIndex(x=>x.toLowerCase()===n.toLowerCase())!==i);if(dup)return toast('There is already a player called '+dup+'. Add a last name.');
      mark();if(g.kind==='private')g.kind=l.length>2?'group':'semi';for(const n of l)S.players.push(clean({players:[{id:uid(),name:n,track:g.track,duo:g.id,told:g.told,sent:g.sent}]}).players[0]);save(andList(l)+' have their own pages now')})},
  remove(d){const p=P(d.id);if(!confirm('Remove '+p.name+' and all their history?'+(mates(p).length?' '+andList(mates(p).map(q=>q.name))+' will stop sharing, and each will keep a copy of the package.':'')))return;mark();S.players=S.players.filter(x=>x!==p);S.requests=S.requests.filter(r=>r.pid!==p.id);$('#dlg').close();location.hash='players';save('Player removed',0,[p.id])},
  log(d){const p=team(P(d.id)),duo=mates(p),day=on(d.d,p),x=day.find(y=>y.time===d.t)||day.find(y=>!logged(y))||{mins:60,kind:p.kind},take=p.total?Math.min(3,Math.max(1,Math.round(x.mins/30)/2)):0;form('Log lesson for '+first(p),three(p,x.time?x:next(p,1)[0],'log',1)+`<div class="two">${F('Date',`<input name="date" type="date" required max="${today()}" value="${d.d}">`)}${F('Main focus',`<select name="focus">${opt(SEGMENTS.map((s,i)=>[i,s.name]),0)}</select>`)}</div>`+(duo.length?duo:[p]).map((x,i)=>F(duo.length?'Notes for '+esc(first(x)):'Notes',`<textarea name="note${duo.length?i:''}" maxlength="1500" placeholder="What clicked, what to work on next"></textarea>`)).join('')+`<div class="two">${F('Lesson type',`<select name="k">${opt(Object.entries(KINDS).map(([k,v])=>[k,v.name]),kind({...x,p}))}</select>`)}${F('Take from package',`<select name="u">${opt([[0,'None'],[.5,'Half an hour'],[1,'1 hour'],[1.5,'1.5 hours'],[2,'2 hours'],[2.5,'2.5 hours'],[3,'3 hours']],take)}</select>`)}</div>`+`<small>Only you see these notes until you send a recap. ${p.total?left(p)+' package lessons left now.':'No package on file.'}</small>`,'Save lesson',f=>{mark();const q=P(p.id),z0=f.date===d.d?x.time:on(f.date,q).find(y=>!logged(y))?.time;q.log.push({date:f.date,focus:+f.focus,note:'',kind:f.k,...(z0?{time:z0}:{})});(duo.length?duo.map((x,i)=>[P(x.id),f['note'+i]]):[[q,f.note]]).forEach(([w,n])=>{if(w&&n.trim())w.priv.push({id:uid(),date:f.date,text:n.trim(),s:+f.focus,from:0,to:0,les:true,on:false,r:''})});q.log.sort((a,b)=>a.date<b.date?1:-1);q.used+=+f.u;save('Lesson logged'+(q.total?'. '+left(q)+' left.':''));const z=duo.length?mates(P(p.id)).find(x=>since(x)>=EVERY):P(p.id);if(z&&since(z)>=EVERY)form('Time for a recap?',`<p>Lesson logged. That's ${sinceLine(z)} for ${esc(first(z))}.</p><p class="dim">You choose what they see. Nothing goes out until you tap Send.</p>`,'Make the recap',()=>{$('#toast').hidden=true;location.hash='recap-'+z.id})});
    if(d.back&&memo.id===p.id)$('#dlg').querySelectorAll('textarea[name^=note]').forEach((t,i)=>t.value=memo.v[i]||'');else memo={}},
  pack(d){const p=team(P(d.id)),over=q=>q.total?Math.max(0,q.used-q.total):0;form((p.total?'Renew':'Add')+' package for '+first(p),F('Lessons to add',`<input name="n" type="number" min="1" max="200" required value="${PACK}">`)+`<small>Each lesson is 1 hour.${left(p)?' The '+left(p)+' left over carry forward.':''}${over(p)?' '+(over(p)===1?'1 lesson':over(p)+' lessons')+' taught after the last package ran out '+(over(p)<=1?'comes':'come')+' off this one.':''}</small>`,'Save',f=>{mark();const q=P(p.id);const o=Math.min(over(q),+f.n);q.total=left(q)+ +f.n;q.used=o;save('Package renewed')})},
  score(d){const p=P(d.id);form('Score '+first(p),SEGMENTS.map((s,i)=>`<label><span>${s.name}: <output>${now(p)[i]}</output> of 5</span><input type="range" name="s${i}" min="1" max="5" step="1" value="${now(p)[i]}"></label>`).join(''),'Save scores',f=>{mark();const q=P(p.id),v=SEGMENTS.map((_,i)=>+f['s'+i]),l=q.scores[q.scores.length-1];if(l&&l.date===today()&&q.scores.length>1)l.v=v;else q.scores.push({date:today(),v});save('Scores updated')})},
  goaladd(d){const p=P(d.id);form('Add a goal for '+first(p),F('Goal',`<input name="t" required maxlength="200" placeholder="Get 5 of 10 serves in">`),'Add goal',f=>{if(!f.t.trim())return;mark();P(p.id).goals.push({t:f.t.trim(),done:''});save('Goal added')})},
  goal(d){mark();const g=P(d.id).goals[+d.i];g.done=g.done?'':today();save(g.done?'Goal reached':'Goal reopened')},
  work(d){const p=P(d.id),own=p.work.filter(w=>!shelf(w));hw={id:p.id,q:'',s:-1,fit:false,on:new Set(p.work.filter(shelf))};
    form('Homework for '+first(p),`<input id="hwq" type="search" placeholder="Find something" aria-label="Find something"><div class="pick" id="hwpick">${hwpick()}</div>${PLANS[p.track]?`<label class="fit"><input type="checkbox" id="hwfit"><span>Only what suits ${esc(PLANS[p.track].name.toLowerCase())}</span></label>`:''}<div class="list" id="hwlist" tabindex="0" role="group" aria-label="Free resources">${hwlist()}</div>`+F('Your own tasks, one per line',`<textarea name="t" maxlength="1500" placeholder="Serve toss, 10 a day">${esc(own.join('\n'))}</textarea>`),hwsave(),f=>{
      const q=P(p.id);if(!q)return;const mine=f.t.split('\n').map(x=>x.trim()).filter(Boolean),all=[...new Set([...mine,...hw.on])];mark();q.work=[...q.work.filter(w=>all.includes(w)),...all.filter(w=>!q.work.includes(w))];save('Homework saved')})},
  hseg(d){hw.s=+d.n;$('#hwpick').innerHTML=hwpick();$('#hwlist').innerHTML=hwlist();$('#hwlist').scrollTop=0},
  /* two or more people: one shared package (see share), or separate packages and only the lesson together */
  pair(){const l=solo().filter(p=>!mates(p).length);form('Pair people up',(l.length?`<fieldset><legend>Who</legend>${ticks(l,[],'p_')}</fieldset>`:'')+F(l.length?'Someone new? One name per line':'Names, one per line',`<textarea name="n" maxlength="400"></textarea>`)+F('Package',`<select name="how" id="how"><option value="one">They share one package</option><option value="own">Each has their own package</option></select>`)+`<div class="two" id="howmany">${F('1-hour lessons in it',`<input name="total" type="number" min="0" max="500" step="0.5" value="${PACK}">`)}${F('Lessons used',`<input name="used" type="number" min="0" max="500" step="0.5" value="0">`)}</div><small>Each person keeps their own notes, scores, goals and homework.</small>`,'Pair them up',f=>{
      const old=Object.keys(f).filter(k=>/^p_/.test(k)).map(k=>P(k.slice(2))).filter(Boolean),fresh=[...new Set(f.n.split('\n').map(x=>x.trim()).filter(Boolean))],low=x=>x.toLowerCase();
      if(old.length+fresh.length<2)return toast('Pick at least two people.');
      const dup=fresh.find(n=>S.players.some(p=>low(p.name)===low(n)));if(dup)return toast(dup+' is already a player. Tick their name instead.');
      const name=andList([...old.map(p=>p.name),...fresh]);
      if(f.how==='one'){if(twin(name))return toast('There is already a player called '+twin(name).name+'. Open it and tap Give each their own page.');
        const has=old.filter(p=>left(p)>0);if(has.length&&!confirm(has.map(p=>p.name+' has '+left(p)+' left on their own package.').join(' ')+' The shared package will replace it. Go on?'))return}
      mark();const add=fresh.map(n=>clean({players:[{id:uid(),name:n,track:old[0]?.track}]}).players[0]);S.players.push(...add);const all=[...old,...add];
      if(f.how==='own'){save(andList(all.map(first))+' are ready. Now pick their lesson time');return setTimeout(()=>A.slot({id:all[0].id,with:all.slice(1).map(p=>p.id).join(',')}),120)}
      const g=clean({players:[{id:uid(),name,kind:all.length>2?'group':'semi',track:all[0].track,total:+f.total,used:+f.used}]}).players[0],same=(l,x)=>l.some(y=>y.day===x.day&&y.date===x.date&&y.time===x.time);
      /* lessons already on their schedules move to the shared one */
      for(const p of all){for(const k of['slots','extra'])for(const x of p[k])if((k==='slots'||x.date>=today())&&!same(g[k],x))g[k].push({...x});g.skip.push(...p.skip.filter(x=>!g.skip.includes(x)));p.mine=p.log;p.duo=g.id}
      S.players.push(g);location.hash='player-'+g.id;save(andList(all.map(first))+' share a package now')})},
  slot(d){if(!S.players.length)return toast('Add a player first.');form('Add lesson',F('Player',`<select name="p">${opt(solo().map(p=>[p.id,p.name]),team(P(d.id))?.id)}</select>`)+(solo().length>1?`<details class="with" ${d.with?'open':''}><summary>Someone else in this lesson too?</summary>${ticks(solo(),(d.with||'').split(','),'w_')}<small>It goes on each person's schedule. Each one is logged from their own package.</small></details>`:'')+`<div class="two">${F('First date',`<input name="date" type="date" required value="${today()}">`)}${F('Time',`<input name="time" type="time" required value="16:00">`)}</div><div class="two">${F('Length',`<select name="mins">${opt([60,30,45,90,120].map(n=>[n,dur(n)]),60)}</select>`)}${F('Court',`<input name="court" maxlength="40" placeholder="Court 1">`)}</div>`+F('Lesson type',`<select name="k"><option value="">Their usual type</option>${opt(Object.entries(KINDS).map(([k,v])=>[k,v.name+', '+v.who]),'')}</select>`)+F('Repeats',`<select name="r"><option value="w">Every week</option><option value="o">Just once</option></select>`),'Add lesson',f=>{const l=[...new Set([f.p,...Object.keys(f).filter(k=>/^w_/.test(k)).map(k=>k.slice(2))])].map(P).filter(Boolean),together=l.length>2?'group':l.length>1?'semi':'',s={time:f.time,mins:+f.mins,court:f.court.trim(),...kindOf({kind:f.k||together})},wd=at(f.date).getDay();
      const busy=l.find(p=>f.r==='w'?p.slots.some(x=>x.day===wd&&x.time===f.time):on(f.date,p).some(x=>x.time===f.time));if(busy)return toast(first(busy)+' already has a lesson then.');
      mark();for(const p of l){p.skip=p.skip.filter(x=>x!==f.date+'T'+f.time);
        if(f.r==='w'){if(f.date<p.start)p.start=f.date;p.slots.push({day:wd,from:f.date,...s,own:true});p.skip=p.skip.filter(x=>x!==f.date)}else p.extra.push({date:f.date,...s,own:true})}
      save(l.length>1?'Lesson added for '+andList(l.map(first)):'Lesson added')})},
  skip(d){const p=team(P(d.id)),x=on(d.d,p).find(y=>y.time===d.t);if(!x)return toast('That lesson is no longer on the schedule.');hold(d);
    form('Cancel '+dayOf(d.d)+', '+clock(d.t)+'?',three(p,x,'skip',d.l)+`<p>${esc(p.name)}. No lesson is taken from the package.</p>`+(weekly(p,d.d,d.t)?F('Cancel',`<select name="r"><option value="o">Only this date</option><option value="a">Every ${DAYS[at(d.d).getDay()]} at ${clock(d.t)} from now on</option></select>`):'')+calNote(x),'Cancel lesson',f=>{mark();drop(P(p.id),d.d,d.t,f.r==='a');settle([p.id],d.d);save('Lesson cancelled')})},
  move(d){const p=team(P(d.id)),x=on(d.d,p).find(y=>y.time===d.t);if(!x)return toast('That lesson is no longer on the schedule.');hold(d);
    const others=on(d.d).filter(y=>y.time===d.t&&y.p!==p).map(y=>y.p),w=weekly(p,d.d,d.t),again=m=>{A.move({...d,back:1});toast(m)};
    form('Reschedule '+first(p),three(p,x,'move',d.l)+`<p>Was ${dayOf(d.d)}, ${clock(d.t)}. No lesson is taken from the package.</p><div class="two">${F('New date',`<input name="date" type="date" required min="${today()}" value="${d.d<today()?today():d.d}">`)}${F('New time',`<input name="time" type="time" required value="${d.t}">`)}</div>`+(w?F('Move',`<select name="r"><option value="o">Only this date</option><option value="a">Every ${DAYS[at(d.d).getDay()]} at ${clock(d.t)} from now on</option></select>`):'')+(others.length?`<fieldset><legend>Move them too?</legend>${ticks(others,others.map(q=>q.id),'w_')}</fieldset>`:'')+calNote(x),'Save new time',f=>{
      if(f.date===d.d&&f.time===d.t)return again('Pick a new day or time.');
      const ids=[p.id,...others.map(q=>q.id).filter(i=>f['w_'+i])],wd=at(f.date).getDay(),all=f.r==='a',was=y=>ids.includes(y.p.id)&&y.time===d.t&&(y.date===d.d||all&&y.date>d.d&&weekly(y.p,y.date,d.t)&&at(y.date).getDay()===at(d.d).getDay());
      const full=ids.map(P).find(q=>on(f.date,q).some(y=>y.time===f.time&&!was(y))||all&&weekly(q,d.d,d.t)&&q.slots.some(y=>y.day===wd&&y.time===f.time&&!(y.day===at(d.d).getDay()&&y.time===d.t)));if(full)return again(first(full)+' already has a lesson then.');
      const c=clash(f.date,f.time,x.mins,'',was);if(c&&!confirm((c.p?'You have '+c.p.name+' then.':c.how?'Someone asked for this time too.':'You are busy then.')+' Move it anyway?'))return again('Nothing was changed.');
      mark();for(const q of ids.map(P)){const y=on(d.d,q).find(y=>y.time===d.t),each=all&&weekly(q,d.d,d.t);if(!y)continue;const s={...spot(y),time:f.time,own:true};drop(q,d.d,d.t,each);q.skip=q.skip.filter(k=>k!==f.date+'T'+f.time&&!(each&&k===f.date));if(each){if(f.date<q.start)q.start=f.date;q.slots.push({day:wd,from:f.date,...s})}else q.extra.push({date:f.date,...s})}
      settle(ids,d.d);save('Moved to '+(all?'every '+DAYS[wd]:dayOf(f.date))+', '+clock(f.time))})},
  ask(d){const p=P(d.id);if(who==='coach')return toast('This is a preview. '+first(p)+' uses this from their own login.');form("Can't make "+dayOf(d.d),F('Message to your coach',`<textarea name="m" maxlength="500" placeholder="A time that works better"></textarea>`),'Send request',f=>{if(who==='client'){Cloud.ask({id:uid()+uid(),pid:p.id,date:d.d,msg:f.m.trim()});return toast('Sent to '+boss)}mark();S.requests.push({id:uid(),pid:p.id,date:d.d,msg:f.m.trim()});save('Request added to the coach dashboard')})},
  shop(){const f=(k,w)=>`<input name="${k}-${w}" type="number" min="0" max="5000" step="0.01" inputmode="decimal" placeholder="Ask me" value="${cost(k,w)||''}">`;
    form('Prices and links',(Cloud.on&&!Cloud.head()?F('Your name, as clients see it',`<input name="me" required maxlength="80" value="${esc(boss)}">`):'')+Object.entries(KINDS).map(([k,v])=>`<fieldset><legend>${v.name}, ${v.who}</legend><div class="two">${F('1 lesson, $',f(k,'one'))}${F(PACK+' lessons, $',f(k,'pack'))}</div></fieldset>`).join('')+`<label class="tick"><input type="checkbox" name="each" ${shop.semi?.each?'checked':''}> Semi-private and group prices are per person</label>`
      +F('Venmo username',`<input name="venmo" maxlength="60" autocapitalize="none" autocorrect="off" placeholder="Gabby-P" value="${esc(till.venmo)}">`)+`<div class="two">${F('Zelle phone or email',`<input name="zelle" maxlength="80" autocapitalize="none" autocorrect="off" value="${esc(till.zelle)}">`)}${F('Name on your Zelle',`<input name="zname" maxlength="60" value="${esc(till.name)}">`)}</div><small>These are only links to Venmo and Zelle. No money goes through this app. Prices are public, and your Venmo and Zelle show only to people who are signed in.</small>`,'Save',f=>{
      const pr=Object.fromEntries(Object.keys(KINDS).map(k=>[k,{one:num(f[k+'-one'],0,5000,0),pack:num(f[k+'-pack'],0,5000,0),each:k!=='private'&&!!f.each}]));
      const user=f.venmo.trim().replace(/^.*venmo\.com\/(u\/)?/i,'').replace(/[?/].*$/,'').replace(/^@/,'').replace(/[^\w-]/g,'');
      shop=pr;till={venmo:user,zelle:f.zelle.trim(),name:f.zname.trim()};if(f.me?.trim())boss=f.me.trim();Cloud.saveShop(pr,till,f.me?.trim());render();toast('Saved. Clients can see it now.')})},
  ok(d){mark();const r=S.requests.find(x=>x.id===d.id),p=team(P(r.pid));
    p.extra=p.extra.filter(x=>x.date!==r.date);if(on(r.date,p).length)p.skip.push(r.date);S.requests=S.requests.filter(x=>x!==r);save('Lesson cancelled. Add a new time in Schedule.')},
  /* ---------- booking ---------- */
  book(d){if(!S.players.length)return toast('Add a player first.');const o=Object.keys(canBook()).sort();bk={d:o[0]||'',t:''};const c=who==='client',p=P(d.id);
    form('Book a lesson',(c?'':F('Player',`<select name="p">${opt(solo().map(x=>[x.id,x.name]),team(p)?.id)}</select>`))+'<div id="book" class="stack"></div>'+(c?F('Note, if you want',`<input name="m" maxlength="300">`)+`<button type="button" class="quiet" data-a="reqtime" data-id="${p.id}">None of these work? Request a time</button>`:''),'Pick a time',f=>{
      if(!bk.t)return;const q=P(c?p.id:f.p);if(c)return sendWish(q,'book',bk.d,bk.t,60,f.m);mark();A.put(q,bk.d,bk.t,60)});drawBook()},
  bkday(d){bk={d:d.d,t:''};drawBook()},bktime(d){bk.t=d.t;drawBook()},
  reqtime(d){const p=P(d.id);form('Request a time',`<div class="two">${F('Day',`<input name="date" type="date" required min="${today()}" value="${add(today(),1)}">`)}${F('Time',`<input name="time" type="time" required value="16:00">`)}</div>${F('Length',`<select name="n">${opt([60,90,120].map(n=>[n,dur(n)]),60)}</select>`)}${F('Note, if you want',`<textarea name="m" maxlength="400" placeholder="Any evening that week works too"></textarea>`)}<small>${esc(boss)} will check it and get back to you.</small>`,'Send request',f=>sendWish(p,'time',f.date,f.time,+f.n,f.m))},
  put(p,date,time,mins){p.skip=p.skip.filter(x=>x!==date+'T'+time);p.extra.push({date,time,mins,court:'',own:true});save('Lesson booked',1);
    setTimeout(()=>form('Booked',`<p><b>${esc(p.name)}</b>, ${dayOf(date)}, ${clock(time)}.</p><p class="dim">It's on ${esc(first(p))}'s page now. The app doesn't send alerts, so text them. It isn't in your phone's calendar yet.</p><button type="button" class="go wide" data-a="ics" data-id="${p.id}" data-d="${date}" data-t="${time}" data-n="${mins}">Add to my calendar</button>`),120)},
  bookit(d){const r=S.requests.find(x=>x.id===d.id);if(!r)return;const p=team(P(r.pid)),w=wish(r),c=clash(r.date,w.time,w.mins,r.id);if(c&&!confirm((c.p?'You have '+c.p.name+' then.':c.how?'Someone else asked for this time too.':'You are busy then.')+' Book it anyway?'))return;mark();S.requests=S.requests.filter(x=>x!==r);A.put(p,r.date,w.time,w.mins)},
  ics(d){const p=P(d.id),x=n=>d.d.replace(/-/g,'')+'T'+hhmm(n).replace(':','')+'00',a=document.createElement('a'),s=min(d.t);
    a.href=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Gabby Tennis//EN','BEGIN:VEVENT','UID:'+uid()+uid()+'@gabby-tennis','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+x(s),'DTEND:'+x(Math.min(1439,s+ +d.n)),'SUMMARY:'+p.name.replace(/[\\;,]/g,'\\$&'),'END:VEVENT','END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}));
    if(!/iPhone|iPad/.test(navigator.userAgent))a.download='lesson.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)},
  hours(){const H=hours;form('Open times',`<label class="tick"><input type="checkbox" name="on" ${H.on?'checked':''}> Let clients book open times</label><div class="two">${F('Earliest start',`<input name="from" type="time" required value="${H.from}">`)}${F('Latest finish',`<input name="to" type="time" required value="${H.to}">`)}</div>${F('First lesson on an empty day',`<input name="first" type="time" required value="${H.first}">`)}<fieldset><legend>Days off</legend><div class="days">${DAYS.map((n,i)=>`<label class="tick"><input type="checkbox" name="d${i}" ${H.off.includes(i)?'checked':''}> ${n.slice(0,3)}</label>`).join('')}</div></fieldset><small>After the first lesson, only the hour before and the hour after a booked lesson open up. You confirm every booking.</small>`,'Save',f=>{
      if(min(f.to)<min(f.from)+60)return toast('Latest finish has to be at least an hour after the earliest start.');
      hours={...H,on:!!f.on,from:f.from,to:f.to,first:f.first,off:DAYS.map((_,i)=>i).filter(i=>f['d'+i])};hours.days=openDays();if(Cloud.on)Cloud.saveOpen(hours);render();toast('Saved. Clients can see it now.')})},
  miss(d){mark();team(P(d.id)).skip.push(d.d+'T'+d.t);save('Marked as not taught')},
  no(d){mark();S.requests=S.requests.filter(x=>x.id!==d.id);save('Request dismissed')},
  practice(d){if(who==='coach')return toast('This is a preview. '+first(P(d.id))+' uses this from their own login.');
    if(who==='client'){const y=!P(d.id).practice.includes(today());Cloud.practice(d.id,today(),y);return toast(y?'Nice work. Practice saved.':'Practice removed')}
    mark();const p=P(d.id),t=today();p.practice=p.practice.includes(t)?p.practice.filter(x=>x!==t):[...p.practice,t];save(p.practice.includes(t)?'Nice work. Practice saved.':'Practice removed')},
  /* notes and recaps */
  note(d){const p=P(d.id),x=p.priv.find(n=>n.id===d.n);if(!x)return;form('Edit note',F('Only you see this',`<textarea name="t" maxlength="1500">${esc(x.text)}</textarea>`)+`<button type="button" data-a="unnote" data-id="${p.id}" data-n="${x.id}" style="color:var(--bad)">Delete note</button>`,'Save',f=>{const y=P(p.id)?.priv.find(n=>n.id===x.id);if(!y)return;if(!f.t.trim()&&!y.to)return toast('Nothing changed. Use Delete to remove a note.');mark();y.text=f.t.trim();save('Note saved')})},
  unnote(d){mark();const p=P(d.id);p.priv=p.priv.filter(n=>n.id!==d.n);$('#dlg').close();save('Note deleted')},
  tickn(d){const l=fresh(P(d.id)),on=!l.every(n=>n.on);l.forEach(n=>n.on=on);save()},
  hidenotes(d){const p=P(d.id),n=p.log.filter(l=>l.note).length;if(!confirm(first(p)+' can see '+plural(n,'old lesson note')+'. Move '+(n===1?'it':'them')+' to your private notes?'))return;mark();for(const l of p.log)if(l.note){p.priv.push({id:uid(),date:l.date,text:l.note,s:l.focus,from:0,to:0,les:true,on:false,r:''});l.note=''}save('Only you can see those now')},
  send(d){const p=P(d.id),r=build(p);if(!r.text&&!r.notes.length)return toast('Tick a note or write a summary first.');
    clearTimeout(sumT);p.sum=recapText(p).trim();mark();for(const n of p.priv)if(n.on&&!n.r){if(n.to)setScore(p,n.s,n.to);n.r=r.id;n.on=false}
    p.recaps.push(r);p.sum='';p.sent=today();p.told=p.log.length;delete words2[p.id];delete ex[p.id];const t=asText(p,r),name=first(p),on=p.emails.length;
    location.hash='player-'+p.id;save('Recap sent');
    setTimeout(()=>form(on||!Cloud.on?'It\'s on '+name+'\'s page':'Saved for '+name,`<p>${on||!Cloud.on?'The app doesn\'t send alerts, so text them that it\'s there.':'Nobody is signed in for '+esc(name)+' yet, so text the recap instead. It will be on their page once they join.'}</p>${F('Message',`<textarea class="tall" id="rep">${esc(t)}</textarea>`)}<div class="end"><button type="button" class="${navigator.share?'':'go'}" data-a="copy">Copy</button>${navigator.share?'<button type="button" class="go" data-a="share">Text it</button>':''}</div>`),120)},
  unrecap(d){const p=P(d.id);if(!confirm('Take this recap off '+first(p)+'\'s page? Its notes go back on your list.'))return;mark();p.recaps=p.recaps.filter(r=>r.id!==d.r);for(const n of p.priv)if(n.r===d.r){n.r='';n.on=true}save('Recap taken back')},
  copy(){const t=$('#rep');navigator.clipboard?.writeText(t.value).then(()=>{event_ok('Copied')},()=>{t.select()})},
  share(){navigator.share({text:$('#rep').value}).catch(()=>{})},
  export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='academy-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  import(){$('#file').click()}
};
/* Brings players back from a backup. Never deletes anyone, and never disconnects a login. */
async function restore(o){
  try{await Cloud.copy('before-restore-'+today())}catch(e){return toast("Couldn't save a safety copy first, so nothing was changed.")}
  o=clean(o);mark();for(const p of o.players){const n=P(p.id)||match(p.name);if(n){p.id=n.id;p.emails=mails([...n.emails,...p.emails]);p.practice=[...new Set([...n.practice,...p.practice])];for(const k of['priv','recaps'])p[k]=[...n[k],...p[k].filter(x=>!n[k].some(y=>y.id===x.id))];S.players[S.players.indexOf(n)]=p}else S.players.push(p)}
  save('Brought back '+o.players.length+' players');
}
const ticks=(l,on,k)=>`<div class="list who2">${l.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="tick"><input type="checkbox" name="${k}${p.id}" ${on.includes(p.id)?'checked':''}><span>${esc(p.name)}<small>${packLine(p)}</small></span></label>`).join('')}</div>`;
const event_ok=m=>{const b=$('[data-a=copy]');if(b)b.textContent=m};
document.addEventListener('click',e=>{const n=e.target.closest('#dock a,.tabs a,.brand');if(n&&n.hash===location.hash)scrollTo({top:0,behavior:'smooth'});const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b.dataset)});
/* the summary saves itself a moment after typing stops, without redrawing under the thumb */
let sumT;
document.addEventListener('input',e=>{const t=e.target;if(t.id==='sum'){const id=t.dataset.id;words2[id]=t.value;$('#seen').innerHTML=card(build(P(id)));clearTimeout(sumT);sumT=setTimeout(()=>{const p=P(id);if(!p||words2[id]===undefined)return;p.sum=words2[id].trim();if(Cloud.on){if(who==='coach')Cloud.push(S,x=>base.get(x))}else try{localStorage.setItem(KEY,JSON.stringify(S))}catch(x){}},900);return}if(t.dataset.impn!==undefined){const x=imp.items[+t.dataset.impn];x.name=t.value;t.parentNode.querySelector('small').innerHTML=facts(x);return}if(t.id==='qm'){drafts[t.dataset.id].msg=t.value}else if(t.id==='hwq'){hw.q=t.value;$('#hwlist').innerHTML=hwlist()}else if(t.id==='pk'){pk=t.value;$('#picks').innerHTML=picks()}else if(t.id==='dq'){dq=t.value;$('#dlist').innerHTML=dlist()}else if(t.id==='q'){q=t.value;$('#plist').innerHTML=plist()}else if(t.type==='range')t.parentNode.querySelector('output').textContent=t.value});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='how'){$('#howmany').hidden=t.value==='own';return}
  if(t.id==='hwfit'){hw.fit=t.checked;$('#hwlist').innerHTML=hwlist();return}
  if(t.dataset.hw){t.checked?hw.on.add(t.dataset.hw):hw.on.delete(t.dataset.hw);$('#dlg .end.main .go').textContent=hwsave();return}
  if(t.dataset.tick){const n=P(t.dataset.id)?.priv.find(x=>x.id===t.dataset.tick);if(n){n.on=t.checked;save()}return}
  if(t.dataset.ex){(ex[t.dataset.id]=ex[t.dataset.id]||{})[t.dataset.ex]=t.checked;return render()}
  if(t.dataset.imp!==undefined){imp.items[+t.dataset.imp].on=t.checked;$('#addall').textContent=addText();return}
  if(t.id==='cfile'){const f=t.files[0];t.value='';if(f)found(()=>Bring.file(f));return}
  if(t.id==='hq'){hq=t.value;render()}
  else if(t.id==='dl'){dl=t.value;$('#dlist').innerHTML=dlist()}
  else if(t.id==='as')location.hash='me-'+t.value;
  else if(t.id==='file'&&t.files[0]){let o=null;try{o=clean(JSON.parse(await t.files[0].text()))}catch(x){}t.value='';if(!o)return toast("That file isn't an academy backup.");if(Cloud.on){if(confirm('Bring back '+o.players.length+' players from this file? Anyone not in the file stays.'))restore(o)}else if(confirm('Replace what is here with '+o.players.length+' players from the backup?')){mark();S=o;save('Backup restored')}}
});
/* ---------- news from the shared database ---------- */
const WHY={'permission-denied':"That didn't save. Sign out and back in, then try again.",'resource-exhausted':"Today's free limit is used up. Saving works again tomorrow.",'auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups for this site, then tap again.','auth/unauthorized-domain':"Google sign-in isn't switched on for this address yet.",'auth/operation-not-allowed':"Google sign-in isn't switched on yet.",'auth/network-request-failed':'No connection. Try again in a moment.',unavailable:'No connection. Try again in a moment.'};
function arrive(){
  if(old&&Cloud.head()&&!mem('academy-moved')&&!S.players.length){S=clean({...old,sample:false,requests:[]});mem('academy-moved','1');const n=S.players.length;save('Your '+(n===1?'player is':n+' players are')+' saved to your login',1)}
  if(pend){const t=pend;pend='';try{sessionStorage.removeItem('academy-pending')}catch(e){}sync(t,true)}
}
if(Cloud.on)try{pend=sessionStorage.getItem('academy-pending')||''}catch(e){}
fromLink();render();
{let d=today();const roll=()=>{if(d===today())return;d=today();soft();publish()};setInterval(roll,30000);document.addEventListener('visibilitychange',roll);addEventListener('pageshow',roll)}
if(Cloud.on)Cloud.start({
  state(s){const was=who;who=s;if(location.hash==='#coach')applying=s==='new'||applying;
    if(['coach','client','new','asked'].includes(s)&&(going||s==='coach'&&asked||['','#','#signin'].includes(location.hash)||s==='coach'&&location.hash==='#coach')){going=false;window.history.replaceState(null,'',s==='coach'?'#overview':'#me');shown=''}
    if(s==='coach'&&was!=='coach'){asked=null;arrive()}if(was!==s||s==='new')soft()},
  players(l,since,busy){const c=clean({players:l,since,busy});c.players.sort((a,b)=>a.name.localeCompare(b.name));base=new Map(JSON.parse(JSON.stringify(c.players)).map(p=>[p.id,p]));S={...c,requests:S.requests};if(who==='coach'||who==='client')soft();publish()},
  requests(l){S.requests=clean({players:[],requests:l}).requests;if(who==='coach'||who==='client')soft();publish()},
  open(d,main){const o=d||{};hours={...HOURS,on:d?!!o.on:main,from:isT(o.from)?o.from:HOURS.from,to:isT(o.to)?o.to:HOURS.to,first:isT(o.first)?o.first:HOURS.first,off:arr(o.off).filter(Number.isInteger),days:Object.fromEntries(Object.entries(o.days||{}).filter(([k])=>isD(k)).map(([k,v])=>[k,arr(v).filter(isT)]))};heard=d?true:who==='client'?false:'new';if(who==='coach'||who==='client')soft();if($('#book'))drawBook();publish()},
  signups(l){joins=l.filter(j=>str(j.email));if(who==='coach')soft()},
  prices(d,main){if(!d)shop=main?PRICES:{};else shop=Object.fromEntries(Object.keys(KINDS).map(k=>[k,{one:num(d[k]?.one,0,5000,0),pack:num(d[k]?.pack,0,5000,0),each:!!d[k]?.each}]));if(drawn)soft()},
  till(d){till=d?{venmo:str(d.venmo),zelle:str(d.zelle),name:str(d.name)}:{};if(who==='coach'||who==='client')soft()},
  boss(n,id){boss=n||(id?'Your coach':COACH);if(drawn)soft()},
  coaches(l){coaches=l.filter(c=>str(c.email)).map(c=>({...c,name:str(c.name)||c.email}));if(who==='coach')soft()},
  asked(d){asked=d;if(who==='asked')soft()},
  waiting(d){wait=d;if(who==='new')soft()},
  error(c){toast(WHY[c]||'Something went wrong. Try again.')}
});
}
