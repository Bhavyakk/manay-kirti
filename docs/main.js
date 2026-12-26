'use strict';
const info=window.WEDDING;
const stops=[0,1.33,2.57,4,5.65,6.9,8.15,9.7,11,11.89];
const last=stops.at(-1);
let current=0,target=0,unit=1,mx=0,my=0,journey=null,manual=false,jumpTimer;
let track=-1,spinAngle=0,isPlaying=false,picture=0;
const labels=$$('#stage [data-val]');
for(const el of labels)el.textContent=info[el.dataset.val];
const duo=info.groom+' & '+info.bride;
document.title=duo+' · '+info.dates;
function fitNames(){
 const title=$('h1'), hero=$('#hero'), hidden=hero.hidden;
 hero.hidden=false;
 title.style.removeProperty('font-size');
 const space=$('#hero').clientWidth, width=title.offsetWidth;
 if(width>space)title.style.fontSize=parseFloat(getComputedStyle(title).fontSize)*(space/width)+'px';
 hero.hidden=hidden
}
document.fonts.ready.then(fitNames);
history.scrollRestoration='manual';
const picker=$('#tracklist'), jacket=$('.jacket'), pile=$('#polaroids');
const sleeves=[],photos=[];

const dateText=(e,long=false)=>new Date(timeISO(e)).toLocaleDateString('en-GB',{
 timeZone:'Asia/Kolkata', weekday:long?'long':'short', day:'numeric', month:long?'long':'short',year:long?'numeric':undefined
});
function eventTime(e){
 const [hour,m]=e.at.split(':');
 return (+hour%12||12)+(m==='00'?'':':'+m)+(hour>=12?' PM':' AM')+(e.onwards?' onwards':'');
}
const timeISO=e=>'2027-01-'+e.day+'T'+e.at+':00+05:30';
info.start=timeISO(info.events[0]);
const programme=$('#programme .list');
info.events.forEach((e,i)=>{
 const input=document.createElement('button');input.textContent=e.short||e.name;
 input.onclick=()=>go(i+5);picker.append(input);
 const pic=artwork.add(e.cover);pic.hidden=true;pic.alt=e.name+' record sleeve';jacket.append(pic);sleeves.push(pic);
 if(!i||info.events[i-1].day!==e.day){
   const day=document.createElement('h3');day.textContent=dateText(e,true);programme.append(day)
 }
 const row=document.createElement('button');row.type='button';row.onclick=()=>go(i+5);
 const label=document.createElement('span'),at=document.createElement('time');
 at.dateTime=timeISO(e);at.textContent=eventTime(e);
 label.textContent=e.full||e.name;
 row.append(label,at);programme.append(row);
 if(e.onwards){
  const n=document.createElement('p');n.textContent='Followed by midnight pheras';programme.append(n)
 }
});
info.story.forEach(({caption,title},i)=>{
 const snap=document.createElement('button');
 snap.className='print';snap.setAttribute('aria-label','Read '+title);
 const photo=artwork.add('snap'+i);photo.alt=title;snap.append(photo);
 const label=document.createElement('span');label.className='hand';label.textContent=caption;snap.append(label);
 snap.onclick=()=>{setPicture(i);openModal('viewer')};pile.append(snap);photos.push(snap)
});
artwork.start();
function setPicture(i){
 const total=info.story.length;
 picture=(i+total)%total;
 const shot=info.story[picture];
 artwork.load('snap'+picture);
 $('#viewer img').src='art/snap'+picture+'.webp';$('#viewer img').alt=shot.title;
 $('#viewer .hand').textContent=(picture+1)+' / '+total;
 $('#chapter').textContent=shot.title;$('.storyDetail').textContent=shot.body;
 $('#viewer .context').textContent=shot.kicker;$('#viewer').scrollTop=0
}
$('#chapterOne').onclick=()=>photos[0].click();
$('#before').onclick=()=>setPicture(picture-1);$('#after').onclick=()=>setPicture(picture+1);
let swipe=null;
$('#viewer img').ontouchstart=e=>swipe=e.touches[0].clientX;
$('#viewer img').ontouchend=e=>{const d=e.changedTouches[0].clientX-swipe;if(abs(d)>45)setPicture(picture-Math.sign(d))};
function message(txt){
 $('#notice').textContent=txt;clearTimeout(message.handle);
 message.handle=setTimeout(()=>$('#notice').textContent='',2800)
}
let activeDialog=null;
function openModal(name){
 const old=$('dialog[open]');if(old)old.close();
 stopMotion();
 document.documentElement.style.overflow='hidden';
 const d=$('#'+name);activeDialog=d;d.showModal();d.scrollTop=0
}
$$('dialog').forEach(d=>{
 d.addEventListener('close',()=>{
  if(!activeDialog?.open){
    activeDialog=null;document.documentElement.style.overflow='';
    lastFrame=performance.now();resizePending=true;dirty=true;
  }
 });
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)d.close()
 })
});
$$('[data-open]').forEach(btn=>btn.addEventListener('click',()=>openModal(btn.dataset.open)));
$('#openMenu').onclick=()=>openModal('menu');
$$('.rsvp').forEach(b=>b.onclick=()=>openModal('reply'));
$$('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
$('#advance').onclick=()=>go(stops.findIndex(s=>s>current+.43));
function go(i){
 if(i<0||i>=stops.length)return;
 artwork.near(stops[i]);
 const modal=$('dialog[open]');if(modal){modal.close();document.documentElement.style.overflow=''}
 clearTimeout(jumpTimer);
 const delta=stops[i]-current;
 if(reduced||abs(delta)>3.5){
  if(!reduced)$('#stage').animate([{opacity:.38},{opacity:1}],{duration:440,easing:'ease-out'});
  journey=null;scrollTo(0,stops[i]*unit);target=current=stops[i];dirty=true;return
 }
 journey={from:current,to:stops[i],start:performance.now(),duration:clamp(abs(delta)*(i>=8?1030:i===1||i===2?905:560),380,1340)};
}
let resizePending=false;
function adapt(){
 if(!resizeWorld())return;
 unit=h*.65;
 $('#route').style.height=(h+last*unit)+'px';
 fitNames();
 // A mobile toolbar resize shouldn't rewind a swipe that's still in progress.
 scrollTo(0,(journey?current:target)*unit)
}
adapt();
window.addEventListener('resize',()=>{
 if(activeDialog?.open&&document.activeElement.tagName==='INPUT')return;
 resizePending=true;
});
function stopMotion(){
 clearTimeout(jumpTimer);
 if(!journey)return;
 journey=null;target=current;
 scrollTo(0,current*unit)
}
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!reduced){mx=e.clientX/w*2-1;my=e.clientY/h*2-1}
});
window.addEventListener('scroll',()=>{
 if(journey||activeDialog?.open)return;
 target=clamp(scrollY/unit,0,last);
 settle();
},{passive:true});
function settle(){
 clearTimeout(jumpTimer);
 if(manual)return;
 jumpTimer=setTimeout(()=>{
  if(journey||activeDialog?.open||manual)return;
  let near=0;
  stops.forEach((s,i)=>{if(abs(target-s)<abs(target-stops[near]))near=i});
  const dist=abs(target-stops[near]);
  // Return a small accidental drag to the current page. Commit a deliberate gesture to the next page.
  if(dist>0.007){
    const idx=target>stops[near]?near+1:near-1;
    if(dist>.185&&idx>=0&&idx<stops.length&&lastDirection&&Math.sign(lastDirection)===Math.sign(target-stops[near]))go(idx);else go(near)
  }
 },210)
}
let lastDirection=0,touchY=0;
window.addEventListener('wheel',e=>{if(!activeDialog?.open){stopMotion();lastDirection=e.deltaY;settle()}},{passive:true});
window.addEventListener('touchstart',e=>{manual=true;stopMotion();touchY=e.touches[0].clientY},{passive:true});
window.addEventListener('touchmove',e=>{lastDirection=touchY-e.touches[0].clientY;touchY=e.touches[0].clientY},{passive:true});
function release(){manual=false;settle()}
window.addEventListener('touchend',release,{passive:true});window.addEventListener('touchcancel',release,{passive:true});
window.addEventListener('keydown',e=>{
 if($('dialog[open]')){
  if($('#viewer').open&&['ArrowLeft','ArrowRight'].includes(e.key))setPicture(picture+(e.key==='ArrowRight'?1:-1));
  return
 }
 const forward=['PageDown','ArrowRight'].includes(e.key),backward=['PageUp','ArrowLeft'].includes(e.key);
 if(forward||backward){
   e.preventDefault();const point=journey?journey.to:current;
   go(forward?stops.findIndex(x=>x>point+.24):stops.findLastIndex(x=>x<point-.24));return
 }
 if(['ArrowDown','ArrowUp','Home','End',' '].includes(e.key)){stopMotion();lastDirection=e.key==='ArrowUp'?-1:1}
});
// The record animation follows the one audio element shared by all scenes.
let ctxSound;
const music = $('#soundtrack');
function syncRecord(){
 isPlaying=!music.paused&&!music.ended;
 dirty=true
}
music.addEventListener('playing',syncRecord);
music.addEventListener('pause',syncRecord);
syncRecord();

