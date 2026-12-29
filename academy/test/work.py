"""Next 5, Google files and feeds:  python3 academy/test/work.py   Google, Tumblr and Instagram are stand-ins, never real data."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,parse_qs,unquote
import http.server,threading,functools,json,os,sys,datetime
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));SHOTS=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/'%srv.server_port;errs=[]
def ok(n,c,i=''):
    print(('ok   ' if c else 'FAIL ')+n+('' if c else '  '+str(i)[:500]));c or errs.append(n)
rows=[['Task','Owner','Date started','Due','Status','Notes'],['Make an app','Claude','','','To do'],['Old thing','Gabby','','Dec 1, 2026','Done'],['Late thing','Gabby','','Dec 2, 2020','To do'],['Paused thing','Claude','','','Waiting'],['Three','Gabby','','Jan 5, 2099','Ready'],['Four','Gabby','','','To do'],['Five','Gabby','','','To do'],['Six','Gabby','','','To do']]
ago=lambda d:(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=d)).strftime('%Y-%m-%dT%H:%M:%S.000Z')
F=lambda n,k,d:{'id':n,'name':n,'mimeType':'application/vnd.google-apps.'+k,'webViewLink':'https://docs.google.com/x/'+n.replace(' ','-'),'modifiedTime':ago(d)}
drive=[F('ARCHIVE - Old plan','document',0),F('Business Handbook 2027 (LIVE)','document',0),F('Job Search','spreadsheet',1),F('Marketing Portfolio','presentation',3),F('Older doc','document',9)]
G={'mode':'ok','bad':[]};posts=[{'url':'https://g.tumblr.com/1','regular-title':'First post'}];seen={'insta':0}
def google(r):
    q=r.request;u=urlparse(q.url);cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,PUT'}
    J=lambda o,s=200:r.fulfill(status=s,body=json.dumps(o),content_type='application/json',headers=cors)
    if q.method=='OPTIONS':return J({})
    if G['mode']=='off':return r.abort()
    if G['mode']=='enable':return J({'error':{'status':'PERMISSION_DENIED','details':[{'reason':'SERVICE_DISABLED'}]}},403)
    if q.headers.get('authorization')!='Bearer pass' or G['mode']=='401':return J({'error':{}},401)
    if 'drive/v3' in u.path:
        s=parse_qs(u.query)['q'][0]
        if "'me' in owners" not in s or 'trashed = false' not in s:G['bad'].append(s)
        return J({'files':[F('Gabby To Do List','spreadsheet',0)] if 'To Do List' in s else drive})
    p=unquote(u.path)
    if q.method=='PUT':
        c=p.split('!')[1];assert c[0]=='E';rows[int(c[1:])-1][4]=json.loads(q.post_data)['values'][0][0];return J({})
    return J({'values':rows}) if '/values/' in p else J({'sheets':[{'properties':{'title':"To do"}}]})
ME={'uid':'c1','email':'coach@example.com'}
def dev(b,w=390,h=844):
    c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce')
    def ext(r):
        u=r.request.url
        if 'googleapis.com/drive' in u or 'sheets.googleapis' in u:return google(r)
        if 'tumblr.com/api/read' in u:return r.fulfill(body='var tumblr_api_read='+json.dumps({'posts':posts,'posts-total':len(posts)}),content_type='text/javascript')
        if 'instagram.com' in u:seen['insta']+=1;return r.fulfill(body='<p>feed</p>',content_type='text/html')
        if u.startswith(URL):return r.fulfill(body="const CLOUD={projectId:'demo'}",content_type='text/javascript') if '/config.js' in u else r.continue_()
        if 'firebasejs' in u:return r.fulfill(path=ROOT+'/academy/test/fake/'+u.split('/')[-1],content_type='text/javascript')
        r.abort()
    c.route('**/*',ext);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))))
    p.add_init_script("try{if(!sessionStorage.was){sessionStorage.setItem('fakeUser',%s);sessionStorage.was=1}}catch(e){}"%json.dumps(json.dumps(ME)));return p
five=lambda p:p.evaluate("[...document.querySelector('#board .slot').querySelectorAll('.line span')].map(x=>x.firstChild.textContent)")
card=lambda p:p.locator('#board .slot').first
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    p=dev(b);p.clock.install();p.goto(URL);p.wait_for_selector('#board .slot >> nth=1');p.wait_for_timeout(1200);p.clock.run_for(1500)
    ok('offers Gmail','sign in with your Gmail' in card(p).inner_text(),card(p).inner_text());card(p).locator('.head button').click()
    ok('link turns on both services','drive.googleapis.com,sheets.googleapis.com&project=demo' in p.locator('#dlg li a').get_attribute('href'))
    if SHOTS:p.screenshot(path=SHOTS+'/b.png')
    go=p.locator('#dlg .foot button').first;G['mode']='enable';go.click();p.wait_for_timeout(600);ok('says what to switch on','Do step 1' in p.inner_text('#dlg'),p.inner_text('#dlg'))
    ok('not remembered until it works',p.evaluate("localStorage['gabby-p-gmail']")is None)
    G['mode']='ok';p.evaluate("window.POPUP='auth/user-mismatch'");go.click();p.wait_for_timeout(300);ok('wrong Gmail','same Gmail' in p.inner_text('#dlg'))
    p.evaluate("window.POPUP=null");go.click();p.wait_for_timeout(900)
    ok('next five in order',five(p)==['Make an app','Late thing','Three','Four','Five'],five(p));t=card(p).inner_text();ok('due notes','Was due Dec 2, 2020' in t and 'Claude does this one' in t,t)
    n=p.locator('#work .tile b').all_inner_texts();ok('files, archive left out',n==['Business Handbook 2027 (LIVE)','Job Search','Marketing Portfolio','Older doc'],n);ok('only her own files asked for',not G['bad'],G['bad'])
    for i in range(5):drive.append(F('Extra %d'%i,'document',10+i))
    p.clock.run_for(61000);p.wait_for_timeout(700)
    m=p.evaluate("(()=>{const w=document.querySelector('#work'),r=[...w.children].map(x=>x.offsetTop);w.scrollLeft=120;render();const v=document.querySelector('#work');return[new Set(r).size,v.scrollWidth>v.clientWidth+100,v.scrollLeft]})()")
    ok('files sit in two rows, swipe sideways and stay where she left them',m[0]==2 and m[1] and m[2]>60,m);p.evaluate("document.querySelector('#work').scrollLeft=0")
    ok('no sideways scroll',p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    if SHOTS:p.screenshot(path=SHOTS+'/c.png')
    rows.insert(1,['New top','Gabby','','','To do']);card(p).locator('input').first.click();p.wait_for_timeout(900);ok('ticks the right row after the sheet moved',[r[4] for r in rows[1:3]]==['To do','Done'],rows[:3]);ok('next one moves up',five(p)[0]=='New top',five(p))
    p.locator('#toast button').click();p.wait_for_timeout(900);ok('undo',rows[2][4]=='To do')
    rows.insert(1,['From Claude','Gabby','','','To do']);p.clock.run_for(61000);p.wait_for_timeout(700);ok('sheet changes appear by themselves',five(p)[0]=='From Claude',five(p))
    posts.insert(0,{'url':'https://g.tumblr.com/2','regular-title':'Second post'});i0=seen['insta'];[(p.clock.run_for(5000),p.wait_for_timeout(40)) for _ in range(28)];p.wait_for_timeout(500)
    ok('new Tumblr post appears by itself',p.evaluate("feeds.posts.items.map(x=>x.text)")==['Second post','First post'],p.evaluate("feeds.posts.items"))
    p.mouse.move(2,2);p.locator('#insta').scroll_into_view_if_needed();p.clock.run_for(200000);p.wait_for_timeout(700);ok('Instagram box reopens',seen['insta']>i0,seen)
    p.evaluate('scrollTo(0,0)');p.clock.run_for(56*60000);p.wait_for_timeout(700);ok('after an hour: last copy and Update','Update' in card(p).inner_text() and len(five(p))==5,card(p).inner_text())
    if SHOTS:p.screenshot(path=SHOTS+'/d.png')
    db=p.evaluate('localStorage.fakeDB');q=dev(b);q.goto(URL);q.evaluate("d=>localStorage.setItem('fakeDB',d)",db);q.reload();q.wait_for_selector('#work .tile');ok('another device shows the list without connecting',five(q)[0]=='From Claude')
    rows.insert(1,['Newest','Gabby','','','To do']);card(p).get_by_text('Update').click();p.wait_for_timeout(900);ok('Update refreshes',five(p)[0]=='Newest' and 'Update' not in card(p).inner_text(),five(p))
    p.click('#lockit');p.wait_for_timeout(300);p.clock.run_for(4000);p.wait_for_timeout(900);ok('lock clears it',p.evaluate("[localStorage['gabby-p-work'],sessionStorage['gabby-p-gmail']].every(x=>x==null)"))
    p.evaluate("u=>window.NEXT=u",ME);p.click('#lock button');p.wait_for_selector('#work .tile');p.wait_for_timeout(900);ok('signing in again with Gmail fills the lists, no extra tap',five(p)[0]=='Newest' and p.evaluate('ASKED.length')==2 and 'Update' not in card(p).inner_text(),card(p).inner_text())
    b.close()
print(len(errs),'problems');raise SystemExit(bool(errs))
