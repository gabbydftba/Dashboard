"""Harder checks than run.py: python3 academy/test/stress.py. Made-up clients only."""
import sys,re,json,random,os,datetime as dt
HERE=os.path.dirname(os.path.abspath(__file__));sys.argv=['x'];src=open(HERE+'/run.py').read()
exec(src.split('with sync_playwright() as pw:')[0].replace("os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))",repr(os.path.dirname(HERE))))
R=[]
def bug(n,good,info=''):
    R.append((n,good));print(('fine  ' if good else 'BUG   ')+n+('' if good else '  :: '+str(info)[:350].replace('\n',' / ')),flush=True)
T=dt.date.today();D=lambda n:(T+dt.timedelta(n)).isoformat();wd=lambda n:((T+dt.timedelta(n)).weekday()+1)%7
PL=lambda name,**k:{'name':name,'age':10,'track':'beginner','contact':'','start':D(-60),'total':5,'used':1,'slots':[],'extra':[],'skip':[],'log':[],'emails':[],**k}
EX=lambda n,t,**k:{'date':D(n),'time':t,'mins':60,'court':'',**k}
SL=lambda n,t:{'day':wd(n),'time':t,'mins':60,'court':'','from':''}
q=lambda d:'%d%%2F%d%%2F%d'%((T+dt.timedelta(d)).month,(T+dt.timedelta(d)).day,(T+dt.timedelta(d)).year)
def setup(b,players,**kw):
    c=ctx(b);p=c.new_page();p.goto(URL+'icon-192.png');p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'meta':{'app':{'v':1,'since':D(-30)}},'players':players,**kw}));p.close();return c
P=lambda g,name:[x for x in db(g)['players'].values() if x['name']==name]
names=lambda g:sorted(x['name'] for x in db(g)['players'].values())
def cal(p,lines,full=True):
    p.goto(URL+'#lessons='+('Lessons%20update%0A' if full else '')+'%0A'.join('Lesson%3A%20'+q(n)+'%20'+t+'%20'+w.replace(' ','%20') for n,t,w in lines));p.wait_for_timeout(450)
def t(name,fn,b):
    try:fn(b)
    except Exception as e:bug(name+' (test stopped)',False,str(e).split('\n')[0])
def two_same_day(b):
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(1,'09:00'),EX(1,'16:00')])});p=page(c,'#schedule',COACH);p.locator('[data-a=skip]').first.click();p.wait_for_timeout(150);p.click('dialog .go');p.wait_for_timeout(300)
    bug('cancel one of two lessons on the same day keeps the other',len(P(p,'Mia Vale')[0]['extra'])==1,P(p,'Mia Vale')[0]['extra']);c.close()
    c=setup(b,{'a1':PL('Mia Vale',slots=[SL(1,'09:00')],extra=[EX(1,'16:00')])});p=page(c,'#schedule',COACH);p.locator('.week [data-a=skip]').first.click();p.wait_for_timeout(150);p.click('dialog .go');p.wait_for_timeout(300);x=P(p,'Mia Vale')[0]
    bug('cancel the weekly 9 am keeps the one-time 4 pm',len(x['extra'])==1 and x['skip']==[D(1)+'T09:00'],(x['extra'],x['skip']));c.close()
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(0,'09:00'),EX(0,'16:00')])});p=page(c,'#schedule',COACH);p.locator('.week [data-a=log]').first.click();p.click('dialog .go');p.wait_for_timeout(300)
    n=p.locator('.week .slot:has-text("Done")').count();bug('logging one of two lessons today leaves the other open',n==1,'%d of 2 marked done'%n);c.close()
def rename(b):
    c=setup(b,{'a1':PL('Mia Vale'),'a2':PL('Jon')});p=page(c,'#overview',COACH);cal(p,[(2,'5pm-6pm','Mia Vale private lesson'),(3,'5pm-6pm','Jon tennis')])
    bug('calendar titles do not rename clients',names(p)==['Jon','Mia Vale'],names(p));c.close()
