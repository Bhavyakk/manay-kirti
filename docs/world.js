// DOR • a little paper theatre. All distances are in CSS pixels, angles in radians.
// Only memoize fixed scene nodes. Dialog state and descendants remain live.
const sceneNodes=new Map();
const $ = s=>{
 if(sceneNodes.has(s))return sceneNodes.get(s);
 const el=document.querySelector(s);
 if(el&&(/^#[a-zA-Z]+$/.test(s)||['.slate','.postcard','.disc'].includes(s)))sceneNodes.set(s,el);
 return el;
}, $$ = s=>[...document.querySelectorAll(s)];
const {sin,cos,PI,min,max,abs,pow}=Math, TAU=2*PI;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)), lerp=(a,b,x)=>a+(b-a)*x;
function smooth(a,b,x){const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ctx=$('#scene').getContext('2d',{alpha:false}),fx=$('#effects').getContext('2d');
let w,h,mobile,dpr,px=0,py=0,t=0;
const art=artwork.canvas;
let seed=2728;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const stageNode=$('#stage'),hornNode=$('#horn');
function resizeWorld(){
  const width=stageNode.clientWidth,height=stageNode.clientHeight;
  if(!width||!height)return false;
  const ratio=min(2,devicePixelRatio||1,Math.sqrt(2050000/(width*height)));
  if(width===w&&height===h&&dpr===ratio)return false;
  w=width;h=height;mobile=w<=h;dpr=ratio;
  for(const c of [ctx,fx]){
    // The transparent overlay contains only petals and confetti.
    const scale=c===fx?min(dpr,1.25):dpr;
    c.canvas.width=Math.ceil(w*scale);c.canvas.height=Math.ceil(h*scale);
    c.setTransform(scale,0,0,scale,0,0);c.imageSmoothingQuality='low';
  }
  dirty=true;
  return true;
}
function patch(width,height=width){
 const elem=document.createElement('canvas');elem.width=width;elem.height=height;return elem.getContext('2d')
}
const noise=patch(180);
const data=noise.createImageData(180,180);
for(let i=0;i<data.data.length;i+=4){
  data.data[i]=data.data[i+1]=data.data[i+2]=rand()>.55?250:20;data.data[i+3]=rand()*12
}
noise.putImageData(data,0,0);
// Paper grain lives on one static CSS layer instead of being blended on every draw.
function box(c,col,x=0,y=0,b=w,l=h){c.fillStyle=col;c.fillRect(x,y,b,l)}
function dot(c,x,y,r,fill){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
}
function line(c,col,width,...coords){
 c.beginPath();c.strokeStyle=col;c.lineWidth=width;c.moveTo(coords[0],coords[1]);
 if(coords.length===4)c.lineTo(...coords.slice(2));
 if(coords.length===6)c.quadraticCurveTo(...coords.slice(2));
 if(coords.length===8)c.bezierCurveTo(...coords.slice(2));c.stroke()
}
function image(c,im,x,y,width,height){
 if(typeof im==='string')im=art[im];
 if(!im||im.complete===false)return;
 const iw=im.naturalWidth??im.width;
 if(!iw)return;
 c.drawImage(im,x,y,width,height||width*(im.naturalHeight??im.height)/iw)
}
function mirror(c,im,x,y,width,height){c.save();c.translate(x,y);c.scale(-1,1);image(c,im,0,0,width,height);c.restore()}
function fill(col){box(ctx,col)}
const palettes=[
 ['#c71920','#ffbc09','#fff7db','#a1112e'],['#005538','#fff1b6','#d8211f','#003524'],
 ['#ffc310','#c31226','#fff3ae','#bc3f0a'],['#af101c','#fffbe0','#ec8910','#951030'],
 ['#005735','#ffcb0c','#fff9cd','#003724'],['#c6201c','#ffb808','#fff9d0','#972234']
];
const paperKites=palettes.map(([a,b,d,e],i)=>{
 if(i!==0&&i!==3&&i!==4)return null;
 const c=patch(420,435);
 c.translate(210,201);
 c.lineJoin="round";
 const skin=new Path2D('M0 -198L207 -7L0 202L-207 -7Z');
 c.save();c.clip(skin);
 box(c,a,-210,-210,420,430);
 if(i===0||i===4){
  dot(c,0,-180,225,b);dot(c,0,-233,231,a);
  dot(c,0,-163,28,d);dot(c,0,155,50,b);
  for(let j=-5;j<=5;j++)dot(c,sin(j*.157)*190,-178+cos(j*.157)*191,4,d)
 }else if(i===1||i===3){
  c.save();c.rotate(.785);for(let x=-159;x<154;x+=62)box(c,b,x,-155,22,310);c.restore();
  dot(c,0,-24,91,e);dot(c,0,-24,84,d);dot(c,0,-24,72,a);
  c.save();c.translate(0,-24);
  for(let j=0;j<12;j++){c.rotate(PI/6);c.beginPath();c.ellipse(0,35,8,27,0,0,TAU);c.fillStyle=b;c.fill()}
  dot(c,0,0,20,d);c.restore()
 }else{
  box(c,b,-210,-210,210,420);
  dot(c,0,0,102,d);dot(c,0,0,89,a);
  for(let k=0;k<20;k++)dot(c,sin(k*PI/10)*67,cos(k*PI/10)*67,6,b)
 }
 c.fillStyle='#fff3b42e';c.fill(new Path2D('M-209 -7L0 -198L0 202Z'));
 c.fillStyle='#6007232d';c.fill(new Path2D('M-207 -7Q0 -250 207 -7L0 -198Z'));
 c.fillStyle=c.createPattern(noise.canvas,'repeat');c.fillRect(-210,-210,420,430);c.fillRect(-210,-210,420,430);
 line(c,'#482116c4',4,-209,-4,0,-250,209,-4);line(c,'#ffdc8a',1.6,-209,-4,0,-250,209,-4);
 line(c,'#531518cb',4,0,-201,0,202);line(c,'#ffcf7b',1.5,0,-201,0,202);
 c.restore();c.strokeStyle=e;c.lineWidth=2;c.stroke(skin);
 c.fillStyle=b;c.fill(new Path2D('M0 158L52 218Q0 244 -52 218Z'));c.fillStyle=a;c.fill(new Path2D('M0 158L22 226L-22 226Z'));
 return c.canvas
});
// A bridle follows every kite. Small bows follow the tangent of each trailing string.
function patang(x,y,size,angle,index,wind=0,alpha=1){
 const c=ctx;c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(angle);
 c.scale(size,size);
 const side=wind<0?-1:1,v=abs(wind);
 const thread=c.createLinearGradient(0,.4,0,4.82);
 thread.addColorStop(0,'#513327bb');thread.addColorStop(.55,'#51332788');thread.addColorStop(1,'#51332700');
 const bend=.55+.18*sin(t*1.8+index*2);
 line(c,thread,clamp(.9/size,.002,.011),0,.11,.16*side,1.15,side*(bend+v*1.6),1.1,side*(v*2+1.3),4.8);
 const colors=palettes[index];
 function point(n){return[side*(.18*sin(3.2*n+t*1.8+index)*n+.35*n*n),.48+n*.84]}
 for(let j=0;j<3;j++){
  const [x1,y1]=point(.04), [cx,cy]=point(.30),[ex,ey]=point(.6+j*.12);
  line(c,colors[(j+1)%3],.02,x1,y1,cx+.08*side*(j-1),cy,ex+(j-1)*.09,ey)
 }
 c.imageSmoothingQuality='medium';
 image(c,paperKites[index],-.5,-.48,1,1.036);c.restore()
}
const flock=Array.from({length:10},()=>[rand(),rand(),rand()]);
// Delhi in January. A painted panorama is divided at the trees so the centre
// landmark stays in proportion from a narrow phone up to a wide laptop.
function twigs(x,y,width,sx=1,sy=1,angle=0){
 ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);ctx.rotate(angle);
 image(ctx,'vine',0,0,width);ctx.restore()
}
function handStroke(c,x,y,width,n,col,thickness=1){
 for(let i=0;i<n;i++){
  const a=x+width*(i*.079%1),b=y+1.1*sin(i+32);
  line(c,col,thickness*(.45+.3*sin(i+17)),a,b,a+width*.05,b+.45,a+width*(.12+.13*cos(53*i)),b+.9)
 }
}
// Bake the small painted details once per viewport, keeping sun parallax.
let sunrise;
function drawSun(x,y,r){
 const side=Math.ceil((r+4)*2*dpr);
 if(!sunrise||sunrise.width!==side){
   const c=patch(side),mid=side/2;
   c.translate(mid,mid);c.scale(dpr,dpr);
   dot(c,0,0,r,'#ffb834');dot(c,-2,0,max(.1,r-.5),'#ffc43f');
   for(let i=0;i<18;i++)handStroke(c,-r,sin(i*2)*r,r*1.64,6,'#ffe9a42b',1.7);
   sunrise=c.canvas;
 }
 const size=side/dpr;
 ctx.drawImage(sunrise,x-size/2,y-size/2,size,size)
}
function dayTexture(shift){
 const paper=ctx.createLinearGradient(0,-shift*.15*h,0,h);
 paper.addColorStop(0,'#e2ecdf');paper.addColorStop(.21,'#fff2d5');
 paper.addColorStop(.51,'#fff0cf');paper.addColorStop(.8,'#ffcf99');paper.addColorStop(1,'#f1c18a');
 fill(paper);
}
function backdrop(p){
 const depart=smooth(.07,1.08,p),street=smooth(.1,1.20,p);
 dayTexture(street);
 const horizon=h*((mobile?.782:.826)-.07*street);
 const sun=min(w*.102,h*.126);
 const sx=w*(mobile?.214:.262)-px*6,sy=h*(mobile?.629:.636)-street*h*.14;
 if(depart<1){
  ctx.save();ctx.globalAlpha=1-depart;drawSun(sx,sy,sun);ctx.restore()
 }
 const width=(mobile?1.015:1.017)*w;
 const height=mobile?min(.315*h,.487*w):min(.365*h,w*.353);
 const depth=1+.18*street;
 const center=width*.5;
 ctx.save();
 ctx.translate(w*.5-px*(mobile?1.8:6)-street*w*.99,horizon+py*3+street*h*.15);
 ctx.scale(depth,depth);
 const img=art.delhi;
 if(img.complete&&img.naturalWidth){
  const mid=max(width*.232,min(width*.419,height*.954)),side=(width-mid)/2;
  const unit=img.naturalWidth/2100;
  const draw=(from,to,x,b)=>ctx.drawImage(img,from*unit,0,(to-from)*unit,img.naturalHeight,x,-height,b+.6,height+1);
  draw(0,706,-center,side);draw(706,1394,-mid/2,mid);draw(1394,2100,mid/2,side)
 }
 ctx.restore();
 // Three small patangs, two spools and a flock heading for the park.
 if(p<1.05){
  const a=1-smooth(.28,1.05,p),y=h*(mobile?.455:.365);
  patang(w*(mobile?.102:.117)-w*p*.12+px*9,y+sin(1.3*t)*7-h*p*.36,min(w*(mobile?.083:.058),h*.093),.35+.075*sin(t),0,-.24,a);
  patang(w*(mobile?.885:.876)+p*w*.09+px*12,h*(mobile?.465:.29)+cos(t*1.17)*8-p*h*.4,min(w*(mobile?.104:.067),h*.114),-.29+.073*sin(t),4,.32,a);
  patang((mobile?.748:.808)*w+px*5+p*w*.04,h*(mobile?.492:.467)+sin(.84*t)*4-p*h*.23,min(w*.043,h*.056),.13+.17*sin(t),3,.45,a*.89);
  ctx.save();ctx.globalAlpha=a*.92;
  for(let [u,b,i] of flock){
    const x=w*((mobile?.594:.648)+u*.163+sin(t*.177)*.041+street*.088);
    const y1=h*((mobile?.539:.526)+b*.064-street*.179);
    const wing=(.004+i*.006)*min(w,1.64*h);
    const lift=wing*(.58+.39*sin(t*4+u*22)),col='#1f3e4b';
    line(ctx,col,wing*.185,x-wing,y1-lift,x-wing*.43,y1-.4*wing,x,y1);
    line(ctx,col,wing*.18,x,y1,x+wing*.21,y1-.51*wing,x+wing*.97,y1-lift*1.19)
  }
  ctx.restore()
 }
 const pX=min(w*(mobile?.542:.395),h*.59),lift=p*h*.64;
 twigs(-pX*.155-p*w*.21+px*18,-pX*.107-lift+py*9,pX,1,1,-.034+.015*sin(t));
 twigs(w+pX*.13+p*w*.32+px*17,-pX*.133-lift+py*11,pX*.924,-1,1,.02+.013*cos(t));
}
function lawnStreet(p){
 const f=smooth(.09,1.19,p),ramp=smooth(.17,1.12,p);
 const origin=h*(mobile?.782:.826),road=lerp(origin,h*.76,f);
 const height=h*(mobile?.306:.34),width=height*3;
 const travel=w*(.984*p+sin(t*.22)*.019)+t*8;
 if(p>.39){
  const baseline=road+h*(1-ramp)*.63;
  for(let x=-(travel%width);x<w;x+=width){
   image(ctx,'cp',x-1,baseline-height,width+2,height)
  }
  if(baseline<road+10)box(ctx,'#e1ba7f',0,baseline,w,h-baseline)
 }

 const start=p<.39?origin+py*3:lerp(origin+py*3,road,ramp);
 const ground=ctx.createLinearGradient(0,start,0,h);
 ground.addColorStop(0,'#e3b675');ground.addColorStop(.37,'#f2d29e');ground.addColorStop(1,'#ffedc7');
 box(ctx,ground,0,start,w,h-start);

 line(ctx,'#5634279e',1.6,0,start,w,start-1);
 // A broken painted curb, then scattered horizontal gouache highlights on the road.
 const unit=min(76,w*.1);
 for(let x=-((travel*1.18)%(unit*2));x<w;x+=unit*2){
  box(ctx,'#162c42',x,start,unit*2,h*.011+1);box(ctx,'#faf1d6',x+1,start,unit,h*.011);
  line(ctx,'#c68959',1,x+2,start+3,x+unit*.77,start+2)
 }
 for(let i=0;i<64;i++){
  const r=(i*43.37%63)/63,z=.8+r,step=w*1.23;
  const x=((i*i*43-travel*z*1.58+step*1000)%step)-w*.1;
  const y1=start+12+(h-start)*r;
  line(ctx,i%2?'#fff5d0b3':'#9a5c3e42',1.6*r+.55,x,y1,x+12,y1-.8,x+(8+i*47%60)*z,y1+.2)
 }
}
const wheelHubs=[[380,911.5],[1358,914]];
function auto(p){
 const zoom=smooth(.025,1.32,p),cross=smooth(1.45,2.72,p),leave=smooth(2.81,3.68,p);
 const start=min(w*(mobile?.419:.276),h*.36);
 const size=lerp(start,min(w*(mobile?.835:.514),h*.615),zoom);
 const side=lerp(mobile?.446:.391,mobile?.535:.574,cross);
 const x=w*lerp(mobile?.333:.241,side,zoom)+leave*(w*.70+size*.56)+px*6+sin(t*1.12)*3;
 const y=h*lerp(mobile?.85:.938,mobile?.902:.921,zoom)+sin(t*6.2)*1.42;
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 const bump=1+max(0,1-(performance.now()-lastHonk)/430)*.036;
 ctx.save();ctx.scale(1,.061);dot(ctx,.067,0,.449,'#5931264e');ctx.restore();
 ctx.scale(bump,bump);ctx.rotate(sin(t*5.4)*.004);
 const car=art.auto;
 // Coordinates in the 1536 × 1024 illustration, with the tyres on the road.
 image(ctx,car,-.5,-2/3,1,2/3);
 if(car.complete&&car.naturalWidth){
  for(const [xHub,yHub] of wheelHubs){
   ctx.save();ctx.translate(xHub/1536-.5,(yHub-1024)/1536);
   ctx.beginPath();ctx.arc(0,0,76/1536,0,TAU);ctx.clip();ctx.rotate(p*21.2+t*.89);
   // Only sample the rotating wheel, not the whole illustration.
   const scale=car.naturalWidth/1536;
   ctx.drawImage(car,(xHub-77)*scale,(yHub-77)*scale,154*scale,154*scale,-77/1536,-77/1536,154/1536,154/1536);
   ctx.restore()
  }
 }
 ctx.restore();
 const hide=p<1.03||p>2.96;
 if(hornNode.hidden!==hide)hornNode.hidden=hide;
 if(!hide){
   if(auto.lastSize!==size){
    auto.lastSize=size;hornNode.style.width=size+'px';hornNode.style.height=size*.6667+'px';
   }
   hornNode.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)'
 }
}
function drawDay(p){
 backdrop(p);
 lawnStreet(p);
 auto(p);
 const size=min(w*(mobile?.42:.326),h*.39),near=w*p*.635;
 twigs(-size*.38-near+px*22,h+size*.166+py*7,size,1,-1,.08+.019*sin(t));
 twigs(w+size*.085+near+px*17,h+size*.09+py*9,size*1.03,-1,-1,-.021+.021*sin(t));
 if(p>.8){
  const offset=(((p-1.33)*1.92+1.02)*w)%(1.22*w);
  twigs(w*1.1-offset,h+size*.436,size*1.4,-1,-1,.05)
 }
}

