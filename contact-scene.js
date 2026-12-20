// A replayable, scroll-triggered scene beside the contact actions.
(() => {
  "use strict";
  const panel=document.querySelector(".contact-panel");
  const scene=panel?.querySelector(".contact-scene");
  const pet=scene?.querySelector("canvas");
  const question=document.getElementById("contact-question");
  const actions=panel?.querySelector(".contact-actions");
  if(!panel||!scene||!pet||!question||!actions)return;
  const ctx=pet.getContext("2d"), paths=[...scene.querySelectorAll("path")];
  const hands=[...scene.querySelectorAll("circle")];
  if(!ctx||paths.length!==2)return;
  const buttons=[...actions.children];
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let visible=false, ready=false, running=[], pullTimer=0, size=82;
  const image=new Image();
  function paint() {
    ctx.clearRect(0,0,pet.width,pet.height);
    ctx.save();ctx.scale(pet.width/1000,pet.height/899);
    ctx.drawImage(image,0,0,1000,899);
    window.MascotHover?.draw(ctx,0);
    ctx.restore();
  }
  function reset() {
    clearTimeout(pullTimer);
    running.forEach(a=>a.cancel());running=[];
    scene.classList.remove("is-visible","is-pulling");
  }
  function play() {
    reset();
    if(!visible||!ready||document.hidden)return;
    const p=panel.getBoundingClientRect(), q=question.getBoundingClientRect();
    const targets=buttons.map(b=>b.getBoundingClientRect());
    const mobile=p.width<650;
    size=mobile?54:Math.min(88,Math.max(70,p.width*.07));
    scene.style.setProperty("--scene-pet-size",size+"px");
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const landX=clamp(q.left-p.left+q.width/2-size/2,0,p.width-size);
    const landY=q.top-p.top-size*.82;
    const endX=mobile
      ? clamp(targets[0].right-p.left-size,0,p.width-size)
      : clamp(targets[0].left-p.left-size-12,0,p.width-size);
    const endY=mobile
      ? targets[0].top-p.top-size-8
      : targets[0].top-p.top-size*.34;
    const pose=(x,y,r=0)=>`translate3d(${x}px,${y}px,0) rotate(${r}deg)`;
    const startX=landX+size*.12;
    const frames=[
      {transform:pose(startX,-size-18,-18),offset:0,opacity:0},
      {transform:pose(startX,-size-10,-12),offset:.05,opacity:1},
      {transform:pose(landX,landY,5),offset:.19},
      {transform:pose(landX,landY-9,-5),offset:.23},
      {transform:pose(landX,landY,0),offset:.27}
    ];
    for(let i=1;i<=8;i++){
      const t=i/8, x=landX+(endX-landX)*t, y=landY+(endY-landY)*t;
      frames.push({transform:pose(x,y-(i%2?7:0),i%2?9:-5),offset:.27+t*.4});
    }
    frames.push({transform:pose(endX,endY,12),offset:.73},
      {transform:pose(endX,endY,-3),offset:.84},
      {transform:pose(endX,endY,7),offset:.94},
      {transform:pose(endX,endY,0),offset:1});
    const fromX=endX+size*.82, fromY=endY+size*.62;
    scene.querySelector("svg").setAttribute("viewBox",`0 0 ${p.width} ${p.height}`);
    scene.querySelector("svg").setAttribute("preserveAspectRatio","none");
    paths.forEach((path,i)=>{
      const x=targets[i].left-p.left+5, y=targets[i].top-p.top+targets[i].height/2;
      hands[i]?.setAttribute("cx",x);hands[i]?.setAttribute("cy",y);
      path.setAttribute("pathLength","1");
      path.setAttribute("d",`M ${fromX} ${fromY+i*4} Q ${(fromX+x)/2+8} ${fromY-8+i*12} ${x} ${y}`);
    });
    scene.classList.add("is-visible");
    if(motion.matches||!pet.animate){
      pet.style.transform=pose(endX,endY);scene.classList.add("is-pulling");return;
    }
    pet.style.transform="";
    running.push(pet.animate(frames,{duration:3000,easing:"linear",fill:"forwards"}));
    pullTimer=setTimeout(()=>{
      scene.classList.add("is-pulling");
      buttons.forEach(b=>{
        running.push(b.animate([
          {transform:"translate(0,0)"},{transform:"translate(-3px,-2px)",offset:.35},
          {transform:"translate(0,0)"}
        ],{duration:480,iterations:3,easing:"ease-in-out"}));
      });
    },2050);
  }
  image.onload=()=>{paint();ready=true;if(visible)play();};
  image.src=document.querySelector(".pet-hero img").src;
  if("IntersectionObserver" in window){
    new IntersectionObserver(([entry])=>{
      const next=entry.isIntersecting&&entry.intersectionRatio>=.25;
      if(next===visible)return;
      visible=next;if(visible)play();else reset();
    },{threshold:[0,.25]}).observe(panel);
  }else{visible=true;}
  let resizeTimer=0;
  addEventListener("resize",()=>{
    clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(visible)play();},150);
  });
  motion.addEventListener("change",()=>{if(visible)play();});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)reset();else if(visible)play();
  });
})();
