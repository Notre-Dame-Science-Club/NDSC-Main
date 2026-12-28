"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import photos from "@/app/_components/tidal/glance.json";

export default function ClubOrbit() {
  const sphere = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const drag = useRef<{ id: number; x: number; start: number } | null>(null);
  const angle = useRef(0);
  const paint = () => sphere.current?.style.setProperty("--yaw", angle.current + "deg");

  useEffect(() => {
    const mode = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setPlaying(!mode.matches);
    change();
    mode.addEventListener("change", change);
    return () => mode.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!playing || !sphere.current) return;
    let frame = 0, previous = 0;
    const turn = (time: number) => {
      if (previous && !drag.current) angle.current += Math.min(64, time - previous) * .0075;
      previous = time;
      paint();
      frame = requestAnimationFrame(turn);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) { previous = 0; frame = requestAnimationFrame(turn); }
    });
    watcher.observe(sphere.current);
    return () => { watcher.disconnect(); cancelAnimationFrame(frame); };
  }, [playing]);

  return <div className="nd-orbit" role="group" aria-label="Club photographs">
    <div className="nd-orbit-touch" role="group" aria-label="Drag or use arrow keys to rotate" tabIndex={0}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id:e.pointerId,x:e.clientX,start:angle.current };
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        angle.current = d.start + (e.clientX - d.x) * .48;
        paint();
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={e => {
        if (!["ArrowRight","ArrowLeft"].includes(e.key)) return;
        e.preventDefault();
        angle.current += e.key === "ArrowRight" ? 36 : -36;
        paint();
      }}>
      <div className="nd-orbit-axis" ref={sphere}>
        {photos.map(({ photo, title }, i) => {
          const row = i < 4 ? -1 : i < 10 ? 0 : 1;
          const azimuth = row ? i * 90 + row * 19 : (i - 4) * 60;
          return <figure key={photo} style={{transform:
            "rotateY(" + azimuth + "deg) rotateX(" + (-row * 47) + "deg) translateZ(var(--radius))"}}>
            <Image src={photo} unoptimized alt={title} draggable={false} fill sizes="(max-width: 720px) 32vw, 15vw"/>
          </figure>;
        })}
      </div>
    </div>
    <button type="button" aria-label={playing ? "Pause photo rotation" : "Start photo rotation"}
      onClick={() => setPlaying(p => !p)}>{playing ? <Pause size={14}/> : <Play size={14}/>}</button>
  </div>;
}
