"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { rotate, sceneKeys, type Design } from "@/lib/observatory";
import { observations } from "./observations";

export function Arrow({ angle=0 }: { angle?:number }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" style={{ transform:"rotate("+angle+"deg)" }}><path d="M3 12h17m-7-7 7 7-7 7"/></svg>;
}

export default function Hero({design}: {design:Design}) {
  const [index,setIndex] = useState(0);
  const [expanded,setExpanded] = useState(false);
  const [playing,setPlaying] = useState(false);
  const keys=rotate(sceneKeys,design.first);
  const scene=keys[index], item=observations[scene];
  const ref=useRef<HTMLElement>(null);
  const touch=useRef<[number,number] | null>(null);
  const move=(n:number)=>{setPlaying(false);setIndex(i=>(i+n+keys.length)%keys.length)};
  const tour=!design.hidden.includes("campus");
  const calendar=!design.hidden.includes("calendar");
  useEffect(()=>{
    if(!playing||expanded||!design.motion)return;
    const id=window.setInterval(()=>{
      if(document.hidden || !ref.current || ref.current.getBoundingClientRect().bottom<innerHeight*.6)return;
      setIndex(i=>(i+1)%sceneKeys.length);
    },8500);
    return ()=>window.clearInterval(id);
  },[playing,expanded,design.motion]);
  useEffect(()=>{
    const el=ref.current;
    if(!el || !design.motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame=0;
    const onScroll=()=>{
      if(frame) return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const progress=Math.min(1,Math.max(-el.getBoundingClientRect().top/el.offsetHeight,0));
        el.style.setProperty("--depart",String(progress));
      });
    };
    onScroll(); window.addEventListener("scroll",onScroll,{passive:true});
    return ()=>{cancelAnimationFrame(frame); window.removeEventListener("scroll",onScroll)};
  },[design.motion]);
  return (
    <section className="sky" ref={ref} id="ch-hero" aria-label="NDSC observatory"
      style={{"--shade": design.exposure/100} as CSSProperties}
      onTouchStart={e=>{const t=e.touches[0]; touch.current=[t.clientX,t.clientY]}}
      onTouchEnd={e=>{if(!touch.current)return;const t=e.changedTouches[0], dx=t.clientX-touch.current[0], dy=t.clientY-touch.current[1];
        if(Math.abs(dx)>65 && Math.abs(dy)<40)move(dx<0?1:-1); touch.current=null}}
      onKeyDown={e=>{if(e.key==="Escape")setExpanded(false); if(e.key==="ArrowLeft")move(-1); if(e.key==="ArrowRight")move(1)}}>
      <div className="sky-back" aria-hidden="true">
        <img key={scene} className="sky-photo" fetchPriority="high" alt=""
          src={design.scenes[scene] || "/campus/"+scene+".webp"}
          onError={e=>{const el=e.currentTarget; if(!el.dataset.recovered){el.dataset.recovered="yes"; el.src="/campus/"+scene+".webp"}}}/>
      </div>
      <div className="sky-copy" hidden={expanded}>
        <div className="obs-label sky-location">{design.kicker}</div>
        <h1>Notre Dame<br/><em>Science Club</em></h1>
        <p>{design.motto}</p>
        <div className="sky-actions">
          <Link className="obs-btn obs-primary" href="/activities">{design.action}<Arrow angle={-45}/></Link>
          {tour && <a className="obs-btn" href="#ch-campus">
            <svg viewBox="0 0 30 24" width="25" height="21" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M17 18C5 19-2 13 4 9c4-3 18-3 22 0 4 3 1 6-4 8m-8-3 4 4-4 4"/><circle cx="15" cy="5" r="2.75"/>
            </svg>Campus tour</a>}
          {!tour && <Link className="obs-btn" href="/membership">Join us</Link>}
        </div>
      </div>
      <div id="sky-detail" className="sky-copy sky-detail" hidden={!expanded} aria-live="polite">
        <div className="obs-label sky-location">{item.status}</div>
        <h2>{item.question}</h2>
        <p>{item.answer}</p>
        <div className="sky-actions"><a className="obs-btn" href={item.url} target="_blank" rel="noreferrer">Read at NASA <Arrow angle={-45}/></a>
          <button className="obs-btn" onClick={()=>setExpanded(false)}>Back to NDSC</button></div>
        <small>Artist’s impression</small>
      </div>
      <button type="button" className="sky-marker obs-label" aria-controls="sky-detail" aria-expanded={expanded} onClick={()=>{setPlaying(false);setExpanded(!expanded)}}>
        <span aria-hidden="true">{expanded?"−":"+"}</span>{item.name}
      </button>
      <div className="sky-footer">
        <a className="obs-label scroll-note" href="#ch-stats"><Arrow angle={90}/>Scroll to explore</a>
        {calendar && <a href="#ch-calendar" className="sky-calendar">Science calendar <Arrow angle={45}/></a>}
        <div className="sky-switch" role="group" aria-label="Select an astronomy scene">
          <span className="obs-label" aria-live={playing?"off":"polite"}>0{index+1}<span className="sr-only"> {item.name}</span></span>
          <div className="sky-ticks">{keys.map((k,i)=><button key={k} aria-label={observations[k].name+" scene"} aria-pressed={index===i} onClick={()=>{setPlaying(false);setIndex(i)}}/>)}</div>
          <span className="obs-label">06</span>
          <button className="obs-icon" aria-label="Previous scene" onClick={()=>move(-1)}><Arrow angle={180}/></button>
          {design.motion && !expanded && <button className="obs-icon" aria-label={playing?"Pause slideshow":"Play slideshow"} title={playing?"Pause":"Play all six scenes"} onClick={()=>setPlaying(!playing)}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={playing?"M5 4h5v16H5zm9 0h5v16h-5z":"M7 4v16l13-8z"}/></svg>
          </button>}
          <button className="obs-icon" aria-label="Next scene" onClick={()=>move(1)}><Arrow/></button>
        </div>
      </div>
    </section>
  );
}
