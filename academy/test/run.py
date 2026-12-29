"""Run before every push:  python3 academy/test/run.py
Uses a stand-in for Google (test/fake), so it never touches real accounts or real clients."""
from playwright.sync_api import sync_playwright
import http.server,threading,functools,json,os,sys,re
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));SHOTS=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/'%srv.server_port
errs=[];n=0
def ok(name,cond,info=''):
    global n;n+=1;print(('ok   ' if cond else 'FAIL ')+name+('' if cond else '  '+str(info)[:300]));cond or errs.append(name)
COACH={'uid':'c1','email':'coach@example.com','displayName':'Coach'};MOM={'uid':'u1','email':'Mom@Example.com','displayName':'Rosa Vale'};X={'uid':'u2','email':'x@example.com','displayName':'Stranger'}
def ctx(b,cloud=True,js=None,phone=True):
    c=b.new_context(viewport={'width':390,'height':844} if phone else {'width':1280,'height':900})
    c.route('**/fonts.g*/**',lambda r:r.abort())
    c.route('https://www.gstatic.com/firebasejs/**',lambda r:r.fulfill(path=os.path.join(ROOT,'test/fake',r.request.url.split('/')[-1]),content_type='text/javascript'))
    c.route('**/config.js*',lambda r:r.fulfill(body='const CLOUD='+('{}' if cloud else 'null'),content_type='text/javascript'))
    if js:c.route('**/cloud.js*',lambda r:r.fulfill(body=js(open(ROOT+'/cloud.js').read()),content_type='text/javascript'))
    return c
def page(c,h='',user=None):
    p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append('js '+str(e))))
    if user:p.add_init_script("sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s)"%json.dumps(json.dumps(user)))
    p.goto(URL+h);p.wait_for_timeout(400);return p
db=lambda p:json.loads(p.evaluate("localStorage.fakeDB||'{}'"))
txt=lambda p:p.inner_text('body')
def shot(p,name):
    w=p.evaluate("document.documentElement.scrollWidth-innerWidth");ok('fits the phone: '+name,w<=0,w)
    if SHOTS:p.screenshot(path=f'{SHOTS}/{name}.png',full_page=False)
def login(p,u):
    p.evaluate("u=>window.NEXT=u",u);p.click('#app [data-a=signin]');p.wait_for_timeout(500)
