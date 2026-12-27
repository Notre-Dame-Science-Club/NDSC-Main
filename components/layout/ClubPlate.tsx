type Plate = "member" | "olympiad" | "committee";

/** An engraved figure drawn from a family of rotated ellipses. */
export default function ClubPlate({ kind }: { kind: Plate }) {
  const seal = kind === "member";
  return <div className={"club-plate plate-" + kind} aria-hidden="true">
    <svg viewBox="-220 -220 440 440" fill="none" stroke="currentColor">
      <g strokeWidth=".85">
        {Array.from({length:60},(_,i)=>
          <ellipse key={i} transform={"rotate("+i*6+")"}
            cx={seal ? 101 : kind === "olympiad" ? 42 : 76}
            cy={kind === "committee" ? 22 : 0}
            rx={seal ? 91 : kind === "olympiad" ? 151 : 114}
            ry={seal ? 34 : kind === "olympiad" ? 54 : 70}/>)}
      </g>
      <circle r="202" strokeDasharray="1 5.346" strokeWidth="6"/>
      <circle r="215" strokeOpacity=".4" strokeWidth=".8"/>
    </svg>
    {seal && <img src="/images/cropped-logo.png" width="100" height="100" alt="" />}
  </div>;
}
