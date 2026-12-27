
export default function Readers() {
  return <>
    <dialog id="printView">
      <div className="bar">
        <b className="mono" id="photoName">
        </b>
        <button className="disc close" aria-label="Close photo">×</button>
      </div>
      <img id="largePrint" alt="" />
      <div className="row">
        <button className="disc" id="printPrev" aria-label="Previous photo">←</button>
        <button className="disc" id="printNext" aria-label="Next photo">→</button>
      </div>
    </dialog>
    <dialog id="activitiesList">
      <div className="bar">
        <span className="mono">Latest activities</span>
        <button className="disc close" aria-label="Close">×</button>
      </div>
      <a className="under" style={{marginLeft:"var(--edge)"}} href="/activities">All activities on NDSC ↗</a>
      <div id="catalog">
      </div>
    </dialog>
    <dialog id="reader">
      <div className="bar">
        <span className="mono">Audri <b> / </b> <span id="pageNumber">
      </span>
    </span>
    <div className="row">
      <button className="pill glass" id="zoom">Zoom +</button>
      <button className="disc close" aria-label="Close reader">×</button>
    </div>
    </div>
    <div className="sheet">
      <img alt="Magazine page" />
    </div>
    <div className="pagination row">
      <button className="disc" id="prevPage" aria-label="Previous page">←</button>
      <input id="pageSlide" type="range" min="27" max="44" defaultValue="27" aria-label="Page" />
      <button className="disc" id="nextPage" aria-label="Next page">→</button>
    </div>
    </dialog>
    <dialog id="legacyPhotos">
      <div className="bar">
        <b>Club photo archive</b>
        <button className="disc close" aria-label="Close archive">×</button>
      </div>
      <div id="archiveGrid">
      </div>
    </dialog>
  </>
}