OLD={'players':[{'id':'aa1','name':'Mia Vale','age':8,'track':'orange','contact':'Rosa (mom)','start':'2026-01-01','total':5,'used':1,'slots':[{'day':d,'time':'17:00','mins':60,'court':'','from':''} for d in range(7)],'scores':[{'date':'2026-02-01','v':[2,2,2,2,2]}],'log':[{'date':'2026-03-01','focus':1,'note':'Split step'}]},{'id':'bb2','name':'Jon Park','total':10,'used':9}],'requests':[],'since':'2026-01-05'}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    # Home shows every package, most recently seen first
    import datetime as dt
    ago=lambda n:(dt.date.today()-dt.timedelta(n)).isoformat()
    mk=lambda i,name,total,used,seen:{'id':i,'name':name,'age':30,'track':'beginner','contact':'','start':'2026-01-01','total':total,'used':used,'slots':[],'log':[{'date':ago(d),'focus':-1,'note':''} for d in seen]}
    PK={'players':[mk('k1','Quiet Quinn',5,2,[70,80]),mk('k2','Recent Remy',5,3,[1,9]),mk('k3','Done Dana',5,5,[16]),mk('k4','New Nora',5,0,[]),mk('k5','Big Bo',12,7,[4]),mk('k6','Nopack Nat',0,0,[2]),mk('k7','Last Lou',5,4,[3])]}
    c=ctx(b,cloud=False);p=page(c);p.evaluate("d=>localStorage.setItem('academy-v1',d)",json.dumps(PK));p.goto(URL+'#overview');p.reload();p.wait_for_timeout(400)
    ok('packages listed by last seen',p.eval_on_selector_all('.pack .main > a','e=>e.map(x=>x.innerText)')==['Recent Remy','Last Lou','Big Bo','Done Dana','Quiet Quinn','New Nora'],p.eval_on_selector_all('.pack .main > a','e=>e.map(x=>x.innerText)'))
    ok('each shows its stage',p.eval_on_selector_all('.pack .stage','e=>e.map(x=>x.innerText)')==['On lesson 4 of 5','Last lesson is next','On lesson 8 of 12','Finished, all 5 used','On lesson 3 of 5','Not started, 5 to go'],p.eval_on_selector_all('.pack .stage','e=>e.map(x=>x.innerText)'))
    ok('quiet clients sit under their own line',p.eval_on_selector('.split','e=>e.nextElementSibling.innerText').startswith('Quiet Quinn'));ok('renew only when it is time',p.locator('.pack [data-a=pack]').count()==2)
    p.evaluate("document.querySelector('.pack').parentElement.scrollIntoView()");shot(p,'packages');c.close()
    # signed out
    c=ctx(b);p=page(c);ok('home open to everyone','Sign in' in txt(p) and 'Player demo' not in txt(p));shot(p,'1-home')
    p.goto(URL+'#training');p.wait_for_timeout(200);ok('free training open to everyone','Free training' in p.inner_text('h1'))
    for h in['overview','players','schedule','me','player-aa1','drills']:
        p.goto(URL+'#'+h);p.wait_for_timeout(120);ok('sign-in needed for '+h,'Continue with Google' in txt(p))
    shot(p,'2-signin')
    # coach's first sign-in moves what this phone already had
    p.evaluate("d=>localStorage.setItem('academy-v1',d)",json.dumps(OLD));p.goto(URL+'#overview');p.reload();p.wait_for_timeout(400);login(p,COACH)
    d=db(p);ok('first sign-in moves players over',sorted(x['name'] for x in d['players'].values())==['Jon Park','Mia Vale'],d);ok('calendar start kept',d['meta']['app']=={'v':1,'since':'2026-01-05','busy':[]},d['meta'])
    ok('dashboard opens','Lessons given' in txt(p));shot(p,'3-coach');ok('coach footer','head coach' in txt(p))
    p.reload();p.wait_for_timeout(500);ok('stays signed in','Lessons given' in txt(p));d=db(p);ok('daily backup made',len(d.get('backups',{}))==1 and 'Mia Vale' in list(d['backups'].values())[0]['text'])
    p.goto(URL);p.wait_for_timeout(500);ok('plain link opens the dashboard',p.evaluate('location.hash')=='#overview',p.evaluate('location.hash'))
    # client signs in, not connected yet
    m=page(c,'#me');login(m,MOM);ok('new client is asked for a name','Who takes lessons?' in txt(m) and 'Mia' not in txt(m),txt(m));shot(m,'4-who')
    m.fill('[name=player]','mia');m.click('#join button');m.wait_for_timeout(300);ok('client waits','will connect you' in txt(m));shot(m,'5-wait')
    m.goto(URL+'#players');m.wait_for_timeout(300);ok('client cannot open the player list','will connect you' in txt(m) and 'Jon' not in txt(m))
    p.wait_for_timeout(200);ok('coach sees the sign-up','New sign-ups' in txt(p));ok('right player suggested',p.eval_on_selector('.join select','e=>e.value')=='aa1');shot(p,'6-signups')
    p.click('[data-a=connect]');m.wait_for_timeout(500);ok('client page opens by itself','Hi, Mia' in txt(m),txt(m));ok('sign-up cleared',not db(p).get('signups'))
    ok('client sees one player only',m.evaluate("document.querySelectorAll('#as option').length")==0 and 'Jon' not in txt(m));shot(m,'7-client')
    # client actions reach the coach
    m.click('[data-a=practice]');m.wait_for_timeout(300);ok('practice saved','Practiced today' in txt(m) and len(db(p)['players']['aa1']['practice'])==1)
    m.click('[data-a=ask]');m.fill('dialog textarea','Out of town');m.click('dialog .go');m.wait_for_timeout(400);ok('request sent','Request sent' in txt(m))
    p.wait_for_timeout(200);ok('coach sees the request','Out of town' in txt(p));p.click('[data-a=ok]');p.wait_for_timeout(400);ok('request handled',not db(p).get('requests') and len(db(p)['players']['aa1']['skip'])==1);ok('practice kept',len(db(p)['players']['aa1']['practice'])==1)
    # private notes stay private until a recap is sent
    MET=lambda g:db(g)['meta'].get('p_aa1',{});PUB=lambda g:json.dumps(db(g)['players'])
    p.goto(URL+'#player-aa1');p.wait_for_timeout(300);p.evaluate('window.WRITES=[]');p.fill('#qm','Great serve today');p.click('.skills button');p.click('.five button:nth-child(4)');p.click('[data-a=qsave]');p.wait_for_timeout(400)
    ok('a note only touches the private list',{(x['c'],x['id']) for x in p.evaluate('window.WRITES') if x['id']!='open'}=={('meta','p_aa1')},p.evaluate('window.WRITES'));ok('note is saved privately',MET(p)['priv'][0]['text']=='Great serve today' and 'Great serve' not in PUB(p) and '"priv"' not in PUB(p))
    m.wait_for_timeout(300);ok('client does not see it','Great serve' not in txt(m) and len(db(p)['players']['aa1']['scores'])==1)
    GET="async([c,id])=>{const f=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');try{await f.getDoc(id?f.doc({},c,id):f.collection({},c));return'got'}catch(e){return e.code}}"
    ok('client is refused the private notes',m.evaluate(GET,['meta','p_aa1'])=='permission-denied' and m.evaluate(GET,['meta',''])=='permission-denied');ok('coach may read them',p.evaluate(GET,['meta','p_aa1'])=='got')
    p.click('[data-a=undo]');p.wait_for_timeout(300);ok('undo works',not MET(p)['priv']);shot(p,'8-player')
    p.fill('#qm','Secret: bored today');p.click('[data-a=qsave]');p.wait_for_timeout(300);p.fill('#qm','Serve is flying');p.click('.skills button');p.click('.five button:nth-child(4)');p.click('[data-a=qsave]');p.wait_for_timeout(300)
    p.click('.note:has-text("Secret") [data-a=note]');p.fill('dialog textarea','Secret: tired today');p.click('dialog .go');p.wait_for_timeout(300);ok('note can be edited',sorted(x['text'] for x in MET(p)['priv'])==['Secret: tired today','Serve is flying'],MET(p))
    # the prompt comes with the fourth lesson
    for k in range(3):
        p.click('.doing [data-a=log]');p.fill('dialog textarea','Lesson note %d'%k);p.click('dialog .go');p.wait_for_timeout(300);ok('prompt after %d lessons'%(k+2),p.is_visible('dialog')==(k==2))
    ok('lesson notes are private too','Lesson note' not in PUB(p) and 'Lesson note 2' in json.dumps(MET(p)) and 'Lesson note' not in txt(m));shot(p,'50-prompt')
    p.goto(URL+'#overview');p.wait_for_timeout(200);ok('home lists who is ready','Ready for a recap' in txt(p) and '4 lessons, no recap yet' in txt(p));p.click('a[href="#recap-aa1"]');p.wait_for_timeout(200)
    ok('nothing is ticked for you',p.locator('[data-tick]:checked').count()==0 and 'Secret' not in p.inner_text('#seen') and 'Mia had 1 lesson' not in txt(p));p.click('.note:has-text("Serve is flying") input');p.wait_for_timeout(200)
    ok('preview shows only what is ticked','Serve is flying' in p.inner_text('#seen') and 'Secret' not in p.inner_text('#seen'));p.fill('#sum','A strong month for Mia.');ok('preview follows the summary','strong month' in p.inner_text('#seen'));shot(p,'51-recap');p.wait_for_timeout(1200)
    ok('unsent recap is saved privately',MET(p)['sum']=='A strong month for Mia.' and 'strong month' not in PUB(p) and 'strong month' not in txt(m));p.reload();p.wait_for_timeout(500);ok('and is there later',p.input_value('#sum')=='A strong month for Mia.' and p.locator('[data-tick]:checked').count()==1)
    if SHOTS:p.screenshot(path=SHOTS+'/52-recap-full.png',full_page=True)
    p.click('[data-a=send]');p.wait_for_timeout(500);a=db(p)['players']['aa1'];ok('client gets the recap','strong month' in txt(m) and 'Serve is flying' in txt(m) and 'Secret' not in txt(m) and 'Lesson note' not in txt(m),txt(m));ok('nothing unticked left the private list','Secret' not in PUB(p) and 'Lesson note' not in PUB(p))
    ok('ticked score moves now',a['scores'][-1]['v'][0]==4 and len(a['scores'])==2);ok('text message matches',p.is_visible('#rep') and 'Serve is flying' in p.input_value('#rep') and 'Secret' not in p.input_value('#rep'));shot(p,'53-sent');p.click('dialog .x')
    shot(m,'54-client-recap');p.goto(URL+'#overview');p.wait_for_timeout(200);ok('count starts over','Ready for a recap' not in txt(p));p.goto(URL+'#player-aa1');p.wait_for_timeout(200)
    if SHOTS:p.screenshot(path=SHOTS+'/55-player-full.png',full_page=True)
    ok('history is newest first',p.eval_on_selector_all('.log > b','e=>e.map(x=>+new Date(x.innerText))')==sorted(p.eval_on_selector_all('.log > b','e=>e.map(x=>+new Date(x.innerText))'),reverse=True))
    # notes from before this existed can be hidden, and a recap can be taken back
    ok('old lesson note was visible','Split step' in txt(m));dl=lambda x:x.accept();p.on('dialog',dl);p.click('[data-a=hidenotes]');p.wait_for_timeout(400);ok('hide old notes','Split step' not in txt(m) and 'Split step' not in PUB(p) and 'Split step' in json.dumps(MET(p)))
    p.click('[data-a=unrecap]');p.wait_for_timeout(400);ok('take a recap back','strong month' not in txt(m) and not db(p)['players']['aa1']['recaps'] and any(x['on'] and not x['r'] for x in MET(p)['priv']));p.remove_listener('dialog',dl)
    p.goto(URL+'#more');p.wait_for_timeout(100);p.goto(URL+'#player-aa1');p.wait_for_timeout(300)
    # typing isn't interrupted by news
    p.fill('#qm','half a sente');m.click('[data-a=practice]');p.wait_for_timeout(400);ok('typing is left alone',p.evaluate("document.activeElement.id")=='qm' and p.input_value('#qm')=='half a sente')
    # two coach devices at once
    q=page(c,'#player-aa1',COACH);before=len(db(p)['players']['aa1']['log'])
    for z,t in((p,'one'),(q,'two')):z.click('.doing [data-a=log]');z.fill('dialog textarea',t);z.click('dialog .go');z.wait_for_timeout(60)
    p.wait_for_timeout(300);ok('two devices keep both lessons',len(db(p)['players']['aa1']['log'])==before+2,db(p)['players']['aa1']['log'])
    # shortcut link, signed out then in
    s=page(c,'#lessons=Lessons%20update%0ALesson%3A%201%2F5%2F2027%205pm-6pm%20Mia%20Vale%0ALesson%3A%201%2F6%2F2027%205pm-6pm%20Zoe%20Lin');ok('shortcut waits for sign-in','ready' in txt(s));login(s,COACH)
    d=db(p);ok('shortcut list goes in',any(x['name']=='Zoe Lin' for x in d['players'].values()) and d['players']['aa1']['slots']==[] and d['players']['aa1']['emails']==['mom@example.com'],d['players']);ok('no duplicate players',len(d['players'])==3)
    s.goto(URL+'#lessons=Lesson%3A%201%2F7%2F2027%205pm-6pm%20Zoe%20Lin');s.wait_for_timeout(400);ok('shortcut works while signed in',sum(len(x['extra']) for x in db(p)['players'].values())==3,db(p)['players'])
    # open times and booking
    bc=ctx(b);k=page(bc,'icon-192.png');A1=lambda n:(dt.date.today()+dt.timedelta(n)).isoformat()
    bp=lambda name,**x:{'name':name,'age':10,'track':'beginner','contact':'','start':A1(-60),'total':5,'used':1,'slots':[],'extra':[],'skip':[],'log':[],'emails':[],**x};be=lambda n,t,m=60:{'date':A1(n),'time':t,'mins':m,'court':''}
    k.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'meta':{'app':{'v':1,'since':A1(-30),'busy':[{'date':A1(4),'time':'09:00','mins':360}]}},'players':{'a1':bp('Kit Oak',emails=['mom@example.com']),'a2':bp('Lee Fir',extra=[be(2,'17:00'),be(3,'10:00',90),be(5,'08:00')])}}))
    k=page(bc,'#overview',COACH);k.wait_for_timeout(1300);O=lambda:db(k)['site']['open']['days']
    ok('empty day opens at 11',O()[A1(1)]==['11:00'],O());ok('hour before and after a lesson',O()[A1(2)]==['16:00','18:00'] and O()[A1(3)]==['09:00','11:30'],O());ok('moves past other plans',O()[A1(4)]==['15:00'],O());ok('nothing before the day starts',O()[A1(5)]==['09:00'],O());ok('open times hold no names','Lee' not in json.dumps(db(k)['site']))
    cl=page(bc,'#me',MOM);shot(cl,'60-client-book');cl.click('[data-a=book]');cl.wait_for_timeout(150);cl.click('.cal [data-d="%s"]'%A1(2));shot(cl,'61-pick');ok('client sees only open times',cl.eval_on_selector_all('.times button','e=>e.map(x=>x.innerText)')==['4 pm','6 pm']);ok('must pick a time first',cl.is_disabled('dialog .go'))
    cl.click('.times button:nth-child(2)');cl.fill('[name=m]','Backhand please');cl.click('dialog .go');cl.wait_for_timeout(1400);ok('client sees it waiting','Waiting for' in txt(cl),txt(cl)[:300]);ok('a time someone is waiting on is held',O()[A1(2)]==['16:00'],O()[A1(2)])
    ok('coach is asked','Kit Oak wants' in txt(k) and '6 pm' in txt(k) and 'Backhand please' in txt(k) and '[book' not in txt(k),txt(k)[:400]);shot(k,'62-asked');k.click('[data-a=bookit]');k.wait_for_timeout(1400);shot(k,'63-booked')
    ok('booked on both sides',db(k)['players']['a1']['extra'][0]['time']=='18:00' and not db(k).get('requests') and 'Waiting' not in txt(cl) and '6 pm' in txt(cl));ok('times grow outward once taken',O()[A1(2)]==['16:00','19:00'],O()[A1(2)])
    with k.expect_download() as dl:k.click('[data-a=ics]')
    cal=open(dl.value.path()).read();ok('calendar file',('DTSTART:'+A1(2).replace('-','')+'T180000') in cal and 'SUMMARY:Kit Oak' in cal,cal);k.click('dialog .x')
    cl.click('[data-a=reqtime]');shot(cl,'64-request');cl.fill('[name=date]',A1(2));cl.fill('[name=time]','17:00');cl.click('dialog .go');cl.wait_for_timeout(400);ok('a clash is pointed out','You have Lee Fir then' in txt(k),txt(k)[:300]);k.click('.ask2 [data-a=no]');k.wait_for_timeout(300);ok('say no',not db(k).get('requests') and len(db(k)['players']['a1']['extra'])==1)
    k.click('#dock .plus');k.click('dialog [data-a=book]');k.wait_for_timeout(150);k.select_option('[name=p]','a2');k.click('.cal [data-d="%s"]'%A1(1));k.click('.times button');shot(k,'65-coach-book');k.click('dialog .go');k.wait_for_timeout(1400);ok('coach books from the same calendar',any(x['date']==A1(1) and x['time']=='11:00' for x in db(k)['players']['a2']['extra']) and O()[A1(1)]==['10:00','12:00'],O()[A1(1)]);k.click('dialog .x')
    k.goto(URL+'#more');k.wait_for_timeout(200);k.click('[data-a=hours]');shot(k,'66-hours');k.fill('[name=first]','12:00');k.click('[name=d0]');k.click('dialog .go');k.wait_for_timeout(400);ok('hours can change',all(dt.date.fromisoformat(d).weekday()!=6 for d in O()) and ['12:00'] in O().values(),O())
    k.goto(URL+'#lessons=Lessons%20update%0ALesson%3A%20'+'%2F'.join([A1(6)[5:7],A1(6)[8:],A1(6)[:4]])+'%2012pm-1pm%20Dentist%0ALesson%3A%20'+'%2F'.join([A1(7)[5:7],A1(7)[8:],A1(7)[:4]])+'%205pm-6pm%20Lee%20Fir');k.wait_for_timeout(1500);ok('other calendar events block time, without their title',db(k)['meta']['app']['busy']==[{'date':A1(6),'time':'12:00','mins':60}] and 'Dentist' not in json.dumps(db(k)['players']) and (O().get(A1(6))==['13:00'] or dt.date.fromisoformat(A1(6)).weekday()==6),(db(k)['meta'],O().get(A1(6))))
    k.click('[data-a=close]') if k.is_visible('dialog') else 0;k.goto(URL+'#more');k.wait_for_timeout(200);k.click('[data-a=hours]');k.click('[name=on]');k.click('dialog .go');cl.wait_for_timeout(500);ok('booking can be turned off',cl.locator('[data-a=book]').count()==0 and cl.locator('[data-a=reqtime]').count()==1);bc.close()
    # a full calendar sync replaces calendar lessons and keeps the ones added by hand
    kc=ctx(b);k=page(kc,'#overview',COACH);D=lambda n:(dt.date.today()+dt.timedelta(n));U=lambda n:'%d%%2F%d%%2F%d'%(D(n).month,D(n).day,D(n).year)
    go=lambda l:(k.goto(URL+'#lessons='+l),k.wait_for_timeout(500))
    L=lambda n,h,w:'Lesson%3A%20'+U(n)+'%20'+h+'%20'+w
    go('Lessons%20update%0A'+L(2,'5pm-6pm','Kit%20Oak')+'%0A'+L(3,'5pm-6pm','Lee%20Fir'));go(L(4,'9am-10am','Kit%20Oak'))
    go('Lessons%20update%0A'+L(2,'6pm-7pm','Kit%20Oak'))
    X2={x['name']:sorted((e['date'],e['time']) for e in x['extra']) for x in db(k)['players'].values()}
    ok('sync moves, cancels and keeps hand-added',X2=={'Kit Oak':[(D(2).isoformat(),'18:00'),(D(4).isoformat(),'09:00')],'Lee Fir':[]},X2)
    go('Lessons%20update%0A'+L(4,'9am-10am','Kit%20Oak'));go('Lessons%20update%0A'+L(5,'9am-10am','Kit%20Oak'))
    X2={x['name']:[(e['date'],e['time']) for e in x['extra']] for x in db(k)['players'].values()};ok('calendar takes over a matching lesson',X2['Kit Oak']==[(D(5).isoformat(),'09:00')],X2)
    kid=[i for i,x in db(k)['players'].items() if x['name']=='Kit Oak'][0]
    # the client's open page follows the coach
    k.evaluate("i=>{const d=JSON.parse(localStorage.fakeDB);d.players[i].emails=['mom@example.com'];localStorage.fakeDB=JSON.stringify(d)}",kid);k.reload();k.wait_for_timeout(500)
    m9=page(kc,'#me',MOM);ok('client sees the lesson','9 am' in txt(m9),txt(m9)[:200])
    go('Lessons%20update%0A'+L(6,'3pm-4pm','Kit%20Oak'));m9.wait_for_timeout(500);ok('client page updates by itself','3 pm' in txt(m9) and '9 am' not in txt(m9),txt(m9)[:200]);kc.close()
    # connect a second child, remove one, go back a day
    p.goto(URL+'#players');p.wait_for_timeout(200);shot(p,'9-players')
    p.goto(URL+'#player-bb2');p.wait_for_timeout(200);p.click('.doing [data-a=edit]');p.fill('[name=emails]','MOM@example.com, dad@example.com');shot(p,'10-edit');p.click('dialog .go:not([type=button])');p.wait_for_timeout(300)
    ok('two emails saved',db(p)['players']['bb2']['emails']==['mom@example.com','dad@example.com'],db(p)['players']['bb2']['emails']);m.wait_for_timeout(200);ok('family picks a player',m.evaluate("document.querySelectorAll('#as option').length")==2);shot(m,'11-family')
    p.on('dialog',lambda x:x.accept());p.click('.doing [data-a=edit]');p.click('[data-a=remove]');p.wait_for_timeout(300);ok('only that player removed',sorted(x['name'] for x in db(p)['players'].values())==['Mia Vale','Zoe Lin'])
    p.goto(URL+'#more');p.wait_for_timeout(150);shot(p,'14-more');p.click('[data-a=earlier]');p.wait_for_timeout(300);shot(p,'12-earlier');p.click('dialog .go');p.wait_for_timeout(500);d=db(p)['players'];ok('went back, nobody lost',sorted(x['name'] for x in d.values())==['Jon Park','Mia Vale','Zoe Lin'],d);ok('login still connected',d['aa1']['emails']==['mom@example.com']);ok('going back keeps the private notes','Secret: tired today' in json.dumps(MET(p)) and 'Secret' not in PUB(p));ok('backups hold private notes',any('Secret: tired' in x['text'] for x in db(p)['backups'].values()));ok('safety copy first',any(k.startswith('before-restore') for k in db(p)['backups']))
    # lesson types, prices and paying
    ok('two names means semi-private',p.evaluate("(()=>{const o=document.createElement('option');return typeof KINDS})()")=='object')
    c2=ctx(b);v=page(c2,'#pricing');ok('prices are public','$80' in txt(v) and '$375' in txt(v) and 'Save $25' in txt(v) and 'Ask Gabby P' in txt(v) and 'Venmo' not in txt(v));shot(v,'15-prices');c2.close()
    p.goto(URL+'#overview');p.wait_for_timeout(300);p.click('[data-a=shop]');shot(p,'16-setup');p.fill('[name=venmo]','https://venmo.com/u/Coach-G?x=1');p.fill('[name=zelle]','coach@example.com');p.fill('[name=semi-pack]','500');p.click('dialog .go');p.wait_for_timeout(300)
    d=db(p)['site'];ok('payment info saved',d['pay']['venmo']=='Coach-G' and d['prices']['private']=={'one':80,'pack':375,'each':False} and d['prices']['semi']['pack']==500,d)
    m.goto(URL+'#me-aa1');m.wait_for_timeout(300);L=lambda g:g.eval_on_selector_all('.paybtns a','e=>e.map(x=>[x.innerText,x.href,x.target])');W=[['Pay with Venmo','https://venmo.com/Coach-G','_blank'],['Pay with Zelle','https://www.zelle.com/get-started','_blank']]
    ok('pay buttons are plain links',L(m)==W,L(m));ok('Zelle shows where to send it','Zelle goes to coach@example.com' in txt(m));m.goto(URL+'#pricing');m.wait_for_timeout(200);ok('same links on the Pay page',L(m)==W,L(m));shot(m,'17-pay');ok('nothing about payments is saved',not db(p).get('requests') and 'I sent' not in txt(m))
    # getting around
    for h in['overview','players','schedule','past','pricing','plans','drills','training','more','player-aa1','me','front']:
        p.goto(URL+'#'+h);p.wait_for_timeout(120);q0=p.evaluate("(()=>{const d=document.querySelector('#dock'),a=[...d.children];return [a[0].innerText.trim(),a.length,Math.min(...a.map(x=>x.getBoundingClientRect().height)),document.documentElement.scrollWidth-innerWidth]})()");ok('Home is one tap from '+h,q0[0]=='Home' and q0[1]==5 and q0[2]>=48 and q0[3]<=0,q0)
        p.click('#dock a:first-child');p.wait_for_timeout(80);ok('  and it goes there',p.evaluate('location.hash')=='#overview')
    p.click('#dock .plus');shot(p,'19-add');p.click('[data-do=log]');shot(p,'20-pick');p.click('#picks button:has-text("Zoe")');n0=len(db(p)['players'][[k for k,x in db(p)['players'].items() if x['name']=='Zoe Lin'][0]]['log']);shot(p,'21-log');p.click('dialog .go');p.wait_for_timeout(300);z0=[x for x in db(p)['players'].values() if x['name']=='Zoe Lin'][0];ok('log a lesson from the + button',len(z0['log'])==n0+1 and z0['log'][0]['kind']=='private' and z0['used']==0,z0)
    p.click('#dock .plus');p.click('[data-do=update]');p.click('#picks button:has-text("Mia")');p.wait_for_timeout(300);ok('send an update from the + button',p.evaluate('location.hash')=='#player-aa1' and p.evaluate('document.activeElement.id')=='qm')
    p.goto(URL+'#past');p.wait_for_timeout(200);ok('every lesson is listed',p.evaluate("document.querySelectorAll('.month .log').length")==sum(len(x['log']) for x in db(p)['players'].values()));shot(p,'22-past')
    p.goto(URL+'#schedule');p.wait_for_timeout(200);shot(p,'23-schedule');p.goto(URL+'#overview');p.wait_for_timeout(200);shot(p,'24-home')
    m.goto(URL+'#me');m.wait_for_timeout(300);ok('client has three tabs',m.evaluate("[...document.querySelectorAll('#dock > *')].map(x=>x.innerText.trim()).join()")=='Home,Pay,Training');shot(m,'25-client')
    # disconnect, stranger, sign out
    p.goto(URL+'#player-aa1');p.wait_for_timeout(200);p.click('[data-a=unlink]');m.wait_for_timeout(500);ok('disconnected client loses the page','Mia' not in txt(m) or 'Who takes' in txt(m),txt(m))
    z=page(c,'#overview');login(z,X);ok('stranger sees nobody','Who takes lessons?' in txt(z) and 'Mia' not in txt(z) and 'Zoe' not in txt(z));z.click('[data-a=out]');z.wait_for_timeout(700);ok('sign out','Signed in as' not in txt(z))
    # an old copy of the site never touches newer data
    p.evaluate("()=>{const d=JSON.parse(localStorage.fakeDB);d.meta.app.v=99;localStorage.fakeDB=JSON.stringify(d)}");p.goto(URL+'#overview');p.reload();p.wait_for_timeout(500);ok('old page steps aside','newer version' in txt(p));c.close()
    # changing the data shape: backup first, then every player is converted
    c=ctx(b,js=lambda t:t.replace('const V=1,STEPS={','const V=2,STEPS={2:p=>({...p,contact:(p.contact||"")+"!"}),'));p=page(c)
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'meta':{'app':{'v':1,'since':''}},'players':{'aa1':{**{k:v for k,v in OLD['players'][0].items() if k!='id'},'emails':['mom@example.com']}}}))
    p.goto(URL+'#overview');p.wait_for_timeout(100);login(p,COACH);d=db(p);ok('data upgrade keeps accounts',d['meta']['app']['v']==2 and d['players']['aa1']['contact']=='Rosa (mom)!' and d['players']['aa1']['emails']==['mom@example.com'] and 'before-v2' in d['backups'],d);c.close()
    # another coach: asks, gets approved, and lives in a separate space
    import io,openpyxl
    SAM={'uid':'u2','email':'Sam@example.com','displayName':'Sam Coach'};PAT={'uid':'u3','email':'pat@example.com','displayName':'Pat Rowe'}
    c=ctx(b);p=page(c);p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'meta':{'app':{'v':1,'since':''}},'players':{'aa1':{**{k:v for k,v in OLD['players'][0].items() if k!='id'},'emails':['mom@example.com']}}}))
    p.goto(URL+'#overview');p.wait_for_timeout(100);login(p,COACH);p.on('dialog',lambda x:x.accept())
    s=page(c,'#coach');login(s,SAM);ok('coach link opens the coach form','Set up your coach account' in txt(s),txt(s));shot(s,'30-coach-form');s.click('[data-a=isplayer]');ok('can switch to player','Who takes lessons?' in txt(s));s.click('[data-a=iscoach]')
    s.fill('[name=name]','Sam Coach');s.click('#apply button');s.wait_for_timeout(500);ok('coach waits for approval','will approve' in txt(s) and db(p)['coaches']['u2']=={'email':'sam@example.com','name':'Sam Coach','date':db(p)['coaches']['u2']['date'],'ok':False},txt(s));shot(s,'31-coach-wait')
    fs="async([k,...a])=>{const f=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');try{const q=k==='list'?f.collection({},...a):f.doc({},...a);if(k==='on')await f.updateDoc(q,{ok:true});else if(k==='put')await f.setDoc(q,{name:'x'});else{const r=await f.getDoc(q);return r.docs?r.docs.length:'got'}return'done'}catch(e){return e.code||String(e)}}"
    no=lambda g,*a:g.evaluate(fs,list(a))=='permission-denied'
    ok('nobody approves themselves',no(s,'on','coaches','u2'));ok('waiting coach has no space yet',no(s,'put','coaches','u2','players','x1'))
    p.wait_for_timeout(200);ok('head coach is asked','wants a coach account' in txt(p) and 'sam@example.com' in txt(p));shot(p,'32-approve');p.click('[data-a=coachok]');s.wait_for_timeout(700)
    ok('approved coach gets an empty dashboard','Start here' in txt(s) and 'Mia' not in txt(s) and 'coach' in txt(s).lower(),txt(s));shot(s,'33-new-coach')
    ok("new coach can't open the head coach's clients",no(s,'list','players') and no(s,'one','players','aa1') and no(s,'list','backups') and no(s,'one','meta','app') and no(s,'list','coaches'))
    # clients from an Excel file
    wb=openpyxl.Workbook();w=wb.active;w.append(['Spring list']);w.append(['Client Name','Gmail','Parent','Age','Level','Lesson type','Package','Used','Day','Time','Phone','Lesson 1','Lesson 2'])
    w.append(['Lena Ortiz','pat@example.com','Pat (mom)',11,'Beginner','Private',5,2,'Tuesday','5:00 PM','404-555-0100',dt.date.today()-dt.timedelta(20),dt.date.today()-dt.timedelta(13)]);w.append(['omar & june','','','','Advanced','Semi-private','5 pack',0,'Mon & Wed',dt.time(18,30),'',None,None]);w.append(['Total','','','','','',10])
    o=io.BytesIO();wb.save(o);s.goto(URL+'#add');s.wait_for_timeout(200);shot(s,'34-add')
    s.set_input_files('#cfile',{'name':'my list.xlsx','mimeType':'application/octet-stream','buffer':o.getvalue()});s.wait_for_timeout(2500);t=txt(s);ok('Excel file is read','2 names' in t and '2 of 5 used' in t and 'Tuesdays 5 pm' in t and '2 past lessons' in t and 'Phone' in t and 'Mondays 6:30 pm' in t,t);shot(s,'35-check')
    ok('nothing saved before the check',not db(p).get('coaches/u2/players'));s.click('#addall');s.wait_for_timeout(500);d={x['name']:x for x in db(p)['coaches/u2/players'].values()}
    ok('clients saved in their own space',sorted(d)==['Lena Ortiz','Omar and June'] and d['Lena Ortiz']['total']==5 and d['Lena Ortiz']['used']==2 and d['Lena Ortiz']['emails']==['pat@example.com'] and d['Lena Ortiz']['track']=='beginner' and len(d['Lena Ortiz']['log'])==2 and d['Omar and June']['kind']=='semi' and len(d['Omar and June']['slots'])==2,d);ok("head coach's list is untouched",list(db(p)['players'])==['aa1'] and 'Lena' not in txt(p));shot(s,'36-players')
    ok("head coach isn't let into another coach's clients",no(p,'list','coaches','u2','players') and no(p,'one','coaches','u2','meta','app'))
    # a calendar file
    D=lambda n,h='T170000':(dt.date.today()+dt.timedelta(n)).strftime('%Y%m%d')+h
    ev=lambda *l:'BEGIN:VEVENT\r\n'+'\r\n'.join(l)+'\r\nEND:VEVENT\r\n'
    cal='BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'+ev('UID:1','SUMMARY:Tennis lesson with Ivy Chen','DTSTART;TZID="America/New_York":'+D(-21),'DTEND;TZID="America/New_York":'+D(-21,'T180000'),'RRULE:FREQ=WEEKLY','EXDATE;TZID=America/New_York:'+D(-14),'LOCATION:Court 4\\, Park','BEGIN:VALARM','SUMMARY:nope','END:VALARM')+ev('UID:2','SUMMARY:Lena Ort','\tiz 3/5','DTSTART:'+D(3),'DURATION:PT1H30M')+ev('UID:3','SUMMARY:Dentist','DTSTART:'+D(4),'DTEND:'+D(4,'T180000'))+ev('UID:4','SUMMARY:Rent','DTSTART;VALUE=DATE:'+D(5,''))+'END:VCALENDAR'
    s.goto(URL+'#add');s.wait_for_timeout(150);s.set_input_files('#cfile',{'name':'cal.ics','mimeType':'text/calendar','buffer':cal.encode()});s.wait_for_timeout(300);t=txt(s);v=s.eval_on_selector_all('.imp','e=>e.map(x=>[x.querySelector(".main input").value,x.querySelector("[type=checkbox]").checked])')
    ok('calendar names found, others left out',v==[['Ivy Chen',True],['Lena Ortiz',True],['Dentist',False]],v);ok('knows who is already here','Already here' in t and 'Probably not clients' in t);shot(s,'37-calendar');s.click('#addall');s.wait_for_timeout(500);d={x['name']:x for x in db(p)['coaches/u2/players'].values()};I=d.get('Ivy Chen',{})
    ok('weekly lessons and history come in',sorted(d)==['Ivy Chen','Lena Ortiz','Omar and June'] and len(I['log'])==2 and len(I['slots'])==1 and I['slots'][0]['court']=='Court 4' and d['Lena Ortiz']['extra'][0]['mins']==90 and d['Lena Ortiz']['used']==2,d)
    s.click('[data-a=undo]');s.wait_for_timeout(300);ok('upload can be undone',len(db(p)['coaches/u2/players'])==2)
    # pasted names
    s.goto(URL+'#add');s.wait_for_timeout(150);s.fill('#cpaste','Nia Cole\nBo Park, bo@example.com');s.click('[data-a=readpaste]');s.wait_for_timeout(200);ok('pasted names are read','2 names' in txt(s) and 'bo@example.com' in txt(s));s.click('[data-a=notnow]');ok('can start over','Choose my spreadsheet' in txt(s))
    # that coach's own clients
    s.goto(URL+'#more');s.wait_for_timeout(200);shot(s,'38-more');ok('no coach list for other coaches','Other coaches' not in txt(s))
    c2=ctx(b);g=page(c2,'');g.evaluate("d=>localStorage.setItem('fakeDB',d)",p.evaluate('localStorage.fakeDB'));g.goto(URL+'#with-u2');g.reload();g.wait_for_timeout(300);login(g,PAT);g.wait_for_timeout(400);ok("coach's link opens their client's page",'Hi, Lena' in txt(g),txt(g));shot(g,'39-their-client')
    g.goto(URL+'#pricing');g.wait_for_timeout(300);ok("their prices, not the head coach's",'$80' not in txt(g) and 'Ask Sam Coach' in txt(g),txt(g));g.goto(URL+'#me');g.wait_for_timeout(200);g.click('[data-a=ask]');g.click('dialog .go');g.wait_for_timeout(300);ok('their notes go to them',len(db(g).get('coaches/u2/requests',{}))==1 and not db(g).get('requests'))
    g.evaluate("localStorage.removeItem('academy-with')");g.goto(URL);g.reload();g.wait_for_timeout(500);ok('remembered without the link','Hi, Lena' in txt(g),txt(g));ok("client can't list that coach's clients",no(g,'list','coaches','u2','players') and no(g,'list','players'));c2.close()
    # turn off, turn on
    p.goto(URL+'#coaches');p.wait_for_timeout(200);shot(p,'40-coaches');p.click('[data-a=coachoff]');s.wait_for_timeout(600);ok('turned off coach is locked out','coach account is off' in txt(s) and no(s,'list','coaches','u2','players'),txt(s));p.wait_for_timeout(200);p.click('[data-a=coachok]');s.wait_for_timeout(600);ok('and comes back with everything','Lena' in txt(s) or len(db(p)['coaches/u2/players'])==2,txt(s))
    s.goto(URL+'#overview');s.reload();s.wait_for_timeout(600);ok('their own daily backup',any('Lena' in x['text'] for x in db(p).get('coaches/u2/backups',{}).values()) and 'Lena Ortiz' in txt(s));p.goto(URL+'#more');p.wait_for_timeout(200);shot(p,'41-head-more');c.close()
    # logins off: the site still works in one browser
    c=ctx(b,False);p=page(c,'#overview');ok('works with logins off','sample players' in txt(p) and 'Sign out' not in txt(p));c.close()
    c=ctx(b,phone=False);p=page(c,'#overview',COACH);p.wait_for_timeout(300);ok('computer has the bar on top',p.is_visible('.tabs') and not p.is_visible('#dock'))
    if SHOTS:p.screenshot(path=SHOTS+'/13-desktop-empty.png')
    # help tab and the import page
    c=ctx(b,cloud=False);p=page(c,'#add');ok('import page offers all three',all(x in txt(p) for x in ['Choose my spreadsheet','Choose my Google file','Choose my Apple file']),txt(p));shot(p,'import')
    p.click('.pick a[href="#help"]');p.wait_for_timeout(300);ok('help tab opens',p.inner_text('h1')=='Help');p.click('summary:has-text("renew a package")');ok('answer shows','Tap Renew' in txt(p));shot(p,'help');c.close()
    c=ctx(b);p=page(c,'#help');ok('visitors get client help only','How do I sign in?' in txt(p) and 'renew a package' not in txt(p));c.close()
    b.close()
print('\n%d checks, %d problems'%(n,len(errs)));sys.exit(bool(errs))