def notpeople(b):
    c=setup(b,{'a1':PL('Mia Vale')});p=page(c,'#overview',COACH);cal(p,[(2,'5pm-6pm','Mia Vale')]+[(3,'5pm-6pm',w) for w in ['Dentist','Doctor appointment','Rent','Flight to Denver','Hair appointment','Dinner Sarah','Gym','Zoom interview','Oil change']])
    x=[n for n in names(p) if n!='Mia Vale'];bug('calendar events that are not clients are skipped',not x,x);c.close()
def same_first(b):
    c=setup(b,{'a1':PL('Sam Lee'),'a2':PL('Sam Fox')});p=page(c,'#overview',COACH);cal(p,[(2,'5pm-6pm','Sam')]);bug('a first name two clients share does not make a third client',len(names(p))==2,names(p));c.close()
def nickname(b):
    c=setup(b,{'a1':PL("Zoë Lin")});p=page(c,'#overview',COACH);cal(p,[(2,'5pm-6pm','Zoe Lin')]);bug('accents do not make a duplicate client',len(names(p))==1,names(p));c.close()
def wipe(b):
    c=setup(b,{'a1':PL('Mia Vale'),'a2':PL('Jon Park')});p=page(c,'#schedule',COACH);p.click('.head [data-a=slot]');p.select_option('[name=p]','a2');p.fill('[name=date]',D(3));p.select_option('[name=r]','o');p.click('dialog .go');p.wait_for_timeout(300);assert len(P(p,'Jon Park')[0]['extra'])==1
    cal(p,[(2,'5pm-6pm','Mia Vale')]);bug('hand-added lesson survives the calendar sync',len(P(p,'Jon Park')[0]['extra'])==1,P(p,'Jon Park')[0]['extra'])
    p.goto(URL+'#lessons=Lessons%20update%0A');p.wait_for_timeout(400);bug('asks before clearing an empty calendar',p.is_visible('dialog') and len(P(p,'Mia Vale')[0]['extra'])==1);p.click('dialog .go');p.wait_for_timeout(300);bug('deleting the last calendar lesson clears it here',not P(p,'Mia Vale')[0]['extra'],P(p,'Mia Vale')[0]['extra']);c.close()
def backdate(b):
    c=setup(b,{'a1':PL('New Kid',start=D(0))});p=page(c,'#schedule',COACH);p.click('.head [data-a=slot]');p.fill('[name=date]',D(-7));p.click('dialog .go');p.wait_for_timeout(300);p.click('[data-n="-1"]');p.wait_for_timeout(200)
    bug('a weekly lesson with a past first date shows from that date','New Kid' in p.inner_text('.week'),'nothing shown last week');c.close()
def twice(b):
    c=setup(b,{'a1':PL('Mia Vale')});p=page(c,'#schedule',COACH)
    for _ in range(2):p.click('.head [data-a=slot]');p.fill('[name=date]',D(1));p.select_option('[name=r]','o');p.click('dialog .go');p.wait_for_timeout(250)
    bug('adding the same lesson twice does not double it',len(P(p,'Mia Vale')[0]['extra'])==1,P(p,'Mia Vale')[0]['extra']);c.close()
def utr(b):
    c=setup(b,{'a1':PL('Mia Vale')});p=page(c,'#player-a1',COACH);p.click('.doing [data-a=edit]');p.fill('[name=contact]','Rosa (mom)');p.fill('[name=utr]','17');p.click('dialog .go:not([type=button])');p.wait_for_timeout(300)
    bug('a UTR typo does not throw away the other edits',p.is_visible('dialog') or P(p,'Mia Vale')[0]['contact']=='Rosa (mom)','form closed, nothing saved');c.close()