// Record backgrounds, lettering, rays and accents share the colours of the auto.
const mixColors=[
 ['#005135','#fff9e6','#005f40','#ffdf66'],
 ['#74101d','#fff9e6','#841523','#ffdb64']
];
const trackAt=p=>clamp((p-6.9)/1.25,0,mixColors.length-1);
const petals=new Path2D();
for(let j=0;j<8;j++){
 const a=j*PI/4;
 petals.moveTo(-.52*sin(a)+.195*cos(a),.52*cos(a)+.195*sin(a));
 petals.ellipse(-.52*sin(a),.52*cos(a),.195,.48,a,0,TAU);
}
function sparkle(c,x,y,r,color,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.fillStyle=color;
 c.fill(petals);
 dot(c,0,0,.31,'#ffc458');c.restore()
}
// A metro map on the endpapers, with the Yellow Line following the love story.
function rails(p,points,col,weight,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();for(const [x,y]of points)ctx.lineTo(x*w,y*h);
 ctx.strokeStyle=col;ctx.lineWidth=weight;ctx.stroke();
 for(const [x,y]of points){
  dot(ctx,x*w,y*h,weight*.89,'#063426');
  dot(ctx,x*w,y*h,weight*.67,'#fffae8')
 }
 ctx.restore()
}
function albumScene(p){
 const q=smooth(2.64,3.68,p);
 ctx.save();ctx.translate(0,(1-q)*h*1.26);
 fill('#fff4dc');
 const v=min(h,w)*.0115;
 ctx.save();ctx.translate(w*(4-p)*.18+px*5,py*4);
 rails(p,[[-.14,.27],[.067,.438],[.067,.662],[.4,1.08]],'#617c7f',v*.70,.23);
 rails(p,[[-.17,1.23],[.14,.72],[.63,.72],[.95,.252],[1.3,.252]],'#529976',v*.81,.16);
 rails(p,[[.51,-.16],[.762,.17],[.762,.56],[1.08,.95]],'#c06755',v,.19);
 rails(p,[[-.12,.022],[.102,.022],[.102,.138],[.274,.334],[.714,.334],[.916,.69],[.916,.933],[1.16,1.14]],'#dfa207',v*1.36,.43);
 rails(p,[[-.25,.61],[.015,.932],[.15,1.1]],'#c63d35',v,.36);
 ctx.restore();
 ctx.restore()
}

