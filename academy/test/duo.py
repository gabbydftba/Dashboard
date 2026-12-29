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
    # pairing people who already have their own history
    c=ctx(b);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))));p.on('dialog',lambda d:(says.append(d.message),d.accept()));says=[];p.goto(URL)
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'players':{'q1':{'name':'Dee Ash','start':'2026-01-01','track':'beginner','total':5,'used':2,'log':[{'date':I(-9),'note':'old'}],'slots':[{'day':(D(3).weekday()+1)%7,'time':'09:00','mins':60,'from':''}],'extra':[]},'q2':{'name':'Eli Bay','start':'2026-01-01','log':[{'date':I(-7),'note':''}],'slots':[],'extra':[]},'q3':{'name':'Fay Cob','start':'2026-01-01','total':5,'used':0,'log':[],'slots':[]}},'meta':{'app':{'v':1,'since':I(-5)}}}))
    p.add_init_script("try{sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s)}catch(e){}"%json.dumps(json.dumps(COACH)))
    go('#overview');p.evaluate("document.querySelector('#dock [data-a=plus]').click()");p.wait_for_timeout(200);p.click('[data-a=pair]');p.wait_for_timeout(200);p.click('#dlg .go');p.wait_for_timeout(300);ok('needs two people','at least two' in p.inner_text('#toast'))
    p.evaluate("document.querySelector('#dock [data-a=plus]').click()");p.wait_for_timeout(200);p.click('[data-a=pair]');p.wait_for_timeout(200);p.check('[name=p_q1]');p.check('[name=p_q2]');shot(p,'pair');pic('e1');p.click('#dlg .go');p.wait_for_timeout(800);x=db(p)['players'];g=who('Dee Ash and Eli Bay')
    ok('warns about a package it replaces',says and '3 left' in says[0],says);ok('pair made, both share it',all((x[i]['duo'],x[i]['total'],x[i].get('used',0),x[i]['kind'],len(x[i]['slots']))==(g[0],5,0,'semi',1) for i in('q1','q2')),x)
    ok('each keeps only their own past lessons',[l['date'] for l in x['q1']['log']]==[I(-9)] and [l['date'] for l in x['q2']['log']]==[I(-7)] and not g[1]['log'],x)
    p.click('.doing [data-a=log]');p.wait_for_timeout(200);p.fill('[name=date]',I(0));p.click('#dlg .go');p.wait_for_timeout(700);x=db(p)['players'];ok('a shared lesson joins both histories',len(x['q1']['log'])==2 and len(x['q2']['log'])==2 and x['q1']['used']==1)
    # separate packages, one lesson together, one of them new
    p.evaluate("document.querySelector('#dlg').close();document.querySelector('#dock [data-a=plus]').click()");p.wait_for_timeout(200);p.click('[data-a=pair]');p.wait_for_timeout(200);p.check('[name=p_q3]');p.fill('[name=n]','Gus Dow');p.select_option('#how','own');ok('no shared package to fill in',not p.is_visible('#howmany'));p.click('#dlg .go');p.wait_for_timeout(900)
    pic('e2');ok('goes on to the lesson with both picked',p.locator('.with input:checked').count()==1);p.fill('[name=date]',I(4));p.fill('[name=time]','15:00');p.select_option('[name=r]','o');p.click('#dlg .go');p.wait_for_timeout(700);x=db(p)['players'];gu=who('Gus Dow')
    ok('same lesson for both, packages apart',[x['q3']['extra'][0]['time'],gu[1]['extra'][0]['time'],gu[1]['extra'][0].get('kind'),x['q3']['total'],gu[1].get('total',0),gu[1]['duo']]==['15:00','15:00','semi',5,0,''],(x['q3'],gu))
    go('#player-'+g[0]);p.click('[data-a=edit]');p.wait_for_timeout(200);p.click('[data-a=remove]');p.wait_for_timeout(700);x=db(p)['players'];ok('stopping keeps everything',g[0] not in x and x['q1']['duo']=='' and len(x['q1']['log'])==2 and x['q1']['total']==5,x)
    # pairing two people who already have history of their own
    go('#overview');before=p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)')[2]
    x=json.loads(p.evaluate('localStorage.fakeDB'));x['players']['h1']={'name':'Dee Ash','start':'2026-01-01','total':5,'used':5,'log':[{'date':I(-20)},{'date':I(-13)}],'slots':[],'emails':[]};x['players']['h2']={'name':'Eli Rowe','start':'2026-01-01','total':0,'used':0,'log':[{'date':I(-9)}],'slots':[{'day':(D(2).weekday()+1)%7,'time':'09:00','mins':60,'own':True}],'emails':[]}
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps(x));go('#overview');n0=int(p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)')[2]);ok('three more lessons counted',n0==int(before)+3,(before,n0))
    p.click('#dock [data-a=plus]');p.click('#dlg [data-a=pair]');p.wait_for_timeout(200);p.check('[name=p_h1]');p.check('[name=p_h2]');pic('d6');ok('pair form fits',p.evaluate("document.querySelector('#dlg').scrollWidth-document.querySelector('#dlg').clientWidth")<=0);p.click('#dlg .go');p.wait_for_timeout(800)
    x=db(p)['players'];g=next((i for i,y in x.items() if y['name']=='Dee Ash and Eli Rowe'),None);ok('two existing people share a new package',g and x['h1']['duo']==g and x['h2']['duo']==g and (x['h1']['total'],x['h1']['used'],x['h2']['total'])==(5,0,5) and x[g]['kind']=='semi',x)
    ok('each keeps their own history',len(x['h1']['log'])==2 and len(x['h2']['log'])==1 and x[g]['log']==[]);ok('their standing lesson moved over',len(x[g]['slots'])==1 and len(x['h1']['slots'])==1)
    go('#overview');ok('totals keep the older lessons',int(p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)')[2])==n0,p.eval_on_selector_all('.tiles b','e=>e.map(x=>x.innerText)'))
    go('#past');ok('and so does All lessons','Dee Ash' in p.inner_text('#app') and p.inner_text('.stats b')==str(n0),p.inner_text('.stats'))
    p.evaluate("u=>sessionStorage.setItem('fakeUser',u)",json.dumps(COACH));go('#player-'+g);p.click('.doing [data-a=log]');p.wait_for_timeout(200);p.fill('[name=note0]','dee only');p.click('#dlg .go');p.wait_for_timeout(700);x=db(p)['players'];ok('logging adds to both, once from the package',(len(x['h1']['log']),len(x['h2']['log']),x[g]['used'])==(3,2,1),(x['h1']['log'],x[g]['used']))
    b.close()
print(len(errs),'problems');sys.exit(bool(errs))
