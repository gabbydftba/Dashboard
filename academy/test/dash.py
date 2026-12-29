"""Dashboard sync test:  python3 academy/test/dash.py   Uses the same stand-in for Google as run.py, never real data."""
from playwright.sync_api import sync_playwright
import http.server,threading,functools,json,os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/'%srv.server_port;errs=[]
def ok(n,c,i=''):
    print(('ok   ' if c else 'FAIL ')+n+('' if c else '  '+str(i)[:400]));c or errs.append(n)
U={'uid':'c1','email':'coach@example.com'}
def dev(b):
    c=b.new_context(viewport={'width':390,'height':844})
    def ext(r):
        u=r.request.url
        if u.startswith(URL):
            return r.fulfill(body='const CLOUD={}',content_type='text/javascript') if '/config.js' in u else r.continue_()
        if 'firebasejs' in u:return r.fulfill(path=ROOT+'/academy/test/fake/'+u.split('/')[-1],content_type='text/javascript')
        r.abort()
    c.route('**/*',ext);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))))
    p.add_init_script("try{sessionStorage.setItem('fakeUser',%s)}catch(e){}"%json.dumps(json.dumps(U)));return p
def go(p):p.goto(URL);p.wait_for_selector('.page #board .slot >> nth=1');p.wait_for_timeout(900)
def carry(a,b):
    """the stand-in database lives in one browser, so hand it to the other like the internet would"""
    v=a.evaluate("localStorage.fakeDB||'{}'");b.evaluate("v=>{localStorage.setItem('fakeDB',v);dispatchEvent(new StorageEvent('storage',{key:'fakeDB'}))}",v);b.wait_for_timeout(900)
todo=lambda p:[x['t'] for x in json.loads(p.evaluate('DASH.text()'))['lists'][[l['id'] for l in json.loads(p.evaluate('DASH.text()'))['lists']].index('todo')]['items']]
cloud=lambda p:p.evaluate("JSON.parse(localStorage.fakeDB||'{}').meta?.lists?.text||''")
def add(p,t):p.evaluate("t=>{insert('todo',t);save();render()}",t);p.wait_for_timeout(1000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    A=dev(b);go(A);A.fill('#thought','todo: call the bank');A.press('#thought','Enter');A.wait_for_timeout(1200)
    ok('typing a thought reaches the shared copy',' bank' in cloud(A),cloud(A))
    add(A,'one');P=dev(b);P.goto(URL);carry(A,P);go(P);ok('new phone starts with the lists','one' in todo(P),todo(P))
    add(P,'from phone');carry(P,A);ok('laptop gets it while open','from phone' in todo(A) and 'from phone' in A.inner_text('body'),todo(A))
    # both change before hearing from each other
    A.evaluate('window.OFFLINE=true');add(A,'laptop offline');ok('says so when offline',"keep trying" in A.inner_text('#dock'))
    ok('still kept on the device','laptop offline' in A.evaluate("localStorage['gabby-p-dashboard']"))
    P.evaluate("()=>{const l=list('todo');l.items=l.items.filter(x=>x.t!=='one');save();render()}");add(P,'phone too')
    A.evaluate('window.OFFLINE=false');carry(P,A);ok('both additions kept, delete respected',{'laptop offline','phone too'}<=set(todo(A)) and 'one' not in todo(A),todo(A))
    carry(A,P);ok('phone matches laptop',todo(P)==todo(A),(todo(P),todo(A)))
    # a change arrives while a list is open
    A.evaluate("openList('todo')");add(P,'while open');carry(P,A);inp=A.locator('#dlg form.addrow input').first;inp.fill('typed in window');inp.press('Enter');A.wait_for_timeout(900)
    ok('open window is left alone','while open' not in todo(A));A.click('#dlg .top button:last-child');A.wait_for_timeout(1000)
    ok('joined after closing',{'while open','typed in window'}<=set(todo(A)),todo(A));ok('and shared',all(x in cloud(A) for x in ['while open','typed in window']))
    # ticks
    carry(A,P);P.evaluate("()=>{list('todo').items.find(x=>x.t==='phone too').done=true;save();render()}");P.wait_for_timeout(1000);carry(P,A)
    ok('ticks travel',A.evaluate("list('todo').items.find(x=>x.t==='phone too').done"))
    # closed before it could send, then reopened
    A.evaluate("()=>{insert('todo','quick close');save()}");A.reload();A.wait_for_timeout(1500);ok('quick close is not lost','quick close' in todo(A) and 'quick close' in cloud(A),todo(A))
    w=A.evaluate('(window.WRITES||[]).length');A.wait_for_timeout(1500);ok('goes quiet when nothing changes',A.evaluate('(window.WRITES||[]).length')==w)
    # upgrade: two devices that already differ, plus the old backup
    seed=lambda *t:json.dumps({'day':'2026-12-01','full':[],'learn':{},'lessons':[],'theme':'y2k','seeded':True,'lists':[{'id':'todo','name':'T','kind':'check','items':[{'t':x,'done':False,'sub':False} for x in t]}]})
    X=dev(b);X.goto(URL);X.evaluate("([l,o])=>{localStorage.clear();localStorage.setItem('gabby-p-dashboard',l);localStorage.setItem('gabby-p-open','1');localStorage.setItem('fakeDB',JSON.stringify({meta:{dash:{text:o}}}))}",[seed('mine','both'),seed('both','backup only')]);go(X)
    ok('first sync keeps everything',sorted(todo(X))==['backup only','both','mine'],todo(X))
    Y=dev(b);Y.goto(URL);Y.evaluate("l=>{localStorage.clear();localStorage.setItem('gabby-p-dashboard',l);localStorage.setItem('gabby-p-open','1')}",seed('second device','both'));carry(X,Y);go(Y)
    ok('second device joins without loss',sorted(todo(Y))==['backup only','both','mine','second device'],todo(Y))
    b.close()
print(len(errs),'problems');raise SystemExit(bool(errs))
