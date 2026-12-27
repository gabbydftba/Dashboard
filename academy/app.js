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
const spot=x=>({time:x.time,mins:num(x.mins,15,240,60),court:str(x.court)});
/* ratings: UTR 1 to 16.5, ALTA level AA to C with a flight number, USTA NTRP 1.5 to 7.0 with C (computer) or S (self) */
function rate(o){o=o||{};const u=String(o.utr??'').trim(),a=String(o.alta??'').toUpperCase().replace(/[^A-C0-9]/g,''),n=String(o.ntrp??'').trim();
  return{utr:/^\d{1,2}(\.\d{1,2})?$/.test(u)&&+u>=1&&+u<=16.5?u:'',alta:/^(AA|A|B|C)([1-9]|10)?$/.test(a)?a:'',ntrp:/^\d(\.[05])?$/.test(n)&&+n>=1.5&&+n<=7?(+n).toFixed(1):'',ntrpType:/^[CS]$/.test(o.ntrpType)?o.ntrpType:''}}
function clean(o){
  if(!o||!Array.isArray(o.players))return null;
  return{sample:!!o.sample,since:isD(o.since)?o.since:'',players:o.players.filter(p=>p&&str(p.name)).map(p=>({
    id:okId(p.id)?p.id:uid(),name:str(p.name),age:num(p.age,3,110,''),track:PLANS[p.track]?p.track:'none',contact:str(p.contact),emails:mails(p.emails),start:isD(p.start)?p.start:today(),
    total:num(p.total,0,500,0),used:num(p.used,0,500,0),
    slots:arr(p.slots).filter(x=>x&&isT(x.time)).map(x=>({day:num(x.day,0,6,1),from:isD(x.from)?x.from:'',...spot(x)})),
    extra:arr(p.extra).filter(x=>x&&isD(x.date)&&isT(x.time)).map(x=>({date:x.date,...spot(x)})),
    skip:arr(p.skip).filter(isD),practice:arr(p.practice).filter(isD),work:arr(p.work).map(x=>str(x)).filter(Boolean),
    scores:(arr(p.scores).filter(x=>x&&isD(x.date)&&arr(x.v).length===5).map(x=>({date:x.date,v:x.v.map(n=>num(n,1,5,1))}))),
    goals:arr(p.goals).filter(x=>x&&str(x.t)).map(x=>({t:str(x.t),done:isD(x.done)?x.done:''})),
    log:arr(p.log).filter(x=>x&&isD(x.date)).map(x=>({date:x.date,focus:num(x.focus,-1,4,0),note:str(x.note)})),
    sent:isD(p.sent)?p.sent:'',rate:rate(p.rate),
    updates:arr(p.updates).filter(x=>x&&isD(x.date)&&(str(x.msg)||x.to)).map(x=>({id:okId(x.id)?x.id:uid(),date:x.date,msg:str(x.msg),s:num(x.s,-1,4,-1),from:num(x.from,0,5,0),to:num(x.to,0,5,0)}))})),
  requests:arr(o.requests).filter(r=>r&&isD(r.date)).map(r=>({id:okId(r.id)?r.id:uid(),pid:str(r.pid),date:r.date,msg:str(r.msg),email:str(r.email)}))};
}
function samples(){
  const t=today(),dow=at(t).getDay();
  const players=SAMPLES.map((s,i)=>{
    const day=(dow+s.slot[0])%7,last=s.slot[0]?add(t,s.slot[0]-7):add(t,-7),log=[],practice=[];
    for(let w=s.weeks-1;w>=0;w--)if((w*7+i*3)%5||!w)log.unshift({date:add(last,-7*w),focus:(w+i)%5,note:w?'':s.note});
    for(let d=0;d<s.weeks*7;d++)if(Math.abs(Math.sin((d+1)*12.9898+i*78.233)*43758.5453)%1<(i===3?.55:.32))practice.push(add(t,-d-1));
    return{id:'p'+(i+1),name:s.name,age:s.age,track:s.track,contact:s.contact,start:add(t,-7*s.weeks),total:s.total,used:s.used,slots:[{day,time:s.slot[1],mins:s.slot[2],court:s.slot[3]}],
      scores:[{date:add(t,-7*s.weeks),v:s.from},{date:add(t,-6),v:s.to}],goals:s.goals.map(g=>({t:g[0],done:g[1]?add(t,-9):''})),work:s.work,log,practice,sent:add(t,-s.sent),rate:s.rate,updates:[{date:last,msg:s.update[0],s:s.update[1],from:s.to[s.update[1]]-1,to:s.to[s.update[1]]}]}});
  return clean({sample:true,players,requests:[{pid:'p4',date:add(t,2),msg:'Tournament that day. Could we do Saturday morning?'}]});
}
let S=null,canSave=true;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
/* With logins on, everything lives in the shared database and this browser's older copy is only read once, to move it over.
   who: local (logins off), load, out, offline, old (newer version is live), new (not connected yet), client, coach */
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let who='local',joins=[],wait=null,base=new Map(),old=null,pend='';
if(Cloud.on){who='load';old=S&&!S.sample&&S.players.length&&!mem('academy-moved')?S:null;S={sample:false,since:'',players:[],requests:[]}}
S=S||samples();
let undo=null;
const mark=()=>{undo=JSON.stringify(S)};
function save(msg,noUndo,drop){
  if(Cloud.on){if(who!=='coach')return;S=clean(S);Cloud.push(S,id=>base.get(id),drop)}
  else try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){canSave=false}
  render();if(!canSave)toast("This browser isn't saving. Turn off private browsing.");else if(msg)toast(msg,!noUndo);
}
let tt;
function toast(m,u){const b=$('#toast');b.innerHTML='<span>'+esc(m)+'</span>'+(u&&undo?'<button data-a="undo">Undo</button>':'');b.hidden=false;clearTimeout(tt);tt=setTimeout(()=>b.hidden=true,6000)}

/* ---------- lookups ---------- */
const P=id=>S.players.find(p=>p.id===id);
const first=p=>p.name.split(' ')[0], left=p=>Math.max(0,p.total-p.used), now=p=>p.scores.length?p.scores[p.scores.length-1].v:[1,1,1,1,1];
const contact=p=>p.contact||'';
function on(date,only){
  const w=at(date).getDay(),out=[];
  for(const p of only?[only]:S.players){
    if(date>=p.start&&!p.skip.includes(date))for(const s of p.slots)if(s.day===w&&date>=s.from)out.push({p,date,...s});
    for(const s of p.extra)if(s.date===date)out.push({p,...s});
  }
  return out.sort((a,b)=>a.time<b.time?-1:1);
}
const next=(p,n=4)=>{const o=[];for(let i=0;i<60&&o.length<n;i++)o.push(...on(add(today(),i),p).filter(x=>!logged(x)));return o.slice(0,n)};
const logged=x=>x.p.log.some(l=>l.date===x.date);
/* date of the last upcoming lesson the package still covers, or '' if it outlasts the next year */
const covers=p=>{let n=left(p),d='';if(!n)return'';for(let i=0;i<370;i++)for(const x of on(add(today(),i),p))if(!logged(x)){d=x.date;if(!--n)return d}return''};
const packLine=p=>p.total?left(p)+' of '+p.total+' left':'No package';
/* has a lesson coming up, or had one in the last 45 days */
/* taught since the first sync but not logged, so the package hasn't counted it yet */
function unlogged(){const o=[];if(!S.since)return o;for(let d=add(today(),-1),n=0;d>=S.since&&n<90;d=add(d,-1),n++)o.push(...on(d).filter(x=>!logged(x)&&!x.p.skip.includes(d)));return o}
const active=p=>next(p,1).length>0||p.log.some(l=>gap(l.date,today())<=45);
const due=p=>active(p)&&gap(p.sent||p.start,today())>=30;
const streak=p=>{const d=new Set([...p.practice,...p.log.map(l=>l.date)]);let n=0,c=today();if(!d.has(c))c=add(c,-1);while(d.has(c)){n++;c=add(c,-1)}return n};

