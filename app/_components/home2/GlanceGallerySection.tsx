"use client";

import { useEffect, useRef, useState } from "react";
import { GLANCE_ITEMS } from "./glanceGalleryContent";

type GlanceRow = {
  slot_key: string; image_url: string | null; learn_more_url: string | null;
  desktop_focal_x: number; desktop_focal_y: number; mobile_focal_x: number; mobile_focal_y: number;
};

// The CMS remains authoritative. When a slot is empty these pictures come
// from the NDSC activity archive, with the corresponding programme copy.
const archive:Record<string,number> = {
  workshops:42, "project-development":17, "science-podcasts":46, "science-tech-week":7,
  "science-festivals":14,"general-knowledge-competitions":22, "intra-science-competitions":30,
  "brainstorming-sessions":4,"research-development":34,"olympiad-guidance":24,"scientific-content":37,
  "scientific-tours":51,"skill-development":18,partnerships:13
};
export default function GlanceGallerySection(){
  const [rows,setRows]=useState<Record<string,GlanceRow>>({});
  const [selected,setSelected]=useState(0);
  const modal=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/glance-gallery",{signal:controller.signal}).then(r=>r.json()).then(list=>{
      if(Array.isArray(list))setRows(Object.fromEntries(list.map(row=>[row.slot_key,row])));
    }).catch(()=>{});
    return()=>controller.abort();
  },[]);
  const picture=(key:string)=>rows[key]?.image_url || "/campus/club-"+archive[key]+".webp";
  const item=GLANCE_ITEMS[selected], url=rows[item.slotKey]?.learn_more_url;
  return <div className="ch year-in-pictures">
    <div className="ch-head"><span className="k">In practice</span><span className="ch-rule"/><span className="k">A year in pictures</span></div>
    <h2 className="ch-display ch-sec">What we do, <em>at a glance.</em></h2>
    <p className="ch-body-lg">Explore the workshops, projects, competitions and publications that fill a year at Notre Dame.</p>
    <div className="ch-glance-grid">
      {GLANCE_ITEMS.map((entry,i)=>{
        const row=rows[entry.slotKey];
        return <button type="button" className={"ch-glance-tile"+(entry.big?" big":"")} key={entry.slotKey}
          onClick={()=>{setSelected(i);modal.current?.showModal()}}>
          <img className="ph desktop-only" src={picture(entry.slotKey)} loading="lazy" alt=""
            style={{objectPosition:(row?.desktop_focal_x??50)+"% "+(row?.desktop_focal_y??50)+"%"}}/>
          <img className="ph mobile-only" src={picture(entry.slotKey)} loading="lazy" alt=""
            style={{objectPosition:(row?.mobile_focal_x??50)+"% "+(row?.mobile_focal_y??50)+"%"}}/>
          <span className="base"><span className="small-title">{entry.small}</span><span className="hover-title">{entry.title}</span></span>
          <span className="gallery-plus" aria-hidden="true">+</span>
        </button>
      })}
    </div>
    <dialog className="photo-dialog" ref={modal} aria-labelledby="photo-title" onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <article>
        <img src={picture(item.slotKey)} alt="" loading="lazy"/>
        <button className="obs-icon" aria-label="Close photo" onClick={()=>modal.current?.close()}>×</button>
        <h3 id="photo-title">{item.title}</h3>
        <p dangerouslySetInnerHTML={{__html:item.descriptionHtml}}/>
        {url && <a href={url} target="_blank" rel="noopener noreferrer">Learn more ↗</a>}
      </article>
    </dialog>
  </div>
}