function showSwatch(group,style){
 group.replaceChildren();
 const heading=document.createElement('h3');
 heading.textContent=style.title;
 group.append(heading);
 const swatches=document.createElement('div');
 swatches.className='palette';swatches.setAttribute('aria-hidden','true');
 style.palette.forEach(color=>{
   const swatch=document.createElement('i');swatch.style.setProperty('--cloth',color);swatches.append(swatch)
 });
 group.append(swatches);
 if(style.note){const note=document.createElement('strong');note.textContent=style.note;group.append(note)}
 const desc=document.createElement('p');desc.textContent=style.desc;group.append(desc)
}
info.attire.forEach(style=>{
 const section=document.createElement('section');section.className='styleCard';
 showSwatch(section,style);$('.lookBookList').append(section)
});
function changeTrack(i){
 track=i;const evt=info.events[i];
 sleeves.forEach((s,n)=>s.hidden=n!==i);
 [...picker.children].forEach((b,n)=>n===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
 $('#trackNum').textContent='Track 0'+(i+1)+'  /  '+String(info.events.length).padStart(2,'0');
 $('#eventName').textContent=evt.full||evt.name;
 $('.eventTime').textContent=dateText(evt)+' · '+eventTime(evt);
 $('#lyric').textContent=evt.line;
 $('#mix').style.setProperty('--tone',mixColors[i][1]);
 $('#mix').style.setProperty('--accent',mixColors[i][3]);
 if(!reduced&&(!journey||abs(journey.to-journey.from)<1.5))$('#trackInfo').animate([{opacity:.35,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:330});
}
$('#horn').onclick=()=>{
 lastHonk=performance.now();dirty=true;
 const r=$('#horn').getBoundingClientRect();shower(r.left+r.width*.75,r.top+r.height*.43,74);
 const bubble=$('#horn span');bubble.textContent='Peep peep!';
 clearTimeout(bubble.hold);bubble.hold=setTimeout(()=>bubble.textContent='Tap to honk!',1050);
 try{
  ctxSound??=new (window.AudioContext||window.webkitAudioContext)();
  const a=ctxSound;a.resume();
  for(const [at,d,f] of [[0,.17,466],[.23,.27,554]])for(const b of [1,1.25]){
   const now=a.currentTime+at,osc=a.createOscillator(),g=a.createGain();osc.type='triangle';
   osc.frequency.setValueAtTime(f*b*.89,now);osc.frequency.exponentialRampToValueAtTime(f*b,now+.031);
   osc.frequency.exponentialRampToValueAtTime(f*b*.93,now+d);
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.125,now+.02);g.gain.setValueAtTime(.105,now+d*.71);g.gain.exponentialRampToValueAtTime(.0001,now+d);
   osc.connect(g).connect(a.destination);osc.start(now);osc.stop(now+d+.01)
  }
 }catch{}
};
$('#stage').addEventListener('click',e=>{
 if(current>=11.44&&!e.target.closest('button,a'))shower(e.clientX,e.clientY,75,true)
});
$('.postcard').onclick=()=>$('.postcard').classList.toggle('flipped');
$('#map').href=info.venueLink;
function asDate(x){return new Date(x).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'}
function foldLine(line){
 const encoder=new TextEncoder();
 let output='',len=0;
 for(const ch of line){
  const n=encoder.encode(ch).length;
  if(len+n>75){output+='\r\n ';len=1}
  output+=ch;len+=n
 }
 return output
}

const ical=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Manay and Kirti//Wedding//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Manay & Kirti'];
for(const [i,event] of [...info.events,info.vows].entries()){
 const start=asDate(timeISO(event));
 // Preserve the old event ID so an updated start can replace an earlier calendar entry.
 const uid=event.calendarId||'mk-'+start+'@manay-kirti.invite';
 ical.push('BEGIN:VEVENT','UID:'+uid,'SEQUENCE:'+(event.sequence||0),'DTSTAMP:'+asDate(Date.now()),'DTSTART:'+start,
  'SUMMARY:'+duo+' — '+(event.full||event.name),'LOCATION:'+(info.venue+', '+info.address).replaceAll(',','\\,'),
  'URL:'+info.venueLink,'DESCRIPTION:'+(event.onwards?'Reception from 8 PM onwards. Midnight pheras follow. ':event===info.vows?'Following the reception on 24 January. ':'')+info.venueLink,'END:VEVENT')
}
ical.push('END:VCALENDAR','');
const calendarData=ical.map(foldLine).join('\r\n');
$('#dates').href=$('#saveAll').href=URL.createObjectURL(new Blob([calendarData],{type:'text/calendar;charset=utf-8'}));
function countdown(){
 const d=Math.ceil((Date.parse(info.start)-Date.now())/1000);
 if(d<=0){
  $('#showtime').textContent='Manay & Kirti';
  $('#clock').classList.add('finished');
  $('#clock').textContent=Date.now()<Date.parse('2027-01-25T06:00:00+05:30')?'Let’s celebrate!':'Thank you for celebrating with us!';
  $('.firstTime').textContent=info.dates+' · '+info.city;return
 }
 const parts=[Math.floor(d/86400),Math.floor(d/3600)%24,Math.floor(d/60)%60,d%60];
 if(!$('#clock').childElementCount)$('#clock').innerHTML=['Days','Hours','Minutes','Seconds'].map(unit=>'<div><b></b><small>'+unit+'</small></div>').join('');
 $$('#clock b').forEach((b,i)=>{const v=String(parts[i]).padStart(2,'0');if(b.textContent!==v)b.textContent=v})
}
countdown();setInterval(()=>{if(!document.hidden&&!$('#count').hidden)countdown()},1000);
const form=$('#reply form');
form.onchange=()=>{form.elements.people.disabled=$('#countLabel').hidden=form.elements.yes.value==='no'};
form.onsubmit=e=>{
 e.preventDefault();
 const data=new FormData(form),name=data.get('guest').trim(),persons=+data.get('people'),coming=data.get('yes')==='yes';
 const msg='Hi '+duo+'! '+name+' here. '+(coming?(persons===1?'I’ll be there!':'We’ll be there! Please count us in for '+persons+' people.'):'I can’t make it, but I’m sending you both lots of love.')+' '+data.get('wish').trim();
 $('#preview').textContent=msg;
 $('#sendHint').textContent=info.whatsapp?'Send this message in WhatsApp to confirm your reply.':'Choose the couple’s chat in WhatsApp and press Send to confirm your reply.';
 $('#whatsapp').href='https://wa.me/'+info.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(msg);
 form.hidden=true;$('#ready').hidden=false;$('#reply').scrollTop=0;$('#whatsapp').focus()
};
$('#edit').onclick=()=>{$('#ready').hidden=true;form.hidden=false;form.elements.guest.focus()};
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#preview').textContent);$('#copy').textContent='Copied!'}catch{
  const r=new Range();r.selectNodeContents($('#preview'));getSelection().removeAllRanges();getSelection().addRange(r);$('#copy').textContent='Text selected'
 }
 setTimeout(()=>$('#copy').textContent='Copy text',1800)
};
$('#whatsapp').addEventListener('click',()=>{shower(w*.5,h*.5,115);$('#reply').close()});


