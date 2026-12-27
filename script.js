const SEED={"lists": [{"id": "todo", "name": "Today's to-do", "kind": "check", "items": [{"t": "📓 Journaling", "done": false, "sub": false}, {"t": "🎵 Post a video to TikTok", "done": false, "sub": false}, {"t": "📸 Post a video to Instagram", "done": false, "sub": false}, {"t": "▶️ Post a video to YouTube", "done": false, "sub": false}, {"t": "👍 Post a video to Facebook", "done": false, "sub": false}, {"t": "💧 Drink water", "done": false, "sub": false}]}, {"id": "money", "name": "Things I want money for", "kind": "check", "items": [{"t": "Nice car, paid off in my name", "done": false, "sub": false}, {"t": "Audi", "done": false, "sub": true}, {"t": "AMG or Porsche, with a $10k fund for repairs and oil changes", "done": false, "sub": true}, {"t": "Mercedes", "done": false, "sub": true}, {"t": "Trips out of town", "done": false, "sub": false}, {"t": "Iceland", "done": false, "sub": true}, {"t": "Jamaica", "done": false, "sub": true}, {"t": "Nice dinners", "done": false, "sub": false}, {"t": "New bed", "done": false, "sub": false}, {"t": "Fix my old car", "done": false, "sub": false}, {"t": "Art assets", "done": false, "sub": false}, {"t": "NFT", "done": false, "sub": true}, {"t": "New tires for my car and detailing", "done": false, "sub": false}, {"t": "Bidding on and winning academies gov bids", "done": false, "sub": false}]}, {"id": "manifest", "name": "Manifestations", "kind": "post", "items": []}, {"id": "captions", "name": "Captions and T-shirts", "kind": "post", "items": [{"t": "If I have to bring it up sorry it means nothing to me.", "done": false, "sub": false}, {"t": "People will really test your patience then blame you for not loving them unconditionally", "done": false, "sub": false}]}, {"id": "clothes", "name": "Clothes I need", "kind": "check", "items": [{"t": "Long sleeve", "done": false, "sub": false}, {"t": "Mesh bra", "done": false, "sub": false}, {"t": "Stores", "done": false, "sub": false}, {"t": "TJ Maxx", "done": false, "sub": true}, {"t": "Cotton On", "done": false, "sub": true}, {"t": "Old Navy", "done": false, "sub": true}, {"t": "The vibe", "done": false, "sub": false}, {"t": "More shimmer", "done": false, "sub": true}, {"t": "More sequins", "done": false, "sub": true}, {"t": "More silver", "done": false, "sub": true}]}, {"id": "grocery", "name": "Grocery", "kind": "check", "items": [{"t": "Soap for bathrooms and kitchen", "done": false, "sub": false}, {"t": "Grapes", "done": false, "sub": false}, {"t": "Apples", "done": false, "sub": false}, {"t": "Oranges", "done": false, "sub": false}, {"t": "Juice", "done": false, "sub": false}]}]};
const KEY='gabby-p-dashboard',BLOG='gabbypoux',$=id=>document.getElementById(id);
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props){if(k in e)e[k]=props[k];else e.setAttribute(k,props[k])}e.append(...kids);return e};
const stamp=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>stamp(new Date());
const copy=o=>JSON.parse(JSON.stringify(o));

