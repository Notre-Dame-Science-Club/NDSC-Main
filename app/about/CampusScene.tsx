"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import "./campus-scene.css";

const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(v,b));
const smooth=(x:number)=>x*x*(3-2*x);

export default function CampusScene({video,poster}:{video:string;poster:string}) {
  const zone=useRef<HTMLElement>(null);
  const model=useRef<HTMLDivElement>(null);
  const layer=useRef<HTMLDivElement>(null);
  const reel=useRef<HTMLVideoElement>(null);
  const [paused,pause]=useState(true);
  const still=useRef(true);
  const isVisible=useRef(false);
  useEffect(()=>{pause(matchMedia("(prefers-reduced-motion:reduce)").matches)},[]);
  useEffect(()=>{
    still.current=paused;
    if(!paused && isVisible.current)reel.current?.play().catch(()=>{});
    else reel.current?.pause();
  },[paused,video]);
  useEffect(()=>{
    const area=zone.current!, world=model.current!, webgl=layer.current!;
    const abort=new AbortController();
    const signal=abort.signal;
    let scene:ReturnType<typeof import("../_components/tidal/campus").createCampus>|undefined;
    let frame=0,last=0,elapsed=0,request=false;
    const resize=()=>scene?.resize(world.clientWidth,world.clientHeight);
    async function start() {
      if(request || still.current)return;
      request=true;
      try {
        const {createCampus}=await import("../_components/tidal/campus");
        if(signal.aborted)return;
        scene=createCampus({id:(id:string)=>id==="world"?world:webgl,put:()=>{},pref:{light:1,motion:true},
          mix:(a:number,b:number,f:number)=>a+(b-a)*f,clamp,ease:smooth,pct:(x:number,a:number,b:number)=>smooth(clamp((x-a)/(b-a))),signal,background:true});
        resize();scene.start();
      } catch { world.classList.add("no3d"); }
    }
    function draw(now:number){
      if(!isVisible.current || signal.aborted)return;
      frame=requestAnimationFrame(draw);
      if(still.current || now-last<40)return;
      elapsed+=Math.min(80,now-last);
      last=now;
      const box=area.getBoundingClientRect();
      const t=clamp(-box.top/Math.max(1,box.height-world.clientHeight));
      const fade=smooth(clamp((t-.1)/.63));
      if(t>.03 || !reel.current)void start();
      world.style.opacity=webgl.dataset.drawn==="yes"&&!world.classList.contains("no3d")?String(reel.current?fade:1):"0";
      if(scene && (!reel.current || t>.02))scene.draw(.025+.63*smooth(t)+.012*Math.sin(elapsed/2800));
    }
    const io=new IntersectionObserver(([entry])=>{
      isVisible.current=entry.isIntersecting;
      cancelAnimationFrame(frame);
      if(entry.isIntersecting){
        if(!still.current)reel.current?.play().catch(()=>{});
        frame=requestAnimationFrame(draw);
      }else reel.current?.pause();
    });
    io.observe(area);
    const ro=new ResizeObserver(resize);ro.observe(world);
    return ()=>{abort.abort();cancelAnimationFrame(frame);io.disconnect();ro.disconnect();scene?.dispose()};
  },[]);
  return <section className="campus-scroll" ref={zone}>
    <div className="campus-frame">
      <div className="campus-footage" aria-hidden="true">
        {poster && <img loading="lazy" alt="" src={poster}/>}
        {video && <video ref={reel} muted playsInline loop preload="none" poster={poster||undefined} src={video}/>}
        <div className="campus-world" ref={model}><div ref={layer}/></div>
      </div>
      <div className="campus-words">
        <div className="ledger-kicker">Our motto</div>
        <h2>Science in<br/><em>Human Welfare.</em></h2>
        <p>For our members, science is a way to improve lives and solve problems. That belief guides every activity we organize, article we publish and olympiad we host.</p>
      </div>
      <button type="button" onClick={()=>pause(!paused)} aria-label={paused?"Play background":"Pause background"}>
        {paused?<Play size={17}/>:<Pause size={17}/>}
      </button>
    </div>
  </section>
}
