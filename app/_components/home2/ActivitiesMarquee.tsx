"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ActivitySession } from "../home/types";
import { extractYouTubeId } from "../home/utils";
import { cssUrl } from "@/lib/safeStyle";

function coverFor(s: ActivitySession): string | null {
  if (s.cover_image_url) return s.cover_image_url;
  if (s.youtube_url) {
    const vid = extractYouTubeId(s.youtube_url);
    if (vid) return `https://img.youtube.com/vi/${vid}/hqdefault.jpg`;
  }
  return null;
}

/**
 * Chapter 3. The same /api/activity-sessions-public endpoint the old
 * homepage carousel used — whatever Admin ▸ Activities has on file, newest
 * first, shows here automatically. Up to 15 are shown, duplicated once so
 * the CSS marquee (see .ch-marquee-track in home2.css) loops seamlessly.
 */
export default function ActivitiesMarquee() {
  const [sessions, setSessions] = useState<ActivitySession[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/activity-sessions-public")
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setSessions(Array.isArray(d) ? d.slice(0,15) : []); })
      .catch(() => { if (!cancelled) setSessions([]); });
    return () => { cancelled = true; };
  }, []);

  const items = sessions && sessions.length ? sessions : ARCHIVE;
  const track = [...items, ...items]; // drawn twice; the loop only ever runs 50% left

  return (
    <section className="ch" id="ch-activities" data-cosmos-chapter>
      <div className="ch-head" data-rv="fade">
        <span className="k">Activities</span>
        <span className="ch-rule" />
        <span className="k">{sessions?.length ? "LATEST SESSIONS" : "CLUB ARCHIVE"}</span>
      </div>
      <div className="ch-marquee-head">
        <h2 className="ch-display ch-sec" data-rv="up" style={{ maxWidth: "14ch" }}>{sessions?.length ? "Latest activities." : "From the archive."}</h2>
        <p className="ch-marquee-tag" data-rv="fade">
          From the first sketch of a project to the final round of Q-League, see what members have been working on.
        </p>
      </div>
      <div className="ch-marquee-wrap" data-rv="fade">
        <div className="ch-marquee-track">
          {track.map((s, i) => {
            const cover = coverFor(s);
            return (
              <Link
                key={s.id+"-"+i} aria-hidden={i>=items.length} tabIndex={i>=items.length?-1:0}
                href={s.slug ? `/activities/${s.slug}` : "/activities"}
                className="ch-mcard"
                data-cursor
              >
                <span className="bg" style={cover ? { backgroundImage: cssUrl(cover) } : { background: "linear-gradient(150deg,#123,#0a1830)" }} />
                <span className="tag">{s.activity_types?.name?.toUpperCase() || "ACTIVITY"}</span>
                <span className="cap">
                  <b>{s.title}</b>
                  <span>{s.slug?"VIEW ACTIVITY ↗":"EXPLORE ACTIVITIES ↗"}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <div className="ch-marquee-foot" data-rv="fade">
        <Link className="ch-pill" href="/activities" data-cursor>All Activities ↗</Link>
      </div>
    </section>
  );
}

const ARCHIVE: ActivitySession[] = [
  ["Notre Dame Annual Science Festival & 35th GKC",14],["NDSC at 70",13],["Q-League",22],["Project Bootcamp",17],["Aerospace engineering",42],["National Science & Technology Week",7]
].map(([title,id])=>({id:"archive-"+id,title:String(title),slug:"",cover_image_url:"/campus/club-"+id+".webp",session_date:null,activity_types:null}));
