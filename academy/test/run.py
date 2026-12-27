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
    # signed out
    c=ctx(b);p=page(c);ok('home open to everyone','Sign in' in txt(p) and 'Player demo' not in txt(p));shot(p,'1-home')
    p.goto(URL+'#training');p.wait_for_timeout(200);ok('free training open to everyone','Free training' in p.inner_text('h1'))
    for h in['overview','players','schedule','me','player-aa1','drills']:
        p.goto(URL+'#'+h);p.wait_for_timeout(120);ok('sign-in needed for '+h,'Continue with Google' in txt(p))
    shot(p,'2-signin')
    # coach's first sign-in moves what this phone already had
    p.evaluate("d=>localStorage.setItem('academy-v1',d)",json.dumps(OLD));p.goto(URL+'#overview');p.reload();p.wait_for_timeout(400);login(p,COACH)
    d=db(p);ok('first sign-in moves players over',sorted(x['name'] for x in d['players'].values())==['Jon Park','Mia Vale'],d);ok('calendar start kept',d['meta']['app']=={'v':1,'since':'2026-01-05'},d['meta'])
    ok('dashboard opens','Updates due' in txt(p));shot(p,'3-coach');ok('coach footer','head coach' in txt(p))
    p.reload();p.wait_for_timeout(500);ok('stays signed in','Updates due' in txt(p));d=db(p);ok('daily backup made',len(d.get('backups',{}))==1 and 'Mia Vale' in list(d['backups'].values())[0]['text'])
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
    # a normal save only sends what changed
    p.goto(URL+'#player-aa1');p.wait_for_timeout(300);p.evaluate('window.WRITES=[]');p.fill('#qm','Great serve today');p.click('.skills button');p.click('.five button:nth-child(4)');p.click('[data-a=qsave]');p.wait_for_timeout(400)
    w=[x for x in p.evaluate('window.WRITES') if x['c']=='players'];ok('small saves',{f for x in w for f in x['f']}=={'updates','scores','at'} and all(x['id']=='aa1' for x in w),w)
    m.wait_for_timeout(300);ok('client sees the update live','Great serve today' in txt(m));p.click('[data-a=undo]');p.wait_for_timeout(300);ok('undo works',not db(p)['players']['aa1']['updates'] and len(db(p)['players']['aa1']['scores'])==1);shot(p,'8-player')
    # typing isn't interrupted by news
    p.fill('#qm','half a sente');m.click('[data-a=practice]');p.wait_for_timeout(400);ok('typing is left alone',p.evaluate("document.activeElement.id")=='qm' and p.input_value('#qm')=='half a sente')
    # two coach devices at once
    q=page(c,'#player-aa1',COACH);before=len(db(p)['players']['aa1']['log'])
    for z,t in((p,'one'),(q,'two')):z.click('.head [data-a=log]');z.fill('dialog textarea',t);z.click('dialog .go');z.wait_for_timeout(60)
    p.wait_for_timeout(300);ok('two devices keep both lessons',len(db(p)['players']['aa1']['log'])==before+2,db(p)['players']['aa1']['log'])
    # shortcut link, signed out then in
    s=page(c,'#lessons=Lessons%20update%0ALesson%3A%201%2F5%2F2027%205pm-6pm%20Mia%20Vale%0ALesson%3A%201%2F6%2F2027%205pm-6pm%20Zoe%20Lin');ok('shortcut waits for sign-in','ready' in txt(s));login(s,COACH)
    d=db(p);ok('shortcut list goes in',any(x['name']=='Zoe Lin' for x in d['players'].values()) and d['players']['aa1']['slots']==[] and d['players']['aa1']['emails']==['mom@example.com'],d['players']);ok('no duplicate players',len(d['players'])==3)
    s.goto(URL+'#lessons=Lesson%3A%201%2F7%2F2027%205pm-6pm%20Zoe%20Lin');s.wait_for_timeout(400);ok('shortcut works while signed in',sum(len(x['extra']) for x in db(p)['players'].values())==3,db(p)['players'])
    # connect a second child, remove one, go back a day
    p.goto(URL+'#players');p.wait_for_timeout(200);shot(p,'9-players')
    p.goto(URL+'#player-bb2');p.wait_for_timeout(200);p.click('.head [data-a=edit]');p.fill('[name=emails]','MOM@example.com, dad@example.com');shot(p,'10-edit');p.click('dialog .go:not([type=button])');p.wait_for_timeout(300)
    ok('two emails saved',db(p)['players']['bb2']['emails']==['mom@example.com','dad@example.com'],db(p)['players']['bb2']['emails']);m.wait_for_timeout(200);ok('family picks a player',m.evaluate("document.querySelectorAll('#as option').length")==2);shot(m,'11-family')
    p.on('dialog',lambda x:x.accept());p.click('.head [data-a=edit]');p.click('[data-a=remove]');p.wait_for_timeout(300);ok('only that player removed',sorted(x['name'] for x in db(p)['players'].values())==['Mia Vale','Zoe Lin'])
    p.click('[data-a=earlier]');p.wait_for_timeout(300);shot(p,'12-earlier');p.click('dialog .go');p.wait_for_timeout(500);d=db(p)['players'];ok('went back, nobody lost',sorted(x['name'] for x in d.values())==['Jon Park','Mia Vale','Zoe Lin'],d);ok('login still connected',d['aa1']['emails']==['mom@example.com']);ok('safety copy first',any(k.startswith('before-restore') for k in db(p)['backups']))
    # disconnect, stranger, sign out
    p.goto(URL+'#player-aa1');p.wait_for_timeout(200);p.click('[data-a=unlink]');m.wait_for_timeout(500);ok('disconnected client loses the page','Mia' not in txt(m) or 'Who takes' in txt(m),txt(m))
    z=page(c,'#overview',X);ok('stranger sees nobody','Who takes lessons?' in txt(z) and 'Mia' not in txt(z) and 'Zoe' not in txt(z));z.click('[data-a=out]');z.wait_for_timeout(700);ok('sign out','Signed in as' not in txt(z))
    # an old copy of the site never touches newer data
    p.evaluate("()=>{const d=JSON.parse(localStorage.fakeDB);d.meta.app.v=99;localStorage.fakeDB=JSON.stringify(d)}");p.goto(URL+'#overview');p.reload();p.wait_for_timeout(500);ok('old page steps aside','newer version' in txt(p));c.close()
    # changing the data shape: backup first, then every player is converted
    c=ctx(b,js=lambda t:t.replace('const V=1,STEPS={','const V=2,STEPS={2:p=>({...p,contact:(p.contact||"")+"!"}),'));p=page(c)
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'meta':{'app':{'v':1,'since':''}},'players':{'aa1':{**{k:v for k,v in OLD['players'][0].items() if k!='id'},'emails':['mom@example.com']}}}))
    p.goto(URL+'#overview');p.wait_for_timeout(100);login(p,COACH);d=db(p);ok('data upgrade keeps accounts',d['meta']['app']['v']==2 and d['players']['aa1']['contact']=='Rosa (mom)!' and d['players']['aa1']['emails']==['mom@example.com'] and 'before-v2' in d['backups'],d);c.close()
    # logins off: the site still works in one browser
    c=ctx(b,False);p=page(c,'#overview');ok('works with logins off','sample players' in txt(p) and 'Sign out' not in txt(p));c.close()
    c=ctx(b,phone=False);p=page(c,'#overview',COACH);p.wait_for_timeout(300)
    if SHOTS:p.screenshot(path=SHOTS+'/13-desktop-empty.png')
    b.close()
print('\n%d checks, %d problems'%(n,len(errs)));sys.exit(bool(errs))
