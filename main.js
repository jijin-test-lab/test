'use strict';
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const header=$('header'), menu=$('#menu'), mode=$('#mode'), pause=$('#pause'), home=$('#home');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motion.matches, recruiter=false, index=0, angle=0, tilt=0, drag=false, startX=0, last=0, loop=0;
const groups=all('.skills details'), projects=all('.work details'), links=all('nav a');
const sections=links.map(a=>$(a.hash));
function toggleMenu(open){
 header.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>{const show=!header.classList.contains('open');toggleMenu(show);if(show)links[0].focus({preventScroll:true})};
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){toggleMenu(false);menu.focus()}});
header.onfocusout=e=>{if(!header.contains(e.relatedTarget))toggleMenu(false)};
function layout(){
 const offset=scrollY+header.offsetHeight+innerHeight*.24;
 const end=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
 let active=0;
 sections.forEach((s,i)=>{if(s.offsetTop<=offset||end)active=i});
 links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
 header.classList.toggle('solid',scrollY>25);
 $('#progress').style.transform='scaleX('+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')';
 if(!reduced&&!recruiter&&scrollY<home.offsetHeight){
  const pct=scrollY/home.offsetHeight;
  $('.hero-art').style.transform='translateY('+pct*8+'%) scale('+(1+pct*.14)+')';
 }
}
window.addEventListener('scroll',layout,{passive:true});
function syncMotion(){
 document.body.classList.toggle('still',reduced);
 const desc=reduced?'Play motion':'Pause motion';
 pause.title=desc;pause.setAttribute('aria-label',desc);
 pause.querySelector('path').setAttribute('d',reduced?'M7 4v16l12-8z':'M8 5v14M16 5v14');
 document.documentElement.style.scrollBehavior=recruiter||reduced?'auto':'smooth';
 if(reduced||recruiter)$('.hero-art').style.transform='';
 layout();redraw();
}
pause.onclick=()=>{reduced=!reduced;syncMotion()};
motion.addEventListener('change',()=>{reduced=motion.matches;syncMotion()});
mode.onclick=()=>{
 const active=$('nav [aria-current]').hash;
 recruiter=!recruiter;
 document.body.classList.toggle('recruit',recruiter);mode.setAttribute('aria-pressed',String(recruiter));
 mode.querySelector('span').textContent=recruiter?'Cinematic mode':'Recruiter mode';
 if(!recruiter)setPortrait(true);
 [...groups,...projects].forEach((d,i)=>d.open=recruiter||i===index||i===groups.length);
 $(active).scrollIntoView({behavior:'instant'});syncMotion();
};
const flip=$('#flip');
function setPortrait(showAnime){
 flip.setAttribute('aria-pressed',String(showAnime));
 all('.portrait img').forEach((img,i)=>img.hidden=(i===0)===showAnime);
 flip.firstChild.textContent=showAnime?'View professional portrait ':'View anime portrait ';
}
setPortrait(true);
flip.onclick=()=>setPortrait(flip.getAttribute('aria-pressed')!=='true');
const dialog=$('dialog');
all('#gallery a').forEach(a=>a.onclick=e=>{
 if(!dialog.showModal)return;
 e.preventDefault();
 $('#certTitle').textContent=a.querySelector('strong').textContent;
 $('#issuer').textContent=a.querySelector('span').textContent+' · '+a.querySelector('small').textContent;
 $('#large').src=a.href;
 $('#verify').hidden=!a.dataset.verify;
 if(a.dataset.verify)$('#verify').href=a.dataset.verify;else $('#verify').removeAttribute('href');
 dialog.showModal();
});
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
$('#copy').onclick=async()=>{
 const el=$('.email a');let ok=false;
 try{await navigator.clipboard.writeText(el.textContent);ok=true}
 catch{const r=document.createRange();r.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);try{ok=document.execCommand('copy')}catch{}}
 $('#status').textContent=ok?'Email copied.':'Email selected. Use your device’s Copy command.';
};
groups.forEach((d,i)=>d.addEventListener('toggle',()=>{
 if(!d.open||recruiter)return;
 groups.forEach(other=>{if(other!==d)other.open=false});
 index=i;angle+=.38;
 $('#orbName').textContent='0'+(i+1)+' / '+d.querySelector('summary').textContent;redraw();
}));
// Local 3D scene. Rotate vertices in world space, then project them with perspective.
const globe=$('#network'),sky=$('#weather'),ctx=globe.getContext('2d'),rain=sky.getContext('2d');
let gx=0,gy=0,mx=0,my=0,skyOn=true,orbOn=false,time=0;
const tau=2*Math.PI;
function resize(c){
 const scale=Math.min(1.6,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 c.width=Math.round(w*scale);c.height=Math.round(h*scale);c.getContext('2d').setTransform(scale,0,0,scale,0,0);
}
function size(){resize(sky);resize(globe);layout();redraw()}
const points=[],edges=[];
for(let j=0;j<=12;j++){
 const v=Math.PI*j/12,n=j===0||j===12?1:24;
 for(let k=0;k<n;k++){
  const a=tau*(k+(j%2)*.5)/n;
  points.push([Math.sin(v)*Math.cos(a),Math.cos(v),Math.sin(v)*Math.sin(a)]);
 }
}
for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
 const a=points[i],b=points[j];if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.31)edges.push([i,j]);
}
function network(){
 if(!ctx||!globe.clientWidth)return;
 const w=globe.clientWidth,s=w*.362,xAngle=.28+gy*.4+tilt,yAngle=angle+gx*.38;
 ctx.clearRect(0,0,w,w);ctx.save();ctx.translate(w/2,w/2);
 const shade=ctx.createRadialGradient(0,0,0,0,0,w*.5);
 shade.addColorStop(0,'#164668aa');shade.addColorStop(.72,'#0e3d613b');shade.addColorStop(1,'#0b152700');
 ctx.fillStyle=shade;ctx.fillRect(-w/2,-w/2,w,w);
 function project([x,y,z],u=yAngle,v=xAngle){
  const X=x*Math.cos(u)-z*Math.sin(u),Z=x*Math.sin(u)+z*Math.cos(u);
  const Y=y*Math.cos(v)-Z*Math.sin(v),D=y*Math.sin(v)+Z*Math.cos(v);
  const f=s*4/(4-D);return [f*X,f*Y,D];
 }
 const dots=points.map(p=>project(p));
 ctx.lineWidth=.75;
 for(const [a,b] of edges){
  const A=dots[a],B=dots[b];
  ctx.strokeStyle='rgba(99,215,255,'+(.18+.14*A[2])+')';
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()
 }
 for(let i=0;i<dots.length;i++){
  const [x,y,z]=dots[i],selected=i%13===index;
  ctx.globalAlpha=.6+z*.4;ctx.fillStyle=selected?'#ff5366':'#83ecff';
  if(selected){ctx.shadowBlur=13;ctx.shadowColor='#ff2742'}
  ctx.beginPath();ctx.arc(x,y,(selected?3.8:1.25)*(1+z*.45),0,tau);ctx.fill();ctx.shadowBlur=0;
 }
 ctx.globalAlpha=1;
 for(let j=0;j<2;j++){
  ctx.beginPath();ctx.strokeStyle=j?'#ff5366b0':'#4fbcdaa0';ctx.lineWidth=1.1;
  for(let i=0;i<=120;i++){
   const a=i*tau/120;const [x,y]=project([1.21*Math.cos(a),0,1.21*Math.sin(a)],0,(j?.32:-.36)+gy*.2);
   ctx.lineTo(x,y+(j?-.32:.32)*x);
  }ctx.stroke();
 }
 const shape=[[0,.42,0],[0,-.42,0],[.32,0,0],[0,0,.32],[-.32,0,0],[0,0,-.32]].map(p=>project(p,-yAngle*1.6,xAngle));
 const faces=[];
 for(let i=0;i<4;i++)for(const top of [0,1])faces.push([shape[top],shape[i+2],shape[(i+1)%4+2]]);
 const depth=f=>f.reduce((n,p)=>n+p[2],0);
 for(const face of faces.sort((a,b)=>depth(a)-depth(b))){
  ctx.beginPath();for(const p of face)ctx.lineTo(p[0],p[1]);ctx.closePath();
  ctx.fillStyle='rgba(255,50,75,'+(.32+depth(face)*.55)+')';ctx.fill();ctx.strokeStyle='#ff8d95';ctx.stroke()
 }ctx.restore();
}
const motes=Array.from({length:100},(_,i)=>[(i*.618)%1,(i*.3271)%1,(i*7%17)/17]);
function atmosphere(){
 const w=sky.clientWidth,h=sky.clientHeight;rain.clearRect(0,0,w,h);
 for(let i=0;i<(w<720?42:100);i++){
  const [x,y,z]=motes[i],spark=i%4===0;
  const Y=((y+time*(spark?-.045:.29)*(.38+z))%1+1)%1;
  const X=((x-Y*.12+mx*.018*z+.15+(spark?.03*Math.sin(time+i):0))%1+1)%1;
  rain.save();rain.translate(X*w,Y*h);rain.rotate(spark?i+time*z:.18);
  rain.fillStyle=spark?'rgba(255,54,60,'+(.15+z*.68)+')':'rgba(174,219,255,'+(.04+z*.12)+')';
  if(spark){rain.beginPath();rain.ellipse(0,0,1+z,1+z*5,0,0,tau);rain.fill()}else rain.fillRect(0,0,1,z*20+4);
  rain.restore();
 }
}
function tick(now){
 loop=0;if(recruiter||reduced||document.hidden||!skyOn&&!orbOn)return;
 if(now-last>32){
  const dt=Math.min(.06,(now-last)/1000);last=now;time+=dt;gx+=(mx-gx)*.08;gy+=(my-gy)*.08;
  if(!drag)angle+=dt*.22;
  if(orbOn)network();if(skyOn)atmosphere();
 }
 loop=requestAnimationFrame(tick)
}
function redraw(){
 if(recruiter)return;
 if(orbOn)network();if(skyOn)atmosphere();
 if(!loop&&!reduced)loop=requestAnimationFrame(tick);
}
if('IntersectionObserver' in window){
 const eye=new IntersectionObserver(entries=>{for(const e of entries){if(e.target===sky)skyOn=e.isIntersecting;else orbOn=e.isIntersecting}redraw()});
 eye.observe(globe);eye.observe(sky);
}else orbOn=true;
window.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
globe.onpointerdown=e=>{drag=true;startX=e.clientX;globe.setPointerCapture(e.pointerId)};
globe.onpointermove=e=>{if(drag){angle+=(e.clientX-startX)*.011;startX=e.clientX;network()}};
globe.onlostpointercapture=()=>drag=false;
document.addEventListener('visibilitychange',redraw);
window.addEventListener('resize',size);
if('ResizeObserver' in window)new ResizeObserver(size).observe(globe);
size();syncMotion();
