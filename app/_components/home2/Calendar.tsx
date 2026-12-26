"use client";

import { useEffect, useState } from "react";
import { events, findDates, dhakaDate } from "./almanac";
import { downloadDates } from "./calendarExport";
import type { ExtraDay } from "@/lib/observatory";
import { Arrow } from "./Hero";

const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const size=5;

export default function Calendar({extra}:{extra: ExtraDay[]}) {
  const [today,setToday]=useState("01-01");
  const [month,setMonth]=useState("next");
  const [group,setGroup]=useState("");
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(0);
  useEffect(()=>{
    const tick=()=>setToday(dhakaDate());
    tick();
    const timer=setInterval(tick,60000);
    return ()=>clearInterval(timer);
  },[]);
  const rows=events.concat(extra.map(d=>({date:d.date,title:d.title,description:d.text,source:"",group:"NDSC",year:0})));
  const filtered=findDates(rows,month,group,query,today);
  useEffect(()=>{setPage(p=>Math.min(p,Math.max(0,Math.ceil(filtered.length/size)-1)))},[filtered.length]);
  const reset=()=>{setQuery("");setGroup("");setMonth("next");setPage(0)};
  return <section className="ch science-dates" id="ch-calendar">
    <div className="ch-head"><span className="k">The almanac</span><span className="ch-rule"/><span className="k">{rows.length} dates · Dhaka time</span></div>
    <div className="dates-grid">
      <div>
        <h2 className="ch-display ch-sec">Science<br/><em>calendar</em></h2>
        <p className="ch-body-lg">Follow a year of discoveries, scientists’ birthdays and days dedicated to science.</p>
        <div className="date-filters">
          <input className="date-search" type="search" placeholder="Search a name, topic or year" aria-label="Search dates" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>
          <select aria-label="Month" value={month} onChange={e=>{setMonth(e.target.value);setPage(0)}}>
            <option value="next">From today</option><option value="">All months</option>
            {months.map((m,i)=><option key={m} value={String(i+1).padStart(2,"0")}>{m}</option>)}
          </select>
          <select aria-label="Topic" value={group} onChange={e=>{setGroup(e.target.value);setPage(0)}}>
            <option value="">All topics</option>
            {["People","Space","Science days","NDSC"].map(g=><option key={g}>{g}</option>)}
          </select>
        </div>
        <button className="export-dates" disabled={!filtered.length} onClick={()=>downloadDates(filtered)}>
          <Arrow angle={90}/> Download {filtered.length} annual {filtered.length===1?"date":"dates"} (.ics)
        </button>
      </div>
      <div>
        <div className="date-results" key={[month,query,group,page,today].join("/")}>
          {filtered.slice(page*size,page*size+size).map((r,i)=><details key={i}>
            <summary>
              <time dateTime={r.date}>{r.date.slice(3)} <em>{months[+r.date.slice(0,2)-1].slice(0,3)}</em></time>
              <span><small className="obs-label">{r.date===today?"Today · ":""}{r.group==="People"?"Born":r.group}{r.year?" · "+r.year:""}</small>{r.title}</span>
              <b aria-hidden="true">+</b>
            </summary>
            <div><p>{r.description}</p>{r.source && <a href={r.source} target={r.source.startsWith("http")?"_blank":undefined} rel="noreferrer">Read the source ↗</a>}</div>
          </details>)}
          {!filtered.length && <p>No matching dates. <button onClick={reset}>Clear filters</button></p>}
        </div>
        <div className="date-pager"><span aria-live="polite">{filtered.length ? (page*size+1)+"–"+Math.min((page+1)*size,filtered.length)+" of "+filtered.length : "0 dates"}</span>
          <button className="obs-icon" aria-label="Previous dates" disabled={page===0} onClick={()=>setPage(page-1)}><Arrow angle={180}/></button>
          <button className="obs-icon" aria-label="Next dates" disabled={(page+1)*size>=filtered.length} onClick={()=>setPage(page+1)}><Arrow/></button>
        </div>
      </div>
    </div>
  </section>
}