function rays(cx,cy,angle,col){
 const dist=Math.hypot(w,h)*1.2;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.beginPath();ctx.fillStyle=col;
 for(let i=0;i<29;i++){
  ctx.moveTo(0,0);ctx.lineTo(dist,0);ctx.lineTo(dist,dist*.091);ctx.closePath();ctx.rotate(TAU/29)
 }
 ctx.fill();ctx.restore()
}
function musicScene(p){
 const k=trackAt(p),idx=Math.round(k),progress=smooth(5.96,6.65,p);
 const cx=mobile?w*.5:w*.285,cy=h*(mobile?.292:.5);
 ctx.save();
 if(progress<1){ctx.beginPath();ctx.arc(cx,cy,Math.hypot(w,h)*progress,0,TAU);ctx.clip()}
 function ink(i){
  const [paper,fg,accent,spark]=mixColors[i];
  fill(paper);rays(cx,cy,t*.019+p*.32,accent);
  for(let j=0;j<16;j++){
   const angle=TAU*j/16+t*.017+p*.26;
   const x=cx+cos(angle)*w*(mobile?.435:.25),y=cy+sin(angle)*h*(mobile?.187:.376);
   if(mobile?(x<w*.14||x>w*.86):(x<w*.316||y>h*.275&&y<h*.704))
    sparkle(ctx,x,y,max(4,min(w,h)*.02)*(.64+.29*cos(t*2.7+j)),spark,angle)
  }
 }
 ink(k%1>=.65?idx:Math.floor(k));
 if(k%1>.35&&k%1<.65){
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,smooth(.35,.65,k%1)*Math.hypot(w,h),0,TAU);ctx.clip();ink(Math.ceil(k));ctx.restore()
 }
 ctx.restore()
}
function venueScene(p){
 const s=smooth(9.76,10.72,p);
 ctx.save();ctx.translate(0,h*(1-s)*1.4);
 fill('#ffea9d');
 const ring=min(w,h)*.018;
 for(let x=-ring;x<w+ring;x+=ring)dot(ctx,x,1,ring*.59,'#ffea9d');
 // Airmail edges.
 const tick=clamp(.042*w,20,56);
 for(let idx=0;idx<2;idx++)for(let x=-tick*2;x<w+tick;x+=tick*2){
   ctx.save();ctx.translate(x,idx?h:0);ctx.transform(1,0,-.61,idx?-1:1,0,0);
   box(ctx,'#be1c1e',0,0,tick*.6,11);box(ctx,'#005034',tick,0,tick*.6,11);ctx.restore()
 }

 const size=min(w*(mobile?.50:.32),h*.51);
 twigs(-size*.14+(p-11)*w*.09,h+size*.12,size*.98,1,-1,-.022);
 twigs(w+size*.09-(p-11)*w*.13,-size*.152,size,-1,1,.04);
 ctx.restore()
}
const stars=Array.from({length:76},()=>[rand(),rand(),rand()]);
// Cache the two soft rings and glass of a bulb, then animate its pulse and swing.
const bulbs=new Map();
function bulbSprite(pulse){
 const key=Math.round(pulse*30);
 if(!bulbs.has(key)){
   const c=patch(96);c.translate(48,48);c.scale(16,16);
   dot(c,0,0,2.95,'#ffab2412');dot(c,0,0,1.61,'#ffbe3233');
   dot(c,0,0,key/30,'#ffdc69');dot(c,-.12,-.14,.58,'#fff7dc');
   bulbs.set(key,c.canvas)
 }
 return bulbs.get(key)
}
function lamps(x,y,span,depth,count,r){
 const bulb=(k)=>[x+span*k,y+4*depth*(1-k)*k];
 line(ctx,'#071021',1.7,x,y,x+.5*span,y+2*depth,x+span,y);
 for(let i=0;i<count;i++){
  const [u,v]=bulb((i+.5)/count);
  const j=sin(t*1.2+i*1.2)*r*.16;
  const pulse=.82+cos(i*.91-t*1.7)*.12;
  line(ctx,'#211d1c',r*.65,u,v,u+j,v+r*1.18);
  ctx.drawImage(bulbSprite(pulse),u+j-r*3,v-r*1.23,r*6,r*6);
 }
}
function midnight(q){
 const bw=max((mobile?1.16:1.58)*h,w*1.02)*(1+.09*q),bh=h*(1.004+.04*q);
 box(ctx,'#00291c');
 image(ctx,'lawn',(w-bw)*.5+px*5,-.003*h,bw,bh);
 ctx.beginPath();
 for(let [a,b,c] of stars){
  const r=(1+sin(t*1.6+16*c))*.67;
  ctx.moveTo(a*w+r,b*.53*h);ctx.arc(a*w,b*.53*h,r,0,TAU);
 }
 ctx.fillStyle='#fff5cfb8';ctx.fill();
 const r=clamp(w*.003,2.3,6);
 lamps(-.04*w,h*(.052-q*.098),w*1.08,h*.112,mobile?21:32,r);
 lamps(-.07*w,h*(-.025-q*.049),w*.61,h*.143,mobile?13:21,r*1.24);
 lamps(.54*w,h*(-.026-q*.056),w*.57,h*.123,mobile?11:18,r*1.25);
 if(mobile){
   twigs(-.076*w,-.082*w,w*.51,1,1,.068);
   twigs(w*1.08,-.123*w,w*.41,-1,1,.12)
 }
}
// Two independently hinged iron gates open towards the visitor. As the hinges
// travel past the camera the portal itself leaves the field of view.
function ironGate(hinge,y,width,height,progress,side){
 const theta=progress*PI*.548,span=cos(theta)*width;
 const c=ctx;c.save();c.translate(hinge,y);c.scale(side,1);
 const at=(x,v)=>[span*x/(1-x*.23*sin(theta)),height*(v-.5)/(1-x*.23*sin(theta))+height*.5];
 const n=mobile?7:12,step=width/n;
 for(let j=0;j<=n;j++){
   let x=j/n,dy=-.045*cos(x*PI*2)-.117*x;
   const a=at(x,dy),b=at(x,1);
   line(c,'#0a1e2a',max(3,width*.017),...a,...b);
   line(c,'#b0844c',1.05,a[0]+1,a[1],b[0]+1,b[1]);
   const r=min(height*.023,step*.19);
   dot(c,...a,r,'#de9d4a');dot(c,a[0]-.09*r,a[1]-.28*r,r*.51,'#ffe5a0');
   if(j<n){
    const end=at((j+1)/n,-.045*cos((j+1)*TAU/n)-.117*(j+1)/n+.099);
    const top=at(x,dy+.099),mid=at((j+.5)/n,dy+.263);
    line(c,'#071929',max(4,width*.018),...top,...end);
    line(c,'#c39352',1.7,...top,...end);
    line(c,'#081924',max(2,width*.012),...top,...mid,...end);
    dot(c,mid[0],mid[1]-height*.073,r*.56,'#e5b66c')
   }
 }
 for(let y1 of [.334,.387,.86,.92,1]){
   line(c,'#0b1925',width*.026,...at(0,y1),...at(1,y1));
   line(c,'#a78051',1.3,...at(0,y1+.008),...at(1,y1+.008))
 }
 c.restore()
}
function archway(p){
 const rise=smooth(11.22,12.09,p),through=smooth(12.08,12.99,p);
 const scale=1+pow(through,2.06)*(mobile?2.05:1.66);
 const aw=(mobile?w*1.275:max(w*1.025,h*1.18))*scale,ah=max(1.02*h,min(.734*w,1.26*h))*scale;
 const ax=(w-aw)*.5,ay=(1-rise)*h*1.08+h*.55-.55*ah;
 box(ctx,'#00291c',0,Math.max(0,ay),w,h);
 ctx.save();
 if(through<.97){
  ctx.beginPath();ctx.rect(ax+aw*.086,ay+ah*.077,aw*.82,ah*.924);ctx.clip()
 }
 midnight(through);
 ctx.restore();
 if(through<.983){
  const f=smooth(12.105,12.65,p);
  for(const sign of [1,-1])ironGate(w*.5-sign*.328*aw,ay+ah*.606,aw*.328,ah*.398,f,sign);
  image(ctx,'entrance',ax,ay,aw,ah);
  if(ay+ah<h)box(ctx,'#27352d',0,ay+ah,w,h-ay-ah)
 }
 if(p>12.42){
  const f=smooth(12.42,12.98,p);
  const sw=mobile?w*1.69:min(w*1.04,h*1.245);
  const sh=sw/3;
  const by=h-sh*.958+(1-f)*(h*.15+sh*.65)+sin(t*4.5)*2.2;
  // Kirti and Manay are the third and fourth dancers. Keep them in the phone crop.
  const sway=mobile?.064+sin(t*.3)*.084:sin(t*.3)*.055;
  image(ctx,'band',w*.5-sw*.5+sway*sw+(f-1)*sw*.56+px*12,by,sw,sh);
  const leaves=mobile?w*.46:w*.312;
  twigs(-leaves*.32,h+leaves*.345+(1-f)*h*.55,leaves,1,-1,-.056);
  twigs(w+leaves*.291,h+leaves*.295+(1-f)*h*.55,leaves,-1,-1,.062)
 }
}

