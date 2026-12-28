"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Observe content as it arrives, including streamed routes, search results and
// changed tabs. The render tree stays intact for selection, deep links and forms.
const legacy = ".reveal, .reveal-mask, .reveal-stagger";
const owned = ".tidal, .nd-interviews, .press-exhibit, .press-heading, .campus-scroll, .programme-item, .ledger-intro, .division-list, .nd-orbit, .reveal-stagger, dialog, [role=dialog], [aria-hidden=true], [contenteditable=true], .react-flow, .katex, .fixed, .sticky, [data-motion=off]";
const groups = [
  ["title", "h1, h2"],
  ["line", ".ledger-kicker, .member-kicker, .press-stamp, .nd-workline, .section-label, .programme-intro>div:first-child, .signature-directory nav h3"],
  ["frame", ".era-print, .press-shelf .press-print, .press-stage>button:not(.press-pin), .session-detail .rounded-2xl>img, .exec-grid>*, .olympiad-entry, .signature-seal img"],
  ["card", ".member-grid article, .member-process li, .member-wing, .ledger-stats>*, .era-steps>*, .nd-admin-directory>a, .grid>.rounded-2xl, .grid>.rounded-xl, .card-hover, .card-lift, .glow-card"],
  ["text", "h3, h4, p, .ledger-sign, .ledger-link, .press-all, .press-tools, .member-actions, .lab-register>a, .member-orbit, .press-index a, .era-options button, .directory-switch button, .exec-years, .programme-nav button, .signature-core strong, .signature-directory li, .signature-colophon, .foot-motto"],
  ["panel", "fieldset, legend, form>div, form>section, .rounded-2xl.border, .rounded-xl.border, .nd-member-head, .nd-admin-link, .nd-admin-title, [role=tablist], [role=tabpanel], table thead, [role=status], [role=alert], .press-status"]
] as const;
const select=groups.map(([,selector])=>selector).join(", ");
const nested=".member-grid article, .member-process li, .member-wing, .olympiad-entry, .ledger-stats>*, .era-steps>*, .exec-grid>*, .ledger-goals li, .nd-admin-directory>a, .signature-colophon, .signature-directory li, .press-tools";
const quietRoutes=/^\/(admin|dashboard|organizer|login|auth|register|reset-password|forgot-password|survey|certificate|delete-account)(\/|$)|\/relay-exam(\/|$)/;

function entrance(kind:string, side:number, quiet:boolean, narrow:boolean):Keyframe[] {
  // Form surfaces keep their normal hit targets even during transitions.
  if(quiet || kind==="panel") {
    return kind==="title" || kind==="line"
      ? [{opacity:.55,translate:"0 9px"},{opacity:1,translate:"0 0"}]
      : [{opacity:.76},{opacity:1}];
  }
  const across = narrow ? 20 : 78;
  switch(kind){
    case "title":return [
      {translate:side*across+"px 24px",opacity:.2,clipPath:"inset(0 -8% 94% -8%)"},
      {translate:"0 0",opacity:1,clipPath:"inset(-30% -8% -30% -8%)"}
    ];
    case "line":return [
      {clipPath:"inset(-10% 100% -10% -4%)",translate:"-14px 0"},
      {clipPath:"inset(-10% -4% -10% -4%)",translate:"0 0"}
    ];
    case "frame":return [
      {clipPath:side===1?"inset(9% 0 0 76%)":"inset(9% 76% 0 0)",scale:".96",translate:"0 34px"},
      {clipPath:"inset(-14%)",scale:"1",translate:"0 0"}
    ];
    case "card":return [
      {translate:"0 36px",opacity:.42,scale:".975"},
      {translate:"0 0",opacity:1,scale:"1"}
    ];
    default:return [
      {opacity:.38,translate:side*(narrow?8:16)+"px 19px"},
      {opacity:1,translate:"0 0"}
    ];
  }
}

