
export default function MediaCalendar() {
  return <>
    <div id="deep">
      <section id="media" aria-labelledby="mediaTitle">
        <div className="filmHeading">
          <h2 id="mediaTitle" className="show">Science <em>Media.</em>
        </h2>
        <a className="under" href="https://www.youtube.com/@ndscbd.official/">NDSC on YouTube ↗</a>
      </div>
      <div id="filmStatus" role="status">Loading films…</div>
      <div className="cinema">
        <div id="screen">
        </div>
        <div className="switchFilm">
          <button className="disc" id="filmBack" aria-label="Previous video">←</button>
          <button className="disc" id="filmNext" aria-label="Next video">→</button>
        </div>
      </div>
      <div className="filmSelect">
        <div className="mono index">
          <span id="filmIndex">
          </span>
          <i>
          </i> NDSC originals</div>
          <div className="perfs">
          </div>
        </div>
        <div id="queue" role="group" aria-label="Select a video">
        </div>
      </section>
      <section className="wrap" id="calendar">
        <div className="mono index">Science calendar <i>
      </i> <span id="datesno">
    </span>
    </div>
    <h2 className="show">On this <em>day.</em>
    </h2>
    <div className="filter">
      <input id="find" aria-label="Search events and scientists" placeholder="Search scientists, discoveries, years…" type="search" />
      <select id="month" aria-label="Filter month">
      </select>
      <select id="subject" aria-label="Filter category">
      </select>
    </div>
    <div id="entries">
    </div>
    <button className="pill" id="more">More dates ↓</button>
    </section>
    </div>
    <section id="end">
      <div className="wrap">
        <div className="row">
          <a href="#home" className="brand">
            <img src="/tidal/crest.svg" loading="lazy" alt="" />NDSC</a>
            <a href="#home" className="disc" aria-label="Back to top">↑</a>
          </div>
          <h2>Be part of<br />
          <em>the legacy.</em>
        </h2>
        <a className="pill light" href="/register">Join the club ↗</a>
        <p>Notre Dame Science Club welcomes students of Notre Dame College, Dhaka.</p>
      </div>
    </section>
  </>
}
