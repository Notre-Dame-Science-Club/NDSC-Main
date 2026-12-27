
export default function Activities() {
  return <>
    <section id="activities">
      <div className="pin" id="stage">
        <div className="sky">
        </div>
        <svg id="ellipses" aria-hidden="true" viewBox="0 0 1440 880" preserveAspectRatio="none">
          <g stroke="currentColor" fill="none" strokeWidth=".8">
            <ellipse cx="720" cy="460" rx="890" ry="274" transform="rotate(-16 720 460)" strokeDasharray="3 6"/>
            <ellipse id="track" cx="720" cy="462" rx="925" ry="256" transform="rotate(14 720 462)"/>
            <ellipse cx="720" cy="458" rx="590" ry="347" transform="rotate(-12 720 458)" strokeDasharray="1 6"/>
          </g>
          <g fill="var(--red)">
            <circle r="5" id="dot1"/>
            <circle r="6" id="dot2"/>
          </g>
        </svg>
        <div id="mast">
          <div className="kicker mono">
            <b>
            </b> NDSC <i>
          </i> Club updates <b>
        </b>
      </div>
      <h2 className="glanceHead">
        <strong>Latest</strong>
        <em>activities.</em>
      </h2>
      <div className="motto">
        <button className="under" id="seeGlance">Browse the full feed ↗</button>
      </div>
    </div>
    <div id="flanks" className="mono">
      <span>Club feed</span>
      <svg>
        <use href="#atomic"/>
      </svg>
      <span>23°44′ N 90°25′ E</span>
    </div>
    <p className="feedStatus" id="feedStatus" role="status">Loading activities…</p>
    <div id="reel" aria-label="Club photo carousel">
    </div>
    <div id="bottom">
      <button className="bare mono" id="scrollintro">
        <span className="disc">↓</span> <span>View highlight</span>
      </button>
      <div className="row">
        <button data-go="-1" className="disc" aria-label="Previous activity">←</button>
        <button id="frameTitle" className="bare">
        </button>
        <button data-go="1" className="disc" aria-label="Next activity">→</button>
      </div>
      <button className="bare mono" id="pause">
        <span className="eq">
        </span>
        <span>Pause motion</span>
      </button>
    </div>
    <div className="shade">
    </div>
    <div id="focus">
      <div className="mono index">
        <span id="actnum">
        </span>
        <i>
        </i> Latest activities</div>
        <h2 id="actTitle">
        </h2>
        <p id="actCopy">
        </p>
        <div className="row">
          <a className="pill light" id="allActs" target="_blank" rel="noopener noreferrer">Open activity ↗</a>
          <button className="disc" data-go="-1" aria-label="Previous feature">←</button>
          <button className="disc" data-go="1" aria-label="Next feature">→</button>
          <button className="disc" id="pauseFeature" aria-label="Pause motion">Ⅱ</button>
        </div>
      </div>
      <div aria-hidden="true" className="sidecount mono" id="sidecount">01</div>
    </div>

    </section>

  </>
}
