"use client";
import { useEffect, useRef, useState } from "react";
import { rotate, tourKeys, type Design, type Stop } from "@/lib/observatory";
import Panorama from "./Panorama";
import { Arrow } from "./Hero";

const locations:Record<Stop,[string,number,string]>={
  aerial:["Above Motijheel",-.65,"Find the L-shaped academic block among the trees."],
  quad:["Timm & Peixotto",-.05,"Look across the quadrangle towards the red brick galleries."],
  arcade:["The inner lawn",.22,"From beneath the palms, follow the walkways around the lawn."],
  garden:["The rooftop garden",-.55,"Look down from the roof towards the courts below."],
  court:["Fr. Benjamin Prangon",.14,"Follow the steel roof trusses across the basketball court."],
  canteen:["Peixotto canteen",0,"Step inside the dining hall and look along the rows of tables."]
};

export default function Campus({design}:{design:Design}) {
  const stops=rotate(tourKeys,design.start);
  const ref=useRef<HTMLElement>(null);
  const [index,setIndex]=useState(0);
  const [compare,setCompare]=useState(false);
  const [guided,setGuided]=useState(false);
  const [large,setLarge]=useState(false);
  const key=stops[index], [name,angle,story]=locations[key];
  const original="/campus/"+key+".webp";
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const check=()=>setGuided(design.motion && !media.matches);
    check();media.addEventListener("change",check);return()=>media.removeEventListener("change",check);
  },[design.motion]);
  useEffect(()=>{
    if(!guided||large)return;
    const el=ref.current!;
    let frame=0;
    let last=-1;
    function update(){
      frame=0;
      const box=el.getBoundingClientRect();
      const distance=box.height-el.firstElementChild!.getBoundingClientRect().height;
      const pos=Math.max(0,Math.min(1,-box.top/Math.max(1,distance)));
      const next=Math.round(pos*(stops.length-1));
      if(next!==last){setIndex(next);last=next}
    }
    function scroll(){if(!frame)frame=requestAnimationFrame(update)}
    update();window.addEventListener("scroll",scroll,{passive:true});window.addEventListener("resize",scroll);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",scroll);window.removeEventListener("resize",scroll)};
  },[guided,large,stops.length]);
  function go(n:number){
    const target=(n+stops.length)%stops.length;
    setIndex(target);
    if(!guided||large)return;
    const el=ref.current!,box=el.getBoundingClientRect();
    const distance=box.height-el.firstElementChild!.getBoundingClientRect().height;
    window.scrollTo({top:scrollY+box.top+distance*target/(stops.length-1),behavior:"instant"});
  }
  const stage=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const sync=()=>setLarge(document.fullscreenElement===stage.current);
    document.addEventListener("fullscreenchange",sync);
    return()=>document.removeEventListener("fullscreenchange",sync);
  },[]);
  const [canExpand,setCanExpand]=useState(false);
  useEffect(()=>setCanExpand(!!document.fullscreenEnabled),[]);
  return <section className={"campus"+(guided?" guided":"")} ref={ref} id="ch-campus" aria-label="Notre Dame College virtual tour">
    <div ref={stage} className="tour-stage">
      <div className="tour-viewport">
        {compare ? <img className="tour-photo" alt={name+" · campus footage"} src={"/campus/photo-"+key+".webp"}/> :
          <Panorama label={name} src={design.panoramas[key]||original} backup={original} angle={angle}/>}
      </div>
      <div className="tour-top">
        <div className="obs-label">{compare?"Campus footage":"360° model"} <span>/</span> Notre Dame College</div>
        <div><button className="obs-btn" onClick={()=>setCompare(!compare)}>{compare?"Return to 360°":"View real photo"}</button>
          {canExpand && <button className="obs-icon" aria-label={large?"Exit full screen":"Full screen"} onClick={()=>{
            if(large)void document.exitFullscreen();else void stage.current?.requestFullscreen().catch(()=>setCanExpand(false));
          }}><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 8V2H8M12 2H18V8M2 12V18H8M12 18H18V12"/></svg></button>}
        </div>
      </div>
      <div className="tour-lower">
        <div className="tour-meta" aria-live="polite">
          <div><span className="obs-label">Stop 0{index+1} / 06</span><h2>{name}</h2><p>{story}</p></div>
          <div className="tour-step"><button className="obs-icon" onClick={()=>go(index-1)} aria-label="Previous stop"><Arrow angle={180}/></button>
            <button className="obs-icon" onClick={()=>go(index+1)} aria-label="Next stop"><Arrow/></button></div>
        </div>
        <div className="tour-path">
          {stops.map((s,i)=><button key={s} aria-pressed={i===index} onClick={()=>go(i)}>
            <span>0{i+1}</span><b>{locations[s][0]}</b></button>)}
        </div>
        {!large && <a href="#tour-end" className="tour-skip">Continue to the club ↓</a>}
      </div>
    </div>
    <div id="tour-end"/>
  </section>
}