def undo_race(b):
    c=setup(b,{'a1':PL('Mia Vale',emails=['mom@example.com'],extra=[EX(2,'10:00')]),'a2':PL('Jon')});p=page(c,'#player-a2',COACH);p.click('.doing [data-a=log]');p.click('dialog .go');p.wait_for_timeout(300)
    m=page(c,'#me',MOM);m.click('[data-a=ask]');m.fill('dialog textarea','Sick');m.click('dialog .go');m.wait_for_timeout(400);assert db(p).get('requests')
    if p.locator('[data-a=undo]').count():p.evaluate("document.querySelector('[data-a=undo]').click()")
    p.wait_for_timeout(300);bug("coach's Undo does not delete a client's new request",bool(db(p).get('requests')),'request gone');
    s=page(c,'#player-a2',COACH);p.goto(URL+'#player-a2');p.wait_for_timeout(200);p.click('.doing [data-a=log]');p.click('dialog .go');p.wait_for_timeout(250);s.fill('#qm','from my laptop');s.click('[data-a=qsave]');s.wait_for_timeout(300)
    s.goto(URL+'#player-a1');s.wait_for_timeout(200);s.click('.doing [data-a=log]');s.click('dialog .go');s.wait_for_timeout(300)
    p.evaluate("document.querySelector('[data-a=undo]').click()");p.wait_for_timeout(300);bug('Undo on one device keeps what another device just added',len(P(p,'Mia Vale')[0]['log'])==1,'other device\'s lesson was removed');c.close()
def nasty(b):
    N='<img src=x onerror=window.HACK=1>"\'&';c=setup(b,{'a1':PL(N,contact=N,emails=['mom@example.com'],slots=[{**SL(1,'10:00'),'court':N}],goals=[{'t':N,'done':''}],work=[N],log=[{'date':D(-3),'focus':1,'note':N}],recaps=[{'id':'r1','date':D(-1),'text':N,'notes':[{'date':D(-1),'text':N}],'goals':[N],'next':[N],'work':[N]}])},requests={'q1':{'pid':'a1','date':D(1),'msg':N,'email':'mom@example.com'}},signups={'u9':{'email':'a@b.co','name':N,'player':N,'date':D(0)}},coaches={'c9':{'email':'z@z.co','name':N,'date':D(0),'ok':False}});h=0
    for who,rs in((COACH,['overview','players','schedule','past','player-a1','recap-a1','me-a1','coaches','more']),(MOM,['me','pricing','training'])):
        for r in rs:g=page(c,'#'+r,who);h+=bool(g.evaluate('window.HACK'));g.close()
    bug('code typed into names or messages never runs',not h,h)
    L='Bartholomew-Alexandrington Montgomery-Featherstonehaugh the Third '*2;w=0
    c2=setup(b,{'a1':PL(L,emails=['mom@example.com'],slots=[SL(1,'10:00')],goals=[{'t':'x'*120,'done':''}],work=['https://example.com/'+'a'*150],priv=[],recaps=[{'id':'r1','date':D(-1),'text':'w'*200,'notes':[],'goals':[],'next':[],'work':[]}])},requests={'q1':{'pid':'a1','date':D(1),'msg':'z'*200,'email':'mom@example.com'}});bad=[]
    for W in(320,390,768,1280):
        for who,rs in((COACH,['overview','players','schedule','past','player-a1','recap-a1','me-a1','more','plans','drills','help','add','pricing']),(MOM,['me','pricing','training'])):
            for r in rs:
                g=c2.new_page();g.set_viewport_size({'width':W,'height':800});g.add_init_script("sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s)"%json.dumps(json.dumps(who)));g.goto(URL+'#'+r);g.wait_for_timeout(220);o=g.evaluate('document.documentElement.scrollWidth-innerWidth')
                if o>0:bad.append((W,r,o))
                g.close()
    bug('very long names fit every page at 4 screen sizes',not bad,bad);c.close();c2.close()
def midnight(b):
    c=setup(b,{'a1':PL('Mia Vale',extra=[EX(0,'10:00'),EX(1,'11:00')])});p=c.new_page();p.add_init_script("sessionStorage.setItem('fakeUser',%s)"%json.dumps(json.dumps(COACH)));p.clock.install(time=dt.datetime.combine(T,dt.time(23,58)));p.goto(URL+'#schedule');p.clock.run_for(1500);p.wait_for_timeout(300);p.clock.run_for(1500)
    a=p.inner_text('.week .now');p.clock.run_for(5*60000);p.wait_for_timeout(300);z=p.inner_text('.week .now');bug('page left open past midnight moves to the new day',a!=z,z);c.close()
