'use strict';
/* Turns a spreadsheet (.xlsx, .csv, pasted rows) or a calendar file (.ics) into a list of clients.
   Everything is read on this device. Nothing is saved until the coach checks the list in the app (#add).

   Bring.file(file) and Bring.text(text) give {from:'sheet'|'calendar', items, unused:[column names not used]}
   item: {name, emails, contact, age, track, kind, rate, total, used, slots, extra, skip, log:[dates], sure}      */
const Bring=(()=>{
  const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
  const now=()=>iso(new Date()),plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  const MON='janfebmaraprmayjunjulaugsepoctnovdec',DOW=['SU','MO','TU','WE','TH','FR','SA'];
  const make=(y,m,d)=>{const x=new Date(y,m-1,d,12);return m>=1&&m<=12&&x.getMonth()===m-1?iso(x):''};
  /* no year written: the closest one, leaning to the past */
  const near=(m,d)=>{const y=new Date().getFullYear(),a=make(y,m,d);return a&&a>iso(plus(new Date(),60))?make(y-1,m,d):a};
  function date(v){
    v=String(v??'').trim();let m;
    if(/^\d{5}(\.\d+)?$/.test(v)&&+v>=40000&&+v<60000){const d=new Date(Math.floor(+v-25569)*864e5);return make(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate())}
    if(m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return make(+m[1],+m[2],+m[3]);
    if(m=v.match(/^(?:[a-z]{3,9},?\s+)?(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?(?=\D|$)/i))return m[3]?make(+m[3]<100?2000+ +m[3]:+m[3],+m[1],+m[2]):near(+m[1],+m[2]);
    if(m=v.match(/^(?:[a-z]{3,9},?\s+)?([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/i)){const k=MON.indexOf(m[1].toLowerCase());if(k>=0&&k%3===0)return m[3]?make(+m[3],k/3+1,+m[2]):near(k/3+1,+m[2])}
    return'';
  }
  function time(v){
    v=String(v??'').trim();let m;
    if(/^\d*\.\d+$/.test(v)){const t=Math.round((+v%1)*1440);return pad(Math.floor(t/60)%24)+':'+pad(t%60)}
    if(m=v.match(/(\d{1,2})(?::(\d\d))?(?::\d\d)?\s*([ap])\.?m?\b/i))return+m[1]<=12?pad(+m[1]%12+(/p/i.test(m[3])?12:0))+':'+(m[2]||'00'):'';
    if(m=v.match(/(?:^|\s)(\d{1,2}):(\d\d)/))return+m[1]<24&&+m[2]<60?pad(+m[1]<8?+m[1]+12:+m[1])+':'+m[2]:'';
    return'';
  }
  const days=v=>[...new Set((String(v??'').match(/\b(?:sun|mon|tue|wed|thu|fri|sat)/gi)||[]).map(x=>DOW.indexOf(x.slice(0,2).toUpperCase())))];
  const emails=v=>String(v??'').match(/[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]+/g)||[];
  const kind=v=>/semi|\bduo\b|two people/i.test(v)?'semi':/group|clinic|class/i.test(v)?'group':/privat|single|1.on.1|individual/i.test(v)?'private':'';
  const level=v=>/orange|red ball|green ball|\bkid/i.test(v)?'orange':/begin|novice|starter/i.test(v)?'beginner':/inter/i.test(v)?'intermediate':/adv|elite|tourn/i.test(v)?'advanced':'';
  const blank=name=>({name,emails:[],contact:'',age:'',track:'',kind:'',rate:{},total:0,used:0,slots:[],extra:[],skip:[],log:[],sure:true});

  /* ---------- spreadsheets ---------- */
  function cells(t){
    const top=t.split('\n').slice(0,10).join('\n'),n=c=>top.split(c).length,D=n('\t')>1?'\t':n(';')>n(',')?';':',',out=[[]];let q=false,c='';
    for(let i=0;i<t.length;i++){const x=t[i];
      if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
      else if(x==='"'&&!c.trim())q=true;
      else if(x===D){out[out.length-1].push(c);c=''}
      else if(x==='\n'||x==='\r'){if(x==='\r'&&t[i+1]==='\n')i++;out[out.length-1].push(c);c='';out.push([])}
      else c+=x}
    out[out.length-1].push(c);return out.map(r=>r.map(x=>x.trim()));
  }
  const NAME=/^(?:(?:client|player|student|full|athlete|member)(?:'?s)?\s*)?names?$|^(?:client|player|student|athlete|member)s?$/i;
  /* first match wins, so the order matters */
  const COL=[['first',/^first/i],['last',/^(?:last|sur|family)\s*name/i],['name',NAME],['email',/e-?mail|gmail/i],['contact',/parent|guardian|\bmom\b|\bdad\b|contact name/i],['age',/^age/i],['track',/level|skill/i],['utr',/\butr\b/i],['alta',/\balta\b/i],['ntrp',/ntrp/i],
    ['no',/birth|dob|phone|mobile|cell\b|zip|postal|address|city|price|cost|paid|amount|fee|expir|renew|joined|start|purchase date|due/i],
    ['left',/left|remain|balance/i],['used',/\bused\b|taken|completed|\bdone\b|attended/i],['total',/package|\bpack\b|total|purchased|bought/i],['kind',/type|format/i],
    ['mins',/length|duration|minutes/i],['court',/court|location|where|place/i],['day',/^(?:lesson\s*|week)?days?$|day of/i],['time',/time/i],['date',/date/i]];
  function table(rows){
    let h=-1;for(let i=0;i<Math.min(rows.length,20)&&h<0;i++)if(rows[i].some(c=>NAME.test(c)||/^first\s*name$/i.test(c)))h=i;
    const wide=Math.max(0,...rows.map(r=>r.length)),head=h<0?[]:rows[h],use=[],unused=[],body=rows.slice(h+1);
    for(let i=0;i<wide;i++){const t=(head[i]||'').trim();use[i]=(t&&COL.find(([k,re])=>re.test(t)&&(k==='no'||k==='date'||!use.includes(k)))||[])[0]||''}
    if(h<0)use[Math.max(0,use.findIndex((_,i)=>body.some(r=>/[a-z]{2}/i.test(r[i]||''))))]='name';
    const m=new Map();
    for(const r of body.slice(0,2000)){
      const g=k=>(r[use.indexOf(k)]||'').trim(),name=(use.includes('name')?g('name'):(g('first')+' '+g('last'))).replace(/\s+/g,' ').trim();
      if(!/\p{L}/u.test(name)||name.length>80||/@/.test(name)||/^(?:totals?|sum|average|notes?|example)\b/i.test(name))continue;
      const key=name.toLowerCase(),p=m.get(key)||blank(name);m.set(key,p);
      const int=k=>{const x=g(k).match(/\d+/);return x?+x[0]:null},got=(a,b)=>{if(!p[a]&&b)p[a]=b};
      got('contact',g('contact'));const age=int('age');if(age>=3&&age<=110)got('age',age);got('track',level(g('track')));got('kind',kind(g('kind')));
      for(const k of['utr','alta','ntrp'])if(g(k))p.rate[k]=g(k);
      r.forEach((c,i)=>{if(use[i]==='email'||h<0&&!use[i])for(const e of emails(c))if(!p.emails.includes(e.toLowerCase()))p.emails.push(e.toLowerCase())});
      /* "2 of 5" or "2/5" in one cell says both */
      const both=['used','total','left'].map(k=>[k,g(k).match(/^(\d+)\s*(?:of|\/)\s*(\d+)/)]).find(x=>x[1]);
      let t=both?+both[1][2]:int('total'),u=both?(both[0]==='left'?+both[1][2]-both[1][1]:+both[1][1]):int('used');const l=both?null:int('left');
      if(t===null&&l!==null)t=l+(u||0);if(u===null&&l!==null&&t!==null)u=t-l;
      if(t>0&&t<=500){p.total=t;p.used=Math.min(t,Math.max(0,u||0))}
      const tm=time(g('time'))||time(g('day')),mins=Math.min(240,Math.max(15,int('mins')||60)),spot={time:tm,mins:mins<=8?mins*60:mins,court:g('court')},D=[];
      if(tm)for(const d of days(g('day')))if(!p.slots.some(s=>s.day===d&&s.time===tm))p.slots.push({day:d,from:now(),...spot});
      r.forEach((c,i)=>{if(use[i]==='date'||!use[i]){const x=date(c);if(x){D.push([x,use[i]==='date'?tm||time(String(c).replace(/^\S*\d{1,2}[/.-]\d{1,2}\S*|^[a-z]+\.? \d+,? \d{4}/i,'')):'']);if(!use[i])use[i]='dates'}}else if(use[i]==='dates'){const x=date(c);if(x)D.push([x,''])}});
      for(const[x,t2]of D)if(x<now()){if(!p.log.includes(x))p.log.push(x)}else if(t2&&!p.extra.some(e=>e.date===x&&e.time===t2))p.extra.push({date:x,...spot,time:t2});
    }
    head.forEach((t,i)=>{if(t&&(use[i]==='no'||!use[i])&&body.some(r=>r[i]))unused.push(t)});
    return{from:'sheet',items:[...m.values()],unused:[...new Set(unused)],header:h>=0};
  }
  /* .xlsx is a zip of XML files, and browsers can already unpack those */
  async function unzip(buf,want){
    const v=new DataView(buf),out={};let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
    let p=v.getUint32(e+16,true);const dec=new TextDecoder();
    for(let n=v.getUint16(e+10,true);n--;){
      const how=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true),name=dec.decode(new Uint8Array(buf,p+46,nl));
      if(want.test(name)){const s=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),b=new Blob([buf.slice(s,s+size)]);
        out[name]=await(how===8?new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))):new Response(b)).text()}
      p+=46+nl+xl+cl}
    return out;
  }
  async function book(buf){
    const z=await unzip(buf,/^xl\/(?:sharedStrings|worksheets\/[^/]+)\.xml$|\.ics$/i),cal=Object.entries(z).filter(([n])=>/\.ics$/i.test(n));
    if(cal.length)return calendar(cal.map(x=>x[1]).join('\n'));
    const all=(x,t)=>[...x.getElementsByTagNameNS('*',t)],xml=t=>new DOMParser().parseFromString(t,'text/xml'),txt=x=>all(x,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
    const strs=z['xl/sharedStrings.xml']?all(xml(z['xl/sharedStrings.xml']),'si').map(txt):[];let best=null;
    for(const n of Object.keys(z).filter(n=>/worksheets/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
      const rows=all(xml(z[n]),'row').map(r=>{const o=[];all(r,'c').forEach((c,i)=>{const a=(c.getAttribute('r')||'').match(/^[A-Z]+/),k=a?[...a[0]].reduce((x,l)=>x*26+l.charCodeAt(0)-64,0)-1:i,t=c.getAttribute('t'),val=all(c,'v')[0]?.textContent||'';if(k<400)o[k]=t==='s'?strs[+val]||'':t==='inlineStr'?txt(c):t==='e'?'':val});return Array.from(o,x=>(x||'').trim())});
      const r=table(rows),s=(r.header?1e4:0)+r.items.length;if(r.items.length&&(!best||s>best.s))best={...r,s}}
    return best||{from:'sheet',items:[],unused:[]};
  }

  /* ---------- calendars ---------- */
  const TAUGHT=/\b(?:lessons?|private|semi|clinic|coaching|hitting)\b/i;
  const NOT=/\b(?:drinks|errands?|store|grocer\w*|airport|nap|travel|photo ?shoot|shoot|mechanic|therap\w+|massage|tax(?:es)?|loan|deposit|invoice|payment|dentist|doctor|dr|appt|appointment|meeting|meet|call|flight|hotel|trip|vacation|birthday|bday|party|dinner|lunch|brunch|breakfast|coffee|gym|workout|school|work|shift|pay ?days?|rent|bills?|due|babysit\w*|church|hair|nails|vet|movie|concert|wedding|interview|zoom|courts?|book|reminder|pick ?up|drop ?off|oil|car|tournament|match|holiday|day off|busy|blocked)\b/i;
  const EXTRA=/\b(?:semi[- ]?private|private|semi|group|tennis|lessons?|clinic|class|session|training|practice|coaching|coach|hitting|hit|with|for|client|make-?up|paid|confirmed|hrs?|hours?|mins?|minutes?|pack(?:age)?)\b|\bw\//gi;
  const who=s=>s.replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/#?\d+\s*(?:\/|of)\s*\d+|[#$]?\d+(?::\d+)?\s*(?:am|pm)?/gi,' ').replace(EXTRA,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}'’,. -]/gu,' ').replace(/\s+/g,' ').replace(/^[\s,.-]+|[\s,.-]+$/g,'').replace(/^(?:and)\b\s*|\s*\b(?:and)$/gi,'').trim();
  const un=s=>s.replace(/\\n/gi,' ').replace(/\\(.)/g,'$1').trim();
  function calendar(text){
    const ev=[];let e=null,deep=0;
    for(const l of text.replace(/\r?\n[ \t]/g,'').split(/\r?\n/)){
      if(/^BEGIN:VEVENT/i.test(l)){e={ex:[]};deep=0;continue}if(!e)continue;if(/^END:VEVENT/i.test(l)){ev.push(e);e=null;continue}
      if(/^BEGIN:/i.test(l)){deep++;continue}if(/^END:/i.test(l)){deep--;continue}if(deep)continue;
      const m=l.match(/^([A-Z-]+)((?:;(?:[^":;]|"[^"]*")*)*):(.*)$/i);if(!m)continue;const k=m[1].toUpperCase(),v=m[3];
      const when=x=>{const q=x.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/);if(!q)return null;if(!q[4])return{all:true,d:new Date(+q[1],q[2]-1,+q[3])};return{d:q[7]?new Date(Date.UTC(+q[1],q[2]-1,+q[3],+q[4],+q[5])):new Date(+q[1],q[2]-1,+q[3],+q[4],+q[5])}};
      if(k==='SUMMARY')e.sum=un(v);else if(k==='LOCATION')e.loc=un(v);else if(k==='UID')e.uid=v;else if(k==='STATUS')e.off=/CANCELLED/i.test(v);
      else if(k==='DTSTART')e.a=when(v);else if(k==='DTEND')e.b=when(v);else if(k==='DURATION'){const q=v.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);e.len=q?(+q[1]||0)*1440+(+q[2]||0)*60+(+q[3]||0):0}
      else if(k==='EXDATE')for(const x of v.split(',')){const w=when(x);if(w)e.ex.push(iso(w.d))}
      else if(k==='RECURRENCE-ID'){const w=when(v);if(w)e.rec=iso(w.d)}
      else if(k==='RRULE')e.rule=Object.fromEntries(v.toUpperCase().split(';').map(x=>x.split('=')));
    }
    /* a changed date in a series replaces the usual one */
    for(const x of ev)if(x.rec){const s=ev.find(y=>y.rule&&y.uid===x.uid);if(s)s.ex.push(x.rec)}
    const T=now(),m=new Map();
    for(const x of ev){
      if(!x.a||x.a.all||x.off||!x.sum)continue;
      const mins=x.b?Math.round((x.b.d-x.a.d)/6e4):x.len||60,name=who(x.sum);if(!name||mins>=300||mins<=0)continue;
      const key=name.toLowerCase(),p=m.get(key)||{...blank(name),sure:false,n:0,taught:false,not:false};m.set(key,p);
      if(TAUGHT.test(x.sum))p.taught=true;if(NOT.test(x.sum))p.not=true;if(!p.kind&&kind(x.sum))p.kind=kind(x.sum);
      const spot={time:hm(x.a.d),mins:Math.max(15,Math.min(240,mins)),court:(x.loc||'').split(/[\n,]/)[0].slice(0,40)},R=x.rule;
      const put=d=>{if(x.ex.includes(d))return;p.n++;if(d<T){if(!p.log.includes(d))p.log.push(d)}else if(!p.extra.some(e=>e.date===d&&e.time===spot.time))p.extra.push({date:d,...spot})};
      if(!R){put(iso(x.a.d));continue}
      const gap=Math.max(1,+R.INTERVAL||1),by=(R.BYDAY||'').split(',').map(d=>({n:parseInt(d)||0,d:DOW.indexOf(d.slice(-2))})).filter(d=>d.d>=0),u=(R.UNTIL||'').match(/^(\d{4})(\d\d)(\d\d)/),end=u?u[1]+'-'+u[2]+'-'+u[3]:'',s=x.a.d,far=iso(plus(new Date(),182));
      const always=R.FREQ==='WEEKLY'&&gap===1&&!R.COUNT&&(!end||end>far),stop=always?iso(plus(new Date(T+'T12:00'),-1)):end&&end<far?end:end||R.COUNT?far:iso(plus(new Date(),56)),W=by.length?by.map(d=>d.d):[s.getDay()];
      const mon=d=>(d.getDay()+6)%7,s0=plus(new Date(s.getFullYear(),s.getMonth(),s.getDate(),12),-mon(s));let left=+R.COUNT||1e9;
      for(let d=new Date(s.getFullYear(),s.getMonth(),s.getDate(),12),i=0;iso(d)<=stop&&left>0&&i<9000;d=plus(d,1),i++){
        const hit=R.FREQ==='DAILY'?i%gap===0&&(!by.length||W.includes(d.getDay())):R.FREQ==='WEEKLY'?W.includes(d.getDay())&&Math.floor(Math.round((d-s0)/864e5)/7)%gap===0:
          R.FREQ==='MONTHLY'?((d.getFullYear()-s.getFullYear())*12+d.getMonth()-s.getMonth())%gap===0&&(by.length?by.some(b=>b.d===d.getDay()&&(!b.n||Math.ceil(d.getDate()/7)===b.n)):d.getDate()===s.getDate()):i===0;
        if(hit){left--;put(iso(d))}}
      if(always){const from=iso(s)>T?iso(s):T;for(const d of W)if(!p.slots.some(y=>y.day===d&&y.time===spot.time))p.slots.push({day:d,from,...spot});p.skip.push(...x.ex.filter(d=>d>=T));p.n+=2}
    }
    const items=[...m.values()].map(p=>({...p,sure:p.taught||p.n>1&&!p.not&&p.name.split(' ').length<=4}));
    return{from:'calendar',unused:[],items:items.sort((a,b)=>b.sure-a.sure||a.name.localeCompare(b.name)).slice(0,400)};
  }
  const text=t=>{t=t.replace(/^\ufeff/,'');return/BEGIN:VCALENDAR/i.test(t.slice(0,2000))?calendar(t):table(cells(t))};
  async function file(f){
    if(f.size>2e7)throw Error('big');const buf=await f.arrayBuffer(),b=new Uint8Array(buf,0,Math.min(4,buf.byteLength));
    if(b[0]===0x50&&b[1]===0x4b){if(/\.numbers$/i.test(f.name))throw Error('kind');return book(buf)}
    if(b[0]===0xd0&&b[1]===0xcf||/\.(?:pdf|png|jpe?g|heic|docx?|icbu)$/i.test(f.name))throw Error('kind');
    return text(new TextDecoder().decode(buf));
  }
  return{file,text,who,taught:s=>TAUGHT.test(s),other:s=>NOT.test(s)};
})();
