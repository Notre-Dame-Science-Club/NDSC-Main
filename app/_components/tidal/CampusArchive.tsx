
export default function CampusArchive() {
  return <>
    <section id="about">
      <div id="world" className="pin">
        <div id="webgl" aria-hidden="true">
        </div>
        <div className="glaze">
        </div>
        <div id="sceneLabel" className="mono">About the club</div>
        <div id="sceneCap">
          <h2 id="sceneWord">
          </h2>
          <p id="storyText">
          </p>
        </div>
        <div id="iris">
        </div>
      </div>
    </section>
    <section id="roots">
      <div className="wrap aboutLead">
        <div className="mono index">Our founder <i>
      </i> 18 September 1955</div>
      <h2 className="show">Fr. Richard William<br />
      <em>Timm, C.S.C.</em>
    </h2>
    <div className="chronicle">
      <div className="portrait">
        <div className="seal">
          <svg>
            <use href="#atomic"/>
          </svg>
        </div>
        <img src="/images/founder-cutout.png" loading="lazy" alt="Fr. Richard William Timm, C.S.C." />
        <div className="initials mono">Fr. R. W. Timm, C.S.C. &nbsp; / &nbsp; Founder</div>
      </div>
      <div>
        <span lang="bn" className="bn">নটর ডেম বিজ্ঞান ক্লাব</span>
        <h3>It began with <em>19 students.</em>
      </h3>
      <p>On 18 September 1955, Fr. Richard William Timm, C.S.C., a biologist and teacher, inaugurated Notre Dame Science Club in Dhaka. His students chose their own subjects, prepared papers and led the discussion. One early programme paired X-rays with a biography of Archimedes.</p>
      <p>Today our members build robots, run science festivals and publish <em>Audri</em>. The question behind the club’s motto is still the same. How can science help people?</p>
      <button className="pill" data-read="27">Read the original account ↗</button>
    </div>
    </div>
    <div className="stats">
      <div>
        <b>70+</b>Years of history</div>
        <div>
          <b>20,000+</b>Members &amp; alumni</div>
          <div>
            <b>1,000+</b>Workshops &amp; sessions</div>
            <div>
              <b>1st</b>College science club in South Asia</div>
            </div>
          </div>
          <div className="legacyActions">
            <a className="under" href="/about">More about the club ↗</a>
            <button id="legacyOpen" className="under" hidden>From the photo archive ↗</button>
          </div>
          <div id="history">
            <div className="pin" id="archive">
              <div className="archTitle mono">
                <span>From the pages of <b>Audri</b>
              </span>
              <span>1955 — 2025</span>
            </div>
            <div id="era">
            </div>
            <div id="printstack">
            </div>
            <div className="archCopy">
              <div className="mono" id="pagehint">
              </div>
              <h3 id="eraTitle">
              </h3>
              <p id="eraBody">
              </p>
              <button className="pill" id="readEra">Read this page ↗</button>
            </div>
            <div id="decades">
            </div>
          </div>
        </div>
        <div id="publication" className="publication wrap">
          <div className="pages" id="issue">
          </div>
          <div>
            <span className="mono index">Publication <i>
          </i> 70th Anniversary</span>
          <h2>Inside <em>Audri.</em>
        </h2>
        <p lang="bn" className="bn">সাত দশকের স্মৃতি, ছবি আর ক্লাবের ইতিহাস।</p>
        <div className="row">
          <button className="pill" data-read="27">Read pages 27–44 ↗</button>
          <a className="under" href="/publication">All publications ↗</a>
          <a className="under" href="https://heyzine.com/flip-book/a9df397b9b.html">Audri 2025 ↗</a>
        </div>
      </div>
    </div>
    </section>

  </>
}
