import Image from "next/image";
import archive from "@/app/_components/tidal/glance.json";

/** A scroll-linked strip of club photographs receding towards the motto. */
export default function ClubHorizon() {
  return (
    <div className="club-horizon">
      <div className="club-perspective" aria-hidden="true">
        {archive.slice(0, 12).map(({ photo }, i) => (
          <div className="club-print" key={photo + i}>
            <Image src={photo} alt="" fill unoptimized sizes="(max-width: 700px) 27vw, 16vw" />
          </div>
        ))}
      </div>
      <div className="club-colophon">
        <span>Notre Dame Science Club</span>
        <strong>Science in<br /><em>Human Welfare</em></strong>
        <a href="#main-content">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  );
}
