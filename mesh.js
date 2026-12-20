(() => {
  "use strict";
  const canvas=document.getElementById("mesh"), art=document.getElementById("artwork");
  const ctx=canvas?.getContext("2d");
  if (!ctx) return;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const fine=matchMedia("(hover: hover) and (pointer: fine)");
  let w=0,h=0,layers=[],raf=0,last=0,t=0,scroll=scrollY,target=scrollY;
  let mx=0,my=0,tx=0,ty=0,energy=0,seed=16391;
  function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  function circle(a,b,c) {
    const d=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y));
    if(Math.abs(d)<1e-7)return null;
    const aa=a.x*a.x+a.y*a.y,bb=b.x*b.x+b.y*b.y,cc=c.x*c.x+c.y*c.y;
    const x=(aa*(b.y-c.y)+bb*(c.y-a.y)+cc*(a.y-b.y))/d;
    const y=(aa*(c.x-b.x)+bb*(a.x-c.x)+cc*(b.x-a.x))/d;
    return {x,y,r:(x-a.x)**2+(y-a.y)**2};
  }
  function triangulate(points) {
    const n=points.length,m=Math.max(w,h)*8;
    const p=[...points,{x:-m,y:-m},{x:m*2,y:-m},{x:0,y:m*2}];
    const triangle=(a,b,c)=>({a,b,c,circle:circle(p[a],p[b],p[c])});
    let tris=[triangle(n,n+1,n+2)];
    for(let i=0;i<n;i++){
      const boundary=new Map(),keep=[];
      for(const tri of tris){
        const k=tri.circle;
        if(k && (p[i].x-k.x)**2+(p[i].y-k.y)**2<=k.r){
          for(const [a,b] of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
            const key=Math.min(a,b)+":"+Math.max(a,b);
            if(boundary.has(key))boundary.delete(key);else boundary.set(key,[a,b]);
          }
        }else keep.push(tri);
      }
      for(const [a,b] of boundary.values())keep.push(triangle(a,b,i));
      tris=keep;
    }
    const edges=new Map();
    for(const tri of tris){
      if(tri.a>=n||tri.b>=n||tri.c>=n)continue;
      for(const [a,b] of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
        const key=Math.min(a,b)+":"+Math.max(a,b);
        if(Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y)<(w<700?165:240))edges.set(key,[a,b]);
      }
    }
    return [...edges.values()];
  }
  function makeLayer(layer){
    const gap=layer?112:150, cols=Math.ceil(w/gap)+2, rows=Math.ceil(h/gap)+2;
    const nodes=[];
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
      nodes.push({x:(x-1+random()*.85)*gap,y:(y-1+random()*.85)*gap,
        z:random()*.9-.45,phase:random()*Math.PI*2,bright:random()});
    }
    return {nodes,edges:triangulate(nodes)};
  }
  function draw(){
    ctx.clearRect(0,0,w,h);
    for(let layer=0;layer<layers.length;layer++){
      const {nodes,edges}=layers[layer];
      const turn=Math.sin(scroll*.0014+t*.035)*.16, c=Math.cos(turn),s=Math.sin(turn);
      const points=nodes.map(n=>{
        const x=n.x-w/2,y=n.y-h/2;
        const z=n.z+Math.sin(x*.006+y*.004+scroll*.002+t*.2)*.16;
        const depth=1/(1+z*.22);
        return {x:w/2+(x*c-y*s)*depth+mx*(layer?24:11),
          y:h/2+(x*s+y*c)*depth+Math.sin(x*.008+scroll*.002+t*.32+n.phase*.3)*(layer?14:9)+my*(layer?17:7)};
      });
      ctx.lineWidth=layer?.75:.6;
      for(let e=0;e<edges.length;e++){
        const [a,b]=edges[e],p=points[a],q=points[b];
        if((p.x<0&&q.x<0)||(p.x>w&&q.x>w)||(p.y<0&&q.y<0)||(p.y>h&&q.y>h))continue;
        const pulse=Math.pow(Math.max(0,Math.sin(t*.72+e*.37+scroll*.003)),18);
        const alpha=(layer?.19:.09)+pulse*(.18+energy*.16);
        ctx.strokeStyle=`rgba(${layer?"174,143,229":"119,105,171"},${alpha})`;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        if(layer && pulse>.8){
          const f=(t*.32+e*.173+scroll*.0008)%1;
          ctx.fillStyle=`rgba(213,186,255,${pulse*.65})`;
          ctx.beginPath();ctx.arc(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,1.35,0,Math.PI*2);ctx.fill();
        }
      }
      points.forEach((p,i)=>{
        if(p.x<0||p.y<0||p.x>w||p.y>h)return;
        const n=nodes[i], glow=Math.pow(Math.max(0,Math.sin(t*.8+n.phase+scroll*.001)),8);
        const r=layer?(n.bright>.88?1.65:1):.8;
        if(layer&&glow>.65&&n.bright>.65){
          const halo=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,9);
          halo.addColorStop(0,`rgba(205,178,255,${glow*.5})`);halo.addColorStop(1,"rgba(158,111,255,0)");
          ctx.fillStyle=halo;ctx.fillRect(p.x-9,p.y-9,18,18);
        }
        ctx.fillStyle=`rgba(208,190,244,${(layer?.42:.24)+glow*.25})`;
        ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
      });
    }
    art.classList.add("mesh-ready");
  }
  function resize(){
    w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);
    canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
    seed=16391;layers=[makeLayer(0),makeLayer(1)];draw();
  }
  function tick(now){
    raf=0;if(document.hidden||reduce.matches)return;
    if(now-last>=33){
      const dt=Math.min(.06,(now-last)/1000||.033);last=now;t+=dt;
      scroll+=(target-scroll)*.16;mx+=(tx-mx)*.08;my+=(ty-my)*.08;
      energy=Math.max(energy*.92,Math.min(1,Math.abs(target-scroll)/55));draw();
    }
    raf=requestAnimationFrame(tick);
  }
  function start(){
    cancelAnimationFrame(raf);raf=0;last=performance.now();
    if(reduce.matches){scroll=target;mx=my=energy=0;draw();return;}
    if(!document.hidden)raf=requestAnimationFrame(tick);
  }
  addEventListener("resize",resize);
  addEventListener("scroll",()=>{target=scrollY;},{passive:true});
  addEventListener("pointermove",e=>{if(fine.matches){tx=e.clientX/w-.5;ty=e.clientY/h-.5;}},{passive:true});
  document.addEventListener("visibilitychange",start);reduce.addEventListener("change",start);
  resize();start();
  document.querySelectorAll(".service,.card").forEach(el=>{
    el.addEventListener("pointermove",e=>{
      if(!fine.matches||reduce.matches)return;
      const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      el.style.setProperty("--mx",x+"px");el.style.setProperty("--my",y+"px");
      el.style.transform=`perspective(1000px) rotateX(${-(y/r.height-.5)*4}deg) rotateY(${(x/r.width-.5)*4}deg) translateY(-3px)`;
    });
    el.addEventListener("pointerleave",()=>{el.style.transform="";});
  });
})();
