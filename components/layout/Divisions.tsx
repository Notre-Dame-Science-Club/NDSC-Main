"use client";

import { useEffect, useRef, useState } from "react";
import { DEPARTMENTS } from "@/app/_components/home2/DepartmentsSection";
import { project6 } from "@/app/_components/tidal/geometry";
import "./divisions.css";

const inks = ["#174dae","#00786e","#6642ac","#b74721","#075084","#a02c47"];

function Instrument({index, paused}:{index:number; paused:boolean}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let x=0, y=0, visible=false, frame=0, last=-100;
    const move=(e:PointerEvent)=>{
      const box=canvas.getBoundingClientRect();
      x=(e.clientX-box.left)/box.width-.5;
      y=(e.clientY-box.top)/box.height-.5;
    };
    const reset=()=>{ x=0; y=0; };
    function draw(time:number) {
      if (!paused && visible) frame=requestAnimationFrame(draw);
      if(time-last<42) return;
      last=time;
      const c=ctx!;
      c.setTransform(.9,0,0,.9,270,270);
      c.clearRect(-300,-300,600,600);
      c.strokeStyle=c.fillStyle=inks[index];
      let prev:number[]|null=null;
      project6(index, paused ? 0 : time*.001+index, x,y,false,(points:number[],z:number,row:number)=>{
        c.globalAlpha=Math.max(.18,Math.min(.99,.68+z*.5));
        c.lineWidth=1.7+Math.max(0,z);
        c.beginPath(); c.moveTo(points[0],points[1]);
        for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
        c.stroke();
        if(prev && (index===1||index===4)){
          c.globalAlpha=.45;c.beginPath();
          for(let j=0;j<points.length;j+=index===1?12:24){
            c.moveTo(prev[j],prev[j+1]);c.lineTo(points[j],points[j+1]);
            if(index===4 && row%6===0)c.fillRect(points[j]-3,points[j+1]-3,6,6);
          }
          c.stroke();
        }
        prev=points;
      },36);
    }
    const io=new IntersectionObserver(([entry])=>{
      cancelAnimationFrame(frame);
      visible=entry.isIntersecting;
      if(visible)frame=requestAnimationFrame(draw);
    },{rootMargin:"100px"});
    io.observe(canvas);
    canvas.addEventListener("pointermove",move);
    canvas.addEventListener("pointerleave",reset);
    return ()=>{io.disconnect();cancelAnimationFrame(frame);canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerleave",reset)};
  },[index,paused]);
  return <canvas aria-hidden="true" width="540" height="540" ref={ref}/>;
}

export default function Divisions({join=false}:{join?:boolean}) {
  const [paused,pause]=useState(true);
  useEffect(()=>{pause(window.matchMedia("(prefers-reduced-motion: reduce)").matches)},[]);
  return <section id="departments" className="lab-register" aria-labelledby="register-heading">
    <header>
      <div>
        <small>Notre Dame Science Club &nbsp; / &nbsp; 01 — 06</small>
        <h2 id="register-heading">{join?"Find your ":"Six "}<em>{join?"department.":"departments."}</em></h2>
        <p>{join?"After approval, members are placed according to their interests.":"Each department runs independently and reports to the Executive Committee."}</p>
      </div>
      <button onClick={()=>pause(!paused)}>{paused?"▷ Play motion":"Ⅱ Pause motion"}</button>
    </header>
    <div className="division-list">
      {DEPARTMENTS.map((d,i)=><article key={d.n}>
        <div className="division-glyph"><Instrument index={i} paused={paused}/><small style={{color:inks[i]}}>{d.n}</small></div>
        <div><h3>{d.name}</h3><p>{d.desc}</p></div>
      </article>)}
    </div>
    {join && <a href="/about#departments">More about the club ↗</a>}
  </section>;
}
