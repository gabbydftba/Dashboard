"""Next 5 and Google files:  python3 academy/test/work.py   Runs the real bridge.gs against made-up Google services."""
from playwright.sync_api import sync_playwright
import http.server,threading,functools,json,os,subprocess,sys
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));SHOTS=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/'%srv.server_port;errs=[]
def ok(n,c,i=''):
    print(('ok   ' if c else 'FAIL ')+n+('' if c else '  '+str(i)[:500]));c or errs.append(n)
G=r'''
const rl=require('readline').createInterface({input:process.stdin}),D=Date.now(),day=864e5;
let rows=[['Task','Owner','Date started','Due','Status','Notes','Link'],['Make an app','Claude','','','To do','',''],['Old thing','Gabby','','Dec 1, 2026','Done','',''],['Late thing','Gabby','','Dec 2, 2020','To do','',''],['Paused thing','Claude','','','Waiting','',''],['Three','Gabby','','Jan 5, 2099','Ready','',''],['Four','Gabby','','','To do','',''],['Five','Gabby','','','To do','',''],['Six','Gabby','','','To do','','']];
const F=(n,k,d)=>({getName:()=>n,getMimeType:()=>'application/vnd.google-apps.'+k,getUrl:()=>'https://docs.google.com/x/'+encodeURIComponent(n),getLastUpdated:()=>new Date(D-d*day)});
const drive=[F('Older doc','document',9),F('ARCHIVE - Old plan','document',0),F('Business Handbook 2027 (LIVE)','document',0),F('Job Search','spreadsheet',1),F('Marketing Portfolio','presentation',3)];
global.SpreadsheetApp={flush(){},getActive:()=>({getUrl:()=>'https://docs.google.com/spreadsheets/d/T/edit',getSheets:()=>[{getDataRange:()=>({getDisplayValues:()=>rows.map(r=>r.slice())}),getRange:(r,c)=>({setValue:v=>{rows[r-1][c-1]=v}})}]})};
global.DriveApp={searchFiles:q=>{if(/modifiedDate/.test(q)&&!/'me' in owners/.test(q))throw Error(q);let i=0;return{hasNext:()=>i<drive.length,next:()=>drive[i++]}}};
global.Session={getEffectiveUser:()=>({getEmail:()=>'Coach@example.com'})};global.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
global.UrlFetchApp={fetch:(u,o)=>{const t=JSON.parse(o.payload).idToken,m=/^tok-(.+)$/.exec(t);return{getResponseCode:()=>m?200:400,getContentText:()=>JSON.stringify({users:[{email:m&&m[1],emailVerified:true,providerUserInfo:[{providerId:'google.com'}]}]})}}};
global.ContentService={MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})};
const run=(0,eval)(require('fs').readFileSync(process.argv[1],'utf8')+'\n;doPost');
rl.on('line',l=>{const m=JSON.parse(l);if(m.move)rows.splice(1,0,['New top','Gabby','','','To do','','']);console.log(m.move?'{}':m.rows?JSON.stringify(rows):run({postData:{contents:m.body}}).t)});
'''
node=subprocess.Popen(['node','-e',G,ROOT+'/bridge.gs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def gs(**m):node.stdin.write(json.dumps(m)+'\n');node.stdin.flush();return node.stdout.readline()
ok('a stranger gets nothing',json.loads(gs(body=json.dumps({'token':'tok-other@example.com'})))=={'error':'account'})
ok('no sign-in gets nothing',json.loads(gs(body='{}'))=={'error':'account'});ok('a bad sign-in gets nothing',json.loads(gs(body='{"token":"x"}'))=={'error':'account'})
BR='https://script.google.com/macros/s/AKtest_1-2/exec';net={'up':True}
def dev(b,w=390,h=844):
    c=b.new_context(viewport={'width':w,'height':h},permissions=['clipboard-read','clipboard-write'],reduced_motion='reduce')
    def ext(r):
        u=r.request.url
        if u==BR:
            if not net['up']:return r.abort()
            assert r.request.method=='POST' and r.request.headers['content-type']=='text/plain'
            return r.fulfill(body=gs(body=r.request.post_data),content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
        if u.startswith(URL):return r.fulfill(body="const CLOUD={apiKey:'PUBLICKEY'}",content_type='text/javascript') if '/config.js' in u else r.continue_()
        if 'firebasejs' in u:return r.fulfill(path=ROOT+'/academy/test/fake/'+u.split('/')[-1],content_type='text/javascript')
        r.abort()
    c.route('**/*',ext);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))))
    p.add_init_script("try{sessionStorage.getItem('was')||sessionStorage.setItem('fakeUser',%s)}catch(e){}"%json.dumps(json.dumps({'uid':'c1','email':'coach@example.com'})));p.add_init_script("try{sessionStorage.setItem('was','1')}catch(e){}");return p
