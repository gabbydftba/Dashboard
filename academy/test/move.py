"""Log it, Reschedule or Cancel: python3 academy/test/move.py. Made-up clients only."""
import os
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(HERE+'/stress.py').read().split('def two_same_day')[0].replace('os.path.abspath(__file__)',repr(HERE+'/stress.py')))
OUT=os.environ.get('PICS')
def pic(p,n):
    if OUT:p.wait_for_timeout(300);p.screenshot(path=OUT+'/'+n+'.png')
def one(p,name='Mia Vale'):return P(p,name)[0]
def tab(p,t):p.click('dialog .todo3 button:has-text("%s")'%t);p.wait_for_timeout(150)
def to(p,n,t,**k):
    p.fill('[name=date]',D(n));p.fill('[name=time]',t)
    for a,v in k.items():p.select_option('[name=%s]'%a,v)
    p.click('dialog .go');p.wait_for_timeout(350)
def home(b):
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(0,'09:00',court='Court 2',mins=90)])});p=page(c,'#overview',COACH);p.wait_for_timeout(300);p.click('.go[data-a=log]');p.wait_for_timeout(200)
    bug('Log lesson offers all three',p.locator('dialog .todo3 button').all_inner_texts()==['Log it','Reschedule','Cancel']);pic(p,'1log')
    p.fill('[name=note]','good serve');tab(p,'Reschedule');pic(p,'2move');tab(p,'Log it');bug('typed notes survive a look at the others',p.input_value('[name=note]')=='good serve')
    tab(p,'Reschedule');p.click('dialog .go');p.wait_for_timeout(250);bug('asks for a new time when nothing changed',p.is_visible('dialog') and 'Pick a new' in p.inner_text('#toast'))
    to(p,2,'17:00');x=one(p);e=x['extra'];bug('moves it and keeps length and court',len(e)==1 and (e[0]['date'],e[0]['time'],e[0]['mins'],e[0]['court'],e[0].get('own'))==(D(2),'17:00',90,'Court 2',True),e)
    bug('no lesson taken',x['used']==1 and not x['log'],x);bug('says where it went','Moved to' in p.inner_text('#toast'));pic(p,'3done')
    p.click('[data-a=undo]');p.wait_for_timeout(300);bug('undo puts it back',one(p)['extra'][0]['date']==D(0) and not one(p)['skip'],one(p))
    p.click('.go[data-a=log]');p.wait_for_timeout(150);tab(p,'Cancel');pic(p,'4cancel');p.click('dialog .go');p.wait_for_timeout(300);bug('cancel from Log lesson',not one(p)['extra'] and one(p)['used']==1,one(p));c.close()
def sync(b):
    c=setup(b,{'a1':PL('Mia Vale'),'a2':PL('Jon')});p=page(c,'#overview',COACH);L=[(2,'5pm-6pm','Mia Vale'),(3,'5pm-6pm','Jon')];cal(p,L);p.goto(URL+'#schedule');p.wait_for_timeout(200);pic(p,'5sched')
    p.goto(URL+'#player-a1');p.wait_for_timeout(250);pic(p,'6player');p.click('[data-a=move]');to(p,4,'10:00');cal(p,L);e=one(p)['extra'];bug('a moved calendar lesson stays moved after a sync',[(x['date'],x['time']) for x in e]==[(D(4),'10:00')],e)
    p.goto(URL+'#player-a2');p.wait_for_timeout(250);p.click('[data-a=skip]');p.click('dialog .go');p.wait_for_timeout(300);cal(p,L);bug('a cancelled calendar lesson stays cancelled',not one(p,'Jon')['extra'],one(p,'Jon')['extra']);c.close()
def week(b):
    c=setup(b,{'a1':PL('Mia Vale',slots=[SL(1,'16:00')])});p=page(c,'#player-a1',COACH);p.wait_for_timeout(200);p.click('[data-a=move]');to(p,2,'16:00');x=one(p);bug('one week of a weekly lesson',len(x['slots'])==1 and x['skip']==[D(1)+'T16:00'] and x['extra'][0]['date']==D(2),x)
    c.close();c=setup(b,{'a1':PL('Mia Vale',slots=[SL(1,'16:00')])});p=page(c,'#player-a1',COACH);p.wait_for_timeout(200);p.click('.doing [data-a=log]');p.wait_for_timeout(150);tab(p,'Reschedule');pic(p,'7week');to(p,3,'18:00',r='a');x=one(p)
    bug('every week from then on',[(s['day'],s['time'],s['from']) for s in x['slots']]==[(wd(3),'18:00',D(3))],x);bug('earlier weeks still ask to be logged',len(x['extra'])>=3 and all(e['date']<D(0) for e in x['extra']),x['extra']);c.close()
    c=setup(b,{'a1':PL('Mia Vale',slots=[SL(1,'16:00')])});p=page(c,'#player-a1',COACH);p.wait_for_timeout(200);p.click('[data-a=move]');to(p,1,'16:30',r='a');x=one(p);bug('half an hour later never clashes with itself',[s['time'] for s in x['slots']]==['16:30'],x['slots']);c.close()
def busy(b):
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(1,'09:00')]),'a2':PL('Jon',extra=[EX(2,'09:30')])});p=page(c,'#player-a1',COACH);p.wait_for_timeout(200);said=[];p.once('dialog',lambda d:(said.append(d.message),d.dismiss()));p.click('[data-a=move]');to(p,2,'09:00');bug('warns when she is busy',said and 'Jon' in said[0] and one(p)['extra'][0]['date']==D(1),said);c.close()
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(1,'09:00')]),'a2':PL('Jon',extra=[EX(1,'09:00')])});p=page(c,'#player-a1',COACH);p.wait_for_timeout(200);p.click('[data-a=move]');pic(p,'8both');to(p,2,'09:00');bug('people in the same lesson move together',one(p)['extra'][0]['date']==D(2)==one(p,'Jon')['extra'][0]['date']);c.close()
def note(b):
    R0={'r1':{'pid':'a1','date':D(1),'msg':'sick','email':'mom@example.com'}}
    c=setup(b,{'a1':PL('Mia Vale',emails=['mom@example.com'],extra=[EX(1,'09:00')])},requests=R0);p=page(c,'#overview',COACH);p.wait_for_timeout(300);pic(p,'9note');p.click('.ask2 [data-a=move]');to(p,3,'09:00');bug("moving answers the can't make it note",not db(p).get('requests') and one(p)['extra'][0]['date']==D(3),db(p).get('requests'));c.close()
def client(b):
    c=setup(b,{'a1':PL('Mia Vale',emails=['mom@example.com'],extra=[EX(0,'23:00'),EX(1,'09:00')])});p=page(c,'#me',MOM);p.wait_for_timeout(400)
    bug('the client page is open','Your lessons' in p.inner_text('body'),p.inner_text('body')[:200])
    for h in ['#me','#overview','#schedule','#player-a1']:p.goto(URL+h);p.wait_for_timeout(200);bug('clients get no cancel or reschedule at '+h,not p.locator('[data-a=skip],[data-a=move],[data-a=log],[data-a=ok]').count())
    p.goto(URL+'#me');p.wait_for_timeout(200);p.locator('[data-a=ask]').first.click();p.click('dialog .go');p.wait_for_timeout(300);bug("can't make it leaves the lesson on",len(one(p)['extra'])==2);c.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}))
    for f in (home,sync,week,busy,note,client):t(f.__name__,f,b)
    b.close()
bad=[n for n,g in R if not g];print('\n%d checks, %d problems'%(len(R),len(bad)));sys.exit(bool(bad))
