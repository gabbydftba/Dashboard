"""Homework picker test:  python3 academy/test/homework.py"""
import os,json,sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'run.py')).read().split('with sync_playwright')[0])
SH=os.environ.get('SHOTS')
pl=lambda **k:{'name':'Ana Oak','start':'2026-01-01','track':'beginner','scores':[{'date':'2026-02-01','v':[2,3,1,4,2]}],'work':['Bring water','USTA: Four square'],'log':[],'emails':['mom@example.com'],**k}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-sandbox'])
    c=ctx(b);p=c.new_page();p.on('pageerror',lambda e:(print('JS',e),errs.append(str(e))));p.goto(URL)
    p.evaluate("d=>localStorage.setItem('fakeDB',d)",json.dumps({'players':{'k1':pl()},'meta':{'app':{'v':1,'since':'2026-01-01'}}}))
    p.add_init_script("try{sessionStorage.fakeUser||sessionStorage.setItem('fakeUser',%s)}catch(e){}"%json.dumps(json.dumps(COACH)))
    p.goto(URL+'?a#player-k1');p.wait_for_timeout(900);p.click('[data-a=work]');p.wait_for_timeout(200)
    work=lambda:db(p)['players']['k1']['work']
    h=p.eval_on_selector_all('#hwlist h3','e=>e.map(x=>x.innerText.split("\\n")[0])');ok('grouped by the five skills',h==['Technique','Footwork','Mental toughness','Confidence','Self-improvement'],h)
    ok('shows her score',"1 of 5 now" in p.inner_text('#hwlist'));ok('everything is there',p.locator('[data-hw]').count()==p.evaluate('new Set([...TRAINING,...DRILLS,...LINKS].map(x=>x.t)).size-1'),p.locator('[data-hw]').count())
    ok('what she has is ticked',p.locator('[data-hw]:checked').count()==1 and p.input_value('#dlg textarea')=='Bring water')
    shot(p,'homework');SH and p.screenshot(path=SH+'/hw1.png')
    p.click('#hwpick button:has-text("Confidence")');ok('one skill at a time',p.locator('#hwlist h3').count()==1);p.check('[data-hw="Free: Three wins journal"]');p.uncheck('[data-hw="USTA: Four square"]')
    p.click('#hwpick button:has-text("Footwork")');p.check('[data-hw="USTA: Jump rope drills"]');p.click('.hwrow:has-text("Shadow split step") summary');SH and p.screenshot(path=SH+'/hw2.png');ok('steps open','Land soft' in p.inner_text('#hwlist'));ok('open steps fit',p.evaluate("document.querySelector('#dlg').scrollWidth-document.querySelector('#dlg').clientWidth")<=0)
    p.click('#hwpick button:has-text("All")');n=p.locator('[data-hw]').count();p.check('#hwfit');ok('level filter',0<p.locator('[data-hw]').count()<n);p.fill('#hwq','jump');ok('search',p.locator('[data-hw]').count()==1 and p.locator('[data-hw]:checked').count()==1)
    p.fill('#dlg textarea','Bring water\nServe toss');ok('button counts','2 picked' in p.inner_text('#dlg .go'));p.click('#dlg .go');p.wait_for_timeout(600)
    ok('saved, picks outside the search too',sorted(work())==sorted(['Bring water','Serve toss','Free: Three wins journal','USTA: Jump rope drills']),work())
    t=p.inner_text('#app');ok('reads well on her page','Free:' not in t and 'Three wins journal' in t,t);p.locator('.how summary').first.scroll_into_view_if_needed();p.click('.how summary');SH and p.screenshot(path=SH+'/hw3.png')
    p.goto(URL+'?b#recap-k1');p.wait_for_timeout(900);t=p.inner_text('#app');ok('reads well in a recap','Free:' not in t and 'USTA:' not in t and 'Three wins journal' in t,t)
    p.evaluate("u=>sessionStorage.setItem('fakeUser',u)",json.dumps(MOM));p.goto(URL+'?c#me');p.wait_for_timeout(1000);t=p.inner_text('#app');ok('the client sees it with the steps','Three wins journal' in t and 'Jump rope drills' in t and p.locator('.how').count()==1,t);p.click('.how summary');ok('client can open steps','brave choice' in p.inner_text('#app'));SH and (p.locator('.how').scroll_into_view_if_needed(),p.screenshot(path=SH+'/hw4.png'))
    b.close()
print(len(errs),'problems');sys.exit(bool(errs))
