import ScienceQuotes from "./ScienceQuotes";
import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ExternalLink, Code2, Facebook, Instagram, Youtube, Linkedin } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/activities", label: "Activities" },
  { href: "/publication", label: "Publication" },
  { href: "/executives", label: "Executives" },
  { href: "/olympiad", label: "Olympiad" },
];

const PORTAL_LINKS = [
  { href: "/membership", label: "Membership" },
  { href: "/login", label: "Login" },
  { href: "/register", label: "Register" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/admin/login", label: "Admin Panel" },
];

const CONTACT_LINKS = [
  { href: "tel:+8801568171970", label: "+880-1568-171970", icon: <Phone size={13} />, external: false },
  { href: "mailto:contact@ndscbd.net", label: "contact@ndscbd.net", icon: <Mail size={13} />, external: false },
  { href: "https://maps.google.com/?q=Notre+Dame+College+Dhaka", label: "G.P.O Box 5, Toyenbee Circular Rd, Dhaka 1000", icon: <MapPin size={13} />, external: true },
  { href: "https://maps.google.com/?q=Notre+Dame+College+Dhaka", label: "Open in Google Maps", icon: <ExternalLink size={13} />, external: true },
];

const SOCIALS = [
  { href: "https://www.facebook.com/ndscbd.official/", label: "Facebook", icon: <Facebook size={13} /> },
  { href: "https://www.instagram.com/ndscbd.official/", label: "Instagram", icon: <Instagram size={13} /> },
  { href: "https://www.youtube.com/@ndscbd.official/", label: "YouTube", icon: <Youtube size={13} /> },
  { href: "https://www.linkedin.com/company/notre-dame-science-club/", label: "LinkedIn", icon: <Linkedin size={13} /> },
];

type DirectoryEntry = {href:string; label:string; icon?:React.ReactNode; external?:boolean};

function Directory({title,items,icons=false}:{title:string;items:DirectoryEntry[];icons?:boolean}) {
  return <nav aria-label={'Footer '+title}>
    <h3>{title}</h3>
    <ul>{items.map(item=>{
      const body=<>{icons && item.icon}<span>{item.label}</span></>;
      return <li key={item.label}>{item.href.startsWith('/') ?
        <Link href={item.href}>{body}</Link> :
        <a href={item.href} target={item.external?'_blank':undefined} rel={item.external?'noopener noreferrer':undefined}>{body}</a>}
      </li>;
    })}</ul>
  </nav>
}

export default function Footer() {
  return <footer id="ch-footer" className="club-signature">
    <div className="signature-sky" aria-hidden="true">
      <svg viewBox="0 0 1440 490" preserveAspectRatio="none" fill="none" stroke="currentColor">
        {Array.from({length:21},(_,i)=><path key={i} d={'M-70 '+(133+11*i)+' Q720 '+(705-13*i)+' 1510 '+(133+11*i)}/>)}
      </svg>
    </div>
    <div className="signature-inner">
      <div className="signature-directory">
        <Directory title="Club" items={NAV_LINKS}/>
        <Directory title="Account" items={PORTAL_LINKS}/>
        <div className="signature-core">
          <Link href="/" aria-label="Notre Dame Science Club home">
            <div className="signature-seal">
              <svg aria-hidden="true" viewBox="0 0 240 164" fill="none">
                {[0,60,120].map(angle=><ellipse key={angle} cx="120" cy="82" rx="95" ry="33" transform={"rotate("+angle+" 120 82)"} stroke="currentColor"/>)}
                <circle fill="#ffc08b" cx="215" cy="82" r="3.4"/>
                <circle fill="#82d6ff" cx="73" cy="164" r="2.5"/>
                <circle fill="#fff5cd" cx="73" cy="0" r="2.5"/>
              </svg>
              <Image src="/images/cropped-logo.png" width={210} height={210} alt="NDSC"/>
            </div>
            <strong>Notre Dame<br/><em>Science Club</em></strong>
          </Link>
          <p>South Asia’s pioneer science club<br/>Notre Dame College, Dhaka · Est. 1955</p>
          <ScienceQuotes/>
        </div>
        <Directory title="Contact" items={CONTACT_LINKS} icons/>
        <Directory title="Connect" items={SOCIALS.map(item=>({...item,external:true}))} icons/>
      </div>
      <div className="signature-colophon">
        <span>© {new Date().getFullYear()} Notre Dame Science Club</span>
        <Link href="/developers"><Code2 size={16}/> Developers</Link>
        <a href="#main-content">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>
}
