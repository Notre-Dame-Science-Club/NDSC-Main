"use client";

import { usePathname } from "next/navigation";

const access = new Set(["login","register","forgot-password","reset-password","auth","delete-account"]);
const editorial = new Set(["about","activities","olympiad","membership","publication","executives","developers","privacy"]);

// Mark each route without inserting a wrapper around sticky chapters or form editors.
export default function RouteSignature() {
  const path = usePathname();
  const [section, detail] = path.split("/").filter(Boolean);
  const kind = !section ? "home" : section === "admin" && detail !== "login" ? "admin"
    : access.has(section) || path === "/admin/login" ? "access"
    : !detail && editorial.has(section) ? "editorial" : "workspace";
  return <span key={path} className="nd-route-line" aria-hidden="true" data-nd-area={kind} data-nd-page={section || "home"} />;
}
