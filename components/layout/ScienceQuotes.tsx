"use client";

import { useRef, useState } from "react";
import { ArrowRight, Rocket, X } from "lucide-react";

const QUOTES = [
  { q: "That's one small step for man, one giant leap for mankind.", a: "Neil Armstrong" },
  { q: "Somewhere, something incredible is waiting to be known.", a: "Carl Sagan" },
  { q: "Earth is the cradle of humanity, but mankind cannot stay in the cradle forever.", a: "Konstantin Tsiolkovsky" },
  { q: "The universe is under no obligation to make sense to you.", a: "Neil deGrasse Tyson" },
  { q: "Science in Human Welfare — the noble mission continues.", a: "NDSC Motto" },
  { q: "Every orbit begins with someone brave enough to leave the ground.", a: "Anonymous" },
  { q: "Across the sea of space, the stars are other suns.", a: "Carl Sagan" },
  { q: "The cosmos is within us. We are made of star-stuff.", a: "Carl Sagan" },
];

export default function ScienceQuotes() {
  const reader = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  return <>
    <button type="button" className="foot-motto" aria-haspopup="dialog" aria-label="Science in Human Welfare — open science quotes"
      onClick={() => {
        setIndex(Math.floor(Math.random() * QUOTES.length));
        reader.current?.showModal();
      }}>
      Science in Human Welfare <Rocket aria-hidden="true" size={15} />
    </button>
    <dialog ref={reader} className="foot-quotes" aria-label="Science quotes"
      onClick={event => { if (event.target === event.currentTarget) reader.current?.close(); }}>
      <div>
        <button type="button" aria-label="Close quotes" onClick={() => reader.current?.close()}><X size={21}/></button>
        <figure aria-live="polite" aria-atomic="true">
          <blockquote>“{QUOTES[index].q}”</blockquote>
          <figcaption>{QUOTES[index].a}</figcaption>
        </figure>
        <button type="button" onClick={() => setIndex(i => (i + 1) % QUOTES.length)}>
          Next quote <ArrowRight size={17}/>
        </button>
      </div>
    </dialog>
  </>;
}
