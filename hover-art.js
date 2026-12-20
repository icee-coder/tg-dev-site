// Draw soft levitation light in the gaps between the mascot and its feet.
(() => {
  "use strict";
  const feet = [
    {x:346,body:910,top:950,bottom:1074},
    {x:583,body:977,top:1038,bottom:1165},
    {x:858,body:939,top:979,bottom:1102}
  ];
  function pool(ctx,x,y,rx,ry,alpha) {
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,`rgba(232,193,255,${alpha})`);
    glow.addColorStop(.28,`rgba(181,109,255,${alpha*.65})`);
    glow.addColorStop(1,"rgba(130,70,255,0)");
    ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function draw(ctx,time=0) {
    ctx.save();ctx.scale(1000/1316,899/1195);
    feet.forEach(({x,body,top,bottom},i)=>{
      // Remove the rigid connector baked into the render, keeping the rims.
      ctx.save();ctx.globalCompositeOperation="destination-out";
      const cut=ctx.createLinearGradient(x-27,0,x+27,0);
      cut.addColorStop(0,"transparent");cut.addColorStop(.23,"#000");
      cut.addColorStop(.77,"#000");cut.addColorStop(1,"transparent");
      ctx.fillStyle=cut;ctx.fillRect(x-27,body,54,top-body);ctx.restore();
      const pulse=.83+.17*Math.sin(time*.0024+i*1.7);
      pool(ctx,x,body-2,43,12,.55*pulse);
      pool(ctx,x,top+2,37,11,.66*pulse);
      pool(ctx,x,bottom+7,51,13,.44*pulse);
      pool(ctx,x,bottom+5,23,5,.38*pulse);
      ctx.save();ctx.globalCompositeOperation="screen";
      for(let j=0;j<3;j++){
        const phase=time*.0015+i*2+j*2.1;
        const side=j%2?1:-1, start=body+5+j*3, end=top-4-j*3;
        const bend=side*(11+j*5+Math.sin(phase)*5);
        const g=ctx.createLinearGradient(x,start,x,end);
        g.addColorStop(0,"rgba(204,153,255,0)");
        g.addColorStop(.3,`rgba(194,139,255,${.38*pulse})`);
        g.addColorStop(.72,`rgba(223,169,255,${.45*pulse})`);
        g.addColorStop(1,"rgba(204,153,255,0)");
        ctx.strokeStyle=g;ctx.lineWidth=j===1?2:1.2;ctx.shadowColor="#b678ff";ctx.shadowBlur=8;
        ctx.beginPath();ctx.moveTo(x-side*9,start);
        ctx.bezierCurveTo(x+bend,start+(end-start)*.3,x-bend,end-(end-start)*.22,x+side*7,end);
        ctx.stroke();
      }
      ctx.shadowBlur=0;ctx.strokeStyle=`rgba(213,164,255,${.38*pulse})`;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.ellipse(x,bottom+6,25+5*Math.sin(time*.001+i),4,0,.12,Math.PI*.9);ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
  window.MascotHover={draw};
})();
