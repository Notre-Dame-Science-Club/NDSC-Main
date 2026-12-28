"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Download, Maximize2 } from "lucide-react";
import ReadingRoom from "@/components/layout/ReadingRoom";
import PdfViewer from "./PdfViewer";
import Book3D from "./Book3D";
import { calendarType, categoryName, orderCategories, editionFile, type CategoryOption } from "@/lib/publicationOrder";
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

function titleFor({value,label}:CategoryOption) {
  if(value==="annual_magazine") return "Audri";
  if(value==="trimatrik") return "Trimatrik";
  if(value==="abhishkar") return "Abhishkar Focus";
  if(value==="wall_calender" || value==="wall_calendar") return "Annual Wall Calendar";
  return label || categoryName(value);
}
type View = { item: Publication; mode:"picture" | "reader" | "pdf" };
type Open = (view:View)=>void;
const readable = (item:Publication)=>!!(item.flipbook_url || item.pdf_url);

function Tools({item,open}:{item:Publication;open:Open}) {
  return <div className="press-tools">
    {readable(item) && <button className="press-read" onClick={()=>open({item,mode:"reader"})}><BookOpen size={16}/> {calendarType(item.category)?"Flip calendar":"Read online"}</button>}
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
  const [saved,setSaved] = useState<CategoryOption[]>([]);
  const [state,setState] = useState<"loading"|"ready"|"error">("loading");
  const [view,open] = useState<View|null>(null);
  const [request,retry] = useState(0);
  useEffect(()=>{
    const stop = new AbortController();
    setState("loading");
    open(null);
    const options={signal:stop.signal};
    Promise.all([
      fetch("/api/publications"+(category?"?category="+encodeURIComponent(category):""),options),
      fetch("/api/publications/categories",options).then(r=>r.ok?r.json():[]).catch(()=>[])
    ]).then(async ([r,order])=>{
        const data=await r.json();
        if(!r.ok || !Array.isArray(data)) throw Error("Cannot load editions");
        if(!stop.signal.aborted){
          setItems(data.map((item:Publication)=>({...item,title:calendarType(item.category)?item.title.replace(/Calender/g,"Calendar"):item.title,pdf_url:editionFile(item)})));
          setSaved(Array.isArray(order)?order:[]);
          setState("ready");
        }
      }).catch(()=>{if(!stop.signal.aborted)setState("error")});
    return ()=>stop.abort();
  },[category,request]);

  const categories=orderCategories(saved,items).filter(c=>items.some(i=>i.category===c.value));
  const archiveName=category?titleFor(categories.find(c=>c.value===category)||{value:category,label:categoryName(category)}):"";
  useEffect(()=>{
    if(state==="ready" && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  },[state]);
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
            {view.mode==="reader"?(calendarType(view.item.category)?"Flipbook":"PDF view"):(calendarType(view.item.category)?"Calendar":"Flipbook")}
          </button>}
        {view.item.pdf_url && <a href={view.item.pdf_url} download target="_blank" rel="noopener noreferrer"><Download/> Download</a>}
      </>}>
      {view.mode!=="picture" && <PdfViewer id={view.item.id} calendar={calendarType(view.item.category)} url={view.item.pdf_url}
        flipbookUrl={!view.item.pdf_url || ((view.mode==="reader") !== calendarType(view.item.category)) ? view.item.flipbook_url : null}/>}
    </ReadingRoom>}

    {category ? <div className="press-archive">
      <div className="press-wrap">
        <Link href="/publication">← All publications</Link>
        <div className="press-stamp">The archive &nbsp; / &nbsp; {items.length} {items.length===1?"edition":"editions"}</div>
        <h1>{archiveName}</h1>
        {items.length?<Shelf items={items} open={open}/>:<Empty name={archiveName}/>}
      </div>
    </div> : <>
      <div className="press-library">
        <div className="press-mast">
          <span className="press-stamp">Notre Dame Science Club</span>
          <h1>Publications<span>.</span></h1>
          <nav className="press-index" aria-label="Publication categories">
            {categories.map((c,i)=><a key={c.value} href={"#"+c.value}><small>{String(i+1).padStart(2,"0")}</small>{titleFor(c)}</a>)}
          </nav>
        </div>
        {!categories.length && <p className="press-status">No publications available yet.</p>}
        {categories.map((c,i)=>{
          const key=c.value
          const title=titleFor(c)
          const [item,...older]=items.filter(p=>p.category===key)
          const book=key==='annual_magazine'
          const pin=calendarType(key)
          const show=()=>open({item,mode:readable(item)?"reader":"picture"})
          const subtitle=book?"Annual magazine":pin?"Wall calendar":"Exhibition"
          const exhibit = key==="wall_magazine" ? {ink:"0",label:"Club publication"}
            : key==="trimatrik" ? {ink:"1",label:"3D wall magazine"}
            : /^abh?ish?kar(?:_focus)?$/.test(key) ? {ink:"2",label:"Focus publication"}
            : null
          if(exhibit){
            return <section className="press-project" key={key} id={key} data-ink={exhibit.ink}>
              <div className="press-wrap">
                <div className="press-stamp">{String(i+1).padStart(2,"0")} &nbsp; / &nbsp; {exhibit.label}</div>
                <div className="press-heading">
                  <h2>{title}</h2>
                  <Link href={"/publication/"+encodeURIComponent(key)}>View previous <ArrowUpRight size={17}/></Link>
                </div>
                <div className="press-exhibit">
                  <Print key={item.id} item={item} open={open}/>
                  <div className="exhibit-caption">
                    <div className="press-stamp">Published &nbsp; / &nbsp; {item.published_year}</div>
                    <h3>{item.title}</h3>
                    {item.description && <p>{item.description}</p>}
                    <Tools item={item} open={open}/>
                  </div>
                </div>
              </div>
            </section>
          }
          return <div key={key} id={key} className="press-chapter" data-ink={i%4}>
            <section className="press-plate">
              <div className="press-copy">
                <div className="press-stamp"><b>{String(i+1).padStart(2,"0")}</b> &nbsp; / &nbsp; {subtitle} &nbsp; · &nbsp; Published {item.published_year}</div>
                <h2>{title}</h2>
                {item.title!==title && <h3>{pin && item.title.startsWith(title+" ")?item.title.slice(title.length+1)+" edition":item.title}</h3>}
                {item.description && <p>{item.description}</p>}
                <Tools item={item} open={open}/>
                <Link className="press-all" href={"/publication/"+encodeURIComponent(key)}>All editions <ArrowUpRight size={16}/></Link>
              </div>
              <div className="press-stage">
                <svg viewBox="0 0 600 600" fill="none" stroke="currentColor" aria-hidden="true">
                  {Array.from({length:25},(_,j)=><ellipse key={j} cx="300" cy="300" rx={234+j*1.5} ry={142+j*4} transform={"rotate("+j*4+" 300 300)"}/>)}
                </svg>
                {book ? <Book3D coverImageUrl={item.cover_image_url} title={item.title}
                  onClick={readable(item)||item.cover_image_url?show:undefined}/> :
                  pin && item.cover_image_url ? <button className="press-pin" onClick={show} aria-label={"Open "+item.title}>
                    <img alt={item.title} src={item.cover_image_url}/>
                  </button> : <Print item={item} open={open}/>}
              </div>
            </section>
            {book && older.length>0 && <section className="press-past" id="editions">
              <div className="press-wrap">
                <div className="press-stamp">Audri &nbsp; / &nbsp; The archive</div>
                <h2>Previous <em>editions</em></h2>
                <Shelf items={older} open={open}/>
              </div>
            </section>}
          </div>
        })}
      </div>
    </>}
  </div>;
}
