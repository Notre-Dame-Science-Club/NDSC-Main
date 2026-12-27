"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function Tidal({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const container = host.current!;
    void import("./experience").then(({ mount }) => {
      if (!controller.signal.aborted) mount(container, controller.signal);
    }).catch(error => {
      console.error("Could not initialize the NDSC homepage", error);
      container.classList.add("unavailable");
    });
    return () => controller.abort();
  }, []);
  return <div className="tidal" ref={host}>{children}</div>;
}
