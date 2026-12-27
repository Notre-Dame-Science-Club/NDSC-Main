"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Download, Maximize2 } from "lucide-react";
import ReadingRoom from "@/components/layout/ReadingRoom";
import PdfViewer from "./PdfViewer";
import Book3D from "./Book3D";
import "./press.css";

type Publication = {
  id: string;
  title: string;
  description: string;
  category: string;
  published_year: number;
  cover_image_url: string;
  pdf_url: string;
  flipbook_url?: string | null;
};

const standard: Record<string, [string,string]> = {
  annual_magazine: ["Audri", "Annual publication"],
  wall_magazine: ["Wall Magazine","Club publication"],
  trimatrik: ["Trimatrik","3D wall magazine"],
  abhishkar: ["Abhishkar Focus","Focus publication"]
};
function label(key: string): [string,string] {
  return Object.hasOwn(standard,key) ? standard[key] :
    [key.replace(/_/g," ").trim().replace(/\b\w/g, c=>c.toUpperCase()) || "Publication","Publication"];
}
type View = { item: Publication; mode:"picture" | "reader" | "pdf" };
type Open = (view:View)=>void;
const readable = (item:Publication)=>!!(item.flipbook_url || item.pdf_url);

function Tools({item,open}:{item:Publication;open:Open}) {
  return <div className="press-tools">
    {readable(item) && <button className="press-read" onClick={()=>open({item,mode:"reader"})}><BookOpen size={16}/> Read online</button>}
    {item.pdf_url && <a href={item.pdf_url} download target="_blank" rel="noopener noreferrer"><Download size={16}/> Download</a>}
    {item.cover_image_url && <button onClick={()=>open({item,mode:"picture"})}><Maximize2 size={15}/> Enlarge</button>}
  </div>;
}

function Print({item,open}:{item:Publication;open:Open}) {
  const [failed,fail] = useState(false);
  if(!item.cover_image_url || failed) return <div className="press-missing"><span>{item.title}</span></div>;
  return <button className="press-print" aria-label={"Enlarge "+item.title} onClick={()=>open({item,mode:"picture"})}>
    <img loading="lazy" decoding="async" alt={item.title} src={item.cover_image_url} onError={()=>fail(true)}/>
  </button>;
}

function Shelf({items,open}:{items:Publication[];open:Open}) {
  return <div className="press-shelf">
    {items.map(item=><article key={item.id}>
      <Print item={item} open={open}/>
      <div className="press-stamp">{item.published_year}</div>
      <h3>{item.title}</h3>
      {item.description && <details className="press-notes"><summary>About this edition</summary><p>{item.description}</p></details>}
      <Tools item={item} open={open}/>
    </article>)}
  </div>;
}

function Empty({name}:{name:string}) {
  return <p className="press-empty">No editions of {name} have been published yet.</p>;
}

