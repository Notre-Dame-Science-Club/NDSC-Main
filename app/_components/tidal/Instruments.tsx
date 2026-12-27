
export default function Instruments() {
  return <>
    <svg viewBox="0 0 0 0" width="0" height="0" style={{position:"absolute"}} aria-hidden="true">
      <defs>
        <symbol id="upRight" viewBox="0 0 24 24">
          <path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" strokeWidth="1.9"/>
        </symbol>
        <symbol id="next" viewBox="0 0 24 24">
          <path d="M3 12H21M13 4l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="1.6"/>
        </symbol>
        <symbol id="atomic" viewBox="0 0 100 100">
          <g stroke="currentColor" strokeWidth="2.4" fill="none">
            <ellipse cx="50" cy="50" ry="45" rx="18"/>
            <ellipse cx="50" cy="50" ry="45" rx="18" transform="rotate(60 50 50)"/>
            <ellipse cx="50" cy="50" ry="45" rx="18" transform="rotate(-60 50 50)"/>
          </g>
          <circle cx="50" cy="50" r="5" fill="currentColor"/>
        </symbol>
      </defs>
    </svg>
    <div id="indicator">
    </div>

  </>
}
