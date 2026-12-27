
export default function Opening() {
  return <>
    <section id="home">
      <div className="pin" id="launch">
        <div id="skybox" aria-hidden="true">
        </div>
        <div className="rimlight">
        </div>
        <div id="locator" className="mono">
          <span>Est. 1955</span>
          <span>Dhaka, BD</span>
        </div>
        <div id="major">
          <h1 id="nameplate" aria-label="Notre Dame Science Club">
            <span>Notre Dame</span> <span>Science Club</span>
          </h1>
          <div id="slogan" className="mono">Science in Human Welfare</div>
        </div>
        <div className="transit" id="part2">
          <span>Notre Dame</span>
          <em>College, Dhaka</em>
        </div>
        <div className="transit" id="part3">
          <span>Join the community</span> <em>of science enthusiasts.</em>
          <a className="pill light" href="/register">Join the club ↗</a>
        </div>
        <div className="flightbar">
          <button aria-label="Pause or resume motion" id="gentle" className="bare mono">Ⅱ &nbsp; Motion</button>
          <a className="bare mono" id="launchDown" href="#home">
            <i>
            </i> Scroll to explore</a>
            <a className="bare mono" href="#glance">What we do ↓</a>
          </div>
          <div id="travel">
          </div>
        </div>
      </section>
  </>
}
