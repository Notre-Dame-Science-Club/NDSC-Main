"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LEADERS } from "../home2/LeadersSection";
import { prepareInterviews } from "./interviewMotion";
import "./interviews.css";

type Message = {id:string; sub:string; paras:ReactNode[]; extra?:{href:string;label:string}};

export default function Interviews({messages}:{messages?:Message[]}) {
  const root=useRef<HTMLElement>(null);
  const [expanded,setExpanded]=useState<string[]>([]);
  useEffect(()=>{
    // Home uses the shared Tidal animation loop and its motion controls.
    if(!messages) return;
    const jump=()=>{
      const key=location.hash.slice(1);
      if(messages.some(m=>m.id===key)){
        setExpanded(list=>list.includes(key)?list:[...list,key]);
        document.getElementById(key)?.scrollIntoView();
      }
    };
    jump();
    addEventListener("hashchange",jump);
    return ()=>removeEventListener("hashchange",jump);
  },[messages]);

  useEffect(()=>{
    if(!messages) return;
    const area=root.current!;
    const paint=prepareInterviews(area);
    const title=area.querySelector("h2")!;
    const reduce=matchMedia("(prefers-reduced-motion:reduce)");
    let frame=0;
    const draw=()=>{
      frame=0;
      const bounds=area.getBoundingClientRect();
      if(bounds.top>innerHeight*1.25 || bounds.bottom<0)return;
      paint(innerHeight,!reduce.matches);
      const box=title.parentElement!.getBoundingClientRect();
      const t=reduce.matches?1:Math.max(0,Math.min(1,(innerHeight-box.top)/Math.min(innerHeight*.37,box.height*.8+128)));
      const remaining=1-t*t*(3-2*t);
      title.style.transform="translate3d("+remaining*Math.min(innerWidth*.16,145)+"px,"+54*remaining+"px,0)";
      title.style.opacity=String(1-remaining);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
    const resize=new ResizeObserver(schedule);
    resize.observe(area);
    addEventListener("scroll",schedule,{passive:true});
    addEventListener("resize",schedule);
    reduce.addEventListener("change",schedule);
    schedule();
    return ()=>{
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener("scroll",schedule);
      removeEventListener("resize",schedule);
      reduce.removeEventListener("change",schedule);
    };
  },[messages]);

  return <section ref={root} id="voices" className="nd-interviews">
    <div className="voiceHeader">
      <div className="mono index">Notre Dame Science Club <i/> Dhaka</div>
      <h2 className="show">Voice of <em>our leaders.</em></h2>
    </div>
    <div id="leaders">
      {LEADERS.map((person,i)=>{
        const letter=messages?.find(m=>m.id===person.key);
        const open=expanded.includes(person.key);
        const parts=person.quote.split(" ");
        return <article className="interview" id={messages?person.key:undefined} key={person.key}>
          <figure className="interviewPhoto">
            <img loading="lazy" src={i?"/tidal/club/pict0.webp":"/tidal/club/pict2.webp"} alt={person.name}
              onError={event=>{if(event.currentTarget.src!==person.img)event.currentTarget.src=person.img}}/>
          </figure>
          <div className="interviewText">
            <blockquote aria-label={person.quote}>{parts.map((word,k)=><span key={k} aria-hidden="true">{word}{k<parts.length-1?" ":""}</span>)}</blockquote>
            <div className="author">
              <div className="mono">{person.role}</div>
              <h4>{person.name}</h4>
              {letter?<button type="button" className="under" aria-expanded={open} aria-controls={"letter-"+person.key}
                onClick={()=>setExpanded(list=>open?list.filter(key=>key!==person.key):[...list,person.key])}>
                {open?"Show less ↑":"Full message ↓"}</button>:
                <a className="under" href={person.link} target="_blank" rel="noopener">Full message ↗</a>}
            </div>
          </div>
          {letter && <div className="letter-body" hidden={!open} id={"letter-"+person.key}>
            <div className="mono">{letter.sub}</div>
            {letter.paras.map((p,k)=><p key={k}>{p}</p>)}
            {letter.extra && <a className="under" href={letter.extra.href}>{letter.extra.label} ↗</a>}
          </div>}
        </article>
      })}
    </div>
    <div className="crew"><a className="pill" href="/executives">Meet the executive committee ↗</a></div>
  </section>
}
