"use client";

import { usePathname } from "next/navigation";
import type { ThemeId } from "@/lib/themes";

// The home opening, archive and print gallery each have a dedicated stage.
export default function SiteBackdrop({ theme }: { theme: ThemeId }) {
  const section = usePathname().split("/")[1];
  if (!section || ["about","publication","activities"].includes(section)) return null;
  return <div className="nd-paper-field" data-surface={theme} aria-hidden="true" />;
}
