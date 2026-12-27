import ScienceQuotes from "./ScienceQuotes";
import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ExternalLink, Code2, Facebook, Instagram, Youtube, Linkedin, Navigation, UserPlus, LogIn, LayoutDashboard, ShieldCheck, BookOpen, Users, Microscope, Trophy, Newspaper } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: <Navigation size={13} /> },
  { href: "/about", label: "About Us", icon: <BookOpen size={13} /> },
  { href: "/activities", label: "Activities", icon: <Microscope size={13} /> },
  { href: "/publication", label: "Publication", icon: <Newspaper size={13} /> },
  { href: "/executives", label: "Executives", icon: <Users size={13} /> },
  { href: "/olympiad", label: "Olympiad", icon: <Trophy size={13} /> },
];

const PORTAL_LINKS = [
  { href: "/membership", label: "Membership", icon: <UserPlus size={13} /> },
  { href: "/login", label: "Login", icon: <LogIn size={13} /> },
  { href: "/register", label: "Register", icon: <UserPlus size={13} /> },
  { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={13} /> },
  { href: "/privacy", label: "Privacy Policy", icon: <ShieldCheck size={13} /> },
  { href: "/admin/login", label: "Admin Panel", icon: <ShieldCheck size={13} /> },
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

/* One plain footer link row -- no card, no box, just an icon + label that
   slides right and picks up the accent color on hover. Same treatment for
   nav links, contact details and socials, so the whole footer reads as one
   consistent list system instead of four different widget styles. */
function FootLink({
  href,
  label,
  icon,
  external = false,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  external?: boolean;
}) {
  const Comp: any = external ? "a" : Link;
  const extra = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <li>
      <Comp href={href} {...extra} className="foot-link">
        <span className="foot-link-ic">{icon}</span>
        <span className="foot-link-tx">{label}</span>
      </Comp>
    </li>
  );
}

export default function Footer() {
  return (
    <footer className="footer-shell" id="ch-footer">
      <div className="foot-inner">
        <div className="foot-directory">
        <div className="foot-brand">
          <div className="foot-brand-logo">
            <Image src="/images/cropped-logo.png" alt="NDSC" fill className="object-contain" />
          </div>
          <p className="foot-brand-copy">
            The pioneer science club of <b>South Asia</b>, founded in <em>1955</em> at
            Notre Dame College, Dhaka.
          </p>
        </div>

        {/* Link columns */}
        <div className="foot-grid">
          <div className="foot-col">
            <h4>Club</h4>
            <ul>
              {NAV_LINKS.map(({ href, label, icon }) => (
                <FootLink key={href} href={href} label={label} icon={icon} />
              ))}
            </ul>
          </div>

          <div className="foot-col">
            <h4>Account</h4>
            <ul>
              {PORTAL_LINKS.map(({ href, label, icon }) => (
                <FootLink key={href} href={href} label={label} icon={icon} />
              ))}
            </ul>
          </div>

          <div className="foot-col">
            <h4>Contact</h4>
            <ul>
              {CONTACT_LINKS.map(({ href, label, icon, external }) => (
                <FootLink key={label} href={href} label={label} icon={icon} external={external} />
              ))}
            </ul>
          </div>

          <div className="foot-col">
            <h4>Elsewhere</h4>
            <ul>
              {SOCIALS.map(({ href, label, icon }) => (
                <FootLink key={href} href={href} label={label} icon={icon} external />
              ))}
              <FootLink href="/developers" label="Developers" icon={<Code2 size={13} />} />
            </ul>
          </div>
        </div>

        </div>
        <div className="foot-signature">
          <div className="foot-spectrum" aria-hidden="true"></div>
          <strong aria-label="Notre Dame Science Club">NDSC</strong>
          <a href="#main-content" className="foot-return" aria-label="Back to top">
            <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <path d="M36 65V8M11 33 36 8l25 25"/>
            </svg>
            <span>Back to top</span>
          </a>
        </div>
        <div className="foot-base">
          <span>© {new Date().getFullYear()} Notre Dame Science Club</span>
          <ScienceQuotes />
          <span>Est. 1955 · Dhaka, BD</span>
        </div>
      </div>
    </footer>
  );
}
