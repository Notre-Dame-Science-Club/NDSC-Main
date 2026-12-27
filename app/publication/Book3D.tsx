"use client";

import { useState } from "react";
import styles from "./Book3D.module.css";

type Book3DProps = {coverImageUrl?: string; title: string; onClick?:()=>void};

export default function Book3D({ coverImageUrl, title, onClick }: Book3DProps) {
  const [missing,setMissing]=useState(false);
  return <button type="button" className={styles.scene} aria-label={"Open "+title} disabled={!onClick}
    onClick={onClick}
    onPointerMove={e=>{
      if(e.pointerType!=="mouse")return;
      const el=e.currentTarget, box=el.getBoundingClientRect();
      el.style.setProperty("--tilt-x",((.5-(e.clientY-box.top)/box.height)*12)+"deg");
      el.style.setProperty("--tilt-y",(((e.clientX-box.left)/box.width-.5)*20)+"deg");
    }}
    onPointerLeave={e=>{
      e.currentTarget.style.removeProperty("--tilt-x");
      e.currentTarget.style.removeProperty("--tilt-y");
    }}>
    <span className={styles.book}>
      {coverImageUrl&&!missing?<img alt={title} src={coverImageUrl} fetchPriority="high" onError={()=>setMissing(true)}/>:<span>{title}</span>}
    </span>
  </button>;
}