const THEMES={leopard:['Leopard','#e0b27c'],y2k:['Y2K','#4f8fd6'],planner:['Planner','#f8f0df'],scrapbook:['Scrapbook','#b7ab9c']};
/* Earlier default names had emojis; show the clean ones */
const OLD={"💖 Today's to-do":"Today's to-do","💸 Things I want money for":"Things I want money for","✨ Manifestations":"Manifestations","💬 Captions and T-shirts":"Captions and T-shirts","👗 Clothes I need":"Clothes I need","🛒 Grocery":"Grocery"};
/* Amazon Music: turns a share link or embed code into Amazon's own player address */
function amazon(v){
  if(typeof v!=='string')return '';
  const m=v.replace(/&amp;/g,'&').match(/https:\/\/music\.amazon\.[a-z.]{2,6}\/[^\s"'<>]+/i);if(!m)return '';
  try{
    const u=new URL(m[0]);if(u.pathname.startsWith('/embed/'))return u.href;
    const track=u.searchParams.get('trackAsin'),p=u.pathname.match(/\/(?:albums|playlists|user-playlists|tracks|artists)\/([\w-]+)/);
    const id=track&&/^\w+$/.test(track)?track:p&&p[1];if(!id)return '';
    return u.origin+'/embed/'+id+(u.hostname==='music.amazon.com'?'?marketplaceId=ATVPDKIKX0DER&musicTerritory=US':'');
  }catch(e){return ''}
}
function clean(o){
  if(!o||typeof o!=='object')return null;
  const items=a=>a.filter(x=>x&&typeof x.t==='string').slice(0,1000).map(x=>({t:x.t.slice(0,2000),done:!!x.done,sub:!!x.sub}));
  if(Array.isArray(o.tasks)){const s=copy(SEED);s.lists.find(l=>l.id==='todo').items=items(o.tasks);s.day=String(o.day||today());s.full=Array.isArray(o.full)?o.full.map(String):[];return clean(s)}
  if(!Array.isArray(o.lists))return null;
  const seen=new Set(['tumblr']);
  return {day:String(o.day||today()),full:(Array.isArray(o.full)?o.full:[]).map(String).slice(-800),
    learn:Object.assign(Object.create(null),o.learn&&typeof o.learn==='object'?o.learn:{}),key:typeof o.key==='string'?o.key:'',still:o.still,theme:THEMES[o.theme]?o.theme:'leopard',seeded:!!o.seeded,
    lessons:(Array.isArray(o.lessons)?o.lessons:[]).filter(x=>x&&typeof x.name==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&/^\d\d:\d\d$/.test(x.start)).slice(0,300).map(x=>({name:x.name.slice(0,80),place:String(x.place||'').slice(0,120),date:x.date,start:x.start,end:/^\d\d:\d\d$/.test(x.end)?x.end:'',weekly:!!x.weekly})),music:amazon(o.music),
    lists:o.lists.filter(l=>l&&Array.isArray(l.items)).map(l=>{let id=String(l.id||'');if(!id||seen.has(id))id='l'+Math.random().toString(36).slice(2,9);seen.add(id);
      return {id,name:(OLD[l.name]||String(l.name||'My list')).slice(0,60),kind:l.kind==='post'?'post':'check',items:items(l.items)}})};
}
function read(){try{return clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){return null}}
let state=read()||clean(copy(SEED)),openId=null,toastTimer;
const list=id=>state.lists.find(l=>l.id===id);
/* One time only: fill lists that are still empty with Gabby's starter items */
if(!state.seeded){for(const s of clean(copy(SEED)).lists){const l=list(s.id);if(l&&!l.items.length)l.items=s.items}state.seeded=true;save()}
function save(){
  const l=list('todo');state.full=state.full.filter(d=>d!==state.day);
  if(l&&l.items.length&&l.items.every(x=>x.done))state.full.push(state.day);
  try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
}
function rollover(){if(state.day!==today()){state.day=today();const l=list('todo');if(l)l.items.forEach(x=>x.done=false);save()}}
function streak(){
  const d=new Date();d.setHours(12,0,0,0);let n=0;
  if(!state.full.includes(stamp(d)))d.setDate(d.getDate()-1);
  while(state.full.includes(stamp(d))){n++;d.setDate(d.getDate()-1)}return n;
}

/* Lessons: "Lesson: every Tuesday 5pm-6pm Hannah @ Park from 1/5/2027" or "Lesson: 12/29 noon Kim" */
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const noon=s=>new Date(s+'T12:00:00'),plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
function readDate(s){
  const m=s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);if(!m)return '';
  const y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):new Date().getFullYear();let d=new Date(y,m[1]-1,+m[2],12);
  if(d.getMonth()!==m[1]-1)return '';if(!m[3]&&d<plus(new Date(),-60))d=new Date(y+1,m[1]-1,+m[2],12);return stamp(d);
}
function readTime(s,like){
  if(/^noon$/i.test(s))return '12:00';const m=s.match(/^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i);if(!m||+m[1]>23||+(m[2]||0)>59)return '';
  let h=+m[1],p=(m[3]||like||'').toLowerCase();if(p&&h<=12)h=h%12+(p==='pm'?12:0);else if(!p&&h<8)h+=12;return String(h).padStart(2,'0')+':'+(m[2]||'00');
}
function readLesson(s){
  const T='noon|\\d{1,2}(?::\\d\\d)?\\s*(?:am|pm)?';
  const m=s.match(new RegExp('^(every\\s+)?([a-z]+|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\s+(?:at\\s+)?('+T+')(?:\\s*(?:-|–|to)\\s*('+T+'))?\\s+(.+)$','i'));if(!m)return null;
  let rest=m[5],from='',place='';
  rest=rest.replace(/\s+from\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*$/i,(_,d)=>{from=readDate(d);return ''}).replace(/\s*@\s*(.+)$/,(_,p)=>{place=p.trim();return ''});
  let date=readDate(m[2]);
  if(!date){const w=m[2].toLowerCase(),b=from?noon(from):noon(today());
    if(w==='today'||w==='tomorrow')date=stamp(plus(b,w==='today'?0:1));
    else{const k=w.length>2?DAYS.findIndex(d=>d.toLowerCase().startsWith(w)):-1;if(k<0)return null;date=stamp(plus(b,(k-b.getDay()+7)%7))}}
  const pm=(m[4]||'').match(/am|pm/i),start=readTime(m[3],pm&&pm[0]),end=m[4]?readTime(m[4]):'';
  return start&&rest.trim()?{name:rest.trim(),place,date,start,end,weekly:!!m[1]}:null;
}
const lessonsOn=day=>state.lessons.filter(x=>x.date===day||x.weekly&&x.date<day&&noon(x.date).getDay()===noon(day).getDay()).sort((a,b)=>a.start<b.start?-1:1);
const clock=s=>{const[h,m]=s.split(':');return (h%12||12)+(m==='00'?'':':'+m)+(h<12?' AM':' PM')};
const dayName=d=>d===today()?'Today':d===stamp(plus(noon(today()),1))?'Tomorrow':noon(d).toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
const lessonLine=x=>el('div',{className:'lesson'},el('b',{textContent:clock(x.start)}),el('span',{},x.name,...(x.place?[el('small',{textContent:x.place})]:[])));
function addLessons(text){
  let n=0;const bad=[],rest=[];
  for(const line of text.split(/\n+/).map(s=>s.trim()).filter(Boolean)){
    if(/^lessons? update$/i.test(line)){state.lessons=[];continue}
    const m=line.match(/^lessons?:\s*(.+)$/i);if(!m){rest.push(line);continue}
    const l=readLesson(m[1]);if(!l){bad.push(line);continue}
    if(!state.lessons.some(x=>x.name===l.name&&x.date===l.date&&x.start===l.start))state.lessons.push(l);n++;
  }
  return{n,bad,rest};
}
function openLessons(){
  openId='lessons';const inp=el('input',{type:'text',placeholder:'every Tuesday 5pm-6pm Hannah','aria-label':'Add a lesson'}),err=el('p',{role:'status'});
  const add=el('form',{className:'addrow'},inp,el('button',{className:'dark',textContent:'Add'}));
  add.onsubmit=e=>{e.preventDefault();const l=readLesson(inp.value.trim());if(!l){err.textContent='Write it like: every Tuesday 5pm-6pm Hannah, or 1/6 4:30pm Hannah';return}state.lessons.push(l);save();openLessons()};
  const out=[];
  for(let i=0;i<28;i++){const d=stamp(plus(noon(today()),i)),a=lessonsOn(d);if(!a.length)continue;
    out.push(el('h3',{textContent:dayName(d)}),...a.map(x=>{const r=lessonLine(x);if(x.end)r.querySelector('b').textContent=clock(x.start)+' to '+clock(x.end);
      r.append(el('button',{textContent:'Remove','aria-label':'Remove '+x.name,onclick:()=>{if(x.weekly&&!confirm('Remove '+x.name+' from every week?'))return;const old=state.lessons;state.lessons=old.filter(y=>y!==x);save();openLessons();toast('Removed',el('button',{textContent:'Undo',onclick:()=>{state.lessons=old;save();if(openId==='lessons')openLessons();else render();$('toast').hidden=true}}))}}));return r}))}
  if(!out.length)out.push(el('p',{textContent:'No lessons in the next four weeks.'}));
  show(el('div',{textContent:'Lessons'}),add,err,...out);
}

