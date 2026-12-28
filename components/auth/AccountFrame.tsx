import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import Image from "next/image"
import type { ReactNode } from "react"
import "./account.css"

export function Orrery(){
  return <div className="account-orrery" aria-hidden="true">
    <svg viewBox="-240 -240 480 480" fill="none" stroke="currentColor" strokeWidth=".8">
      <circle r="224" strokeDasharray="1 4.864" strokeWidth="8"/>
      <circle r="212"/><circle r="187" strokeDasharray="2 6"/>
      <path d="M-240 0H240M0 -240V240" strokeDasharray="3 6"/>
      <g className="account-loops">
        {[0,120,240].map(angle=><g key={angle} transform={"rotate("+angle+")"}>
          {Array.from({length:15},(_,i)=><ellipse key={i} cx={74+i} cy="0" rx={111+i} ry={61+i*1.9}
            transform={"rotate("+((i-7)*1.25)+")"} opacity={.36+i*.038}/>)}
          <circle cx="191" r="5" fill="#ff926d"/>
        </g>)}
      </g>
      <g className="account-transit"><circle cx="-212" r="7" fill="#e3faff"/><circle cy="187" r="4" fill="#99caff"/></g>
    </svg>
    <Image priority src="/images/cropped-logo.png" alt="" width={164} height={164}/>
  </div>
}

const pages={
  admin:[<>Admin <em>login.</em></>, "NDSC Admin Panel · Authorized access only"],
  login:[<>Welcome <em>back.</em></>, "Sign in to your NDSC website account."],
  register:[<>Create an <em>account.</em></>, "Registration is open to students from all institutions."],
  complete:[<>Complete your <em>profile.</em></>, "Your email has been verified. Add your student details to finish."],
  checking:[<>Account <em>sign-in.</em></>, ""],
  ready:[<>You’re <em>all set.</em></>, ""]
} as const

export default function AccountFrame({mode,children}:{mode:keyof typeof pages;children:ReactNode}){
  const [title,subtitle]=pages[mode]
  return <div className="account-page" data-mode={mode}>
    <Link className="account-home" href="/"><ArrowLeft size={17} aria-hidden="true"/> Back to home</Link>
    <div className="account-layout">
      <div className="account-sky">
        <div className="account-location">Notre Dame College &nbsp; / &nbsp; Dhaka</div>
        <Orrery/>
        <div>
          <div className="account-name">Notre Dame<br/><em>Science Club</em></div>
          <div className="account-motto">Science in Human Welfare &nbsp; · &nbsp; 1955</div>
        </div>
      </div>
      <section className="account-paper">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </section>
    </div>
  </div>
}
