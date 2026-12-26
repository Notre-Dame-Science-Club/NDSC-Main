import Link from "next/link";

/**
 * Chapter 1. The club's own pitch, with the link into Departments — "see
 * how we are built" reads as a lead-in to what follows, not an
 * afterthought tacked onto the end of the founder's biography the way it
 * used to. The vintage photo strip (LegacyGallerySection) and the founder
 * profile (FounderSection) are their own components, rendered right after
 * this one in app/page.tsx.
 */
export default function LegacySection({to="/about#departments"}:{to?:string}) {
  return (
    <section className="ch" id="ch-legacy" data-cosmos-chapter>
      <div className="ch-head" data-rv="fade">
        <span className="k">Who We Are</span>
        <span className="ch-rule" />
        <span className="k">EST. 1955</span>
      </div>

      <div className="ch-story-grid">
        <h2 className="ch-display ch-sec" data-rv="up" style={{ maxWidth: "13ch" }}>
          South Asia&apos;s <em>pioneer</em> science club.
        </h2>
        <div className="ch-story-copy">
          <p className="ch-body-lg" data-rv="up">
            At Notre Dame College, Dhaka, 19 students joined Fr. Richard William Timm, C.S.C., in <strong className="c">1955</strong> to start a science club. Today, the first college-level science club in South Asia brings that same curiosity to Science Sunday, Elucidation Hour, research projects and the Annual Science Festival.
          </p>
          <Link className="ch-arrowlink" href={to} data-rv="fade" data-cursor>
            <span>See how we are built</span>
            <span className="ar">
              <svg viewBox="0 0 14 14" fill="none"><path d="M3 11 11 3M5 3h6v6" stroke="currentColor" strokeWidth="1.3" /></svg>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