// Each transition paints over the previous scene until it fully covers the stage.
function countdownScene(p){
 const entry=smooth(4.38,5.39,p);
 ctx.save();
 if(entry<1){ctx.beginPath();ctx.arc(w*.5,h*.51,entry*Math.hypot(w,h)*.78,0,TAU);ctx.clip()}
 fill('#9f1420');rays(w/2,h*.51,t*.012+p*.22,'#b01b21');
 ctx.restore()
}
function stagePaint(p){
 if(p<3.68)drawDay(p);
 else if(!hornNode.hidden)hornNode.hidden=true;
 if(p>2.64&&p<5.39)albumScene(p);
 if(p>4.38&&p<6.65)countdownScene(p);
 if(p>5.96&&p<9.47)musicScene(p);
 // Bring the baraat gate straight over the venue postcard.
 if(p>8.51&&p<10.98)venueScene(p+1.25);
 if(p>10.11)archway(p+1.11);
}
let lastHonk=-1000,lastShow=0,cloud=[];
const colors=['#c61524','#ff8300','#ffbc00','#fff5c8','#ff9200','#db2824'];
const pollen=Array.from({length:23},()=>[rand(),rand(),rand(),rand()]);
function shower(x,y,n=80,fire=false){
 if(reduced)return;
 if(cloud.length+n>260)cloud.splice(0,cloud.length+n-260);
 for(let j=0;j<n;j++){
  const a=rand()*TAU,speed=(.21+rand()*.58)*min(h,w)*(fire?.54:1),f=fire?rand()*.7+.7:rand()*.8+1;
  cloud.push({x,y,vx:sin(a)*speed,vy:cos(a)*speed-(fire?0:h*.4),span:f,age:0,col:colors[j%6],fire,r:rand()*5+3})
 }
}
function particles(p,dt){
 if(reduced)return;
 const active=p<2.84||p>11.37||cloud.length>0;
 if(!active&&!particles.drawn)return;
 fx.clearRect(0,0,w,h);
 particles.drawn=active;
 if(!active)return;
 if(p<2.84||p>11.37){
  for(let i=0;i<pollen.length;i++){
   const [a,b,c,d]=pollen[i],u=(((b+t*(.029+c*.055)-p*(.13+c*.28))%1)+1)%1;
   const x=((a+.105*sin(t*.58+6*b)+1.14)%1.12-.06)*w, y=(u-.05)*h*1.1;
   if(p<.6&&x>w*.22&&x<w*.78&&u<.65||p>1&&p<3&&y<h*.4||p>11.39&&y<h*.41&&x>.18*w&&x<.82*w)continue;
   const r=(1+d*5)*min(1,w/560);
   fx.beginPath();fx.ellipse(x,y,r*(.18+abs(cos(i+t*3.3))*.38),r,t*1.6+5*a,0,TAU);fx.fillStyle=colors[i%6];fx.fill()
  }
 }
 if(p>11.72&&t-lastShow>2.2){
  lastShow=t;shower(w*(rand()>.5?.847:.149),h*(rand()*.19+.105),48,true)
 }
 if(!cloud.length)return;
 cloud=cloud.filter(z=>{
  z.age+=dt;if(z.age>z.span)return false;
  const left=1-z.age/z.span;
  const {x,y}=z;z.vy+=dt*h*(z.fire?.19:.96);z.x+=dt*z.vx;z.y+=dt*z.vy;
  if(z.fire){
   z.vx*=pow(.24,dt);z.vy*=pow(.42,dt);
   line(fx,z.col,left*1.4,x-3*z.vx*dt,y-3*z.vy*dt,z.x,z.y);dot(fx,z.x,z.y,1.8*left,'#ffefa6')
  }else{
   fx.save();fx.translate(z.x,z.y);fx.rotate(z.age*7+x/62);fx.scale(left**.3,left**.3);
   box(fx,z.col,-z.r/2,-z.r,z.r,z.r*2);fx.restore()
  }
  return true
 })
}