/* Sorting: rules, plus words learned whenever Gabby moves something */
const RULES=[
 ['manifest',/^(i am|i'm|im|i will|i have|i attract|i deserve|i get to|my life is|universe|thank you)\b|manifest|affirm|abundan/i,5],
 ['captions',/caption|t-?shirt|tshirt|slogan|quote|^["“]/i,6],
 ['grocery',/grocer|soap|fruit|grape|apples?\b|orange|juic|milk|eggs?\b|bread|cheese|chicken|beef|salmon|fish|rice|pasta|cereal|yogurt|butter|sugar|flour|coffee|tea\b|water bottles|snack|chips|banana|berr(y|ies)|lemon|lime|avocado|lettuce|spinach|tomato|potato|onion|garlic|pepper|sauce|oil\b(?! change)|seasoning|detergent|bleach|paper towel|toilet paper|trash bags|sponge|dish|shampoo|toothpaste|frozen|ice cream/i,3],
 ['clothes',/clothes|outfit|dress(es)?\b|skirt|shirt|\btops?\b|\bbra\b|panties|jeans|pants|legging|shorts|jacket|coat|hoodie|sweater|sleeve|heels|shoes|sneaker|boots|purse|\bbag\b|jewel|earring|necklace|sequin|shimmer|mesh|lace\b|bodysuit|swimsuit|bikini|socks/i,4],
 ['clothes',/tj ?maxx|cotton on|old navy|\bzara\b|h&m|fashion nova|marshalls|\bross\b|thrift/i,4,/store/i],
 ['money',/\btrip|travel|vacation|flight|airbnb|hotel|iceland|jamaica|passport|cruise/i,4,/trip/i],
 ['money',/\baudi\b|\bamg\b|porsche|mercedes|\bbmw\b|range rover|tesla|\blexus\b/i,4,/nice car/i],
 ['money',/\$|\b\d+k\b|\bfund\b|save (up )?for|afford|pay off|debt|\birs\b|\bloan|\bnft|\bcar\b|\btires?\b|detailing|furniture|\bbed\b|laptop|invest|\bbid(s|ding)?\b|nice dinner|\bi want\b/i,3],
 ['todo',/^(call|email|text|post|send|schedule|book|clean|wash|finish|submit|go to|pick up|drop off|make|film|edit|record|write|read|study|workout|work out|drink|take|remember|remind|check|cancel|renew|apply|reply|pay)\b|appointment|\btoday\b|\btomorrow\b|deadline/i,3.5]
];
const STOP=new Set('the and for with that this from have need want get buy some new more into your you are was will just'.split(' '));
const words=t=>(t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(w=>!STOP.has(w));
function sortThought(text){
  const m=text.match(/^([^:]{2,40}):\s*(\S[\s\S]*)$/);
  if(m){const w=words(m[1]);const l=state.lists.find(l=>w.some(a=>words(l.name).some(b=>a===b||(a.length>3&&(b.startsWith(a)||a.startsWith(b))))));if(l)return{id:l.id,text:m[2]}}
  const score={},head={},ws=words(text);
  for(const[id,re,n,h]of RULES)if(list(id)&&re.test(text)){score[id]=(score[id]||0)+n;if(h)head[id]=h}
  for(const l of state.lists){
    const nameW=words(l.name),itemW=new Set(l.items.flatMap(x=>words(x.t)));
    for(const w of ws){if(nameW.includes(w))score[l.id]=(score[l.id]||0)+3;if(itemW.has(w))score[l.id]=(score[l.id]||0)+.8;if(state.learn[w]===l.id)score[l.id]=(score[l.id]||0)+5}
  }
  const best=Object.entries(score).sort((a,b)=>b[1]-a[1])[0];
  let id=best&&best[1]>=1.5?best[0]:null;
  if(!id)id=text.split(/\s+/).length>=8&&list('captions')?'captions':list('todo')?'todo':state.lists[0]&&state.lists[0].id;
  return{id,text,head:head[id]};
}
function insert(id,t,head){
  const l=list(id),it={t,done:false,sub:false};
  if(l.kind==='post')l.items.unshift(it);
  else{const h=head?l.items.findIndex(x=>!x.sub&&head.test(x.t)):-1;
    if(h>=0){it.sub=true;l.items.splice(h+block(l,h),0,it)}else l.items.push(it)}
  return it;
}
function block(l,i){let n=1;if(!l.items[i].sub)while(l.items[i+n]&&l.items[i+n].sub)n++;return n}
function capture(raw){
  if(/^lessons?(:| update$)/im.test(raw)){
    const a=addLessons(raw);save();render();
    if(a.rest.length)capture(a.rest.join('\n'));
    toast(a.bad.length?"Couldn't read: "+a.bad[0]+'. Try: Lesson: every Tuesday 5pm-6pm Hannah':a.n===1?'Lesson added':a.n+' lessons added');return;
  }
  if(!state.lists.length)state.lists.push({id:'todo',name:"Today's to-do",kind:'check',items:[]});
  const added=[];
  for(const line of raw.split(/\n+/).map(s=>s.trim()).filter(Boolean)){
    const s=sortThought(line);let parts=[s.text];
    if((s.id==='grocery'||s.id==='clothes')&&s.text.includes(','))parts=s.text.split(/,\s*(?:and\s+)?/);
    if(s.id==='grocery')parts=parts.map(p=>p.replace(/^(i )?(need to |need |want to )?(buy|get|pick up|need)\s+(some )?/i,''));
    for(let p of parts){p=p.trim();if(p){p=p[0].toUpperCase()+p.slice(1);added.push({id:s.id,it:insert(s.id,p,s.head)})}}
  }
  if(!added.length)return;
  save();render();
  const ids=[...new Set(added.map(a=>a.id))];
  if(ids.length>1){toast('Sorted into '+ids.map(i=>list(i).name).join(', '));return}
  const sel=el('select',{'aria-label':'Move to another list'},el('option',{value:'',textContent:'Move to…'}),...state.lists.filter(l=>l.id!==ids[0]).map(l=>el('option',{value:l.id,textContent:l.name})));
  sel.onchange=()=>{const to=sel.value;if(!to)return;
    for(const a of added){const l=list(a.id),i=l?l.items.indexOf(a.it):-1;if(i<0)continue;l.items.splice(i,1);a.it.sub=false;const d=list(to);d.kind==='post'?d.items.unshift(a.it):d.items.push(a.it);teach(a.it.t,to)}
    save();render();toast('Moved to '+list(to).name+". I'll remember that.")};
  toast('Added to '+list(ids[0]).name,sel);
}
function teach(t,id){words(t).slice(0,8).forEach(w=>state.learn[w]=id)}
function toast(text,extra){
  clearTimeout(toastTimer);const host=$('toast');
  if($('dlg').open)$('dlg').append(host);else $('dock').prepend(host);
  host.replaceChildren(el('span',{textContent:text}),...(extra?[extra]:[]));host.hidden=false;
  toastTimer=setTimeout(function hide(){if(host.contains(document.activeElement)){toastTimer=setTimeout(hide,3000);return}host.hidden=true},extra?9000:4000);
}

/* Floating board */
const cols=()=>innerWidth<640?1:innerWidth<1000?2:3;
const TONES=['pink','cream','black','cream','black','pink','black','pink','cream'];
function floatWin(name,num,body,i,open){
  const win=el('article',{className:'win '+TONES[i%9]},el('div',{className:'head'},el('button',{textContent:name,'aria-label':'Open '+name}),...(num?[el('div',{className:'num',textContent:num})]:[])),body);
  win.style.animationDelay=-((performance.now()/1000+i*1.1)%7)+'s';
  win.onclick=e=>{if(!e.target.closest('input'))open()};
  return el('div',{className:'slot'},win);
}
function render(){
  rollover();
  const focus=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.k:null;
  $('date').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const h=new Date().getHours();$('hello').textContent='Good '+(h<12?'morning':h<18?'afternoon':'evening')+', Gabby';
  const n=cols(),cards=[];
  const now=lessonsOn(today()),lb=el('div',{className:'body'});
  if(now.length)$('hello').textContent+='. '+(now.length===1?'1 lesson':now.length+' lessons')+' today.';
  if(state.lessons.length){
    lb.append(el('h3',{textContent:'Today'}),...(now.length?now.map(lessonLine):[el('p',{className:'none',textContent:'No lessons today.'})]));
    let left=4;for(let i=1;i<28&&left>0;i++){const d=stamp(plus(noon(today()),i)),a=lessonsOn(d);if(a.length){lb.append(el('h3',{textContent:dayName(d)}),...a.map(lessonLine));left-=a.length}}
  }else lb.append(el('p',{className:'none',textContent:'Nothing here yet. Tap to add.'}));
  cards.push(floatWin('Lessons',now.length?String(now.length):'',lb,0,openLessons));
  state.lists.forEach((l,i)=>{
    const body=el('div',{className:'body'}),done=l.items.filter(x=>x.done).length;
    if(l.id==='todo'&&l.items.length){const f=el('i');f.style.width=done/l.items.length*100+'%';body.append(el('div',{className:'bar'},f))}
    const max=l.kind==='post'?2:n===1?5:8;
    l.items.slice(0,max).forEach((x,j)=>{
      if(l.kind==='post'){body.append(el('div',{className:'quote',textContent:x.t.length>140?x.t.slice(0,140)+'…':x.t}));return}
      const c=el('input',{type:'checkbox',checked:x.done,'aria-label':x.t});c.dataset.k=l.id+j;
      c.onchange=()=>{const was=state.day;rollover();if(was===state.day)x.done=c.checked;save();render()};
      body.append(el('div',{className:'line'+(x.sub?' sub':'')+(x.done?' off':'')},c,el('span',{textContent:x.t})));
    });
    if(l.items.length>max)body.append(el('p',{className:'more',textContent:'+ '+(l.items.length-max)+' more'}));
    if(!l.items.length)body.append(el('p',{className:'none',textContent:l.id==='manifest'?'Tap to write your first manifestation.':'Nothing here yet. Tap to add.'}));
    const s=streak(),num=l.kind==='post'?String(l.items.length):done+'/'+l.items.length+(l.id==='todo'&&s?' · '+s+(s===1?' day':' days'):'');
    cards.push(floatWin(l.name,num,body,i+1,()=>openList(l.id)));
  });
  const tb=el('div',{className:'body'}),pics=feeds.posts.items.filter(p=>p.img).slice(0,6);
  if(pics.length)tb.append(el('div',{className:'mosaic'},...pics.map(p=>el('img',{src:p.thumb,alt:'',loading:'lazy',draggable:false}))));
  else tb.append(el('p',{className:'none',textContent:feeds.posts.error?"Tumblr didn't load. Tap to try again.":feeds.posts.loaded?'No picture posts yet.':'Loading your Tumblr…'}));
  cards.push(floatWin('My Tumblr','',tb,state.lists.length+1,()=>openTumblr('posts')));
  document.querySelectorAll('#board .slot:not(#insta)').forEach(s=>s.remove());$('insta').before(...cards); /* the Instagram box stays put so it doesn't reload */
  if(focus){const f=document.querySelector(`[data-k="${CSS.escape(focus)}"]`);if(f)f.focus({preventScroll:true})}
}

/* Opened window */
function show(title,...content){
  const d=$('dlg'),top=d.querySelector('.pane')?d.querySelector('.pane').scrollTop:0,same=d.open;
  const pane=el('div',{className:'pane'},...content);
  if($('toast').parentNode===d)$('dock').prepend($('toast'));
  d.replaceChildren(el('div',{className:'top'},title,el('button',{textContent:'Done',onclick:()=>d.close()})),pane);
  if(!same){d.tabIndex=-1;d.showModal();d.focus();document.body.classList.add('locked')}else pane.scrollTop=top;
  pane.querySelectorAll('.row textarea').forEach(grow);return pane;
}
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close()};
$('dlg').onclose=()=>{
  const l=list(openId);if(l){l.items=l.items.filter(x=>x.t.trim());if(!l.name.trim())l.name='My list'}
  openId=null;document.body.classList.remove('locked');$('dock').prepend($('toast'));save();render();
};
function openList(id,focusItem){
  const l=list(id);if(!l)return;openId=id;
  const redo=f=>{save();openList(id,f)};
  const name=el('input',{type:'text',value:l.name,maxLength:60,'aria-label':'List name'});name.oninput=()=>{l.name=name.value;save()};
  const inp=el('input',{type:'text',placeholder:id==='manifest'?'I am…':l.kind==='post'?'Write a new one':'Add to this list','aria-label':'Add to this list',maxLength:2000});
  const add=el('form',{className:'addrow'},inp,el('button',{className:'dark',textContent:l.kind==='post'?'Post':'Add'}));
  add.onsubmit=e=>{e.preventDefault();const t=inp.value.trim();if(!t){inp.focus();return}insert(id,t);redo('add')};
  let focusBox=null;
  const rows=l.items.map((x,i)=>{
    const c=el('input',{type:'checkbox',checked:x.done,'aria-label':'Done: '+x.t}),t=el('textarea',{rows:1,value:x.t,maxLength:2000,'aria-label':'Edit item'});
    const r=el('div',{className:'row'+(x.sub?' sub':'')+(l.kind==='post'?' post':'')+(x.done&&l.kind!=='post'?' off':'')});
    c.onchange=()=>{x.done=c.checked;if(l.kind!=='post')r.classList.toggle('off',x.done);save()};
    t.oninput=()=>{x.t=t.value.replace(/\n/g,' ');grow(t);save()};
    t.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();const it={t:'',done:false,sub:x.sub};l.items.splice(i+1,0,it);redo(it)}
      if(e.key==='Backspace'&&!t.value){e.preventDefault();l.items.splice(i,1);redo(l.items[Math.max(0,i-1)])}
    };
    const act={
      copy:['Copy text',()=>navigator.clipboard.writeText(x.t).then(()=>toast('Copied'),()=>toast("Copying isn't allowed here. Select the text instead."))],
      under:['Add something under this',()=>{const it={t:'',done:false,sub:true};l.items.splice(i+block(l,i),0,it);redo(it)}],
      sub:[x.sub?'Make it a main item':'Tuck under the item above',()=>{x.sub=!x.sub;redo()}],
      up:['Move up',()=>{const n=block(l,i);let to=i-1;if(!x.sub)while(to>0&&l.items[to].sub)to--;l.items.splice(to,0,...l.items.splice(i,n));redo()}],
      del:['Delete',()=>{const gone=l.items.splice(i,block(l,i));redo();toast('Deleted',el('button',{textContent:'Undo',onclick:()=>{const now=list(id);if(now){now.items.splice(i,0,...gone);save();if(openId===id)openList(id);else render()}$('toast').hidden=true}}))}]
    };
    if(l.kind==='post'){delete act.under;delete act.sub}else{delete act.copy;if(x.sub)delete act.under;if(!i)delete act.sub}
    if(!i)delete act.up;
    const m=el('select',{'aria-label':'Options for '+(x.t||'new item')},el('option',{value:'',textContent:'⋯'}),...Object.entries(act).map(([k,a])=>el('option',{value:k,textContent:a[0]})),
      ...state.lists.filter(o=>o!==l).map(o=>el('option',{value:'>'+o.id,textContent:'Move to '+o.name})));
    m.onchange=()=>{const v=m.value;m.value='';if(v[0]==='>'){const o=list(v.slice(1)),b=l.items.splice(i,block(l,i));b[0].sub=false;o.kind==='post'?o.items.unshift(...b):o.items.push(...b);teach(x.t,o.id);redo();toast('Moved to '+o.name)}else if(act[v])act[v][1]()};
    r.append(c,t,m);if(x===focusItem)focusBox=t;return r;
  });
  const foot=el('div',{className:'foot'});
  if(l.items.some(x=>x.done)&&l.id!=='todo')foot.append(el('button',{textContent:'Clear checked',onclick:()=>{const old=l.items;l.items=l.items.filter(x=>!x.done);redo();toast('Cleared',el('button',{textContent:'Undo',onclick:()=>{l.items=old;save();if(openId===id)openList(id);else render();$('toast').hidden=true}}))}}));
  foot.append(el('button',{textContent:'Delete this list',onclick:()=>{if(confirm('Delete "'+l.name+'" and everything in it?')){state.lists=state.lists.filter(o=>o!==l);$('dlg').close()}}}));
  show(name,add,...rows,foot);
  if(focusBox)focusBox.focus();
  if(focusItem==='add')add.querySelector('input').focus();
  if(focusItem==='name'){name.focus();name.select()}
}

/* Tumblr: posts load publicly, likes need her own free API key */
const feeds={posts:{items:[],start:0},likes:{items:[],start:0}};
const web=u=>typeof u==='string'&&u.startsWith('https://')?u:'';
function parse(html,url,photo){
  const d=new DOMParser().parseFromString(html||'','text/html'),i=d.querySelector('img');
  let img=web(photo)||web(i&&i.getAttribute('src')),thumb=img;
  if(!photo&&i){const m=(i.getAttribute('srcset')||'').split(/,\s+/).map(s=>s.trim().split(/\s+/)).find(s=>parseInt(s[1])>=250);if(m&&web(m[0]))thumb=m[0]}
  d.querySelectorAll('a.tumblr_blog,script,style').forEach(a=>a.remove());
  return{img,thumb,url:web(url)||'https://'+BLOG+'.tumblr.com/',text:d.body.textContent.replace(/^[\s:]+/,'').replace(/\s+/g,' ').trim().slice(0,240)};
}
function script(src){return new Promise((ok,no)=>{const s=el('script',{src});const t=setTimeout(()=>{s.remove();no()},15000);s.onload=()=>{clearTimeout(t);s.remove();ok()};s.onerror=()=>{clearTimeout(t);s.remove();no()};document.head.append(s)})}
async function load(kind){
  const f=feeds[kind];if(f.busy)return;f.busy=true;f.error=false;
  try{
    if(kind==='posts'){
      window.tumblr_api_read=null;await script(`https://${BLOG}.tumblr.com/api/read/json?num=20&start=${f.start}`);
      const r=window.tumblr_api_read;if(!r||!Array.isArray(r.posts))throw 0;
      f.items.push(...r.posts.map(p=>parse([p['regular-title'],p['regular-body'],p['photo-caption'],p['quote-text'],p['link-text'],p['video-caption'],p['audio-caption']].filter(Boolean).join(' '),p.url,p['photo-url-500'])));
      f.start+=r.posts.length;f.end=!r.posts.length||f.start>=+r['posts-total'];
    }else{
      let r=null;window.gabbyLikes=x=>r=x;
      await script(`https://api.tumblr.com/v2/blog/${BLOG}.tumblr.com/likes?limit=20&offset=${f.start}&api_key=${encodeURIComponent(state.key)}&jsonp=gabbyLikes`);
      const a=r&&r.response&&r.response.liked_posts;if(!Array.isArray(a))throw 0;
      f.items.push(...a.map(p=>parse([p.title,p.body,p.caption,p.text].filter(Boolean).join(' '),p.post_url,p.photos&&p.photos[0]&&p.photos[0].original_size&&p.photos[0].original_size.url)));
      f.start+=a.length;f.end=!a.length;
    }
    f.loaded=true;
  }catch(e){f.error=true}
  f.busy=false;if(openId==='tumblr:'+kind)openTumblr(kind);else if(!$('dlg').open)render();
}
function openTumblr(kind){
  openId='tumblr:'+kind;const f=feeds[kind],out=[];
  const b=(k,t)=>el('button',{textContent:t,'aria-pressed':String(k===kind),onclick:()=>openTumblr(k)});
  out.push(el('div',{className:'seg'},b('posts','My posts'),b('likes','My likes')));
  const ready=kind==='posts'||state.key;
  if(ready&&!f.loaded&&!f.busy&&!f.error)load(kind);
  if(!ready||(kind==='likes'&&f.error)){
    const k=el('input',{type:'text',id:'tkey',className:'box',autocomplete:'off',value:state.key});
    const go=el('form',{},el('label',{htmlFor:'tkey',textContent:'Tumblr API key'}),k,el('div',{className:'foot'},el('button',{className:'dark',textContent:'Show my likes'})));
    go.onsubmit=e=>{e.preventDefault();state.key=k.value.trim();save();Object.assign(f,{items:[],start:0,loaded:false,error:false});openTumblr('likes')};
    out.push(el('p',{textContent:f.error?"Your likes didn't load. Check the key, and that your likes are public in Tumblr's settings.":'Tumblr keeps likes behind a login. To show them here:'}),
      el('ol',{},el('li',{textContent:'In your Tumblr blog settings, make your likes public.'}),el('li',{},'Register a free app at ',el('a',{href:'https://www.tumblr.com/oauth/apps',target:'_blank',rel:'noopener',textContent:'Tumblr apps'}),' and copy its OAuth consumer key. Not the secret key.'),el('li',{textContent:'Paste it below. It stays on this device.'})),go,
      el('p',{},el('a',{href:'https://www.tumblr.com/likes',target:'_blank',rel:'noopener',textContent:'Open my likes on Tumblr'})));
  }else{
    if(f.items.length)out.push(el('div',{className:'feed'},...f.items.map(p=>{const a=el('a',{href:p.url,target:'_blank',rel:'noopener'});if(p.img)a.append(el('img',{src:p.img,alt:p.text?'':'Tumblr picture post',loading:'lazy'}));if(p.text||!p.img)a.append(el('p',{textContent:p.text||'View post'}));return a})));
    if(f.busy)out.push(el('p',{textContent:'Loading…'}));
    else if(f.error)out.push(el('p',{textContent:"Tumblr didn't load. Check your connection or any ad blocker."}),el('button',{className:'dark',textContent:'Try again',onclick:()=>{load(kind);openTumblr(kind)}}));
    else if(!f.items.length)out.push(el('p',{textContent:'Nothing here yet.'}));
    else if(!f.end)out.push(el('button',{className:'dark',textContent:'Load more',onclick:()=>{load(kind);openTumblr(kind)}}));
  }
  show(el('a',{href:'https://'+BLOG+'.tumblr.com/',target:'_blank',rel:'noopener',textContent:BLOG}),...out);
}

function applyTheme(){document.body.dataset.theme=state.theme;document.querySelector('meta[name=theme-color]').content=THEMES[state.theme][1]}
function openThemes(){
  openId='themes';
  show(el('div',{textContent:'Pick a theme'}),el('div',{className:'themes'},...Object.entries(THEMES).map(([k,v])=>el('button',{'aria-pressed':String(state.theme===k),onclick:()=>{state.theme=k;applyTheme();save();openThemes()}},el('span',{className:'swatch sw-'+k}),v[0]))));
}
$('theme').onclick=openThemes;
function openSettings(){
  openId='settings';const box=el('textarea',{className:'box',rows:4,id:'code'}),msg=el('p',{role:'status'});
  const get=el('button',{textContent:'Get my code',onclick:async()=>{
    const o=copy(state);delete o.key;const by=new TextEncoder().encode(JSON.stringify(o));let s='';by.forEach(b=>s+=String.fromCharCode(b));box.value=btoa(s);box.select();
    try{await navigator.clipboard.writeText(box.value);msg.textContent='Copied! Paste it on your other device or website.'}catch(e){msg.textContent='Copy the code in the box above.'}}});
  const put=el('button',{className:'dark',textContent:'Load code',onclick:()=>{
    let o=null;try{o=clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(box.value.trim()),c=>c.charCodeAt(0)))))}catch(e){}
    if(!o){msg.textContent="That code didn't work. Copy the whole code and try again.";return}
    if(!confirm('Replace the lists on this device with the ones in this code?'))return;
    o.key=state.key;o.seeded=true;state=o;save();applyTheme();$('dlg').close();toast('Your lists are loaded')}});
  show(el('div',{textContent:'Move my lists'}),el('p',{textContent:'Get your code here, then paste it into this same box on your other device or website and load it. Keep the code private, because it holds everything in your lists.'}),el('label',{htmlFor:'code',textContent:'Your code'}),box,el('div',{className:'foot'},get,put),msg);
}

