"use client";

import { useEffect, useRef } from "react";
export type Chapter = {id:string;label:string};

export default function HomeChrome({chapters}:{chapters:Chapter[]}) {
  const rail=useRef<HTMLElement>(null);
  useEffect(()=>{
    const nav:HTMLElement=rail.current!;
    const root=nav.closest(".observatory")!;
    const links=Array.from(nav.querySelectorAll("a"));
    const elements=chapters.map(c=>document.getElementById(c.id));
    let frame=0;
    const read=()=>{
      frame=0;
      let index=0;
      elements.forEach((el,i)=>{if(el && el.getBoundingClientRect().top<=innerHeight*.45)index=i});
      if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)index=links.length-1;
      links.forEach((el,i)=>{if(i===index)el.setAttribute("aria-current","location");else el.removeAttribute("aria-current")});
      rail.current?.classList.toggle("shown",index!==0);
    };
    const move=()=>{if(!frame)frame=requestAnimationFrame(read)};
    const resize=new ResizeObserver(move);resize.observe(root);
    read();window.addEventListener("scroll",move,{passive:true});
    const io=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(isIntersecting){target.classList.add("rv-in");io.unobserve(target)}
    }),{rootMargin:"60px"});
    // Only opt existing off-screen content into animation. Late CMS rows and
    // server-rendered content stay readable without waiting on an observer.
    if(!root.classList.contains("still")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
      root.querySelectorAll("[data-rv]").forEach(el=>{
        if(el.getBoundingClientRect().top>innerHeight){el.classList.add("pending");io.observe(el)}
      });
    }
    return()=>{cancelAnimationFrame(frame);resize.disconnect();io.disconnect();window.removeEventListener("scroll",move);
      root.querySelectorAll(".pending").forEach(el=>el.classList.remove("pending"))};
  },[chapters]);
  return <nav className="chapter-nav" ref={rail} aria-label="Page chapters">
    {chapters.map(ch=><a key={ch.id} href={"#"+ch.id} aria-label={ch.label}><span>{ch.label}</span></a>)}
  </nav>
}
