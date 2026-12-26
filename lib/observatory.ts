import { safeImageUrl } from "./safeStyle";

export const sceneKeys = ["saturn", "black-hole", "supernova", "universe", "wormhole", "multiverse"] as const;
export const tourKeys = ["quad", "arcade", "garden", "court", "canteen", "aerial"] as const;
export const sections = {
  campus: "Campus tour", legacy: "Legacy & founder", calendar: "Science calendar",
  depts: "Departments & gallery", activities: "Activities", leaders: "Leadership",
  media: "Science media", audri: "AUDRI", join: "Membership"
};
export type Section = keyof typeof sections;
export type Scene = typeof sceneKeys[number];
export type Stop = typeof tourKeys[number];
export const settingsKey = "observatory_v1";
export type ExtraDay = { date: string; title: string; text: string };
export type Design = {
  motto: string; kicker: string; action: string; first: Scene; start: Stop;
  serif: boolean; motion: boolean; accent: string; exposure: number;
  scenes: Partial<Record<Scene,string>>; panoramas: Partial<Record<Stop,string>>;
  order: Section[]; hidden: Section[]; dates: ExtraDay[]; stats: string[];
};
export const defaults: Design = {
  motto: "Science in Human Welfare", kicker: "Dhaka, Bangladesh  /  Est. 1955", action: "Explore activities",
  first: "saturn", start: "quad", serif: true, motion: true, accent: "#ffe1ab", exposure: 0,
  scenes: {}, panoramas: {}, order: Object.keys(sections) as Section[], hidden: [], dates: [],
  stats: ["70+", "20,000+", "1,000+", "1st"]
};

function phrase(v: unknown, limit: number): v is string {
  return typeof v === "string" && !!v.trim() && v.length <= limit && !/[\u0000-\u001f]/.test(v);
}
function validMap(map: unknown, keys: readonly string[]) {
  return map && typeof map === "object" && !Array.isArray(map) &&
    Object.entries(map).every(([k,v]) => keys.includes(k) && (v === "" || !!safeImageUrl(v)));
}
export function validDay(date: unknown): boolean {
  if (typeof date !== "string" || !/^\d\d-\d\d$/.test(date)) return false;
  const [month, day] = date.split("-").map(Number);
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000,month,0).getDate();
}
// Validate dates, links and every presentation token both at write time and on read.
export function parseDesign(raw: unknown): Design | null {
  if (typeof raw !== "string" || raw.length > 40000) return null;
  try {
    const obj = JSON.parse(raw);
    if (!obj || Array.isArray(obj) || typeof obj !== "object") return null;
    const d: Design = { ...defaults, ...obj };
    if (Object.keys(obj).some(k => !Object.hasOwn(defaults,k)) ||
      !phrase(d.motto,90) || !phrase(d.kicker,54) || !phrase(d.action,30) ||
      !sceneKeys.includes(d.first) || !tourKeys.includes(d.start) ||
      typeof d.serif !== "boolean" || typeof d.motion !== "boolean" ||
      typeof d.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(d.accent) ||
      !Number.isInteger(d.exposure) || d.exposure < 0 || d.exposure > 65 ||
      !validMap(d.scenes,sceneKeys) || !validMap(d.panoramas,tourKeys) ||
      !Array.isArray(d.order) || d.order.length !== defaults.order.length ||
      !defaults.order.every(k => d.order.includes(k)) ||
      !Array.isArray(d.hidden) || !d.hidden.every(k=>defaults.order.includes(k)) ||
      new Set(d.hidden).size !== d.hidden.length || d.hidden.length === d.order.length ||
      !Array.isArray(d.stats) || d.stats.length !== 4 || !d.stats.every(s=>phrase(s,12)) ||
      !Array.isArray(d.dates) || d.dates.length > 40 ||
      d.dates.some(x=>!validDay(x.date)||!phrase(x.title,70)||!phrase(x.text,200)) ||
      new Set(d.dates.map(x=>x.date+"/"+x.title.trim().toLowerCase())).size!==d.dates.length) return null;
    return d;
  } catch { return null; }
}
export function rotate<T>(items:readonly T[],first:T): T[] {
  const i = items.indexOf(first);
  return [...items.slice(i), ...items.slice(0,i)];
}
