"use client";
import { useEffect, useState } from "react";
import { defaults, parseDesign, sections, sceneKeys, tourKeys, type Design, type Scene, type Stop } from "@/lib/observatory";
import { safeImageUrl } from "@/lib/safeStyle";
import { uploadAdminFile } from "@/lib/adminUpload";

const endpoint="/api/admin/observatory";

export default function ObservatoryEditor() {
  const [state,setState]=useState<Design>(defaults);
  const [saved,setSaved]=useState<Design|null>(null);
  const [message,setMessage]=useState("Loading design…");
  const [busy,setBusy]=useState(false);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    let active=true;
    fetch(endpoint,{cache:"no-store"}).then(async res=>{
      const data=parseDesign(await res.text());
      if(!res.ok||!data)throw new Error();
      if(active){setState(data);setSaved(data);setMessage("")}
    }).catch(()=>{if(active)setMessage("Unable to load the saved design. Check your admin session and try again.")});
    return()=>{active=false};
  },[reload]);
  function update(part:Partial<Design>){setState(v=>({...v,...part}));setMessage("Unsaved changes")}
  async function save(){
    const body=JSON.stringify(state);
    if(!parseDesign(body)){setMessage("Review the fields. Use unique dates and titles, valid dates (MM-DD) and approved media URLs. Keep at least one section visible.");return}
    setBusy(true);
    try{
      const res=await fetch(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body});
      if(!res.ok)throw new Error();
      setSaved(state);setMessage("Design saved. Open the homepage to see your changes.");
    }catch{setMessage("Save failed. Your edits are still here. Check the admin session and try again.")}
    finally{setBusy(false)}
  }
  const media=(key:Scene|Stop,kind:"scenes"|"panoramas")=>{
    const current=(state[kind] as Record<string,string>)[key]||"";
    function setUrl(value:string){update({[kind]:{...state[kind],[key]:value}})}
    return <div key={key} className="grid gap-2 py-2">
      <label>{key}<input type="text" value={current} placeholder={"/campus/"+key+".webp"} onChange={e=>setUrl(e.target.value)} /></label>
      {current&&!safeImageUrl(current)&&<span role="alert">Use a site path or an approved upload host.</span>}
      <input aria-label={"Upload "+key} type="file" accept="image/jpeg,image/webp,image/png" onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";if(!file)return;
        if(!["image/jpeg","image/webp","image/png"].includes(file.type)||file.size>4*1024*1024){setMessage("Choose a JPG, PNG or WebP under 4 MB.");return}
        setBusy(true);
        try{
          const image=await createImageBitmap(file);const ratio=image.width/image.height;image.close();
          if(kind==="panoramas"&&Math.abs(ratio-2)>.01)throw new Error("Panoramas need a 2:1 equirectangular image.");
          const url=await uploadAdminFile(file,"gallery",pct=>setMessage("Uploading "+Math.round(pct)+"%"));
          if(!safeImageUrl(url))throw new Error("The upload host is not approved.");
          setUrl(url);
        }catch(error){setMessage(error instanceof Error?error.message:"Upload failed.")}
        finally{setBusy(false)}
      }}/>
    </div>
  };
  return <section className="observatory-editor rounded-xl border p-6" style={{background:"var(--bg2)",borderColor:"var(--border)"}}>
    <style>{`.observatory-editor summary{cursor:pointer;padding:16px 0;font-weight:600}
    .observatory-editor details{border-top:1px solid var(--border);padding-bottom:5px}
    .observatory-editor input:not([type=checkbox]),.observatory-editor select{display:block;background:var(--bg2);border:1px solid var(--border);width:100%;border-radius:6px;padding:9px;margin:5px 0 10px;color:var(--white)}
    .observatory-editor input[type=color]{height:45px}.observatory-editor label{display:block;font-size:14px}
    .observatory-editor button{border-radius:8px;padding:8px 12px;border:1px solid var(--border);font-size:13px}
    .observatory-editor button:disabled{opacity:.35}
    .observatory-editor .design-sample{background:#08090b;padding:28px 16px;position:relative;overflow:hidden;isolation:isolate;border-radius:8px;margin:18px 0;color:white;overflow-wrap:anywhere}
    .design-sample img{position:absolute;inset:0;object-fit:cover;width:100%;height:100%;z-index:-1}
    .design-sample strong{display:block;letter-spacing:-.05em;font:500 clamp(26px,5vw,56px)/1.04 Arial;letter-spacing:-.06em;margin-block:16px}
    .design-sample small{font:10px monospace;text-transform:uppercase;letter-spacing:.1em}`}</style>
    <h2 className="text-xl font-bold">Homepage observatory</h2>
    <p className="text-sm mt-2">Preview the opening here. Save design publishes the changes in this section together.</p>
    {!saved?<div>{message} <button onClick={()=>setReload(n=>n+1)}>Retry</button></div>:<>
      <fieldset disabled={busy}>
        <div className="design-sample">
          <img src={safeImageUrl(state.scenes[state.first])||"/campus/"+state.first+".webp"} style={{opacity:1-state.exposure/100}} alt=""/>
          <small>{state.kicker}</small><strong>Notre Dame<br/><span style={{color:state.accent,fontFamily:state.serif?"Georgia":undefined,fontStyle:state.serif?"italic":"normal"}}>Science Club</span></strong>{state.motto}
        </div>
        <details open><summary>Opening and typography</summary>
          <label>Location line<input value={state.kicker} maxLength={54} onChange={e=>update({kicker:e.target.value})}/></label>
          <label>Motto<input value={state.motto} maxLength={90} onChange={e=>update({motto:e.target.value})}/></label>
          <label>Activity button<input value={state.action} maxLength={30} onChange={e=>update({action:e.target.value})}/></label>
          <div className="grid grid-cols-2 gap-3">
            <label>Opening scene<select value={state.first} onChange={e=>update({first:e.target.value as Scene})}>{sceneKeys.map(k=><option key={k}>{k}</option>)}</select></label>
            <label>First tour stop<select value={state.start} onChange={e=>update({start:e.target.value as Stop})}>{tourKeys.map(k=><option key={k}>{k}</option>)}</select></label>
            <label>Title colour<input type="color" value={state.accent} onChange={e=>update({accent:e.target.value})}/></label>
            <label>Image shade · {state.exposure}%<input type="range" min="0" max="65" value={state.exposure} onChange={e=>update({exposure:+e.target.value})}/></label>
          </div>
          <label><input type="checkbox" checked={state.serif} onChange={e=>update({serif:e.target.checked})}/> Italic serif titles</label>
          <label><input type="checkbox" checked={state.motion} onChange={e=>update({motion:e.target.checked})}/> Motion and scroll-guided tour</label>
        </details>
        <details><summary>Club figures</summary>
          {["Years of legacy","Members and alumni","Workshops and sessions","Regional position"].map((name,i)=>
            <label key={name}>{name}<input value={state.stats[i]} maxLength={12} onChange={e=>update({stats:state.stats.map((s,j)=>i===j?e.target.value:s)})}/></label>)}
        </details>
        <details><summary>Section order and visibility</summary>
          {state.order.map((key,i)=><div className="flex items-center gap-2 py-1" key={key}>
            <label className="flex-1"><input type="checkbox" checked={!state.hidden.includes(key)}
              onChange={e=>update({hidden:e.target.checked?state.hidden.filter(k=>k!==key):[...state.hidden,key]})}/> {sections[key]}</label>
            {[-1,1].map(step=><button key={step} type="button" disabled={!state.order[i+step]} aria-label={"Move "+sections[key]+(step<0?" up":" down")}
              onClick={()=>{const order=[...state.order];order.splice(i,1);order.splice(i+step,0,key);update({order})}}>{step<0?"↑":"↓"}</button>)}
          </div>)}
        </details>
        <details><summary>Space images and 360° panoramas</summary>
          <p>Use wide images with the subject on the right. Panoramas need a full 2:1 projection and cross-origin permission if hosted elsewhere. Clear a URL to restore the original.</p>
          {sceneKeys.map(key=>media(key,"scenes"))}
          <h3>Campus panoramas</h3>{tourKeys.map(key=>media(key,"panoramas"))}
        </details>
        <details><summary>Club dates on the science calendar</summary>
          <p>Recurring anniversaries appear under NDSC alongside the historical entries.</p>
          {state.dates.map((day,i)=><fieldset key={i} className="my-3">
            {(["date","title","text"] as const).map((key,j)=><label key={key}>{["Month and day (MM-DD)","Title","Description"][j]}
              <input value={day[key]} maxLength={[5,70,200][j]} onChange={e=>update({dates:state.dates.map((row,n)=>i===n?{...row,[key]:e.target.value}:row)})}/>
            </label>)}
            <button type="button" onClick={()=>update({dates:state.dates.filter((_,n)=>n!==i)})}>Remove date</button>
          </fieldset>)}
          <button type="button" disabled={state.dates.length>=40} onClick={()=>update({dates:[...state.dates,{date:"",title:"",text:""}]})}>Add date</button>
        </details>
        <div className="flex gap-2 mt-4 flex-wrap">
          <button type="button" style={{background:"var(--white)",color:"var(--bg2)"}} onClick={save}>Save design</button>
          <button type="button" onClick={()=>{setState(saved);setMessage("Changes discarded.")}}>Discard edits</button>
          <button type="button" onClick={()=>update(defaults)}>Load defaults</button>
        </div>
      </fieldset>
      <p className="mt-2 text-sm" role="status">{message}</p>
    </>}
  </section>
}