five=lambda p:p.evaluate("[...document.querySelectorAll('#board .slot')][0].querySelectorAll('.line').length?[...[...document.querySelectorAll('#board .slot')][0].querySelectorAll('.line span')].map(x=>x.firstChild.textContent):[]")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    p=dev(b);p.goto(URL);p.wait_for_selector('#board .slot >> nth=1');p.wait_for_timeout(900)
    first=p.locator('#board .slot').first;ok('offers to connect',"Tap to connect" in first.inner_text(),first.inner_text())
    if SHOTS:p.screenshot(path=SHOTS+'/a.png')
    first.locator('.head button').click();p.get_by_text('Copy the code').last.click();p.wait_for_timeout(400)
    code=p.evaluate('navigator.clipboard.readText()');ok('copies the code with the key filled in',"KEY = 'PUBLICKEY'" in code and 'doPost' in code and 'DASHBOARD_KEY' not in code)
    if SHOTS:p.screenshot(path=SHOTS+'/b.png')
    p.fill('#bridge','https://evil.example/exec');p.click('#dlg form button');ok('refuses another address','needs to be the Web app URL' in p.inner_text('#dlg'))
    p.fill('#bridge',BR);p.click('#dlg form button');p.wait_for_timeout(900)
    ok('next five in order, no done or waiting',five(p)==['Make an app','Late thing','Three','Four','Five'],five(p))
    t=first.inner_text();ok('due notes','Was due Dec 2, 2020' in t and 'Due Jan 5, 2099' in t and 'Claude does this one' in t,t)
    names=p.locator('#work .tile b').all_inner_texts();ok('files newest first, archive left out',names==['Business Handbook 2027 (LIVE)','Job Search','Marketing Portfolio','Older doc'],names)
    ok('files open in Google',p.locator('#work a').first.get_attribute('href').startswith('https://docs.google.com/'))
    ok('phone order: to-dos, then files',p.evaluate("document.querySelector('#board').children[1].id")=='work');ok('no sideways scroll',p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    if SHOTS:
        for th in ['leopard','y2k','planner','scrapbook']:
            p.evaluate("t=>{state.theme=t;applyTheme()}",th);first.scroll_into_view_if_needed();p.wait_for_timeout(200);p.screenshot(path=SHOTS+'/p-%s.png'%th,full_page=False,clip=None)
        p.evaluate("()=>{state.theme='leopard';applyTheme()}")
    gs(move=1);p.locator('#board .slot').first.locator('input').first.click();p.wait_for_timeout(700)
    rows=json.loads(gs(rows=1));ok('ticks the right row even if the sheet moved',[r[4] for r in rows if r[0] in('New top','Make an app')]==['To do','Done'],rows[:3])
    ok('the next one moves up',five(p)==['New top','Late thing','Three','Four','Five'],five(p))
    p.locator('#toast button').click();p.wait_for_timeout(700);ok('undo',json.loads(gs(rows=1))[2][4]=='To do')
    q=p.context.new_page();q.add_init_script("sessionStorage.setItem('fakeUser',%s)"%json.dumps(json.dumps({'uid':'c1','email':'coach@example.com'})));q.goto(URL);q.wait_for_selector('#work .tile');ok('there on the next visit, no setup',five(q)[0]=='New top');q.close()
    net['up']=False;p.reload();p.wait_for_selector('#work .tile');p.wait_for_timeout(900);ok('offline shows the last copy and says so',len(five(p))==5 and 'last copy' in p.locator('#board .slot').first.inner_text());net['up']=True
    p.click('#lockit');p.wait_for_timeout(1200);ok('lock clears it from the device',p.evaluate("localStorage['gabby-p-work']")is None)
    if SHOTS:
        d=dev(b,1240,1000);d.goto(URL);d.evaluate("u=>localStorage.setItem('fakeDB',JSON.stringify({meta:{google:{url:u}}}))",BR);d.reload();d.wait_for_selector('#work .tile');d.wait_for_timeout(500);d.screenshot(path=SHOTS+'/desk.png',full_page=True)
    b.close()
node.kill();print(len(errs),'problems');raise SystemExit(bool(errs))
