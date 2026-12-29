"""Two people sharing one package:  python3 academy/test/duo.py"""
import os,json,sys
from urllib.parse import quote
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'run.py')).read().split('with sync_playwright')[0])
SH=os.environ.get('SHOTS')
import datetime as dt
D=lambda n:(dt.date.today()+dt.timedelta(n));I=lambda n:D(n).isoformat();US=lambda n:D(n).strftime('%m/%d/%Y')
PL={'g1':{'name':'Ann and Bo','start':'2026-01-01','track':'beginner','kind':'private','total':5,'used':1,'slots':[],'extra':[{'date':I(3),'time':'13:00','mins':60}],'log':[{'date':I(-2),'note':'ABOUT ANN'}],'emails':[]},'k2':{'name':'Cy Dell','start':'2026-01-01','total':5,'used':2,'log':[],'slots':[]},'k3':{'name':'Bo Lee Fir','start':'2026-01-01','log':[]}}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    c=ctx(b);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))));p.goto(URL)
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'players':PL,'meta':{'app':{'v':1,'since':I(-5)}},'site':{'prices':{'private':{'one':80,'pack':375,'each':False},'semi':{'one':90,'pack':400,'each':False},'group':{'one':0,'pack':0,'each':False}}}}))
    p.add_init_script("try{sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s)}catch(e){}"%json.dumps(json.dumps(COACH)))
    k=[0]
    def go(h):k[0]+=1;p.goto(URL+'?%d'%k[0]+h);p.wait_for_timeout(900)
    who=lambda n:next((i,x) for i,x in db(p)['players'].items() if x['name']==n)
    pic=lambda n:SH and p.screenshot(path=SH+'/'+n+'.png')
    go('#player-g1');p.click('[data-a=split]');p.wait_for_timeout(200);ok('names are filled in',[p.input_value('[name=n0]'),p.input_value('[name=n1]')]==['Ann','Bo']);pic('d1');p.click('#dlg .go');p.wait_for_timeout(700)
    ia,A=who('Ann');ib,B=who('Bo');G=who('Ann and Bo')[1];ok('both share the package',all((x['total'],x['used'],x['kind'],len(x['extra']),len(x['log']))==(5,1,'semi',1,1) for x in(A,B)),(A,B))
    ok('an old lesson note is not copied to either','ABOUT' not in json.dumps([A,B]));t=p.inner_text('#app');ok('shared page links to both','Their pages' in t and 'Each pays half, $200 each for 5 lessons' in t,t);shot(p,'duo');pic('d2')
    go('#players');t=p.inner_text('#app');ok('all three can be picked',p.locator('#plist a').count()==5,t)
    go('#overview');t=p.inner_text('#app');ok('packages not doubled',p.locator('.pack').count()==2,t);ok('counts are right',p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)')==['1','4','1'],p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)'))
    go('#schedule');ok('one lesson on the schedule',p.locator('.slot').count()==1,p.inner_text('#app'))
    go('#player-'+ia);t=p.inner_text('#app');ok('her page shows the shared package','Shared with Bo' in t and '4' in t,t);pic('d3');p.fill('#qm','ANN ONLY');p.click('[data-a=qsave]');p.wait_for_timeout(500);ok('note is hers alone',[x['text'] for x in db(p)['meta']['p_'+ia]['priv']]==['ANN ONLY'] and not db(p)['meta'].get('p_'+ib,{}).get('priv'))
    p.click('.doing [data-a=log]');p.wait_for_timeout(200);ok('a note box for each',p.locator('#dlg textarea').count()==2);p.fill('[name=note0]','ann did well');p.fill('[name=note1]','bo needs feet');pic('d4');p.fill('[name=date]',I(0));p.click('#dlg .go');p.wait_for_timeout(700)
    x=db(p);ok('one lesson comes off, once',[x['players'][i]['used'] for i in('g1',ia,ib)]==[2,2,2] and [len(x['players'][i]['log']) for i in('g1',ia,ib)]==[2,2,2],[x['players'][i]['used'] for i in('g1',ia,ib)])
    ok('notes went to the right person',x['meta']['p_'+ia]['priv'][-1]['text']=='ann did well' and [n['text'] for n in x['meta']['p_'+ib]['priv']]==['bo needs feet'],x['meta'])
    go('#player-'+ib);p.click('[data-a=edit]');p.wait_for_timeout(200);p.fill('[name=emails]','mom@example.com');p.click('#dlg .go');p.wait_for_timeout(600);x=db(p)['players'][ib];ok('editing keeps the package',(x['total'],x['used'],x['kind'],x['emails'])==(5,2,'semi',['mom@example.com']),x)
    p.click('[data-a=pack]');p.wait_for_timeout(200);p.click('#dlg .go');p.wait_for_timeout(600);x=db(p)['players'];ok('renewing covers both',x['g1']['total']-x['g1']['used']==8 and all(x[i]['total']==x['g1']['total'] for i in(ia,ib)))
    go('#lessons='+quote('Lessons update\nLesson: %s 1:00PM-2:00PM Ann and Bo \nLesson: %s 3:00PM-4:00PM Bo Lee\nLesson: %s 5:00PM-6:00PM Cy Dell'%(US(4),US(5),US(6))));x=db(p)['players'];ok('calendar goes to the pair',[e['date'] for e in x['g1']['extra']]==[I(4)] and [e['date'] for e in x[ia]['extra']]==[I(4)] and len(x)==5,x);ok('a longer name is not mistaken for Bo',[e['date'] for e in x['k3']['extra']]==[I(5)],x['k3'])
    # what one family sees, and what they ask for
    p.evaluate("u=>sessionStorage.setItem('fakeUser',u)",json.dumps(MOM));go('#me');t=p.inner_text('#app');ok('family sees one person and the shared package','Hi, Bo' in t and 'Shared with Ann' in t and '8' in t,t);ok('and nothing private about the other',not any(w in p.content() for w in['ANN ONLY','ann did well','ABOUT ANN','bo needs feet']));pic('d5')
    p.click('[data-a=reqtime]');p.wait_for_timeout(200);p.fill('[name=date]',I(8));p.click('#dlg .go');p.wait_for_timeout(600);r=list(db(p)['requests'].values());ok('they can ask for a time',len(r)==1 and r[0]['pid']==ib,r)
    p.evaluate("u=>sessionStorage.setItem('fakeUser',u)",json.dumps(COACH));go('#overview');p.click('[data-a=bookit]');p.wait_for_timeout(800);x=db(p)['players'];ok('booking lands on the shared schedule',all(I(8) in [e['date'] for e in x[i]['extra']] for i in('g1',ia,ib)),x['g1']['extra'])
    b.close()
print(len(errs),'problems');sys.exit(bool(errs))
