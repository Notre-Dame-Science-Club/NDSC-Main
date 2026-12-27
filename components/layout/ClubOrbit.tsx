"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** Interference of two moving waves. Draw only while the stage is on screen. */
export default function ClubOrbit() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused,setPaused] = useState(false);
  const stopped = useRef(false);
  const redraw = useRef<()=>void>(()=>{});
  const offset = useRef(0);
  useEffect(()=>{
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if(!ctx) return;
    let width=1,height=1,px=0,py=0,ax=0,ay=0,phase=0,frame=0,last=0,visible=false;
    const pref=matchMedia("(prefers-reduced-motion: reduce)");
    function updateMotion(){
      stopped.current=pref.matches;
      setPaused(pref.matches);
      schedule();
    }
    function schedule(){
      if(!frame&&visible)frame=requestAnimationFrame(draw);
    }
    function draw(now:number){
      frame=0;
      if(!visible)return;
      if(!stopped.current&&last&&now-last<31){schedule();return}
      if(!stopped.current){
        phase+=Math.min(.06,(now-last)*.001);
        ax+=(px-ax)*.09;
        ay+=(py-ay)*.09;
      }
      last=now;
      const t=phase*.42+offset.current;
      const c=ctx!;
      c.clearRect(0,0,width,height);
      c.globalCompositeOperation="lighter";
      const narrow=width<740;
      const cx=width*(narrow ? .65:.775)+ax*width*.05,cy=height*(narrow ? .34:.52)+ay*height*.09;
      const unit=Math.min(height*(narrow ? .38:.72),width*(narrow ? .65:.415));
      const count=narrow?86:138;
      const g=c.createLinearGradient(-.91,.4,.9,-.5);
      g.addColorStop(0,"#263aa9");g.addColorStop(.26,"#5eaaff");g.addColorStop(.42,"#8df6fa");
      g.addColorStop(.55,"#fcd9a3");g.addColorStop(.75,"#ff683c");g.addColorStop(1,"#b41c3a");
      c.strokeStyle=g;
      const s=Math.sin(t*.46)*.28+ax*.34;
      c.save();c.translate(cx,cy);c.rotate(-.32+s);c.scale(unit,unit);
      for(let i=0;i<count;i++){
        const k=i/(count-1),v=k*2-1,a=t*.64+v*.93;
        const tilt=.39+.18*Math.cos(a+ay*.8);
        c.beginPath();
        for(let j=0;j<=220;j++){
          const u=j*Math.PI/110,spin=u+a*.23;
          const rad=.79+.19*Math.sin(3*u+a)+.19*v;
          const x=rad*Math.cos(spin)+.21*Math.sin(2*u-a);
          const y=tilt*rad*Math.sin(spin)+.33*Math.sin(2*u+a+.64)+.14*v*Math.cos(4*u+t);
          c.lineTo(x,y);
        }
        c.closePath();
        c.lineWidth=(i%19===0?1.45:.83)/unit;
        c.globalAlpha=(.18+.57*Math.pow(Math.cos(4.6*k+t*.38),4))*(.86+.14*v);
        c.stroke();
      }
      c.restore();
      if(!stopped.current)schedule();
    }
    function resize(){
      width=el.clientWidth||1;height=el.clientHeight||1;
      const density=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1600000/(width*height)));
      el.width=Math.round(width*density);el.height=Math.round(height*density);
      ctx!.setTransform(density,0,0,density,0,0);
      schedule();
    }
    function aim(e:PointerEvent){
      const rect=el.getBoundingClientRect();
      px=(e.clientX-rect.left)/width-.5;py=(e.clientY-rect.top)/height-.5;
      if(el.hasPointerCapture(e.pointerId)){offset.current+=e.movementX*.01;schedule()}
    }
    const resizeObserver=new ResizeObserver(resize);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule()});
    redraw.current=schedule;
    updateMotion();resize();resizeObserver.observe(el);observer.observe(el);
    el.addEventListener("pointermove",aim);
    pref.addEventListener("change",updateMotion);
    return ()=>{
      cancelAnimationFrame(frame);resizeObserver.disconnect();observer.disconnect();
      el.removeEventListener("pointermove",aim);pref.removeEventListener("change",updateMotion);
    };
  },[]);
  return <div className="programme-wave">
    <canvas tabIndex={0} aria-label="Drag or use arrow keys to turn the waves" role="group" ref={canvas}
      onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
      onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();offset.current+=e.key==="ArrowRight" ? .22:-.22;redraw.current();
      }}}/>
    <button type="button" aria-label={paused?"Start waves":"Pause waves"}
      onClick={()=>{stopped.current=!paused;setPaused(!paused);redraw.current()}}>
      {paused?<Play size={15}/>:<Pause size={15}/>}
    </button>
  </div>;
}
