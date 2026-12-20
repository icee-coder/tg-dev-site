(() => {
"use strict";
const canvas=document.getElementById("mesh"), art=document.getElementById("artwork");
const ctx=canvas?.getContext("2d"); if(!ctx)return;
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
let w=0,h=0,t=0,last=0,frame=0,mx=0,my=0;
const nodes=Array.from({length:innerWidth<=650?65:160},(_,i)=>({x:Math.sin(i*127.1)*1.8,y:Math.cos(i*311.7)*1.5,z:Math.sin(i*74.3)*1.2}));
function draw(){
 ctx.clearRect(0,0,w,h);
 const angle=t*.035+scrollY*.00006, c=Math.cos(angle),s=Math.sin(angle);
 const pts=nodes.map(p=>{const x=p.x*c-p.z*s,z=p.x*s+p.z*c;const scale=3/(3+z);return{x:w/2+x*w*.4*scale+mx*12,y:h/2+(p.y+Math.sin(t*.6+p.x*2)*.06)*h*.45*scale+my*9,z};});
 ctx.lineWidth=.65;
 for(let i=0;i<pts.length;i++){
  const p=pts[i];
  for(let j=i+1;j<pts.length;j++){
   const q=pts[j],d=Math.hypot(p.x-q.x,p.y-q.y);
   if(d<200){const pulse=Math.max(0,Math.sin(t*.8+i*.19+j*.07)-.85);ctx.strokeStyle="rgba(175,158,205,"+((1-d/200)*(.30+pulse*1.5))+")";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
  }
  ctx.fillStyle="rgba(204,194,227,.45)";ctx.beginPath();ctx.arc(p.x,p.y,p.z<0?1.1:.7,0,Math.PI*2);ctx.fill();
 }
 art.classList.add("mesh-ready");
}
function size(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);draw();}
function tick(now){if(document.hidden||reduce.matches){frame=0;return;}if(now-last>40){t+=.04;last=now;draw();}frame=requestAnimationFrame(tick);}
function start(){if(frame)cancelAnimationFrame(frame);frame=0;draw();if(!document.hidden&&!reduce.matches)frame=requestAnimationFrame(tick);}
addEventListener("resize",size);
addEventListener("pointermove",e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;},{passive:true});
document.addEventListener("visibilitychange",start);reduce.addEventListener("change",start);
size();start();
const fine=matchMedia("(hover: hover) and (pointer: fine)");
document.querySelectorAll(".service,.card").forEach(el=>{
 el.addEventListener("pointermove",e=>{
  if(!fine.matches||reduce.matches)return;
  const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  el.style.setProperty("--mx",x+"px");el.style.setProperty("--my",y+"px");
  el.style.transform="perspective(1000px) rotateX("+(-(y/r.height-.5)*4)+"deg) rotateY("+((x/r.width-.5)*4)+"deg) translateY(-3px)";
 });
 el.addEventListener("pointerleave",()=>{el.style.transform="";});
});
})();