export default function ScrollReveal(){
  const path=usePathname();
  useEffect(()=>{
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const narrow=matchMedia("(max-width: 720px)");
    const main=document.getElementById("main-content");
    const footer=document.getElementById("ch-footer");
    const calm=quietRoutes.test(path);
    const motions=new Map<Element,Animation>();
    const kinds=new WeakMap<Element,string>();
    const seen=new WeakSet<Element>();
    const canObserve=typeof IntersectionObserver!=="undefined";
    const observer=canObserve?new IntersectionObserver(entries=>{
      for(const {target, isIntersecting, boundingClientRect:box} of entries){
        const kind=kinds.get(target);
        if(!kind) continue;
        if(!isIntersecting){
          // Another pass down the page can replay public chapters. Never
          // restart a field animation while someone is completing a form.
          if(!calm && box.top>innerHeight && !motions.has(target)) seen.delete(target);
          continue;
        }
        if(kind==="legacy"){
          target.classList.add("visible");
          observer?.unobserve(target);
          continue;
        }
        if(seen.has(target) || !target.isConnected || target.matches(":focus-within"))continue;
        seen.add(target);
        if(reduce.matches || !target.animate || (path==="/" && main?.firstElementChild?.classList.contains("still")))continue;
        const quiet=(calm && !footer?.contains(target)) || Boolean(target.closest("form, [role=tabpanel]"));
        const side=box.left+box.width/2 > innerWidth/2+15 ? 1 : -1;
        const idx=target.matches(":nth-child(4n+1)")?0:target.matches(":nth-child(4n+2)")?1:target.matches(":nth-child(4n+3)")?2:3;
        const stagger=kind==="card" || kind==="frame" || target.matches("li,button,.press-index a,.nd-admin-link");
        const motion=target.animate(entrance(kind,side,quiet,narrow.matches),{
          duration:quiet?360:kind==="frame"?1050:kind==="title"?960:730,
          easing:"cubic-bezier(.18,.76,.24,1)",
          delay:stagger?idx*(quiet?26:68):0,fill:"backwards"
        });
        motions.set(target,motion);
        const clear=()=>{ if(motions.get(target)===motion)motions.delete(target) };
        motion.onfinish=motion.oncancel=clear;
      }
    },{rootMargin:"0px 0px 18px 0px"}):null;
    function watch(el:Element,kind:string){
      if(kinds.has(el))return;
      if(!observer || reduce.matches){
        if(kind==="legacy")el.classList.add("visible");
        return;
      }
      kinds.set(el,kind);
      observer.observe(el);
    }
    function scan(root:Element){
      if(root.matches(".tidal"))return;
      if(root.matches(legacy))watch(root,"legacy");
      root.querySelectorAll(legacy).forEach(el=>watch(el,"legacy"));
      if(reduce.matches || !observer || root.closest(owned))return;
      function register(el:Element){
        if(kinds.has(el) || el.closest(owned) || el.parentElement?.closest(nested))return;
        if(el.matches(".programme-intro h1, .ledger-sheet h2, .nd-olympiads h1, .nd-people-title h1"))return;
        const group=groups.find(([,selector])=>el.matches(selector));
        if(group) watch(el,group[0]);
      }
      if(root.matches(select))register(root);
      root.querySelectorAll(select).forEach(register);
    }
    const roots=[main,footer].filter((node):node is HTMLElement=>!!node);
    const updates=new MutationObserver(changes=>{
      for(const change of changes){
        if(change.target instanceof Element && change.target.closest(".tidal, .react-flow, .katex, dialog"))continue;
        change.addedNodes.forEach(node=>{if(node instanceof HTMLElement)scan(node)});
        change.removedNodes.forEach(node=>{
          if(!(node instanceof HTMLElement) || node.isConnected)return;
          const forget=(el:Element)=>{
            if(!kinds.has(el))return;
            observer?.unobserve(el);
            motions.get(el)?.cancel();
            kinds.delete(el);
          };
          forget(node);
          node.querySelectorAll(select+", "+legacy).forEach(forget);
        });
      }
    });
    function cancel(){motions.forEach(m=>m.cancel());motions.clear()}
    function changeMode(){
      cancel();
      if(reduce.matches)document.querySelectorAll(legacy).forEach(el=>el.classList.add("visible"));
      else roots.forEach(scan);
    }
    const focus=(event:FocusEvent)=>{
      if(event.target instanceof Element){
        const field=event.target;
        motions.forEach((m,el)=>{if(el.contains(field))m.cancel()});
      }
    };
    roots.forEach(root=>{
      scan(root);
      updates.observe(root,{subtree:true,childList:true});
    });
    document.addEventListener("focusin",focus);
    window.addEventListener("beforeprint",cancel);
    reduce.addEventListener("change",changeMode);
    return ()=>{
      observer?.disconnect();updates.disconnect();cancel();
      document.removeEventListener("focusin",focus);
      window.removeEventListener("beforeprint",cancel);
      reduce.removeEventListener("change",changeMode);
    };
  },[path]);
  return null;
}
