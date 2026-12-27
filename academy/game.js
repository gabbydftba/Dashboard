'use strict';
/* Ping-pong on the home page. Table coordinates: u = left to right (-1 to 1), v = far to near (0 to 1). */
function pingPong(root){
  const cv=root.querySelector('canvas'),cx=cv.getContext('2d'),out=root.querySelector('[data-score]'),msg=root.querySelector('[data-msg]'),KEY='academy-rally';
  let W=0,H=0,best=0,run=false,over=true,me=0,ai=0,rally=0,mx=0,tx=0,ax=0,aim=0,last=0,keys={},b;
  try{best=+localStorage.getItem(KEY)||0}catch(e){}
  const PW=.24,WIN=7;
  const show=()=>{out.textContent='You '+me+'  Coach '+ai+'  Rally '+rally+'  Best '+best};
  const serve=dir=>{b={u:0,v:dir>0?.04:.96,du:(Math.random()-.5)*.7,dir,sp:.72};rally=0;aim=(Math.random()-.5)*.2;show()};
  /* flat table to screen */
  const px=(u,v)=>{const w=Math.pow(v,1.2),s=.6+.4*w;return[W/2+u*s*W*.43,H*.2+w*H*.62,s]};
  /* ball height: up off the bat, one bounce on the other side, then up to the other bat */
  const lift=()=>{const p=b.dir>0?b.v:1-b.v,k=.72;return p<k?Math.sin((.25+.75*p/k)*Math.PI)*.15:Math.sin((p-k)/(1-k)*Math.PI*.55)*.09};
  function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);draw()}
  const quad=(p,f)=>{cx.beginPath();p.forEach((q,i)=>{const[x,y]=px(q[0],q[1]);i?cx.lineTo(x,y):cx.moveTo(x,y)});cx.closePath();cx.fillStyle=f;cx.fill()};
  const line=(a,c,w)=>{const p=px(...a),q=px(...c);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.lineWidth=w;cx.stroke()};
  function bat(u,v,col,edge){const[x,y,s]=px(u,v),r=W*.43*PW*s*.62;cx.save();cx.translate(x,y+(v>.5?r*.25:-r*.35));
    cx.fillStyle='#0006';cx.beginPath();cx.ellipse(r*.12,r*.95,r*.9,r*.22,0,0,7);cx.fill();
    cx.fillStyle='#b98046';cx.beginPath();cx.roundRect(-r*.17,r*.7,r*.34,r*.95,r*.12);cx.fill();
    cx.fillStyle=edge;cx.beginPath();cx.ellipse(0,0,r,r*.98,0,0,7);cx.fill();cx.fillStyle=col;cx.beginPath();cx.ellipse(-r*.04,-r*.04,r*.9,r*.88,0,0,7);cx.fill();cx.restore()}
  function draw(){
    cx.clearRect(0,0,W,H);
    const[lx,ly]=px(-1,1),[rx]=px(1,1);cx.fillStyle='#0a2350';cx.fillRect(lx,ly-1,rx-lx,H*.035);
    quad([[-1,0],[1,0],[1,1],[-1,1]],'#1859c4');quad([[-1,.5],[1,.5],[1,1],[-1,1]],'#1f6feb');
    cx.strokeStyle='#e6edf3';cx.lineCap='round';line([-1,0],[1,0],2);line([-1,1],[1,1],3.5);line([-1,0],[-1,1],2.5);line([1,0],[1,1],2.5);cx.globalAlpha=.55;line([0,0],[0,1],1.5);cx.globalAlpha=1;
    bat(ax,0,'#2b323b','#0d1117');
    const ball=()=>{if(!b)return;const[x,y,s]=px(b.u,b.v),r=Math.max(5,W*.014)*s;cx.fillStyle='#0007';cx.beginPath();cx.ellipse(x,y,r*1.05,r*.45,0,0,7);cx.fill();cx.fillStyle='#d9f04a';cx.beginPath();cx.arc(x,y-r-lift()*H,r,0,7);cx.fill()};
    const net=()=>{const[x1,y1]=px(-1.06,.5),[x2]=px(1.06,.5),h=H*.055;cx.fillStyle='#e6edf326';cx.fillRect(x1,y1-h,x2-x1,h);cx.strokeStyle='#e6edf340';cx.lineWidth=1;for(let x=x1+8;x<x2;x+=8){cx.beginPath();cx.moveTo(x,y1-h);cx.lineTo(x,y1);cx.stroke()}cx.fillStyle='#fff';cx.fillRect(x1,y1-h-1,x2-x1,3)};
    if(b&&b.v<.5){ball();net()}else{net();ball()}
    bat(mx,1,'#f85149','#8e1519');
  }
  function point(mine){mine?me++:ai++;show();
    if(me>=WIN||ai>=WIN){over=true;run=false;b=null;msg.textContent=(me>ai?'You win!':'Coach wins.')+' Tap to play again';msg.hidden=false}
    else serve(mine?-1:1)}
  function step(dt){
    if(keys.ArrowLeft)tx-=2.2*dt;if(keys.ArrowRight)tx+=2.2*dt;tx=Math.max(-1,Math.min(1,tx));mx+=(tx-mx)*Math.min(1,dt*22);
    const goal=b.dir<0?b.u+aim:0,m=1.05*dt;ax+=Math.max(-m,Math.min(m,goal-ax));
    b.v+=b.dir*b.sp*dt;b.u+=b.du*dt;if(Math.abs(b.u)>.97){b.u=Math.sign(b.u)*.97;b.du*=-1}
    const hit=(x)=>{const o=(b.u-x)/PW;if(Math.abs(o)>1.12)return false;b.dir*=-1;b.sp=Math.min(1.5,b.sp*1.045);b.du=o*.95+(Math.random()-.5)*.25;rally++;if(rally>best){best=rally;try{localStorage.setItem(KEY,best)}catch(e){}}aim=(Math.random()-.5)*(.2+Math.min(.34,rally*.022));show();return true};
    if(b.dir>0&&b.v>=1){b.v=1;if(!hit(mx))point(false)}else if(b.dir<0&&b.v<=0){b.v=0;if(!hit(ax))point(true)}
  }
  function loop(t){if(!run||!cv.isConnected)return;const dt=Math.min(.033,(t-last)/1000);last=t;step(dt);draw();if(run)requestAnimationFrame(loop)}
  function go(){if(run)return;if(over){me=ai=0;over=false;serve(1)}run=true;msg.hidden=true;last=performance.now();requestAnimationFrame(loop)}
  function pause(){if(!run)return;run=false;msg.textContent='Paused. Tap to keep playing';msg.hidden=false}
  const move=e=>{const r=cv.getBoundingClientRect();tx=(e.clientX-r.left-r.width/2)/(r.width*.43)};
  cv.addEventListener('pointerdown',e=>{move(e);go();cv.classList.add('tap');cv.focus({preventScroll:true})});cv.addEventListener('pointermove',move);
  cv.addEventListener('keydown',e=>{cv.classList.remove('tap');if(e.key.startsWith('Arrow')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){keys[e.key]=true;e.preventDefault()}else if(e.key===' '||e.key==='Enter'){e.preventDefault();run?pause():go()}});
  cv.addEventListener('keyup',e=>{keys[e.key]=false});cv.addEventListener('blur',()=>{keys={}});
  const hide=()=>{if(!cv.isConnected)return document.removeEventListener('visibilitychange',hide);if(document.hidden)pause()};document.addEventListener('visibilitychange',hide);
  new IntersectionObserver(a=>{if(!a[a.length-1].isIntersecting)pause()},{threshold:.15}).observe(cv);new ResizeObserver(size).observe(cv);
  show();size();
}
