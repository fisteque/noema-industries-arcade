'use strict';
const Stage=(()=>{
 const sky=document.getElementById('sky'),life=document.getElementById('life'),g=life.getContext('2d'),bg=new Image();
 const tags=[document.getElementById('tag0'),document.getElementById('tag1')];
 const buttons=[...document.querySelectorAll('[data-flower]')];
 const PI=Math.PI,TAU=2*PI,{sin,cos}=Math, clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
 let W,H,scale,unit,low,topY,F,mobile,short;
 let dust=Array.from({length:60},(_,i)=>[Math.random(),.28+Math.random()*.55,Math.random()*TAU,.6+Math.random()*1.7]);
 function resize(){
  W=life.clientWidth;H=life.clientHeight;let d=Math.min(2.5,devicePixelRatio||1);
  for(let canvas of [sky,life]){
    canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
    canvas.getContext('2d').setTransform(d,0,0,d,0,0);
  }
  mobile=W/H<.93;short=H<510;
  scale=Math.max(.44,Math.min(W/1130,H/690,1.52));
  if(mobile)scale=Math.max(.52,Math.min(.95,W/672,H/840));
  unit=Math.min(W*.139,scale*76);
  low=Math.min(.71*H,document.querySelector('#state').getBoundingClientRect().top-18);
  if(short)low=.695*H;
  topY=H*(mobile?.506:.544);
  F=Model.flowers.map(([x,y])=>[x*W,y===.565?topY:low]);
  if(bg.naturalWidth){
    let c=sky.getContext('2d'),sw=bg.naturalWidth,sh=bg.naturalHeight;
    // Keep the crescent round, even when the frame is very tall or wide.
    let wide=Math.max(W,Math.min(W*1.98,H*1.26)),dx=-(wide-W)*.55;
    let mid=.144*H,span=.064*wide*sh/sw;
    let src=[0,.080*sh,.208*sh,.425*sh,sh];
    let dst=[0,Math.max(mid*.36,mid-span),Math.min(.255*H,mid+span),.425*H,H];
    for(let i=0;i<4;i++){
      let y=Math.round(dst[i]),h=Math.round(dst[i+1])-y;
      c.drawImage(bg,0,src[i],sw,src[i+1]-src[i],dx,y,wide,h);
    }
  }
  buttons.forEach((b,i)=>{
   let r=Math.max(48,scale*90);
   Object.assign(b.style,{left:F[i][0]+'px',top:(F[i][1]-28*scale)+'px',width:r+'px',height:r+'px'});
  });
 }
 bg.onload=resize;bg.src='mytina.png';window.addEventListener('resize',resize);resize();
 const pathCache=new Map();
 function path(d,fill,stroke,width=1){
  if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
  let p=pathCache.get(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
 }
 function ellipse(x,y,a,b,color,rot=0){
  g.beginPath();g.ellipse(x,y,a,b,rot,0,TAU);g.fillStyle=color;g.fill();
 }
 function linear(y1,y2,...colors){
  let fill=g.createLinearGradient(0,y1,0,y2);colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;
 }
 function aura(x,y,r,c,a=1){
  g.save();g.globalAlpha*=a;
  const glow=g.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,c);glow.addColorStop(.33,c+'86');glow.addColorStop(1,c+'00');
  ellipse(x,y,r,r,glow);g.restore();
 }
 function shine(x,y,r,color='#fff9d1'){
  g.save();g.translate(x,y);g.scale(r,r);
  path('M0 -1Q.1 -.1 .72 0Q.1 .1 0 1Q-.1 .1 -.72 0Q-.1 -.1 0 -1',color);g.restore();
 }
 function ground(r,c){
  g.save();g.scale(1,.27);aura(0,0,r,c,.54);g.restore();
 }
 function blossom(i,t,lit,bloom,queued,free){
  g.save();let [x,y]=F[i];g.translate(x,y);g.scale(scale,scale);
  let u=sin(t*1.5+i*4),base=['#bd8bff','#ff8eb6','#75d2ff'][i],bright=['#f6d5ff','#fff3e7','#cafaff'][i],deep=['#673899','#a53d79','#3578c2'][i];
  ground(88,'#001d31');
  if(lit)ground(110,'#ffe899');
  const lean=u*.06;
  g.rotate(lean);
  path('M-3 0 Q2 -17 -1 -43 L3 -43 Q7 -19 2 0Z',linear(-38,0,'#9bfb9d','#37a680','#0e5a56'));
  for(let sign of [1,-1]){
   g.save();g.scale(sign,1);
   for(let j=0;j<3;j++){
    g.save();g.translate(0,-j*3);g.rotate(-.43*j-.06*sign);g.scale(1-.12*j,.9);
    path('M0 0Q12 -22 44 -13 Q26 6 0 0',linear(-17,2,'#70d6b7','#299686','#064f60'));
    path('M2 -1Q18 -11 38 -13',null,'#b4ffbd8a',1.2);g.restore();
   }
   g.restore();
  }
  g.translate(0,-39+2*u);
  if(free)g.globalAlpha=.6;
  aura(0,-3,lit?94:60,lit?'#ffc157':base,lit?.53:.29);
  g.save();g.scale(free?.53:1+bloom*.17,free?.75:.85+bloom*.18);
  for(let j=0;j<7;j++){
    g.save();g.rotate(j*TAU/7+u*.06);
    path('M0 4 C-11 -3 -15 -19 -4 -28 Q0 -33 4 -28 C15 -19 11 -3 0 4',linear(-29,4,bright,base,deep),'#fff4ff5a');
    path('M0 -23Q3 -15 0 1Q-1 -13 0 -23','#fff5ff69');g.restore();
  }
  for(let j=0;j<6;j++){
   g.save();g.rotate(j*TAU/6);ellipse(0,-10,5,7,'#fff2d6af');g.restore()
  }
  g.restore();
  ellipse(0,0,9,7,'#f9ac54');ellipse(0,-2,7.8,5.7,'#ffec9c');ellipse(-2,-4,4,2,'#fffbe2');
  if(lit||queued){
    let y=-41-3*u;
    aura(0,y,32,'#ffbc3f',.82);shine(0,y,11,'#fffbc9');shine(13,y-8,4);
    if(lit)for(let k=0;k<8;k++){
      let m=(t*.42+k/8)%1;
      g.globalAlpha=sin(m*PI);ellipse(sin(4*k+m*5)*(18+7*m),-12-m*57,1.5,1.5,'#fff5b4');
    }
    g.globalAlpha=1;
  }
  g.restore();
 }
 function drawBody(i,t,walk,happy,dir,blink){
  let j=!i,s=sin(t*3.1+i*3),light=j?'#fff5ca':'#e0ffde',medium=j?'#ffbf6f':'#88efd2',dark=j?'#eb7150':'#36b5ad',shadow=j?'#a14350':'#237887';
  // tail, little feet and ears
  g.save();g.translate(-dir*28,-22);g.scale(dir,1);g.rotate(s*.2+walk*.14);
  if(j){
   path('M5 11Q-29 12 -27 -16Q-24 -25 -29 -31Q-3 -24 7 -3Z',linear(-29,13,'#fff5b8','#ffac51','#e36748'),'#ffd182',1.2);
   path('M-29 -31Q-24 -22 -27 -14L-19 -18L-17 -12L-11 -21Q-17 -28 -29 -31','#fff6c2');
  }else{
   ellipse(-9,-7,14,15,linear(-21,9,light,medium,dark));ellipse(-12,-14,5,3,'#ecffe6');
  }
  g.restore();
  for(let k of [-1,1]){
    ellipse(k*16,-4-Math.max(0,k*walk*6),10,6,shadow);
    ellipse(k*16,-6-Math.max(0,k*walk*6),9,5,medium);
    g.save();g.scale(k,1);g.translate(19,-51);g.rotate(.15+sin(t*2+k)*.07+walk*.12);
    if(j){
      path('M-11 -4Q-7 -26 6 -33C14 -37 18 -5 10 14Z',linear(-35,8,'#fff3b7',medium,dark),'#ffe3a2',1.2);
      path('M-4 -5Q0 -20 7 -25Q11 -15 7 0Z','#f68768');
    }else{
      path('M-11 0Q5 -25 28 -12Q28 8 6 14Z',linear(-16,12,light,medium,dark),'#bcffce');
      path('M2 3Q13 -9 22 -9Q19 3 6 7Z','#39aea2');
    }
    g.restore();
  }
  if(i){
    g.save();g.translate(-2,-63);g.rotate(.13*s);
    path('M-1 1Q3 -12 -3 -22L0 -23Q6 -12 3 1Z','#8bdc8d');
    path('M2 -15Q-22 -13 -24 -34Q0 -34 2 -15',linear(-34,-14,'#deff9c','#4ec78c'),'#c3ef99');
    path('M2 -15Q4 -35 24 -30Q17 -12 2 -15',linear(-30,-15,'#edffb8','#63d795'),'#d2ff99');
    path('M-20 -32Q-9 -27 1 -16M2 -16L19 -27',null,'#eaffa9',1.5);g.restore();
  }else{
    g.save();g.translate(0,-63);g.rotate(.2*s);
    path('M-9 4Q-12 -6 0 -16L-1 -8L8 -13Q12 1 4 4',linear(-15,1,light,medium));g.restore();
  }
  let body=g.createRadialGradient(-7,-57,2,0,-34,40);
  body.addColorStop(0,light);body.addColorStop(.48,medium);body.addColorStop(.81,j?'#f99959':'#64dac5');body.addColorStop(1,dark);
  path('M-36 -30C-37 -56 -22 -68 0 -68C22 -68 37 -55 36 -30Q38 -4 0 -5Q-38 -4 -36 -30',body,j?'#ffdd9b':'#b8ffe6',1.3);
  g.save();g.translate(dir*3,-1);
  path('M-27 -25C-26 -45 -11 -47 0 -38C14 -47 26 -41 26 -25Q25 -8 0 -7Q-26 -9 -27 -25',linear(-43,-9,j?'#fff2bd':'#d7ffe5',j?'#ffdd9d':'#aff7d8'));
  for(let k of [-1,1]){
   ellipse(k*20,-23,6,3.8,j?'#ef8c698c':'#f698879c');
   let x=k*13;
   if(blink||happy){
    g.save();g.translate(x,-31);path('M-4 0Q0 -6 4 0',null,'#2c2641',2.4);g.restore();
   }else{
    ellipse(x,-32,4.6,6.1,'#231e35');ellipse(x-1,-34,1.6,1.9,'#fff');ellipse(x+1,-29,1,1,'#fde1ae');
   }
  }
  if(happy){ellipse(0,-23,4,3.5,'#633548');ellipse(0,-22,2.7,1.5,'#fa9899')}
  else path('M-4 -25 Q-2 -21 0 -24Q2 -21 4 -25',null,'#432e40',1.6);
  if(j)shine(-2,-53,7,'#fffce6');else for(let k of [-1,0,1])ellipse(k*6,-52+Math.abs(k)*2,1.8,3,'#efffec',k*.55);
  g.restore();
  for(let k of [-1,1]){
    g.save();g.translate(k*30,-18);g.rotate(k*(happy?-1.95:-.56)+walk*.24);
    ellipse(0,1,6,8,linear(-6,8,medium,dark));g.restore();
  }
 }
 function place(p,i){
  return [W*p[0]+(i?1:-1)*Math.max(0,unit-W*.068),topY+(p[1]-.565)*(low-topY)/.138];
 }
 function move(a,b,f){
  let q=smooth(f),y=a[1]+(b[1]-a[1])*q;
  return [a[0]+(b[0]-a[0])*q,y,Math.sign(b[0]-a[0]),sin(clamp(f)*PI)];
 }
 function paint(turn,p,t,queued,paused,completed=false){
  if(!W)return;
  g.clearRect(0,0,W,H);
  for(let [x,y,a,r] of dust){
    let xx=x*W+sin(a+t*.35)*14,yy=y*H+sin(t*.6+a*2)*9,br=(.5+.47*sin(a*8+t*1.6))*.8;
    g.globalAlpha=br;aura(xx,yy,r*5,'#ffd85d',.5);ellipse(xx,yy,r*.83,r,'#fff3aa');
  }
  g.globalAlpha=1;
  let free=turn.free,done=!free&&p>=.798,hit=done&&turn.win,reveal=!free&&p>.22;
  for(let i=0;i<3;i++)blossom(i,t,reveal&&i===turn.target,hit&&i===turn.target?1:0,queued===i,free);
  const pts=turn.from.map((a,i)=>{
    const start=place(a,i),rest=place(turn.rest[i],i);
    if(free||p<.43)return move(start,rest,p/(free?.82:.265));
    return move(rest,place(turn.end[i],i),(p-.43)/.365);
  });
  // Keep the animals' bodies and labels distinct while their paths cross.
  const gap=Math.min(W*.205,Math.max(60,scale*88));
  const dx=pts[1][0]-pts[0][0],dy=pts[1][1]-pts[0][1],limit=Math.sqrt(Math.max(0,gap*gap-dy*dy));
  if(Math.abs(dx)<limit){
    let mid=(pts[1][0]+pts[0][0])/2;
    let dir=dx<0?-1:1;
    // Divert passing paths in depth so neither animal jumps horizontally.
    let pass=p<.43||free ? (turn.from[1][0]-turn.from[0][0])*(turn.rest[1][0]-turn.rest[0][0])<0 :
       (turn.rest[1][0]-turn.rest[0][0])*(turn.end[1][0]-turn.end[0][0])<0;
    if(pass){
      let separation=Math.sqrt(Math.max(0,gap*gap-dx*dx))-Math.abs(dy);
      pts[dy<0?1:0][1]-=separation;
    }else{
      pts[0][0]=mid-dir*limit/2;pts[1][0]=mid+dir*limit/2;
    }
  }
  let order=pts[0][1]>pts[1][1]?[1,0]:[0,1];
  for(let i of order){
   const [x,y,d,walking]=pts[i],ds=scale*(mobile?1.08:1.04),sign=walking>.25&&d?d:pts[1-i][0]>x?1:-1;
   let bounce=Math.abs(sin(t*11))*walking*11+sin(t*2.7+2*i)*1.6+(hit?Math.max(0,sin((p-.798)*PI*6))*10:0);
   g.save();g.translate(x,y);g.scale(ds,ds);
   ground(68,'#001225');ground(49,i?'#6decc8':'#ffb057');ellipse(0,0,31,6,'#0421347d');
   g.translate(0,-bounce);aura(0,-33,81,i?'#50f7d9':'#ffae46',.23);
   g.save();g.rotate(walking*sin(10*t)*.08);g.scale(1,1+sin(t*3+i*2)*.018);
   drawBody(i,t,walking*sin(11*t),hit,sign,((t+i*2.5)%4.8)<.16);g.restore();
   let calling=!free&&p>.24&&p<.555&&i===turn.who;
   if(calling&&turn.tone!==3){
    let r=(p-.24)/.315;
    g.save();g.translate(sign*37,-64);
    for(let k=0;k<=turn.tone;k++){
      g.save();g.translate(sign*k*12,-k*5-15*r);g.globalAlpha=sin(PI*r);
      aura(0,0,18,'#ffdc8d',.47);
      path('M2 1V-13Q11 -10 8 -5Q6 -8 4 -8V1Z','#fff2bc','#fff2bc',1);ellipse(-1,1,4,2.8,'#fff2bc',-.45);g.restore();
    }
    g.restore();
   }
   if(hit){
    for(let k=0;k<6;k++){
      let q=(p-.798)/.202,a=k*TAU/6+t*.15;
      g.globalAlpha=sin(PI*clamp(q));shine(cos(a)*(40+18*q),-40+sin(a)*40-q*28,3+k%3);
    }
   }
   g.restore();
   let label=tags[i];
   let blocked=y>pts[1-i][1]&&Math.abs(y-(i?110:99)*ds-pts[1-i][1]+33*ds)<48*ds&&Math.abs(x-pts[1-i][0])<45*ds+25;
   label.style.opacity=blocked?'0':'1';label.style.left=Math.max(33,Math.min(W-33,x))+'px';label.style.top=(y-ds*(i?110:99)-bounce-5)+'px';
  }
  if(!free&&p>.245&&p<.54&&turn.tone!==3){
    let start=pts[turn.who],end=pts[1-turn.who],r=(p-.245)/.295;
    for(let k=0;k<8;k++){
      let a=r*1.5-k*.048;
      if(a<=0||a>=1||turn.mode==='deaf'&&a>.47)continue;
      let xx=start[0]+(end[0]-start[0])*a,yy=start[1]+(end[1]-start[1])*a-scale*(51+93*sin(PI*a));
      g.globalAlpha=(1-k/9)*sin(PI*a);aura(xx,yy,12,'#ffdc82',.77);ellipse(xx,yy,2.5,2.5,'#fff6bb');
    }
    g.globalAlpha=1;
  }
 }
 return {resize,paint};
})();
