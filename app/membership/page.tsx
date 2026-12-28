"use client";
import Divisions from "@/components/layout/Divisions";
import "./members.css";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, FileCheck, Wallet, IdCard, Clock, MessageCircle, Trophy, Bell, Users } from "lucide-react";

const BENEFITS = [
  { icon: Trophy, title: "Member-only Olympiads", desc: "Get early access and exclusive entries to NDSC olympiads and competitions reserved for members." },
  { icon: Users, title: "Join a Department", desc: "Get placed in one of our six departments and work directly on real events, publications, or projects." },
  { icon: MessageCircle, title: "Members' Messenger Group", desc: "Be part of the active member-only Messenger group — announcements, discussions, and behind-the-scenes club life." },
  { icon: Bell, title: "Never Miss an Update", desc: "A personal dashboard with live updates on events, olympiads, and new activities, all in one place." },
  { icon: IdCard, title: "Official ID Card", desc: "Get your own NDSC member ID card, your proof of being part of Bangladesh's oldest science club." },
  { icon: Sparkles, title: "Showcase Achievements", desc: "Add your certificates and accomplishments to your profile and have them featured in the club's record." },
];

const STEPS = [
  { icon: Wallet, title: "Collect the form", desc: "Visit the control room and collect a club membership form for a 20 taka form fee." },
  { icon: FileCheck, title: "Fill & submit", desc: "Fill out the form and submit it back at the control room along with the 200 taka membership fee." },
  { icon: IdCard, title: "Get your slip", desc: "You'll receive a slip as proof of submission — keep it safe, you'll need a photo of it to sign up here." },
  { icon: Clock, title: "ID card later", desc: "ID cards are printed and distributed after the membership deadline closes — there's naturally a short wait, so don't worry if yours isn't ready immediately." },
];

function Actions() {
  return <div className="member-actions">
    <Link href="/register">Sign up as a member <span aria-hidden="true">↗</span></Link>
    <Link href="/login">Member login</Link>
  </div>
}

export default function MembershipPage() {
  return <div className="member-page">
    <section className="member-start">
      <div className="member-row">
        <div>
          <div className="member-kicker">Notre Dame Science Club &nbsp; / &nbsp; Membership</div>
          <h1>Become a<br/><em>member.</em></h1>
          <p>Bring a question to Bangladesh’s oldest college science club. Find people to test it with, build a project together or put your first article in print.</p>
          <Actions/>
        </div>
        <div className="member-orbit" aria-hidden="true" onPointerMove={e=>{
          const el=e.currentTarget
          const rect=el.getBoundingClientRect()
          el.style.setProperty('--rx',(12*(.5-(e.clientY-rect.top)/rect.height))+'deg')
          el.style.setProperty('--ry',(23*((e.clientX-rect.left)/rect.width-.5))+'deg')
        }} onPointerLeave={e=>{e.currentTarget.removeAttribute('style')}}>
          <div className="member-lens"/>
          <div className="member-pass">
            <div className="member-print">
              <svg viewBox="0 0 600 375" fill="none" stroke="currentColor">
                {Array.from({length:62},(_,i)=><ellipse key={i} cx="462" cy="186" rx={155+i*1.75} ry={55+i*.86} transform={'rotate('+i*3+' 462 186)'}/>)}
              </svg>
              <small>Notre Dame College · Dhaka</small>
              <strong>Notre Dame<br/><i>Science Club</i></strong>
              <div><span>Membership</span><span>Est. 1955</span></div>
              <Image alt="" src="/images/cropped-logo.png" width={180} height={180} priority/>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="member-benefits">
      <div className="member-inner">
        <div className="member-kicker">Member benefits</div>
        <h2>Life <em>in the club.</em></h2>
        <div className="member-grid">
          {BENEFITS.map(({icon:Icon,title,desc})=><article key={title}>
            <Icon size={28} strokeWidth={1.4}/><h3>{title}</h3><p>{desc}</p>
          </article>)}
        </div>
      </div>
    </section>
    <section id="process" className="member-process">
      <div className="member-row">
        <div>
          <div className="member-kicker">Joining NDSC</div>
          <h2>Start <em>on campus.</em></h2>
          <p>Membership begins at the college control room. After the first intake deadline, you can still speak directly with the Executive Committee about joining.</p>
          <p>For members and olympiad participants, we verify your <strong>8-digit college roll number</strong> first, then your email.</p>
        </div>
        <ol>
          {STEPS.map(({title,desc},i)=><li key={title}>
            <span>0{i+1}</span><div><h3>{title}</h3><p>{desc}</p></div>
          </li>)}
        </ol>
      </div>
    </section>
    <Divisions join/>
    <div className="member-wing">
      <div><Image alt="" width={52} height={52} src="/images/r&d-icon.svg"/><span>Research &amp; Development <small>R&amp;D · Research wing</small></span></div>
      <Link href="/about">Explore the club ↗</Link>
    </div>
    <section className="member-end">
      <div className="member-inner">
        <h2>Got your <em>slip?</em></h2>
        <p>Upload a photo of it when you sign up. The club will review your account before approval.</p>
        <Actions/>
      </div>
    </section>
  </div>
}