/* ---------- pieces ---------- */
const av=p=>`<span class="av" style="--c:${TC[p.track]}" aria-hidden="true">${esc(p.name.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</span>`;
const tag=(t,c)=>`<span class="tag" style="--c:${c}">${esc(t)}</span>`;
const track=p=>tag(lvl(p).name,TC[p.track]);
/* rating chips beside the name: UTR leads for juniors, ALTA for adults */
const chips=p=>{const R=p.rate,u=R.utr&&['UTR',R.utr],a=R.alta&&['ALTA',R.alta],n=R.ntrp&&['NTRP',R.ntrp+R.ntrpType];return(p.age&&p.age<18?[u,a,n]:[a,n,u]).filter(Boolean).map(x=>`<span class="rate"><i>${x[0]}</i>${esc(x[1])}</span>`).join('')};
const box=(t,body,btn='')=>`<section class="box"><header><h2>${t}</h2>${btn}</header>${body}</section>`;
const empty=t=>`<p class="empty">${t}</p>`;
const pips=p=>p.total&&p.total<=24?`<div class="pips ${left(p)<=2?'low':''}">${Array.from({length:p.total},(_,i)=>`<i class="${i<left(p)?'on':''}"></i>`).join('')}</div>`:'';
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
const task=w=>{const x=[...DRILLS,...LINKS].find(y=>w==='USTA: '+y.t);return x?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a> <small>on usta.com</small>`:esc(w)};
const history=p=>box('Lesson history',p.log.length?`<div class="pad">${p.log.slice(0,8).map(l=>`<div class="log"><b>${nice(l.date,{month:'short',day:'numeric',year:'numeric'})}</b> ${SEGMENTS[l.focus]?tag(SEGMENTS[l.focus].name,SEGMENTS[l.focus].color):''}${l.note?`<div>${esc(l.note)}</div>`:''}</div>`).join('')}</div>`:empty('Lessons show up here after you log them.'));
const sample=()=>S.sample?`<div class="sample"><span>These are sample players, so click anything.</span><button data-a="sync">Sync my calendar</button><button data-a="fresh">Start empty</button></div>`:'';

/* ---------- pages ---------- */
function home(){
    return`<div class="hero"><div class="in"><h1>Tennis training you can see working</h1><p>Lessons, goals and progress in one place, from a first orange ball to match day.</p>
  <div class="acts">${who==='local'?'<a class="btn go" href="#me">Player demo</a><a class="btn" href="#overview">Coach dashboard</a>':who==='coach'?'<a class="btn go" href="#overview">Open my dashboard</a><a class="btn" href="#training">Free training</a>':['client','new'].includes(who)?'<a class="btn go" href="#me">Open my tennis</a><a class="btn" href="#training">Free training</a>':'<button class="go" data-a="signin">Sign in</button><a class="btn" href="#training">Free training</a>'}</div></div>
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
  const t=today(),td=on(t),low=S.players.filter(p=>p.total&&left(p)<=2),nop=S.players.filter(p=>!p.total&&next(p,1).length),du=S.players.filter(due);let wk=0;for(let i=0;i<7;i++)wk+=on(add(t,i)).length;
  return`<div class="wrap">${sample()}<div class="head"><div><h1>${nice(t,{weekday:'long',month:'long',day:'numeric'})}</h1></div><button data-a="sync">Sync calendar</button><button class="go" data-a="edit">Add player</button></div>
  <div class="stats"><div><b>${td.length}</b><small>Lessons today</small></div><div><b>${wk}</b><small>Next 7 days</small></div><div><b>${S.players.length}</b><small>Players</small></div><div><b>${du.length}</b><small>Updates due</small></div></div>
  ${joinBox()}${oldBox()}
  <div class="cols"><div class="stackd">
  ${box('Today',td.length?td.map(x=>`<div class="row"><span class="time">${clock(x.time)}</span>${av(x.p)}<div class="main"><a href="#player-${x.p.id}"><b>${esc(x.p.name)}</b></a><small>${lvl(x.p).name} · ${x.mins} min${x.court?' · '+esc(x.court):''}</small></div>${logged(x)?tag('Done','#3fb950'):`<button data-a="log" data-id="${x.p.id}" data-d="${x.date}">Log lesson</button>`}</div>`).join(''):empty('No lessons today.'))}
  ${(u=>u.length?box('Not logged yet<span class="n">'+u.length+'</span>',u.map(x=>`<div class="row"><div class="main"><a href="#player-${x.p.id}"><b>${esc(x.p.name)}</b></a><small>${dayOf(x.date)}, ${clock(x.time)}</small></div><button class="quiet" data-a="miss" data-id="${x.p.id}" data-d="${x.date}">Didn't happen</button><button data-a="log" data-id="${x.p.id}" data-d="${x.date}">Log</button></div>`).join('')):'')(unlogged())}
  ${box('Progress updates due',du.length?du.map(p=>`<div class="row">${av(p)}<div class="main"><b>${esc(p.name)}</b><small>${p.sent?'Last sent '+nice(p.sent):'None sent yet'}</small></div><button data-a="report" data-id="${p.id}">Write update</button></div>`).join(''):empty('Everyone is up to date.'))}
  </div><div class="stackd">
  ${quick(P(qp)||(td[0]&&td[0].p)||S.players.find(active)||S.players[0],true)}
  ${box('Requests'+(S.requests.length?`<span class="n">${S.requests.length}</span>`:''),S.requests.length?S.requests.map(r=>{const p=P(r.pid);return p?`<div class="pad" style="border-bottom:1px solid #21262d"><b>${esc(p.name)}</b> can't make ${dayOf(r.date)}<p class="dim">${esc(r.msg)}</p><div style="display:flex;gap:8px;margin-top:10px"><button class="go" data-a="ok" data-id="${r.id}">Cancel that lesson</button><button data-a="no" data-id="${r.id}">Dismiss</button></div></div>`:''}).join(''):empty('No open requests.'))}
  ${box('Packages running low',low.length?low.map(p=>`<div class="row"><div class="main"><a href="#player-${p.id}"><b>${esc(p.name)}</b></a><small>${packLine(p)}${covers(p)?', covers through '+nice(covers(p)):''}</small>${pips(p)}</div><button data-a="pack" data-id="${p.id}">Renew</button></div>`).join(''):empty('Nobody has 2 or fewer lessons left.'))}
  ${nop.length?box('No package on file',nop.map(p=>`<div class="row"><div class="main"><a href="#player-${p.id}"><b>${esc(p.name)}</b></a><small>${next(p,1)[0]?'Next: '+dayOf(next(p,1)[0].date):'Nothing scheduled'}</small></div><button data-a="pack" data-id="${p.id}">Add package</button></div>`).join('')):''}
  </div></div></div>`;
}
let q='';
const plist=()=>{const a=S.players.filter(p=>(p.name+' '+lvl(p).name+' '+(p.rate.utr&&'utr '+p.rate.utr)+' '+(p.rate.alta&&'alta '+p.rate.alta)+' '+(p.rate.ntrp&&'ntrp '+p.rate.ntrp)).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>active(b)-active(a)||a.name.localeCompare(b.name));return a.length?a.map(p=>{const n=next(p,1)[0];return`<a class="row" href="#player-${p.id}">${av(p)}<div class="main"><b>${esc(p.name)}</b> ${chips(p)} ${track(p)}<small>${n?'Next: '+dayOf(n.date)+', '+clock(n.time):p.log.length?'Last lesson: '+nice(p.log[0].date):'Nothing scheduled'}</small></div><div style="width:112px"><small>${packLine(p)}</small>${pips(p)}</div></a>`}).join(''):empty(S.players.length?'No player matches that.':'Add your first player to get started.')};
const players=()=>`<div class="wrap">${sample()}<div class="head"><div><h1>Players</h1></div><button class="go" data-a="edit">Add player</button></div><input id="q" type="search" placeholder="Find a name, level or rating" aria-label="Find a name, level or rating" value="${esc(q)}" style="margin-bottom:16px"><section class="box" id="plist">${plist()}</section>
  <div class="head" style="margin:28px 0 0"><div><h2>Backup</h2><small>${Cloud.on?'Everything is saved to your login. A copy is kept every day you open this, for 30 days.':'Everything is saved in this browser only. Download a backup each week.'}</small></div>${Cloud.on?'<button data-a="earlier">Go back to an earlier day</button>':''}<button data-a="export">Download backup</button><button data-a="import">Restore</button><input id="file" type="file" accept=".json,application/json" hidden></div></div>`;
/* people who signed in and are waiting to be connected to a player */
const plain=e=>{const[a,b]=e.toLowerCase().split('@');return/^(gmail|googlemail)\.com$/.test(b)?a.split('+')[0].replace(/\./g,'')+'@gmail.com':a+'@'+b};
const guess=j=>S.players.find(p=>p.emails.some(e=>plain(e)===plain(j.email)))||match(j.player)||match(j.name);
const names=()=>S.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.id,p.name]);
const joinBox=()=>joins.length?`<div style="margin-bottom:16px">${box('New sign-ups<span class="n">'+joins.length+'</span>',joins.map(j=>{const g=guess(j);return`<div class="join"><div><b>${esc(j.player||j.name)}</b><small>${esc(j.name)}, ${esc(j.email)}</small></div><select id="j-${esc(j.id)}" aria-label="Player for ${esc(j.email)}">${opt([['','Choose a player'],...names(),['new','Add as a new player']],g?g.id:'')}</select><div class="end"><button class="quiet" data-a="nojoin" data-id="${esc(j.id)}">Dismiss</button><button class="go" data-a="connect" data-id="${esc(j.id)}">Connect</button></div></div>`}).join('')+'<p class="empty">Connect only people you know. They will see that player\'s schedule, notes and progress.</p>')}</div>`:'';
/* players typed into this browser before logins existed */
const lost=()=>old&&!mem('academy-moved')?old.players.filter(p=>!match(p.name)):[];
const oldBox=()=>(l=>l.length?`<div class="sample"><span>This device still has ${l.length===1?'1 player':l.length+' players'} from before you had a login: ${esc(l.slice(0,3).map(p=>p.name).join(', '))}${l.length>3?' and more':''}.</span><button data-a="addold">Add to my account</button><button class="quiet" data-a="skipold">Ignore</button></div>`:'')(lost());
const loginBox=p=>who!=='coach'?'':box('Login',p.emails.length?p.emails.map(e=>`<div class="row"><div class="main">${esc(e)}<small>Can open ${esc(first(p))}'s page</small></div><button class="quiet" data-a="unlink" data-id="${p.id}" data-e="${esc(e)}">Remove</button></div>`).join(''):empty('Nobody is connected yet. Send an invite, or add their Gmail in Edit.'),`<button data-a="invite" data-id="${p.id}">Invite</button>`);
const drafts={};let qp='';
const news=(p,edit)=>p.updates.slice().reverse().slice(0,3).map(u=>`<div class="note"><div class="main">${u.msg?`<p>${esc(u.msg)}</p>`:''}<small>${nice(u.date)}${u.to?` · ${SEGMENTS[u.s].name} ${u.from&&u.from!==u.to?u.from+' to '+u.to:u.to}/5`:''}</small></div>${edit?`<button class="quiet" data-a="unup" data-id="${p.id}" data-u="${u.id}" aria-label="Delete this update">Delete</button>`:''}</div>`).join('');
/* message plus an optional score, on the overview (with a player picker) and on each profile */
function quick(p,pick){
  if(!p)return'';const d=drafts[p.id]||(drafts[p.id]={msg:'',s:-1,to:0}),was=d.s>=0&&p.scores.length?now(p)[d.s]:0;
  return box('Quick update',`<div class="pad quick">${pick?`<select id="qp" aria-label="Player">${S.players.slice().sort((a,b)=>active(b)-active(a)||a.name.localeCompare(b.name)).map(x=>`<option value="${x.id}" ${x===p?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}
  <textarea id="qm" data-id="${p.id}" maxlength="400" rows="2" aria-label="Message for ${esc(first(p))}" placeholder="What went well, what is next">${esc(d.msg)}</textarea>
  <div class="skills" role="group" aria-label="Skill to update">${SEGMENTS.map((s,i)=>`<button data-a="qs" data-id="${p.id}" data-n="${i}" aria-pressed="${d.s===i}" style="--c:${s.color}">${s.name}</button>`).join('')}</div>
  ${d.s>=0?`<div class="five" role="group" aria-label="${SEGMENTS[d.s].name} score">${[1,2,3,4,5].map(n=>`<button data-a="qt" data-id="${p.id}" data-n="${n}" aria-pressed="${d.to===n}">${n}</button>`).join('')}<small>${was?'Now '+was+' of 5':'Not scored yet'}</small></div>`:''}
  <div class="end"><button class="go" data-a="qsave" data-id="${p.id}">Save update</button>${navigator.share?`<button data-a="qsave" data-send="1" data-id="${p.id}">Save and text it</button>`:''}</div></div>${pick?'':news(p,true)}`);
}
function player(p){
  const n=next(p,3);
  return`<div class="wrap"><div class="head">${av(p)}<div style="margin-right:auto"><h1 class="named">${esc(p.name)} ${chips(p)}</h1><div>${track(p)} <small>${[p.age&&'Age '+p.age,contact(p)&&esc(contact(p)),'Since '+nice(p.start,{month:'short',year:'numeric'})].filter(Boolean).join(' · ')}</small></div></div>
  <button class="go" data-a="log" data-id="${p.id}" data-d="${today()}">Log lesson</button><button data-a="report" data-id="${p.id}">Write update</button><a class="btn" href="#me-${p.id}">See player view</a><button class="quiet" data-a="edit" data-id="${p.id}">Edit</button></div>
  <div class="cols"><div class="stackd">
  ${quick(p)}
  ${box('Lessons and practice',`<div class="pad">${heat(p)}</div>`)}
  ${box('Goals',`${p.goals.map((g,i)=>`<button class="check" data-a="goal" data-id="${p.id}" data-i="${i}" aria-pressed="${!!g.done}">${esc(g.t)}</button>`).join('')||empty('Set one goal to aim for this month.')}`,`<button data-a="goaladd" data-id="${p.id}">Add</button>`)}
  ${history(p)}</div><div class="stackd">
  ${box('Package',p.total?`<div class="pad"><span class="big">${left(p)}</span> <span class="dim">of ${p.total} lessons left</span>${pips(p)}${covers(p)?`<p class="dim" style="margin-top:10px">Covers lessons through ${nice(covers(p),{weekday:'short',month:'short',day:'numeric'})}</p>`:''}</div>`:empty('No package on file.'),`<button data-a="pack" data-id="${p.id}">${p.total?'Renew':'Add'}</button>`)}
  ${skills(p,`<button data-a="score" data-id="${p.id}">Update</button>`)}
  ${box('Coming up',n.length?n.map(x=>`<div class="row"><div class="main"><b>${dayOf(x.date)}, ${clock(x.time)}</b><small>${x.mins} min${x.court?' · '+esc(x.court):''}</small></div><button data-a="skip" data-id="${p.id}" data-d="${x.date}">Cancel</button></div>`).join(''):empty('Nothing scheduled.'),`<button data-a="slot" data-id="${p.id}">Add</button>`)}
  ${box('Homework',p.work.length?`<ul class="bul">${p.work.map(w=>`<li>${task(w)}</li>`).join('')}</ul>`:empty('No homework set.'),`<button data-a="work" data-id="${p.id}">Edit</button>`)}
  ${loginBox(p)}
  </div></div></div>`;
}
let wkOff=0;
function schedule(){
  const s=add(today(),wkOff*7),d=Array.from({length:7},(_,i)=>add(s,i));
  return`<div class="wrap">${sample()}<div class="head"><div><h1>Schedule</h1><small>${nice(d[0])} to ${nice(d[6])}</small></div><button data-a="wk" data-n="-1">Earlier</button><button data-a="wk" data-n="0">This week</button><button data-a="wk" data-n="1">Later</button><button data-a="sync">Sync calendar</button><button class="go" data-a="slot">Add lesson</button></div>
  <div class="week">${d.map(x=>{const a=on(x);return`<section class="box ${x===today()?'now':''}"><header><h2>${nice(x,{weekday:'short'})} <span class="dim" style="font-weight:400">${nice(x)}</span></h2></header>${a.map(l=>`<div class="slot" style="--c:${TC[l.p.track]}"><b>${clock(l.time)}</b><a href="#player-${l.p.id}">${esc(l.p.name)}</a><small>${l.mins} min${l.court?' · '+esc(l.court):''}</small>${logged(l)?'<small style="color:#3fb950">Done</small>':x<=today()?`<button data-a="log" data-id="${l.p.id}" data-d="${x}">Log</button>`:`<button class="quiet" style="margin-left:-10px" data-a="skip" data-id="${l.p.id}" data-d="${x}">Cancel</button>`}</div>`).join('')||empty('Open')}</section>`}).join('')}</div></div>`;
}
let pl='orange';
function plans(){
  const x=PLANS[pl],tot=x.blocks.reduce((a,b)=>a+b.m,0);let c=0;
  return`<div class="wrap"><div class="head"><div><h1>Lesson plans</h1></div></div><div class="pick">${Object.entries(PLANS).map(([k,v])=>`<button data-a="plan" data-k="${k}" aria-pressed="${k===pl}">${v.name}</button>`).join('')}</div>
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
const drills=()=>`<div class="wrap"><div class="head"><div><h1>Drills</h1><p class="dim">From the USTA. Tap a name to open the full drill on usta.com.</p></div></div>
  <div class="find"><input id="dq" type="search" placeholder="Find a drill" aria-label="Find a drill" value="${esc(dq)}"><select id="dl" aria-label="Level"><option value="">All levels</option>${opt(Object.entries(PLANS).map(([k,v])=>[k,v.name]),dl)}</select></div>
  <div class="pick">${[{name:'All'},...SEGMENTS].map((s,i)=>`<button data-a="dseg" data-n="${i-1}" aria-pressed="${ds===i-1}">${s.name}</button>`).join('')}</div>
  <div class="cols"><section class="box" id="dlist">${dlist()}</section><div class="stackd">${box('Full USTA practice plans',MANUALS.map(m=>`<a class="row" href="${esc(m.u)}" target="_blank" rel="noopener"><div class="main"><b>${m.t}</b><small>Coach manual, PDF</small></div></a>`).join(''))}</div></div>
  <p style="margin-top:16px"><small>Drills belong to the USTA and open on its site. This academy is not affiliated with the USTA.</small></p></div>`;
const links=()=>`<h2 style="font-size:22px;margin:32px 0 12px">Learn more from the USTA</h2><section class="box">${LINKS.filter(x=>seg<0||x.s===seg).map(x=>`<a class="row" href="${esc(x.u)}" target="_blank" rel="noopener"><div class="main"><b>${esc(x.t)}</b> ${tag(SEGMENTS[x.s].name,SEGMENTS[x.s].color)}<small>${esc(x.d)}</small></div><small>${esc(x.by)}</small></a>`).join('')}</section><p style="margin-top:12px"><small>These open on usta.com. This academy is not affiliated with the USTA.</small></p>`;
let seg=-1;
const training=()=>`<div class="wrap"><div class="head"><div><h1>Free training</h1><p class="dim">Short sessions anyone can do between lessons.</p></div></div><div class="pick">${[{name:'All'},...SEGMENTS].map((s,i)=>`<button data-a="seg" data-n="${i-1}" aria-pressed="${seg===i-1}">${s.name}</button>`).join('')}</div>${cards(TRAINING.filter(x=>seg<0||x.s===seg))}${links()}</div>`;
const asBar=p=>{const pick=`<label style="display:block"><span hidden>Player</span><select id="as" aria-label="Player">${S.players.map(y=>`<option value="${y.id}" ${y===p?'selected':''}>${esc(y.name)}</option>`).join('')}</select></label>`;
  return who==='client'?(S.players.length>1?`<div class="sample"><span>Showing</span>${pick}</div>`:''):`<div class="sample"><span>You're previewing what ${esc(first(p))}${contact(p)?"'s family":''} ${Cloud.on?'sees':'would see'}.</span>${pick}</div>`};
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
  new:()=>wait?door("You're signed in",`<p>${esc(COACH)} will connect you to <b>${esc(wait.player)}</b>. This page opens by itself when that's done.</p><a class="btn" href="#training">Try free training</a><button class="quiet" data-a="rename">Change the name</button>`)
    :door('Who takes lessons?',`<form id="join"><p>Type the player's name so ${esc(COACH)} can connect you.</p>${F("Player's name",`<input name="player" required maxlength="80" autocomplete="off" value="${esc(Cloud.user()?.displayName)}">`)}<button class="go">Send</button></form>`)
};
function me(p){
  const n=next(p,4),x=n[0],did=p.practice.includes(today()),st=streak(p);
  return`<div class="wrap">${asBar(p)}
  <div class="head"><div><h1 class="named">Hi, ${esc(first(p))} ${chips(p)}</h1><div style="margin-top:6px">${track(p)}</div></div><button class="${did?'':'go'}" data-a="practice" data-id="${p.id}">${did?'Practiced today':'I practiced today'}</button></div>
  <div class="cols"><div class="stackd">
  ${p.updates.length?box('From your coach',news(p)):''}
  ${box('Your lessons',n.length?`<div class="pad"><small>Next lesson</small><div style="font-size:26px;font-weight:600;line-height:1.2;margin:2px 0">${dayOf(x.date)}, ${clock(x.time)}</div><span class="dim">${x.mins} min${x.court?' · '+esc(x.court):''}</span></div>${n.map(l=>`<div class="row"><div class="main">${nice(l.date,{weekday:'long',month:'short',day:'numeric'})}<small>${clock(l.time)}</small></div>${S.requests.some(r=>r.pid===p.id&&r.date===l.date)?tag('Request sent','#d29922'):`<button data-a="ask" data-id="${p.id}" data-d="${l.date}">Can't make it</button>`}</div>`).join('')}`:empty('Nothing scheduled yet.'))}
  ${box(st?`${st}-day streak`:'Lessons and practice',`<div class="pad">${heat(p)}</div>`)}
  ${history(p)}</div><div class="stackd">
  ${box('Lessons left',`${p.total?`<div class="pad"><span class="big">${left(p)}</span> <span class="dim">of ${p.total}</span>${pips(p)}</div>`:empty('No package on file.')}`)}
  ${box('Goals',p.goals.map(g=>`<div class="row">${g.done?tag('Done','#bc8cff'):tag('Working on it','#3fb950')}<div class="main">${esc(g.t)}</div></div>`).join('')||empty('Your coach will set these with you.'))}
  ${box('Homework',p.work.length?`<ul class="bul">${p.work.map(w=>`<li>${task(w)}</li>`).join('')}</ul>`:empty('No homework this week.'))}
  ${skills(p)}</div></div></div>`;
}

/* ---------- shell ---------- */
let role='home',shown,drawn,late=false,going=false;
const side=r=>who==='local'||who==='coach'?(role==='coach'&&r!=='home'?'<a class="btn" href="#me">Player view</a>':'<a class="btn" href="#overview">'+(who==='coach'&&r==='home'?'Dashboard':'Coach view')+'</a>'):who==='client'||who==='new'?(r==='home'?'<a class="btn" href="#me">My tennis</a>':''):r==='signin'?'':'<button data-a="signin">Sign in</button>';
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
  let r=route(),h;const pid=r.split('-')[1],open=r==='home'||r==='training';drawn=who;late=false;
  if(Cloud.on&&!open&&GATE[who]){role=who==='new'?'me':'home';h=GATE[who]();r=who==='new'?'me':'signin'}
  else if(who==='client'&&!open&&!r.startsWith('me'))r='me';
  if(who==='client'||who==='new')role='me';else if(who==='coach'&&role==='home')role='coach';
  if(h){}
  else if(r==='home'){role='home';h=home()}
  else if(r==='training')h=training();
  else if(r.startsWith('me')){role='me';const p=P(pid)||S.players[0];h=p?me(p):`<div class="wrap">${empty(who==='client'?'Nothing here yet.':'Add a player in the coach dashboard first.')}</div>`}
  else{role='coach';h=r==='players'?players():r==='schedule'?schedule():r==='plans'?plans():r==='drills'?drills():r.startsWith('player-')&&P(pid)?player(P(pid)):(r='overview',overview())}
  $('#app').innerHTML=h+(['coach','client','new'].includes(who)&&r!=='home'?`<footer class="foot"><small>Signed in as ${who==='coach'?esc(COACH)+', head coach':esc(Cloud.email())}</small><button class="quiet" data-a="out">Sign out</button></footer>`:'');
  if($('#show'))slideshow($('#show'));
  const T=role==='coach'?[['overview','Overview'],['players','Players',S.players.length],['schedule','Schedule'],['plans','Lesson plans'],['drills','Drills'],['training','Free training']]:role==='me'?[['me','My tennis'],['training','Free training']]:[['home','Home'],['training','Free training']];
  $('#top').innerHTML=`<div class="bar"><a class="brand" href="#home"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#d9f04a"/><path d="M6 5c6 5 6 17 0 22M26 5c-6 5-6 17 0 22" fill="none" stroke="#0d1117" stroke-width="2.200"/></svg>${esc(ACADEMY)}</a>${side(r)}</div>
  <nav class="tabs" aria-label="Main">${T.map(([k,n,c])=>`<a href="#${k}" ${r===k||k==='players'&&r.startsWith('player-')||k==='me'&&r.startsWith('me')?'aria-current="page"':''}><span>${n}${c!=null?`<span class="n" style="display:inline-block;padding:0 6px">${c}</span>`:''}</span></a>`).join('')}</nav>`;
  if(shown!==r){shown=r;scrollTo(0,0);const c=$('.tabs [aria-current]');if(c)c.parentNode.scrollLeft=c.offsetLeft-60}
}
function fromLink(){const m=location.hash.match(/^#lessons=(.*)$/s);if(!m)return;let t='';try{t=decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){}window.history.replaceState(null,'','#overview');
  if(!Cloud.on||who==='coach')return sync(t,true);pend=t;try{sessionStorage.setItem('academy-pending',t)}catch(e){}}
addEventListener('hashchange',()=>{fromLink();if($('#dlg').open)$('#dlg').close();render()});

/* ---------- forms ---------- */
let onsub=null;
function form(title,body,go,fn){
  $('#dlg').innerHTML=`<form><h2 style="font-size:19px">${esc(title)}</h2>${body}<div class="end"><button type="button" class="quiet" data-a="close">Close</button>${go?`<button class="go">${go}</button>`:''}</div></form>`;
  onsub=fn;$('#dlg').showModal();
}
document.addEventListener('submit',e=>{if(e.target.id!=='join')return;e.preventDefault();const n=new FormData(e.target).get('player').trim();if(n){document.activeElement?.blur();Cloud.join(n);wait={player:n};render()}});
$('#dlg').addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const fn=onsub;$('#dlg').close();if(fn)fn(f)});
const opt=(a,v)=>a.map(([k,n])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(n)}</option>`).join('');
const F=(l,h)=>`<label>${l}${h}</label>`;

function reportText(p,m){
  const from=add(today(),m===1?-30:-91),b=[...p.scores].reverse().find(s=>s.date<=from)||p.scores[0]||{v:now(p)},v=now(p),L=p.log.filter(l=>l.date>=from),pr=p.practice.filter(d=>d>=from).length;
  const done=p.goals.filter(g=>g.done&&g.done>=from),open=p.goals.filter(g=>!g.done),note=L.find(l=>l.note),said=p.updates.filter(u=>u.msg&&u.date>=from).slice(-3);
  const kid=!!contact(p),to=kid?contact(p).replace(/\s*\(.*\)/,''):first(p),n=x=>x+(x===1?'':'s');
  return[`Hi ${to}, here's ${kid?first(p)+"'s":'your'} ${m===1?'1-month':'3-month'} tennis update.`,
  `Lessons completed: ${L.length}\nHome practice: ${pr} ${pr===1?'day':'days'}`,
  p.scores.length&&'Progress (out of 5):\n'+SEGMENTS.map((s,i)=>`- ${s.name}: ${v[i]===b.v[i]?v[i]+' (steady)':b.v[i]+' to '+v[i]}`).join('\n'),
  done.length&&'Goals reached:\n'+done.map(g=>'- '+g.t).join('\n'),
  open.length&&'Working on next:\n'+open.map(g=>'- '+g.t).join('\n'),
  said.length&&'Notes from your coach:\n'+said.map(u=>'- '+u.msg).join('\n'),
  !said.length&&note&&'From the last lesson notes: '+note.note,
  p.work.length&&'Homework:\n'+p.work.map(w=>{const x=DRILLS.find(y=>w==='USTA: '+y.t);return'- '+(x?x.t+': '+x.u:w)}).join('\n'),
  p.total&&`Lessons left in the package: ${left(p)} of ${p.total}`].filter(Boolean).join('\n\n');
}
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
const words=n=>n.toLowerCase().split(/[^a-z0-9\u00c0-\u024f]+/).filter(w=>w&&w!=='and');
/* Same words in any order, or a short name that fits exactly one player (Sam and Sam Lee). */
function match(n){const a=words(n),inn=(x,y)=>x.length&&x.every(w=>y.includes(w)),same=S.players.filter(p=>{const b=words(p.name);return inn(a,b)&&inn(b,a)});if(same.length)return same[0];const near=S.players.filter(p=>{const b=words(p.name);return inn(a,b)||inn(b,a)});return near.length===1?near[0]:null}
function person(n){let p=match(n);if(!p){p=clean({players:[{id:uid(),name:n.replace(/(^|\s)([a-z])/g,(_,a,b)=>a+b.toUpperCase()).replace(/ And /g,' and ')}]}).players[0];S.players.push(p)}else if(words(n).length>words(p.name).length)p.name=n;return p}
/* calendar events that aren't a person: paydays, babysitting, court reminders, all-day events */
const notName=x=>x.mins>=300||/\d|\b(pay ?days?|book|courts?|babysit\w*|business|client|with|birthday)\b/i.test(x.name)||words(x.name).length>4;
function sync(text,auto){
  text=text.replace(/^(\s*lessons? update)[ \t]*(?=lessons?:)/i,'$1\n');
  let skipped=0;const L=text.split(/\n+/).map(s=>s.trim()).filter(Boolean),bad=[],les=[],oth=[];let full=false;
  for(const l of L){
    if(/^lessons? update$/i.test(l)){full=true;continue}
    let m=l.match(/^lessons?:\s*(.+)$/i);if(m){const x=readPlain(m[1])||readLesson(m[1]);if(!x)auto?skipped++:bad.push(l);else if(auto&&notName(x))skipped++;else les.push(x);continue}
    m=l.match(/^package:\s*(.+?),\s*(\d+)\s*of\s*(\d+)\s*used$/i);if(m){oth.push(()=>{const p=person(m[1]);p.used=+m[2];p.total=+m[3]});continue}
    m=l.match(/^done:\s*([^,]+),\s*(.+)$/i);if(m){const d=m[2].split(',').map(readDate).filter(Boolean);if(d.length){oth.push(()=>{const p=person(m[1]);for(const x of d){if(!p.log.some(y=>y.date===x))p.log.push({date:x,focus:-1,note:''});if(x<p.start)p.start=x}p.log.sort((a,b)=>a.date<b.date?1:-1)});continue}}
    m=l.match(/^client:\s*(.+)$/i);if(m){oth.push(()=>person(m[1]));continue}
    bad.push(l);
  }
  if(!les.length&&!oth.length)return toast("I couldn't read any lessons in that. Nothing was changed.");
  mark();if(S.sample)S={sample:false,players:[],requests:[]};
  const T=today(),d=new Date(),clk=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),courts=new Map(S.players.map(p=>[p.id,([...p.slots,...p.extra].find(x=>x.court)||{}).court||'']));
  /* a Shortcut only sends what is still ahead, so keep the lessons that already started today */
  const past=les.some(x=>!x.weekly&&x.date<T),early=auto&&!past?on(T).filter(x=>x.time<=clk).map(x=>[x.p.id,{date:T,time:x.time,mins:x.mins,court:x.court}]):[];
  if(full&&les.length)for(const p of S.players){p.slots=[];p.skip=p.skip.filter(d=>d<today());p.extra=past?[]:p.extra.filter(x=>x.date<T)}
  if(full&&les.length)for(const[id,x]of early)P(id)?.extra.push(x);
  /* longest names first, so a short name finds its full one */
  const all=les.map(x=>({n:x.name,f(){const p=person(x.name),s={time:x.time,mins:x.mins,court:x.court||courts.get(p.id)||''};if(x.weekly){if(!p.slots.some(y=>y.day===at(x.date).getDay()&&y.time===x.time))p.slots.push({day:at(x.date).getDay(),from:x.date,...s})}else if(!p.extra.some(y=>y.date===x.date&&y.time===x.time))p.extra.push({date:x.date,...s})}})).sort((a,b)=>words(b.n).length-words(a.n).length);
  all.forEach(x=>x.f());oth.forEach(f=>f());
  /* anything before the first sync is history: shown as taught, without touching the package count */
  S.since=S.since||T;
  for(const p of S.players){for(const x of p.extra)if(x.date<S.since&&!p.log.some(l=>l.date===x.date)){p.log.push({date:x.date,focus:-1,note:''});if(x.date<p.start)p.start=x.date}
    p.extra=p.extra.filter(x=>x.date>=S.since);p.log.sort((a,b)=>a.date<b.date?1:-1)}
  S=clean(S);wkOff=0;
  save(les.length+' lessons synced'+(skipped?', '+skipped+' other events skipped':'')+(bad.length?", but I couldn't read: "+bad[0]:''));
}
const A={
  sync(){form('Sync calendar',F('Paste your lesson list',`<textarea class="tall" name="t" required placeholder="Lessons update&#10;Lesson: every Tuesday 5pm-6pm Sam from 1/5/2027&#10;Package: Sam, 1 of 5 used"></textarea>`)+'<small>Names are matched to your players. Scores, goals and notes stay as they are.</small>','Sync',f=>sync(f.t))},
  close(){$('#dlg').close()},
  undo(){if(undo){const u=clean(JSON.parse(undo)),drop=S.players.filter(p=>!u.players.some(x=>x.id===p.id)).map(p=>p.id);
    if(Cloud.on)for(const p of u.players)p.practice=P(p.id)?.practice||p.practice;
    S=u;undo=null;save('Undone',1,drop)}},
  signin(){going=true;if(who==='out'&&!inApp)Cloud.signIn();else if(who==='offline')location.reload();else location.hash='signin'},
  async out(){if(await Cloud.signOut()===false)return toast('Some changes are still saving. Get online, then sign out.');location.hash='home';location.reload()},
  reload(){location.reload()},
  copylink(d){navigator.clipboard?.writeText(location.href.split('#')[0]).then(()=>toast('Link copied'))},
  rename(){wait=null;render()},
  connect(d){const j=joins.find(x=>x.id===d.id),v=$('#j-'+d.id).value;if(!v)return toast('Choose a player first.');
    let p=P(v);if(v==='new'){p=clean({players:[{id:uid(),name:j.player||j.name}]}).players[0];S.players.push(p)}
    p.emails=mails([...p.emails,j.email]);joins=joins.filter(x=>x!==j);const n=p.name;save(j.email+' can now see '+n,1);Cloud.joined(j.id)},
  nojoin(d){joins=joins.filter(x=>x.id!==d.id);Cloud.joined(d.id);render()},
  unlink(d){mark();const p=P(d.id);p.emails=p.emails.filter(e=>e!==d.e);save(d.e+' was disconnected')},
  invite(d){const p=P(d.id),t=`Hi! Here's ${contact(p)?first(p)+"'s":'your'} tennis page with ${COACH}. Tap Sign in and use your Gmail to see lessons, goals and progress: ${location.href.split('#')[0]}#me`;
    if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard?.writeText(t).then(()=>toast('Invite copied. Paste it in a text or email.'))},
  addold(){const l=lost();S.players.push(...clean({players:l}).players);mem('academy-moved','1');save(l.length+' added to your account',1)},
  skipold(){mem('academy-moved','1');render()},
  async earlier(){toast('Getting your saved days');let l;try{l=await Cloud.backups()}catch(e){return toast("Couldn't reach your backups. Try again in a moment.")}
    if(!l.length)return toast('The first daily copy is made the next time you open this.');
    form('Go back to an earlier day',F('Day',`<select name="n">${opt(l.map(b=>[b.name,(isD(b.name)?nice(b.name,{weekday:'short',month:'short',day:'numeric'}):b.name.replace(/-/g,' '))+', '+b.count+' players']))}</select>`)+'<small>Players go back to how they were at the start of that day. Anyone added since then stays, and logins stay connected.</small>','Go back',f=>restore(l.find(b=>b.name===f.n).data))},
  fresh(){if(confirm('Remove the sample players and start with an empty academy?')){mark();S={sample:false,players:[],requests:[]};save('Ready for your players')}},
  qs(d){const x=drafts[d.id],n=+d.n,p=P(d.id);x.s=x.s===n?-1:n;x.to=x.s>=0&&p.scores.length?now(p)[n]:0;render()},
  qt(d){drafts[d.id].to=+d.n;render()},
  qsave(d){const p=P(d.id),x=drafts[d.id],msg=x.msg.trim(),scored=x.s>=0&&x.to>0;if(!msg&&!scored)return toast('Type a message or pick a skill first.');
    mark();const from=scored&&p.scores.length?now(p)[x.s]:0,moved=scored&&from!==x.to;
    if(moved&&p.scores.length){const v=now(p).slice();v[x.s]=x.to;const l=p.scores[p.scores.length-1];if(l.date===today()&&p.scores.length>1)l.v=v;else p.scores.push({date:today(),v})}
    else if(moved){const v=[1,1,1,1,1];v[x.s]=x.to;p.scores.push({date:today(),v})}
    p.updates.push({id:uid(),date:today(),msg,s:scored?x.s:-1,from,to:scored?x.to:0});delete drafts[d.id];qp=p.id;
    const line=scored?SEGMENTS[x.s].name+': '+(moved&&from?from+' to '+x.to:x.to)+' out of 5':'';
    if(d.send)navigator.share({text:[msg,line].filter(Boolean).join('\n')}).catch(()=>{});
    save('Update saved for '+first(p))},
  unup(d){mark();const p=P(d.id);p.updates=p.updates.filter(u=>u.id!==d.u);save('Update deleted')},
  dseg(d){ds=+d.n;render()},dall(d){dl=d.k;ds=-1;dq='';location.hash='drills'},
  assign(d){if(!S.players.length)return toast('Add a player first.');form('Assign '+d.t,F('Player',`<select name="p">${opt(S.players.slice().sort((a,b)=>active(b)-active(a)||a.name.localeCompare(b.name)).map(p=>[p.id,p.name]))}</select>`)+'<small>It goes in their homework with a link to the drill.</small>','Add to homework',f=>{const p=P(f.p),w='USTA: '+d.t;if(p.work.includes(w))return toast(first(p)+' already has that one.');mark();p.work.push(w);save('Added to homework for '+first(p))})},
  plan(d){pl=d.k;render()},seg(d){seg=+d.n;render()},wk(d){wkOff=+d.n?wkOff+ +d.n:0;render()},
  edit(d){const p=P(d.id);form(p?'Edit player':'Add player',F('Name',`<input name="name" required maxlength="80" value="${esc(p?.name)}">`)+`<div class="two">${F('Age',`<input name="age" type="number" min="3" max="110" value="${esc(p?.age)}">`)}${F('Level',`<select name="track">${opt(Object.entries(PLANS).map(([k,v])=>[k,v.name]).concat([['none','Not set']]),p?.track||'beginner')}</select>`)}</div>`+`<fieldset><legend>Ratings, if they have them</legend><div class="three">${F('UTR',`<input name="utr" inputmode="decimal" pattern="\\d{1,2}(\\.\\d{1,2})?" title="A number from 1 to 16.5, like 4.35" placeholder="4.35" value="${esc(p?.rate.utr)}">`)}${F('ALTA level',`<select name="al">${opt([['','None'],['AA','AA'],['A','A'],['B','B'],['C','C']],(p?.rate.alta||'').replace(/\d+/,''))}</select>`)}${F('ALTA flight',`<input name="af" type="number" min="1" max="10" placeholder="4" value="${esc((p?.rate.alta||'').replace(/\D+/,''))}">`)}</div><div class="two">${F('USTA NTRP',`<select name="ntrp">${opt([['','None'],...Array.from({length:12},(_,i)=>(1.5+i/2).toFixed(1)).map(n=>[n,n])],p?.rate.ntrp)}</select>`)}${F('NTRP type',`<select name="nt">${opt([['','Not set'],['C','C, computer'],['S','S, self-rated']],p?.rate.ntrpType)}</select>`)}</div></fieldset>`+F('Parent or guardian, if a child',`<input name="contact" maxlength="80" placeholder="Elena (mom)" value="${esc(p?.contact)}">`)+(Cloud.on?F('Gmail they sign in with',`<input name="emails" type="email" multiple maxlength="400" placeholder="Add a comma between two" value="${esc((p?.emails||[]).join(', '))}">`):'')+`<div class="two">${F('Lessons in package',`<input name="total" type="number" min="0" max="500" required value="${p?p.total:10}">`)}${F('Lessons used',`<input name="used" type="number" min="0" max="500" required value="${p?p.used:0}">`)}</div>`+(p?`<button type="button" data-a="remove" data-id="${p.id}" style="color:var(--bad)">Remove player</button>`:''),p?'Save':'Add player',f=>{
      if(!f.name.trim())return;mark();const v={name:f.name.trim(),age:f.age?+f.age:'',track:f.track,contact:f.contact.trim(),total:+f.total,used:+f.used,...(Cloud.on?{emails:mails(f.emails.split(/[,;\s]+/))}:{}),rate:rate({utr:f.utr,alta:f.al?f.al+f.af:'',ntrp:f.ntrp,ntrpType:f.ntrp?f.nt:''})};if(f.utr&&!v.rate.utr)return toast('UTR should be a number from 1 to 16.5.');
      if(p)Object.assign(P(p.id),v);else{const n=clean({players:[{id:uid(),...v}]}).players[0];S.players.push(n);location.hash='player-'+n.id}
      save(p?'Saved':'Player added')})},
  remove(d){const p=P(d.id);if(!confirm('Remove '+p.name+' and all their history?'))return;mark();S.players=S.players.filter(x=>x!==p);S.requests=S.requests.filter(r=>r.pid!==p.id);$('#dlg').close();location.hash='players';save('Player removed',0,[p.id])},
  log(d){const p=P(d.id);form('Log lesson for '+first(p),`<div class="two">${F('Date',`<input name="date" type="date" required max="${today()}" value="${d.d}">`)}${F('Main focus',`<select name="focus">${opt(SEGMENTS.map((s,i)=>[i,s.name]),0)}</select>`)}</div>`+F('Notes',`<textarea name="note" maxlength="1500" placeholder="What clicked, what to work on next"></textarea>`)+`<small>${first(p)?esc(first(p)):''} can read these notes. This uses 1 lesson, leaving ${Math.max(0,left(p)-1)}.</small>`,'Save lesson',f=>{mark();const q=P(p.id);q.log.push({date:f.date,focus:+f.focus,note:f.note.trim()});q.log.sort((a,b)=>a.date<b.date?1:-1);q.used++;save('Lesson logged. '+left(q)+' left.')})},
  pack(d){const p=P(d.id);form((p.total?'Renew':'Add')+' package for '+first(p),F('Lessons to add',`<input name="n" type="number" min="1" max="200" required value="${p.total||5}">`)+`<small>The ${left(p)} left over carry forward.</small>`,'Save',f=>{mark();const q=P(p.id);q.total=left(q)+ +f.n;q.used=0;save('Package renewed')})},
  score(d){const p=P(d.id);form('Score '+first(p),SEGMENTS.map((s,i)=>`<label><span>${s.name}: <output>${now(p)[i]}</output> of 5</span><input type="range" name="s${i}" min="1" max="5" step="1" value="${now(p)[i]}"></label>`).join(''),'Save scores',f=>{mark();const q=P(p.id),v=SEGMENTS.map((_,i)=>+f['s'+i]),l=q.scores[q.scores.length-1];if(l&&l.date===today()&&q.scores.length>1)l.v=v;else q.scores.push({date:today(),v});save('Scores updated')})},
  goaladd(d){const p=P(d.id);form('Add a goal for '+first(p),F('Goal',`<input name="t" required maxlength="200" placeholder="Get 5 of 10 serves in">`),'Add goal',f=>{if(!f.t.trim())return;mark();P(p.id).goals.push({t:f.t.trim(),done:''});save('Goal added')})},
  goal(d){mark();const g=P(d.id).goals[+d.i];g.done=g.done?'':today();save(g.done?'Goal reached':'Goal reopened')},
  work(d){const p=P(d.id);form('Homework for '+first(p),F('One task per line',`<textarea name="t" maxlength="1500">${esc(p.work.join('\n'))}</textarea>`),'Save',f=>{mark();P(p.id).work=f.t.split('\n').map(x=>x.trim()).filter(Boolean);save('Homework saved')})},
  slot(d){if(!S.players.length)return toast('Add a player first.');form('Add lesson',F('Player',`<select name="p">${opt(S.players.map(p=>[p.id,p.name]),d.id)}</select>`)+`<div class="two">${F('First date',`<input name="date" type="date" required value="${today()}">`)}${F('Time',`<input name="time" type="time" required value="16:00">`)}</div><div class="two">${F('Minutes',`<select name="mins">${opt([30,45,60,75,90,120].map(n=>[n,n]),60)}</select>`)}${F('Court',`<input name="court" maxlength="40" placeholder="Court 1">`)}</div>`+F('Repeats',`<select name="r"><option value="w">Every week</option><option value="o">Just once</option></select>`),'Add lesson',f=>{mark();const p=P(f.p),s={time:f.time,mins:+f.mins,court:f.court.trim()};
      if(f.r==='w'){p.slots.push({day:at(f.date).getDay(),from:f.date,...s});p.skip=p.skip.filter(x=>x!==f.date)}else p.extra.push({date:f.date,...s});save('Lesson added')})},
  skip(d){const p=P(d.id),one=p.extra.some(x=>x.date===d.d);form('Cancel '+dayOf(d.d)+'?',`<p>${esc(p.name)}. No lesson is taken from the package.</p>`+(one?'':F('Cancel',`<select name="r"><option value="o">Only this date</option><option value="a">Every ${DAYS[at(d.d).getDay()]} from now on</option></select>`)),'Cancel lesson',f=>{mark();const q=P(p.id);if(one)q.extra=q.extra.filter(x=>x.date!==d.d);else if(f.r==='a')q.slots=q.slots.filter(x=>x.day!==at(d.d).getDay());else q.skip.push(d.d);save('Lesson cancelled')})},
  ask(d){const p=P(d.id);if(who==='coach')return toast('This is a preview. '+first(p)+' uses this from their own login.');form("Can't make "+dayOf(d.d),F('Message to your coach',`<textarea name="m" maxlength="500" placeholder="A time that works better"></textarea>`),'Send request',f=>{if(who==='client'){Cloud.ask({id:uid()+uid(),pid:p.id,date:d.d,msg:f.m.trim()});return toast('Sent to '+COACH)}mark();S.requests.push({id:uid(),pid:p.id,date:d.d,msg:f.m.trim()});save('Request added to the coach dashboard')})},
  ok(d){mark();const r=S.requests.find(x=>x.id===d.id),p=P(r.pid);if(p.extra.some(x=>x.date===r.date))p.extra=p.extra.filter(x=>x.date!==r.date);else p.skip.push(r.date);S.requests=S.requests.filter(x=>x!==r);save('Lesson cancelled. Add a new time in Schedule.')},
  miss(d){mark();P(d.id).skip.push(d.d);save('Marked as not taught')},
  no(d){mark();S.requests=S.requests.filter(x=>x.id!==d.id);save('Request dismissed')},
  practice(d){if(who==='coach')return toast('This is a preview. '+first(P(d.id))+' uses this from their own login.');
    if(who==='client'){const y=!P(d.id).practice.includes(today());Cloud.practice(d.id,today(),y);return toast(y?'Nice work. Practice saved.':'Practice removed')}
    mark();const p=P(d.id),t=today();p.practice=p.practice.includes(t)?p.practice.filter(x=>x!==t):[...p.practice,t];save(p.practice.includes(t)?'Nice work. Practice saved.':'Practice removed')},
  report(d){const p=P(d.id);form('Update for '+first(p),F('Period',`<select id="per" data-id="${p.id}"><option value="1">1 month</option><option value="3">3 months</option></select>`)+F('Message, edit anything',`<textarea class="tall" id="rep">${esc(reportText(p,1))}</textarea>`)+`<div class="end" style="justify-content:flex-start"><button type="button" data-a="copy">Copy</button>${navigator.share?'<button type="button" data-a="share">Text or email it</button>':''}</div><small>After you send it, mark it as sent to restart the 30-day reminder.</small>`,'Mark as sent',()=>{mark();P(p.id).sent=today();save('Marked as sent')})},
  copy(){const t=$('#rep');navigator.clipboard?.writeText(t.value).then(()=>{event_ok('Copied')},()=>{t.select()})},
  share(){navigator.share({text:$('#rep').value}).catch(()=>{})},
  export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='academy-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  import(){$('#file').click()}
};
/* Brings players back from a backup. Never deletes anyone, and never disconnects a login. */
async function restore(o){
  try{await Cloud.copy('before-restore-'+today())}catch(e){return toast("Couldn't save a safety copy first, so nothing was changed.")}
  o=clean(o);mark();for(const p of o.players){const n=P(p.id)||match(p.name);if(n){p.id=n.id;p.emails=mails([...n.emails,...p.emails]);p.practice=[...new Set([...n.practice,...p.practice])];S.players[S.players.indexOf(n)]=p}else S.players.push(p)}
  save('Brought back '+o.players.length+' players');
}
const event_ok=m=>{const b=$('[data-a=copy]');if(b)b.textContent=m};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b.dataset)});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='qm'){drafts[t.dataset.id].msg=t.value}else if(t.id==='dq'){dq=t.value;$('#dlist').innerHTML=dlist()}else if(t.id==='q'){q=t.value;$('#plist').innerHTML=plist()}else if(t.type==='range')t.parentNode.querySelector('output').textContent=t.value});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='qp'){qp=t.value;render()}else if(t.id==='dl'){dl=t.value;$('#dlist').innerHTML=dlist()}
  else if(t.id==='as')location.hash='me-'+t.value;
  else if(t.id==='per')$('#rep').value=reportText(P(t.dataset.id),+t.value);
  else if(t.id==='file'&&t.files[0]){let o=null;try{o=clean(JSON.parse(await t.files[0].text()))}catch(x){}t.value='';if(!o)return toast("That file isn't an academy backup.");if(Cloud.on){if(confirm('Bring back '+o.players.length+' players from this file? Anyone not in the file stays.'))restore(o)}else if(confirm('Replace what is here with '+o.players.length+' players from the backup?')){mark();S=o;save('Backup restored')}}
});
/* ---------- news from the shared database ---------- */
const WHY={'permission-denied':"That didn't save. Sign out and back in, then try again.",'resource-exhausted':"Today's free limit is used up. Saving works again tomorrow.",'auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups for this site, then tap again.','auth/unauthorized-domain':"Google sign-in isn't switched on for this address yet.",'auth/operation-not-allowed':"Google sign-in isn't switched on yet.",'auth/network-request-failed':'No connection. Try again in a moment.',unavailable:'No connection. Try again in a moment.'};
function arrive(){
  if(old&&!mem('academy-moved')&&!S.players.length){S=clean({...old,sample:false,requests:[]});mem('academy-moved','1');const n=S.players.length;save('Your '+(n===1?'player is':n+' players are')+' saved to your login',1)}
  if(pend){const t=pend;pend='';try{sessionStorage.removeItem('academy-pending')}catch(e){}sync(t,true)}
}
if(Cloud.on)try{pend=sessionStorage.getItem('academy-pending')||''}catch(e){}
fromLink();render();
if(Cloud.on)Cloud.start({
  state(s){const was=who;who=s;
    if(['coach','client','new'].includes(s)&&(going||['','#','#signin'].includes(location.hash))){going=false;window.history.replaceState(null,'',s==='coach'?'#overview':'#me');shown=''}
    if(s==='coach'&&was!=='coach')arrive();if(was!==s||s==='new')soft()},
  players(l,since){const c=clean({players:l,since});c.players.sort((a,b)=>a.name.localeCompare(b.name));base=new Map(JSON.parse(JSON.stringify(c.players)).map(p=>[p.id,p]));S={...c,requests:S.requests};if(who==='coach'||who==='client')soft()},
  requests(l){S.requests=clean({players:[],requests:l}).requests;if(who==='coach'||who==='client')soft()},
  signups(l){joins=l.filter(j=>str(j.email));if(who==='coach')soft()},
  waiting(d){wait=d;if(who==='new')soft()},
  error(c){toast(WHY[c]||'Something went wrong. Try again.')}
});
}
