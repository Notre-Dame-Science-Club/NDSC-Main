
export default function Departments() {
  return <>
    <section id="people" aria-labelledby="deptTitle">
      <div className="pin" id="lab6">
        <div className="labEdition">
          <div className="mono">Notre Dame Science Club</div>
          <span className="labScale">
          </span>
          <span className="mono">01 — 06</span>
        </div>
        <h2 id="deptTitle">Departments<span>.</span>
      </h2>
      <div id="labStage">
        <div id="depts" role="group" aria-label="Select a department">
        </div>
        <div id="apparatus" aria-hidden="true">
          <svg viewBox="-300 -300 600 600" id="plate">
            <circle r="255" strokeDasharray=".75 6.1"/>
            <circle r="263" strokeDasharray="1.1 26.45"/>
            <path d="M0 -279V-247 M-279 0H-247M0 247V279 M247 0H279"/>
          </svg>
          <canvas id="specimen">
          </canvas>
        </div>
        <div id="labText" aria-live="polite">
          <div className="mono" id="index6">
          </div>
          <h3 id="divisionName">
          </h3>
          <p id="divisionDesc">
          </p>
        </div>
      </div>
      <div className="labEnd">
        <span id="labFig" className="mono">
        </span>
        <div className="labMeter">
          <i id="labProgress">
          </i>
        </div>
        <div className="labArrows">
          <button id="prevLab" className="disc" aria-label="Previous department">←</button>
          <button id="nextLab" className="disc" aria-label="Next department">→</button>
        </div>
      </div>
    </div>
    </section>

  </>
}
