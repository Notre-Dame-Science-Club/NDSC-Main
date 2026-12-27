"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, X } from "lucide-react";
import "./reading-room.css";

type Props = {
  title: string;
  dismiss: () => void;
  tools?: ReactNode;
  children?: ReactNode;
  picture?: string;
  step?: (delta: number) => void;
};

export default function ReadingRoom({ title, dismiss, tools, children, picture, step }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = modal.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => { el.close(); document.body.style.overflow = overflow; };
  }, []);
  useEffect(() => {
    setZoom(1);
    setFailed(false);
    modal.current?.querySelector(".reading-picture")?.scrollTo(0, 0);
  }, [picture]);
  return <dialog ref={modal} className="reading-room" aria-label={title}
    onCancel={e => { e.preventDefault(); dismiss(); }}
    onKeyDown={e => {
      if (step && zoom === 1 && ["ArrowLeft","ArrowRight"].includes(e.key)) {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    }}>
    <div className="reading-head">
      <span>{title}</span>
      <div>
        {tools}
        {step && <>
          <button aria-label="Previous page" onClick={() => step(-1)}><ArrowLeft /></button>
          <button aria-label="Next page" onClick={() => step(1)}><ArrowRight /></button>
        </>}
        {picture && <>
          <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(z => z - .5)}><Minus /></button>
          <button aria-label="Zoom in" disabled={zoom === 4} onClick={() => setZoom(z => z + .5)}><Plus /></button>
        </>}
        <button aria-label="Close reader" onClick={dismiss}><X /></button>
      </div>
    </div>
    {picture ? <div className="reading-picture" tabIndex={0}>
      {failed ? <p>Image unavailable.</p> : <img src={picture} alt={title} onError={() => setFailed(true)}
        style={{width: zoom * 100 + "%",height: zoom * 100 + "%"}}/>}
    </div> : <div className="reading-document">{children}</div>}
  </dialog>
}
