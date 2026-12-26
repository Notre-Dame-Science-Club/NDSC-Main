import type { CSSProperties } from "react";
import { sections, type Design } from "@/lib/observatory";
import Hero from "./Hero";
import StatsStrip from "./StatsStrip";
import Campus from "./Campus";
import Calendar from "./Calendar";
import LegacySection from "./LegacySection";
import LegacyGallerySection from "./LegacyGallerySection";
import FounderSection from "./FounderSection";
import DepartmentsSection from "./DepartmentsSection";
import GlanceGallerySection from "./GlanceGallerySection";
import ActivitiesMarquee from "./ActivitiesMarquee";
import LeadersSection from "./LeadersSection";
import MediaSection from "./MediaSection";
import AudriSection from "./AudriSection";
import JoinSection from "./JoinSection";
import HomeChrome from "./HomeChrome";

export default function Experience({design}:{design:Design}) {
  const blocks = {
    campus:<Campus design={design}/>,
    calendar:<Calendar extra={design.dates}/>,
    legacy:<><LegacySection to={design.hidden.includes("depts")?"/about#departments":"#ch-depts"}/><LegacyGallerySection/><FounderSection/></>,
    depts:<><DepartmentsSection/><GlanceGallerySection/></>,
    activities:<ActivitiesMarquee/>, leaders:<LeadersSection/>, media:<MediaSection/>,
    audri:<AudriSection/>, join:<JoinSection/>
  };
  const visible = design.order.filter(key=>!design.hidden.includes(key));
  const chapters=[{id:"ch-hero",label:"Observatory"},...visible.map(key=>({id:"ch-"+key,label:sections[key]})),{id:"ch-footer",label:"Contact"}];
  return <div className={"cosmos-home observatory"+(design.serif?" serif":"")+(design.motion?"":" still")}
    style={{"--foil":design.accent} as CSSProperties}>
    <Hero design={design}/>
    <StatsStrip values={design.stats}/>
    {visible.map(key=><div key={key} className={"block-"+key}>{blocks[key]}</div>)}
    <HomeChrome chapters={chapters}/>
  </div>;
}
