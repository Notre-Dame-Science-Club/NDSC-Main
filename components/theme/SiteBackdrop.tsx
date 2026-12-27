"use client";

import { usePathname } from "next/navigation";
import { ThemeId } from "@/lib/themes";
import CosmosCanvas from "@/components/cosmos/CosmosCanvas";
import type { Intensity } from "@/lib/cosmos/engine";

// Internal pages keep the active theme backdrop. The homepage owns its camera.
const INTENSITY: Record<ThemeId, Intensity> = {
  cosmos: "full",
  dark: "dim",
  light: "off",
};

export default function SiteBackdrop({ theme }: { theme: ThemeId }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  // The homepage mounts its own shader and the campus scene.
  if (isHome) return null;
  const intensity = INTENSITY[theme];

  return (
    <div className="site-backdrop" aria-hidden="true">
      <CosmosCanvas
        key={theme /* a full re-mount on theme change is simpler and safer
                      than trying to hot-swap the WebGL scene's intensity */}
        intensity={intensity}
      />
    </div>
  );
}