def halfpack(b):
    c=setup(b,{'a1':PL('Mia Vale',total=5,used=5)});p=page(c,'#player-a1',COACH);p.click('.doing [data-a=log]');p.click('dialog .go');p.wait_for_timeout(300);x=P(p,'Mia Vale')[0];
    p.evaluate("document.querySelector('dialog').close()");p.locator('[data-a=pack]').first.click();p.fill('[name=n]','5');p.click('dialog .go');p.wait_for_timeout(300);y=P(p,'Mia Vale')[0];bug('a lesson taught after the package ran out comes off the renewal',y['total']-y['used']==4,'used %s of %s before, %s of %s left after renewing with 5'%(x['used'],x['total'],y['total']-y['used'],y['total']));c.close()
    c=setup(b,{'a1':PL('Mia Vale',total=5,used=1,extra=[EX(0,'09:00',mins=90)])});p=page(c,'#schedule',COACH);p.locator('.week [data-a=log]').first.click();bug('90 minute lesson can take 1.5 hours',False if p.locator('[name=u] option').all_inner_texts()==['None','1 hour','2 hours','3 hours'] else True,'choices are None, 1, 2 or 3 hours, and it picks '+p.eval_on_selector('[name=u]','e=>e.value'));c.close()
def badlink(b):
    c=setup(b,{'a1':PL('Mia Vale')});
    for r in['player-nope','recap-nope','me-nope','zzz','with-','lessons=','lessons=%E0%A4%A','coach']:
        g=page(c,'#'+r,COACH);bug('odd link #'+r+' still opens something',len(txt(g))>60,txt(g)[:80]);g.close()
    c.close()
def monkey(b):
    random.seed(5);seen=set();n=0
    for who,w,fresh in((COACH,390,0),(COACH,1280,0),(MOM,390,0),(COACH,390,1)):
        for rnd in range(3):
            c=setup(b,{} if fresh else {'a1':PL('Mia Vale',emails=['mom@example.com'],slots=[SL(1,'10:00')],log=[{'date':D(-7*i),'focus':i%5,'note':''} for i in range(1,5)]),'a2':PL('Jon Park',extra=[EX(0,'09:00')])},requests={} if fresh else {'q1':{'pid':'a1','date':D(1),'msg':'hi','email':'mom@example.com'}})
            p=c.new_page();p.set_viewport_size({'width':w,'height':844});E=[];p.on('pageerror',lambda e:E.append(str(e)));p.on('dialog',lambda d:d.accept());p.add_init_script("sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s);window.open=()=>null"%json.dumps(json.dumps(who)));p.goto(URL+'#overview');p.wait_for_timeout(300);last=[]
            for i in range(170):
                a=p.evaluate("""r=>{const top=document.querySelector('dialog[open]')||document,l=[...top.querySelectorAll('button,a[href^="#"],summary,select,input[type=checkbox]')].filter(e=>e.getClientRects().length&&!e.disabled&&!['out','export','blankfile','pickfile','import','signin'].includes(e.dataset?.a));if(!l.length)return'';const e=l[Math.floor(r*l.length)],k=(e.dataset?.a||e.getAttribute('href')||e.tagName+(e.innerText||'').slice(0,20));
                  for(const t of top.querySelectorAll('input:not([type]),textarea'))if(!t.value&&r>.4)t.value='test '+Math.floor(r*99);if(e.tagName==='SELECT'){e.selectedIndex=Math.floor(r*7919)%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click();return k}""",random.random());seen.add(a);last.append(a);n+=1;p.wait_for_timeout(12)
                if not a:break
                if E:print('   JS',E[0][:200],'after',last[-4:],'as',who['displayName'],w);bug('random tapping causes no errors: '+E[0][:60],False,last[-4:]);E.clear()
                if len(txt(p).strip())<25:bug('page never goes blank',False,last[-4:]);p.goto(URL+'#overview')
            c.close()
    bug('random tapping, %d taps, %d different buttons'%(n,len(seen)),True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for f in(two_same_day,rename,notpeople,same_first,nickname,wipe,backdate,twice,utr,undo_race,nasty,midnight,halfpack,badlink,monkey):t(f.__name__,f,b)
    b.close()
print(sum(not g for _,g in R),'problems of',len(R),'| js errors:',errs)