/* The player lives outside the board so music keeps going while lists change */
let playing='';
function drawMusic(edit){
  if(state.music!==playing){playing=state.music;$('frame').replaceChildren(...(playing?[el('iframe',{src:playing,title:'Amazon Music player',allow:'autoplay; encrypted-media; fullscreen'})]:[]))}
  $('musicform').hidden=!!state.music&&!edit;$('musicfoot').hidden=!state.music||!!edit;
}
function music(open){$('player').classList.toggle('away',!open);$('player').inert=!open;$('music').setAttribute('aria-expanded',open);if(open)drawMusic();else $('music').focus()}
$('music').onclick=()=>music($('player').classList.contains('away'));
$('hidemusic').onclick=()=>music(false);
$('changemusic').onclick=()=>{drawMusic(true);$('musiclink').value='';$('musiclink').focus()};
$('openmusic').onclick=()=>window.open('https://music.amazon.com/','_blank','noopener');
$('musiclink').oninput=()=>$('err').textContent='';
$('musicform').onsubmit=e=>{e.preventDefault();const u=amazon($('musiclink').value.trim());if(!u){$('err').textContent='That needs to be a link to a playlist, album or song that starts with https://music.amazon.com';return}state.music=u;save();drawMusic()};

const T=$('thought');
T.oninput=()=>grow(T);
T.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('think').requestSubmit()}};
$('think').onsubmit=e=>{e.preventDefault();const v=T.value.trim();if(!v){T.focus();return}T.value='';grow(T);capture(v)};
$('newlist').onclick=()=>{const l={id:'l'+Date.now().toString(36),name:'New list',kind:'check',items:[]};state.lists.unshift(l);save();openList(l.id,'name')};
$('settings').onclick=openSettings;
if(typeof state.still!=='boolean')state.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion=()=>{document.body.classList.toggle('still',state.still);$('motion').textContent=state.still?'Float':'Pause floating'};
$('motion').onclick=()=>{state.still=!state.still;motion();save()};
let lastCols=cols();addEventListener('resize',()=>{if(cols()!==lastCols){lastCols=cols();if(!$('dlg').open)render()}});
addEventListener('storage',e=>{if(e.key===KEY&&!$('dlg').open){const s=read();if(s){state=s;render()}}});
const tick=()=>{if(!$('dlg').open&&state.day!==today())render()};
document.addEventListener('visibilitychange',tick);setInterval(tick,30000);
/* Calendar sync: an iPhone Shortcut opens the site with #lessons=<lines>. The part after # never leaves the browser. */
function syncFromLink(){
  const m=location.hash.match(/^#lessons=(.*)$/s);if(!m)return;
  let text='';try{text=decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){}
  history.replaceState(null,'',location.pathname+location.search);
  const old=state.lessons,d=new Date(),now=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const earlier=lessonsOn(today()).filter(x=>x.start<=now).map(x=>({...x,date:today(),weekly:false}));
  state.lessons=[];const a=addLessons(text);
  if(!a.n){state.lessons=old;toast("The calendar sync didn't find any lessons, so I kept what you had.");return}
  for(const x of earlier)if(!state.lessons.some(y=>y.date===x.date&&y.start===x.start))state.lessons.push(x);
  save();if($('dlg').open)$('dlg').close();render();toast(a.bad.length?a.n+' lessons synced, '+a.bad.length+" couldn't be read":a.n+' lessons synced from your calendar');
}
addEventListener('hashchange',syncFromLink);
{const q=new URLSearchParams(location.search).get('theme');if(q&&THEMES[q]){state.theme=q;save()}}
applyTheme();motion();render();syncFromLink();load('posts');
