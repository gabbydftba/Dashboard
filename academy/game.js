'use strict';
/* Grass-court tennis on the home page. Court coordinates: u = left to right (-1 to 1), v = far to near (0 to 1). */
function tennis(root){
  let cx;const cv=root.querySelector('canvas'),out=root.querySelector('[data-score]'),msg=root.querySelector('[data-msg]');
  cx=cv.getContext('2d');
  let W=0,H=0,best=0,run=false,over=true,me=0,ai=0,rally=0,mx=0,tx=0,ax=0,aim=0,last=0,keys={},b,bg;
  /* one swing each: t is seconds since the wind-up began, or -1 at rest; s is the side the ball is on */
  const mySwing={t:-1,s:1},aiSwing={t:-1,s:1};
  const PW=.24,WIN=7;
  const show=()=>{out.textContent='You '+me+'  Coach '+ai+'  Rally '+rally+'  Best '+best};
  const serve=dir=>{b={u:0,v:dir>0?.04:.96,du:0,dir,sp:.72};b.du=(Math.random()-.5)*1.1*b.sp;rally=0;aim=(Math.random()-.5)*.2;show()};
  /* flat table to screen */
  const px=(u,v)=>{const w=Math.pow(v,1.2),s=.6+.4*w;return[W/2+u*s*W*.43,H*.2+w*H*.62,s]};
  /* ball height: up off the bat, one bounce on the other side, then up to the other bat */
  const lift=()=>{const p=b.dir>0?b.v:1-b.v,k=.72;return p<k?Math.sin((.13+.87*p/k)*Math.PI)*.15:Math.sin((p-k)/(1-k)*Math.PI*.55)*.055};
  function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);scene(d);draw()}
  const quad=(p,f)=>{cx.beginPath();p.forEach((q,i)=>{const[x,y]=px(q[0],q[1]);i?cx.lineTo(x,y):cx.moveTo(x,y)});cx.closePath();cx.fillStyle=f;cx.fill()};
  const line=(a,c,w)=>{const p=px(...a),q=px(...c);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.lineWidth=w;cx.stroke()};
  /* the still part of the picture, drawn once per size */
  function scene(d){
    bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const main=cx,g=bg.getContext('2d');g.setTransform(d,0,0,d,0,0);
    const top=H*.15;g.fillStyle='#0b2616';g.fillRect(0,0,W,top);
    const cols=['#e8dcc8','#b98d6b','#7a4f35','#d9d9e6','#6b4c9a','#3f7d53','#c9b458','#f0efe9'];
    for(let y=5,row=0;y<top-12;y+=9,row++)for(let x=(row%2)*4;x<W;x+=8){const n=Math.abs(Math.sin(x*12.9+row*78.2)*43758)%1;if(n<.16)continue;g.globalAlpha=.32+.3*(y/top);g.fillStyle=cols[Math.floor(n*97)%cols.length];g.beginPath();g.arc(x+n*3,y+n*2,2.7,0,7);g.fill()}
    g.globalAlpha=1;g.fillStyle='#124a2a';g.fillRect(0,top-12,W,16);g.fillStyle='#5a2d82';g.fillRect(0,top+1,W,3);
    g.fillStyle='#2c6e35';g.fillRect(0,top+4,W,H);
    cx=g;
    const N=10;for(let i=-2;i<N+3;i++)quad([[-3,Math.max(-.12,i/N)],[3,Math.max(-.12,i/N)],[3,Math.max(-.12,(i+1)/N)],[-3,Math.max(-.12,(i+1)/N)]],i%2?'#3f8a43':'#4a9a4c');
    const worn=(u,v,w,h,a)=>{const[x,y,k]=px(u,v);g.fillStyle='rgba(196,168,104,'+a+')';g.beginPath();g.ellipse(x,y,W*w*k,H*h*k,0,0,7);g.fill()};
    worn(0,.985,.17,.035,.3);worn(0,.985,.1,.022,.3);worn(0,.03,.17,.026,.26);worn(0,.03,.1,.016,.26);
    g.strokeStyle='#fbfbf3';g.lineCap='square';
    line([-1,0],[1,0],2);line([-1,1],[1,1],4);line([-1,0],[-1,1],2.5);line([1,0],[1,1],2.5);line([-.75,0],[-.75,1],2);line([.75,0],[.75,1],2);
    line([-.75,.231],[.75,.231],1.8);line([-.75,.769],[.75,.769],2.6);line([0,.231],[0,.769],2);line([0,0],[0,.02],2);line([0,.975],[0,1],3);
    cx=main;
  }
  const ease=x=>x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*ease(Math.max(0,Math.min(1,k)));
  /* rest, wind up, swing through the ball at .3 seconds, follow through, recover */
  function angle(w){const t=w.t,s=w.s,rest=.16*s;if(t<0)return rest;if(t<.16)return mix(rest,1.25*s,t/.16);if(t<.3){const k=(t-.16)/.14;return 1.25*s*(1-k*k)}if(t<.44){const k=(t-.3)/.14;return-1.15*s*(1-(1-k)*(1-k))}return mix(-1.15*s,rest,(t-.44)/.26)}
  function racket(u,v,w,frame,grip){
    const[x,y,k]=px(u,v),q=W*.43*PW*k*.62,near=v>.5;cx.save();cx.translate(x,y+(near?q*.1:-q*.5));
    cx.fillStyle='#0a2a1255';cx.beginPath();cx.ellipse(0,q*(near?1.25:1.7),q*.85,q*.18,0,0,7);cx.fill();
    const L=q*2.15,a=angle(w);cx.translate(0,L);cx.rotate(a);cx.translate(0,-L);
    cx.lineCap='round';cx.lineJoin='round';
    cx.strokeStyle=frame;cx.lineWidth=q*.13;cx.beginPath();cx.moveTo(-q*.5,q*.78);cx.lineTo(0,q*1.42);cx.lineTo(q*.5,q*.78);cx.stroke();
    cx.strokeStyle=grip;cx.lineWidth=q*.24;cx.beginPath();cx.moveTo(0,q*1.5);cx.lineTo(0,q*2.1);cx.stroke();
    cx.save();cx.beginPath();cx.ellipse(0,0,q*.78,q*.98,0,0,7);cx.fillStyle='#ffffff2e';cx.fill();cx.clip();
    cx.strokeStyle='#fffef0cc';cx.lineWidth=Math.max(.6,q*.026);cx.beginPath();const g=q*.19;for(let i=-5;i<=5;i++){cx.moveTo(i*g,-q);cx.lineTo(i*g,q);cx.moveTo(-q,i*g);cx.lineTo(q,i*g)}cx.stroke();cx.restore();
    cx.strokeStyle=frame;cx.lineWidth=q*.15;cx.beginPath();cx.ellipse(0,0,q*.8,q,0,0,7);cx.stroke();
    cx.strokeStyle='#ffffff66';cx.lineWidth=q*.04;cx.beginPath();cx.ellipse(0,0,q*.84,q*1.04,0,3.5,5.2);cx.stroke();cx.restore();
  }
  function draw(){
    if(!bg)return;cx.clearRect(0,0,W,H);cx.drawImage(bg,0,0,W,H);
    racket(ax,0,aiSwing,'#1b2a4a','#0d1117');
    const ball=()=>{if(!b)return;const[x,y,s]=px(b.u,b.v),r=Math.max(5,W*.014)*s,by=y-r-lift()*H;cx.fillStyle='#0a2a1277';cx.beginPath();cx.ellipse(x,y,r*1.05,r*.45,0,0,7);cx.fill();cx.fillStyle='#d9f04a';cx.beginPath();cx.arc(x,by,r,0,7);cx.fill();cx.strokeStyle='#ffffffcc';cx.lineWidth=r*.18;cx.beginPath();cx.arc(x-r*1.1,by,r*.95,-.75,.75);cx.stroke()};
    const net=()=>{const[x1,y1]=px(-1.09,.5),[x2]=px(1.09,.5),h=H*.058,mid=(x1+x2)/2,sag=h*.16;
      const top=()=>{cx.moveTo(x1,y1-h);cx.quadraticCurveTo(mid,y1-h+sag*2,x2,y1-h)};
      cx.fillStyle='#0b1f1240';cx.beginPath();top();cx.lineTo(x2,y1);cx.lineTo(x1,y1);cx.closePath();cx.fill();
      cx.save();cx.clip();cx.strokeStyle='#0b1f1299';cx.lineWidth=.8;cx.beginPath();for(let x=x1;x<x2;x+=6){cx.moveTo(x,y1-h);cx.lineTo(x,y1)}for(let y=y1-h;y<y1;y+=5){cx.moveTo(x1,y);cx.lineTo(x2,y)}cx.stroke();cx.restore();
      cx.strokeStyle='#fbfbf3';cx.lineCap='round';cx.lineWidth=4;cx.beginPath();top();cx.stroke();cx.lineWidth=2.5;cx.beginPath();cx.moveTo(mid,y1-h+sag);cx.lineTo(mid,y1);cx.stroke();
      cx.strokeStyle='#123d22';cx.lineWidth=5;cx.beginPath();cx.moveTo(x1,y1-h-2);cx.lineTo(x1,y1+2);cx.moveTo(x2,y1-h-2);cx.lineTo(x2,y1+2);cx.stroke()};
    if(b&&b.v<.5){ball();net()}else{net();ball()}
    racket(mx,1,mySwing,'#6b2fa0','#fbfbf3');
  }
  function point(mine){mine?me++:ai++;show();
    if(me>=WIN||ai>=WIN){over=true;run=false;b=null;msg.textContent=(me>ai?'Game, set, match!':'Coach wins.')+' Tap to play again';msg.hidden=false}
    else serve(mine?-1:1)}
  function step(dt){
    if(keys.ArrowLeft)tx-=2.2*dt;if(keys.ArrowRight)tx+=2.2*dt;tx=Math.max(-1,Math.min(1,tx));mx+=(tx-mx)*Math.min(1,dt*22);
    const goal=b.dir<0?b.u+aim:0,m=.95*dt;ax+=Math.max(-m,Math.min(m,goal-ax));
    b.v+=b.dir*b.sp*dt;b.u+=b.du*dt;
    const mine=b.dir>0,w=mine?mySwing:aiSwing,left=(mine?1-b.v:b.v)/b.sp;
    if(left<=.3&&w.t<0){w.t=.3-left;w.s=b.u+b.du*left>=(mine?mx:ax)?1:-1}
    for(const x of[mySwing,aiSwing])if(x.t>=0){x.t+=dt;if(x.t>.7)x.t=-1}
    const hit=(x)=>{const o=(b.u-x)/PW;if(Math.abs(o)>1.12)return false;b.dir*=-1;b.sp=Math.min(1.5,b.sp*1.045);b.du=(Math.max(-.86,Math.min(.86,b.u*.35+o*.6+(Math.random()-.5)*.35))-b.u)*b.sp;rally++;if(rally>best)best=rally;aim=(Math.random()-.5)*(.34+Math.min(.5,rally*.035));show();return true};
    if(b.dir>0&&b.v>=1){b.v=1;if(!hit(mx))point(false)}else if(b.dir<0&&b.v<=0){b.v=0;if(!hit(ax))point(true)}
  }
  function loop(t){if(!run||!cv.isConnected)return;const dt=Math.min(.033,(t-last)/1000);last=t;step(dt);draw();if(run)requestAnimationFrame(loop)}
  function go(){if(run)return;if(over){me=ai=0;over=false;serve(1)}run=true;from=scrollY;msg.hidden=true;last=performance.now();requestAnimationFrame(loop)}
  function pause(){if(!run)return;run=false;msg.textContent='Paused. Tap to keep playing';msg.hidden=false}
  /* scrolling away ends the game and clears everything */
  function reset(){if(over&&!me&&!ai&&!best)return;run=false;over=true;b=null;me=ai=rally=best=0;mx=tx=ax=0;mySwing.t=aiSwing.t=-1;msg.textContent='Tap to play, slide to swing';msg.hidden=false;show();draw()}
  let from=0;const scrolled=()=>{if(!cv.isConnected)return removeEventListener('scroll',scrolled);if(Math.abs(scrollY-from)>24)reset()};addEventListener('scroll',scrolled,{passive:true});
  const move=e=>{const r=cv.getBoundingClientRect();tx=(e.clientX-r.left-r.width/2)/(r.width*.43)};
  cv.addEventListener('pointerdown',e=>{move(e);go();cv.classList.add('tap');cv.focus({preventScroll:true})});cv.addEventListener('pointermove',move);
  cv.addEventListener('keydown',e=>{cv.classList.remove('tap');if(e.key.startsWith('Arrow')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){keys[e.key]=true;e.preventDefault()}else if(e.key===' '||e.key==='Enter'){e.preventDefault();run?pause():go()}});
  cv.addEventListener('keyup',e=>{keys[e.key]=false});cv.addEventListener('blur',()=>{keys={}});
  const hide=()=>{if(!cv.isConnected)return document.removeEventListener('visibilitychange',hide);if(document.hidden)pause()};document.addEventListener('visibilitychange',hide);
  new IntersectionObserver(a=>{if(!a[a.length-1].isIntersecting)reset()},{threshold:.15}).observe(cv);new ResizeObserver(size).observe(cv);
  show();size();
}
