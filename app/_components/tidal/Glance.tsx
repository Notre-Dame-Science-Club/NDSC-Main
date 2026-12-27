import {GLANCE_ITEMS} from "../home2/glanceGalleryContent";
import glance from "./glance.json";
export default function Glance() {
  return <>
    <section id="glance">
      <div className="subline mono">
        <span>Notre Dame Science Club</span>
        <span>14 activities</span>
      </div>
      <div className="workTitle">
        <h2 id="overview">
          <span>What we do</span>
          <em>at a glance.</em>
        </h2>
        <svg id="compass" aria-hidden="true" viewBox="0 0 240 240" fill="none" stroke="currentColor">
          <circle cx="120" cy="120" r="118" strokeDasharray="1 4"/>
          <circle cx="120" cy="120" r="105"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(0 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(15 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(30 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(45 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(60 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(75 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(90 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(105 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(120 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(135 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(150 120 120)" strokeWidth="1.15"/>
          <ellipse cx="120" cy="120" rx="46" ry="93" transform="rotate(165 120 120)" strokeWidth="1.15"/>
          <circle cx="120" cy="120" r="9" fill="currentColor"/>
        </svg>
      </div>
      <div id="magazine">{GLANCE_ITEMS.map((item,i)=> <article key={item.slotKey} data-slot={item.slotKey}>
      <div className="workPhoto">
        <img src={glance[i].photo} alt={glance[i].title} loading="lazy" />
        <div className="shutter" aria-hidden="true">{[0,1,2,3,4].map(n=>
        <i key={n} />)}</div>
        <span className="printNumber" aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
        <button type="button" className="printOpen" aria-label={"Enlarge photo for "+glance[i].title}>
          <i>↗</i>
        </button>
      </div>
      <div className="workText">
        <span className="mono">{String(i+1).padStart(2,"0")} / 14</span>
        <h3>{glance[i].title}</h3>
        <p dangerouslySetInnerHTML={{ __html:item.descriptionHtml }} />
        <a className="under learn" hidden>Learn more ↗</a>
      </div>
    </article>)}</div>
    </section>
  </>
}
