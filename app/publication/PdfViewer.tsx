"use client";

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import './reader.css'

type Engine = typeof import('pdfjs-dist')
let engine:Promise<Engine>|undefined
function loadEngine(){
  if(!engine) engine = new Promise<Engine>((resolve,reject)=>{
    const script=document.createElement('script')
    script.type='module'
    script.src='/ndsc-reader.mjs'
    const fail=()=>{ engine=undefined; script.remove(); reject(new Error('Reader unavailable')) }
    script.onerror=fail
    script.onload=()=>{
      const api=(window as Window & {ndscPDF?:Engine}).ndscPDF
      if(api) resolve(api)
      else fail()
    }
    document.head.appendChild(script)
  })
  return engine
}

type Props={url:string; id:string; flipbookUrl?:string|null; calendar:boolean}
export default function PdfViewer(props:Props){
  if(props.flipbookUrl) return <iframe title="Flipbook" allowFullScreen allow="clipboard-write" src={props.flipbookUrl}/>
  if(!props.url) return <p>This issue has no file attached yet.</p>
  return <Reader key={props.url} {...props}/>
}

function Reader({id,url,calendar}:Props) {
  const [doc,setDoc]=useState<PDFDocumentProxy>()
  const [number,go]=useState(1)
  const [zoom,setZoom]=useState(1)
  const [busy,loading]=useState(true)
  const [error,fail]=useState(false)
  const viewport=useRef<HTMLDivElement>(null)
  const stack=useRef<HTMLDivElement>(null)
  const start=useRef([0,0])
  const count=doc?.numPages || 1

  useEffect(()=>{
    let stopped=false
    let task:ReturnType<Engine['getDocument']>|undefined
    async function open(){
      const api=await loadEngine()
      if(stopped) return
      const root='/pdfjs-5.4.624/'
      const proxy='/api/publications/file?id='+encodeURIComponent(id)
      const sources=url.startsWith('https://uploads.ndscbd.net/')?[proxy,url]:[url]
      for(const source of sources){
        if(stopped) return
        try {
          task=api.getDocument({url:source, isEvalSupported:false, cMapUrl:root+'cmaps/', cMapPacked:true,
            wasmUrl:root+'wasm/',standardFontDataUrl:root+'standard_fonts/',rangeChunkSize:524288})
          const pdf=await task.promise
          if(!stopped) setDoc(pdf)
          return
        } catch {
          void task?.destroy().catch(()=>{})
          task=undefined
        }
      }
      if(!stopped) fail(true)
    }
    open().catch(()=>{if(!stopped)fail(true)})
    return ()=>{stopped=true;void task?.destroy().catch(()=>{})}
  },[url,id])

  useEffect(()=>{
    if(!doc) return
    const pdf=doc
    let stopped=false
    let cancel:(()=>void)|undefined
    const box=stack.current!
    const frame=viewport.current!
    async function display(){
      loading(true)
      const page=await pdf.getPage(number)
      if(stopped) return
      const size=page.getViewport({scale:1})
      const ratio=size.width/size.height
      const scale=Math.min(3600/Math.max(size.width,size.height),
        Math.max(1900,Math.max(frame.clientWidth,frame.clientHeight)*Math.min(2,devicePixelRatio)*1.4)/Math.max(size.width,size.height))
      const view=page.getViewport({scale})
      const next=document.createElement('canvas')
      next.width=Math.ceil(view.width)
      next.height=Math.ceil(view.height)
      next.dataset.page=String(number)
      next.setAttribute('aria-label','Page '+number+' of '+pdf.numPages)
      const task=page.render({canvas:next,canvasContext:next.getContext('2d')!,viewport:view})
      cancel=()=>task.cancel()
      await task.promise
      page.cleanup()
      if(stopped) return
      const old=box.querySelector('canvas')
      box.style.setProperty('--ratio',String(ratio))
      frame.scrollTo(0,0)
      if(old && old.dataset.page!==next.dataset.page && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        const forward=Number(old.dataset.page)<number
        const leaf=forward?old:next
        box.replaceChildren(forward?next:old,leaf)
        const turn=calendar?'rotateX':'rotateY'
        const animation=leaf.animate([
          {transform:turn+'(0deg)',filter:'brightness(1)',offset:0},
          {transform:turn+'('+(calendar?36:-36)+'deg)',filter:'brightness(1.18)',offset:.4},
          {transform:turn+'('+(calendar?94:-94)+'deg)',filter:'brightness(.6)',offset:1}
        ],{duration:calendar?670:540, direction:forward?'normal':'reverse',easing:'cubic-bezier(.25,.66,.33,1)',fill:'both'})
        cancel=()=>{animation.cancel();box.replaceChildren(old)}
        await animation.finished
        if(stopped) return
        box.replaceChildren(next)
        animation.cancel()
      } else box.replaceChildren(next)
      cancel=undefined
      loading(false)
    }
    display().catch(()=>{if(!stopped) fail(true)})
    return ()=>{stopped=true;cancel?.()}
  },[doc,number,calendar])

  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return
      const step=['ArrowRight','PageDown'].includes(e.key)?1:['ArrowLeft','PageUp'].includes(e.key)?-1:0
      if(step && !busy){e.preventDefault();go(n=>Math.max(1,Math.min(count,n+step)))}
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[count,busy])

  return <div className={'leaf-reader'+(calendar?' leaf-bound':'')}>
    {error ? <div className="leaf-error">Unable to render this edition. <a href={url} target="_blank" rel="noreferrer">Open original PDF</a></div> : <>
      <div ref={viewport} className="leaf-viewport" aria-busy={busy}
        onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
        onTouchEnd={e=>{
          if(busy || zoom!==1 || e.touches.length) return
          const dx=start.current[0]-e.changedTouches[0].clientX
          const dy=start.current[1]-e.changedTouches[0].clientY
          const delta=calendar && Math.abs(dy)>Math.abs(dx)?dy:dx
          if(Math.abs(delta)>48)go(n=>Math.max(1,Math.min(count,n+Math.sign(delta))))
        }}>
        {busy && <span className="leaf-feedback" role="status">{doc?'Page '+number:'Opening PDF…'}</span>}
        <div className="leaf-frame" style={{'--zoom':zoom} as CSSProperties}>
          <div className="leaf-stack" ref={stack}/>
        </div>
      </div>
      <div className="leaf-bar">
        <button aria-label="Previous page" disabled={busy||number===1} onClick={()=>go(number-1)}><ChevronLeft size={18}/></button>
        <output aria-live="polite">{number} / {doc?count:'…'}</output>
        <button aria-label="Next page" disabled={busy||number===count} onClick={()=>go(number+1)}><ChevronRight size={18}/></button>
        <input type="range" aria-label="Go to page" min="1" max={count} step="1" value={number} disabled={!doc} onChange={e=>go(+e.target.value)}/>
        <button aria-label="Zoom out" disabled={zoom===1} onClick={()=>setZoom(zoom-.5)}><Minus size={17}/></button>
        <button aria-label="Zoom in" disabled={zoom===4} onClick={()=>setZoom(zoom+.5)}><Plus size={17}/></button>
      </div>
    </>}
  </div>
}