// Choreography in viewport units. The scene graph is scrubbed by native scroll in either direction.
function visible(el,alpha){
 const hidden=alpha<=.002;
 if(el.hidden!==hidden)el.hidden=hidden;
 if(hidden)return false;
 if(el.inert!==(alpha<.4))el.inert=alpha<.4;
 if(el.lastOpacity!==alpha){el.style.opacity=String(clamp(alpha));el.lastOpacity=alpha}
 return true
}
function panel(el,opacity,dy=0,k=1,angle=0,dx=0){
 if(!visible(el,opacity))return false;
 if(el.lastDx!==dx||el.lastDy!==dy||el.lastAngle!==angle||el.lastScale!==k){
   el.style.transform='translate3d(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px),0) rotate('+angle+'deg) scale('+k+')';
   el.lastDx=dx;el.lastDy=dy;el.lastAngle=angle;el.lastScale=k
 }
 return true
}
const portraitPrints=[[-53,-48,-8.6],[53,-48,5.7],[-94,63,-5.3],[0,62,3.8],[94,62,8]];
const landscapePrints=[[-187,7,-9.5],[-95,-3.8,4.2],[2,6.2,-5],[91,-4.3,7.7],[190,3,-3.8]];
function overlays(p){
 const enter=(a,b)=>smooth(a,b,p),exit=(a,b)=>1-enter(a,b);
 panel($('#hero'),exit(.11,.75),-p*h*.46-py*3,1-p*.055,0,-px*4);
 visible($('#fly'),exit(.01,.32));
 const east=enter(.57,1.17),north=enter(1.68,2.28),leaveDelhi=enter(2.85,3.46);
 panel($('#ride'),east*exit(1.63,1.95),h*(1-east)*.09,1,0,w*((1-east)*.20-north*.22));
 panel($('#rohini'),enter(1.96,2.30)*(1-leaveDelhi),-h*leaveDelhi*.27,1,0,w*(1-north)*.22);
 const stage=enter(2.83,3.99),depart=enter(4.14,5.22);
 if(panel($('#album'),enter(2.94,3.58)*exit(4.39,5.01),(1-enter(2.86,3.77))*h*.8-depart*h*.48,1-.34*depart)){
   const knots=mobile?portraitPrints:landscapePrints;
   for(let i=0;i<5;i++){
    const [x,y,a]=knots[i],f=smooth(.06*i,.67+i*.082,stage)-depart;
    photos[i].style.transform='translate(calc(-50% + '+(x*f)+'%),calc(-50% + '+(y*f)+'% + '+(py*(i-2)*4+sin(t*1.6+i)*2.5)+'px)) rotate('+(a*f+px*(i-2)+sin(t+i)*.63+(1-f)*22)+'deg)'
   }
 }
 const lift=enter(4.62,5.54),snap=enter(5.72,6.16);
 if($('#count').hidden&&p>4.67&&p<6.48)countdown();
 if(panel($('#count'),enter(4.67,5.28)*exit(5.99,6.48),h*((1-lift)*.57-snap*.19),.73+lift*.27-snap*.18)){
   $('.slate').style.transform='rotate('+(-6+px*1.6+(1-lift)*19+sin(t*.9)*.6+snap*12)+'deg)';
   $('#hinged').style.transform='rotate('+(-8.1*(1-snap)-1.1*sin(t*1.65)-12*(1-lift))+'deg)'
 }
 const open=enter(6,6.84),out=enter(8.39,9.36);
 if(panel($('#mix'),enter(6.18,6.79)*exit(8.54,9.2),h*((1-open)*.31-out*.75),.72+open*.28)){
   const r=trackAt(p),which=Math.round(r);
   if(which!==track)changeTrack(which);
   const shift=(r-which)*2,q=Math.pow(abs(shift),2.2);
   jacket.style.transform='translate3d('+(q*-12)+'%,'+(-shift*q*35)+'%,0) rotateY('+(shift*q*79)+'deg) rotateZ('+(-6+px*3+q*17*shift+16*(1-open)+sin(t*.95))+'deg)';
   $('.disc').style.transform='translateX('+(open*(isPlaying?55:48)-q*28)+'%) rotate('+(spinAngle+r*365+p*44)+'deg)';
 }
 const coming=enter(8.62,9.65),leaving=enter(9.91,10.75);
 if(panel($('#destination'),enter(8.69,9.33)*exit(10.08,10.65),h*(1-coming)*.86-h*leaving*.46,1-.2*leaving)){
  $('.postcard').style.transform='translateY('+(py*8)+'px) rotate('+(-6+px*2+(1-coming)*28+sin(t)*.7)+'deg)'
 }
 const f=enter(11.17,11.87);
 panel($('#ending'),f,h*(1-f)*.1,.85+.15*f);
 const finale=enter(11.64,11.87);
 visible($('#again'),finale);
 visible($('#credit'),finale);
 const gate=enter(10.71,10.96)*exit(11.01,11.35);
 panel($('#gateLogo'),gate,0,reduced?1:.98+.02*enter(10.71,10.96)+.08*enter(11.01,11.35));
 // Leave the large monogram alone on the gate, keeping the header's spacing.
 const seal=$('.seal'),badge=1-enter(10.55,10.81)*exit(11.28,11.53);
 seal.style.opacity=badge;
 seal.inert=badge<.45;
 visible($('#stepIn'),enter(10.67,10.95)*exit(11.07,11.33));
 visible($('#advance'),enter(.52,1.08)*exit(10.37,10.76));
}
// Only animate the active layer. Keep native scrolling untouched during swipes,
// and sync its position once at the end of a button-driven ride.
let lastFrame=0,lastPaint=-1,lastX=0,lastY=0,lastNight=false;
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||activeDialog?.open)return;
 if(resizePending){resizePending=false;adapt()}
 const moving=journey||abs(target-current)>.0001;
 const pointer=abs(mx-px)>.004||abs(my-py)>.004;
 const elapsed=now-lastFrame;
 if(!dirty&&!moving&&!pointer&&(reduced||elapsed<31))return;
 if(!dirty&&elapsed<7.5)return;
 const dt=min(.067,max(0,elapsed/1000));
 lastFrame=now;
 if(journey){
  const progress=clamp((now-journey.start)/journey.duration);
  target=current=lerp(journey.from,journey.to,smooth(0,1,progress));
  if(progress===1){journey=null;scrollTo(0,unit*current)}
 }else{
  current+=reduced?target-current:(target-current)*(1-Math.exp(-dt*(manual?32:20)));
  if(abs(target-current)<.0003)current=target
 }
 if(pointer){
  px+=(mx-px)*(1-Math.exp(-dt*6));
  py+=(my-py)*(1-Math.exp(-dt*6));
 }else{px=mx;py=my}
 if(!reduced){t+=dt;if(isPlaying)spinAngle+=dt*136}
 const p=current;
 const changed=dirty||lastPaint!==p||px!==lastX||py!==lastY;
 if(p!==lastPaint)artwork.near(p);
 const night=p>10.84;
 if(night!==lastNight){stageNode.classList.toggle('night',night);lastNight=night}
 const still=(p>=3.68&&p<=4.38)||(p>=9.47&&p<=10.11);
 if(changed||!still)stagePaint(p);
 if(changed||(p>2.94&&p<10.65))overlays(p);
 particles(p,dt);
 lastPaint=p;lastX=px;lastY=py;dirty=false;
}
document.addEventListener('visibilitychange',()=>{
 lastFrame=performance.now();dirty=true;
 if(!document.hidden&&!$('#count').hidden)countdown()
});
window.addEventListener('pageshow',()=>{resizePending=true;dirty=true});
requestAnimationFrame(frame);