export default function Press({category}:{category?:string}) {
  const [items,setItems] = useState<Publication[]>([]);
  const [state,setState] = useState<"loading"|"ready"|"error">("loading");
  const [view,open] = useState<View|null>(null);
  const [request,retry] = useState(0);
  useEffect(()=>{
    const stop = new AbortController();
    setState("loading");
    open(null);
    fetch("/api/publications"+(category?"?category="+encodeURIComponent(category):""),{signal:stop.signal})
      .then(async r=>{
        const data=await r.json();
        if(!r.ok || !Array.isArray(data)) throw Error("Cannot load editions");
        if(!stop.signal.aborted){setItems(data);setState("ready");}
      }).catch(()=>{if(!stop.signal.aborted)setState("error")});
    return ()=>stop.abort();
  },[category,request]);

  const [annual,...older] = items.filter(i=>i.category==="annual_magazine");
  const categories=Array.from(new Set([...Object.keys(standard),...items.map(i=>i.category).filter(Boolean)]));
  if(state!=="ready")return <div className="press press-status" role="status">
    {state==="loading" ? "Opening the collection…" :
      <div>Could not load the publications. <button onClick={()=>retry(n=>n+1)}>Try again</button></div>}
  </div>;

  return <div className="press">
    {view && <ReadingRoom title={view.item.title} dismiss={()=>open(null)}
      picture={view.mode==="picture"?view.item.cover_image_url:undefined}
      tools={<>
        {view.mode==="picture" && readable(view.item) && <button aria-label="Read online" onClick={()=>open({...view,mode:"reader"})}><BookOpen/></button>}
        {view.mode!=="picture" && view.item.pdf_url && view.item.flipbook_url &&
          <button className="press-format" onClick={()=>open({...view,mode:view.mode==="reader"?"pdf":"reader"})}>
            {view.mode==="reader"?"PDF view":"Flipbook"}
          </button>}
        {view.item.pdf_url && <a href={view.item.pdf_url} download target="_blank" rel="noopener noreferrer"><Download/> Download</a>}
      </>}>
      {view.mode!=="picture" && <PdfViewer url={view.item.pdf_url} flipbookUrl={view.mode==="reader" ? view.item.flipbook_url : null}/>}
    </ReadingRoom>}

    {category ? <div className="press-archive">
      <div className="press-wrap">
        <Link href="/publication">← All publications</Link>
        <div className="press-stamp">The archive &nbsp; / &nbsp; {items.length} {items.length===1?"edition":"editions"}</div>
        <h1>{label(category)[0]}</h1>
        {items.length?<Shelf items={items} open={open}/>:<Empty name={label(category)[0]}/>}
      </div>
    </div> : <>
      <section className="press-feature" id="annual_magazine">
        <div className="press-wrap">
          <div className="press-byline">
            <div className="press-stamp">Notre Dame Science Club &nbsp; / &nbsp; Publications</div>
            <h1>Audri<em lang="bn">অদ্রি</em></h1>
            <div className="press-date">Annual publication {annual?.published_year && <span>· &nbsp; {annual.published_year}</span>}</div>
          </div>
          {annual && <div className="press-object">
            <Book3D coverImageUrl={annual.cover_image_url} title={annual.title}
              onClick={readable(annual)||annual.cover_image_url?()=>open({item:annual,mode:readable(annual)?"reader":"picture"}):undefined}/>
          </div>}
          <div className="press-intro">
            {annual ? <>
              <h2>{annual.title}</h2>
              {annual.description && <p>{annual.description}</p>}
              <Tools item={annual} open={open}/>
            </> : <Empty name="Audri"/>}
          </div>
        </div>
      </section>

      <nav className="press-index" aria-label="Publication categories">
        {categories.map((key,i)=><a key={key} href={"#"+(i?key:"editions")}><small>{String(i+1).padStart(2,"0")}</small>{label(key)[0]}</a>)}
      </nav>
      <section className="press-past" id="editions">
        <div className="press-wrap">
          <div className="press-stamp">Audri &nbsp; / &nbsp; The archive</div>
          <div className="press-heading">
            <h2>Previous <em>editions</em></h2>
            <Link href="/publication/annual_magazine">All editions <ArrowUpRight size={17}/></Link>
          </div>
          {older.length ? <Shelf items={older} open={open}/> : <p>Earlier editions will appear here.</p>}
        </div>
      </section>
      {categories.slice(1).map((key,i)=>{
        const [title,subtitle]=label(key);
        const item=items.find(p=>p.category===key);
        return <section className="press-project" data-ink={i%3} key={key} id={key}>
          <div className="press-wrap">
            <div className="press-stamp">{String(i+2).padStart(2,"0")} &nbsp; / &nbsp; {subtitle}</div>
            <div className="press-heading">
              <h2>{title}</h2>
              <Link href={"/publication/"+encodeURIComponent(key)}>View previous <ArrowUpRight size={17}/></Link>
            </div>
            {item ? <div className="press-exhibit">
              <Print key={item.id} item={item} open={open}/>
              <div>
                <div className="press-stamp">Published &nbsp; / &nbsp; {item.published_year}</div>
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                <Tools item={item} open={open}/>
              </div>
            </div>:<Empty name={title}/>}
          </div>
        </section>;
      })}
    </>}
  </div>;
}
