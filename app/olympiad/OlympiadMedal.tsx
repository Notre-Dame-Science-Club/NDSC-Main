// The medal moves as one piece. Its crest is the same artwork as the masthead.
import { getImageProps } from 'next/image'

export default function OlympiadMedal() {
  const { props: crest } = getImageProps({
    src: '/images/cropped-logo.png', width: 200, height: 200, alt: '',
  })
  return (
    <svg className="oly-medal" aria-hidden="true" viewBox="0 0 600 600" fill="none">
      <defs>
        <linearGradient id="oly-gold" x1="0" y1="0" x2="1" y2=".75">
          <stop stopColor="#a15922"/><stop offset=".17" stopColor="#ffdf8e"/>
          <stop offset=".3" stopColor="#fff8d3"/><stop offset=".47" stopColor="#c78238"/>
          <stop offset=".64" stopColor="#ffce75"/><stop offset=".8" stopColor="#fff7c8"/>
          <stop offset="1" stopColor="#a15e25"/>
        </linearGradient>
        <linearGradient id="oly-silk" x1="0" x2="1" y1=".3" y2=".8">
          <stop stopColor="#081634"/><stop offset=".31" stopColor="#164997"/>
          <stop offset=".57" stopColor="#3986eb"/><stop offset=".83" stopColor="#1648ad"/>
          <stop offset="1" stopColor="#062059"/>
        </linearGradient>
        <linearGradient id="oly-glint">
          <stop stopColor="#fff8d1" stopOpacity="0"/><stop offset=".48" stopColor="#fff8d1" stopOpacity=".44"/>
          <stop offset="1" stopColor="#fff8d1" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id="oly-enamel" cx=".22" cy=".1" r=".95">
          <stop stopColor="#2c5894"/><stop offset=".62" stopColor="#082450"/><stop offset="1" stopColor="#020d21"/>
        </radialGradient>
        <pattern id="oly-weave" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(31)">
          <path d="M0 0H3" stroke="white" strokeOpacity=".17"/>
        </pattern>
        <g id="oly-strap">
          <path d="M-75-350H35L346 143H240Z" fill="url(#oly-silk)"/>
          <path d="M-75-350H35L346 143H240Z" fill="url(#oly-weave)"/>
          <path d="M-61-350L254 143M22-350L333 143" stroke="url(#oly-gold)" strokeWidth="3"/>
        </g>
        <path id="oly-north" d="M161 300a139 139 0 0 1 278 0"/>
        <path id="oly-south" d="M146 300a154 154 0 0 0 308 0"/>
        <path id="oly-star" d="M0-13Q1-1 11 0Q1 1 0 13Q-1 1-11 0Q-1-1 0-13" fill="#fff2c7"/>
        <clipPath id="oly-face"><circle cx="300" cy="300" r="171"/></clipPath>
      </defs>

      <g className="oly-tracks" stroke="#b6dfff">
        {[211,234,283,346,421].map(r => <circle key={r} cx="300" cy="300" r={r} opacity=".18"/>)}
        <circle cx="300" cy="300" r="279" strokeWidth="6" strokeDasharray="1 9" opacity=".45"/>
        <circle cx="300" cy="300" r="237" strokeDasharray="39 228 97 355" strokeWidth="3" opacity=".56"/>
        <circle cx="300" cy="17" r="6" fill="#a2deff"/>
        <circle cx="89" cy="300" r="4" fill="#fff1bb"/>
        <circle cx="534" cy="300" r="7" fill="#ffc964"/>
      </g>
      <ellipse cx="300" cy="300" rx="566" ry="122" transform="rotate(-22 300 300)" stroke="#9fcfff" opacity=".45"/>
      <ellipse cx="300" cy="300" rx="449" ry="135" transform="rotate(42 300 300)" stroke="#a9d0fc" opacity=".24"/>
      <use href="#oly-star" x="112" y="154"/><use href="#oly-star" x="486" y="448"/>
      <g className="oly-pendant">
        <use href="#oly-strap" transform="translate(600 0) scale(-1 1)"/>
        <use href="#oly-strap"/>
        <rect x="257" y="114" width="86" height="40" rx="9" fill="#102047" stroke="url(#oly-gold)" strokeWidth="11"/>
        <circle cx="300" cy="308" r="174" fill="#683715" stroke="#cd8c50" strokeWidth="2"/>
        <circle cx="300" cy="300" r="175" fill="url(#oly-gold)"/>
        <circle cx="300" cy="300" r="167" stroke="#682b09" strokeWidth="8" strokeDasharray="1 2.5" opacity=".65"/>
        <circle cx="300" cy="300" r="161" fill="url(#oly-enamel)" stroke="#fff2ba" strokeWidth="2"/>
        <circle cx="300" cy="300" r="130" stroke="url(#oly-gold)" strokeWidth="1.5"/>
        <circle cx="300" cy="300" r="122" stroke="url(#oly-gold)" strokeWidth="12" strokeDasharray="1 3"/>
        <circle cx="300" cy="300" r="111" fill="#d6eeff" stroke="url(#oly-gold)" strokeWidth="6"/>
        <image href={crest.src} x="194" y="194" width="212" height="212"/>
        <g fill="#ffedbc" textAnchor="middle" fontFamily="Georgia,serif" fontSize="17" letterSpacing="4">
          <text><textPath href="#oly-north" startOffset="50%">NDSC OLYMPIADS</textPath></text>
          <text fontSize="14" letterSpacing="3"><textPath href="#oly-south" startOffset="50%">SCIENCE IN HUMAN WELFARE</textPath></text>
        </g>
        <use href="#oly-star" x="155" y="300"/><use href="#oly-star" x="445" y="300"/>
        <g clipPath="url(#oly-face)">
          <path className="oly-shine" d="M-25 101H93L-68 500H-186Z" fill="url(#oly-glint)"/>
        </g>
      </g>
    </svg>
  )
}
