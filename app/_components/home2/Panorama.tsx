"use client";

import { useEffect, useRef, useState } from "react";

// Sample the equirectangular Cycles render using the direction of each camera ray.
// One triangle, one texture and no animation loop while the visitor is still.
function projector(canvas:HTMLCanvasElement, source:HTMLImageElement) {
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:false});
  if (!gl) return null;
  const program=gl.createProgram()!;
  function stage(type:number,src:string) {
    const shader=gl!.createShader(type)!;
    gl!.shaderSource(shader,src);
    gl!.compileShader(shader);
    gl!.attachShader(program,shader);
    gl!.deleteShader(shader);
  }
  stage(gl.VERTEX_SHADER,`#version 300 es
  out vec2 uv;
  void main(){
    uv=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
    gl_Position=vec4(uv,0.,1.);
  }`);
  stage(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec2 uv;
  uniform sampler2D pano;
  uniform float elevated;
  uniform vec4 camera;
  out vec4 color;
  void main() {
    vec3 d=normalize(vec3(uv.x*camera.z*camera.w,uv.y*camera.w,1.));
    float c=cos(camera.y), s=sin(camera.y);
    d.yz=mat2(c,-s,s,c)*d.yz;
    float longitude=atan(d.x,d.z)+camera.x;
    vec2 tex=vec2(0.5+longitude/6.2831853,0.5-asin(clamp(d.y,-1.,1.))/3.14159265);
    color=texture(pano,tex);
    // Soften the distant edge of the city model from the two aerial cameras.
    float haze=elevated*smoothstep(-.37,.035,d.y);
    color.rgb=mix(color.rgb,vec3(.83,.862,.89),haze*.94);
  }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
  gl.useProgram(program);
  gl.uniform1f(gl.getUniformLocation(program,"elevated"), Number(source.dataset.elevated));
  const loc=gl.getUniformLocation(program,"camera");
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(tex);gl.deleteProgram(program);return null}
  return {
    paint(yaw:number,pitch:number,zoom:number) {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio,1.5,2160/w);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform4f(loc,yaw,pitch,w/h,Math.min(1.05,1.45*h/w)/zoom);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    destroy(){gl.deleteTexture(tex); gl.deleteProgram(program)}
  };
}

export default function Panorama({src,backup,angle,label}:{src:string;backup:string;angle:number;label:string}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const fallback=useRef<HTMLDivElement>(null);
  const draw=useRef<(x:number,y:number,scale?:number,reset?:boolean)=>void>(()=>{});
  const [notice,setNotice]=useState("Loading panorama…");
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const el=canvas.current!;
    const io=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){setVisible(true);io.disconnect()}
    },{rootMargin:"480px"});
    io.observe(el);
    return ()=>io.disconnect();
  },[]);
  useEffect(()=>{
    if(!visible)return;
    const el=canvas.current!, plane=fallback.current!;
    let active=true, gpu:ReturnType<typeof projector>=null, frame=0;
    const img=new Image();
    img.dataset.elevated=angle<-.3 && src===backup ? "1":"0";
    let yaw=0,pitch=angle,zoom=1;
    const clamp=(v:number,max:number)=>Math.max(-max,Math.min(max,v));
    const paint=()=>{
      frame=0;
      if(gpu)gpu.paint(yaw,pitch,zoom);
      else {
        const height=Math.max(el.clientHeight*1.45,el.clientWidth*.7)*zoom;
        plane.style.backgroundSize="auto "+height+"px";
        plane.style.backgroundPosition="calc(50% + "+(-yaw*height/Math.PI)+"px) "+(50-clamp(pitch*65,50))+"%";
      }
    };
    draw.current=(x,y,s=0,reset=false)=>{
      if(reset){yaw=0;pitch=angle;zoom=1}
      else {yaw+=x/zoom;pitch=clamp(pitch+y/zoom,1.35);zoom=Math.min(2.3,Math.max(.7,zoom+s))}
      if(!frame)frame=requestAnimationFrame(paint);
    };
    const resize=new ResizeObserver(paint);
    resize.observe(el);
    function flat(){
      el.style.opacity="0";
      plane.style.backgroundImage='url("'+img.src+'")';
      setNotice("Panoramic strip · drag to turn");
      paint();
    }
    function lost(e:Event){e.preventDefault();gpu=null;flat()}
    el.addEventListener("webglcontextlost",lost);
    plane.style.backgroundImage="none";
    el.style.opacity="0";
    setNotice("Loading panorama…");
    img.onload=()=>{
      if(!active)return;
      try{gpu=projector(el,img)}catch{gpu=null}
      if(!gpu){flat();return}
      paint();
      el.style.opacity="1";
      setNotice("Drag to look around");
    };
    let retried=false;
    img.onerror=()=>{
      if(!active)return;
      if(!retried && src!==backup){retried=true;img.src=backup}
      else setNotice("Panorama unavailable. Select another stop.");
    };
    img.crossOrigin="anonymous";
    img.src=src;
    return ()=>{active=false;cancelAnimationFrame(frame);resize.disconnect();gpu?.destroy();el.removeEventListener("webglcontextlost",lost)};
  },[angle,src,backup,visible]);
  const pointer=useRef<[number,number] | null>(null);
  return <>
    <div ref={fallback} className="tour-plane"/>
    <canvas ref={canvas} className="tour-canvas" role="img" tabIndex={0} aria-label={label+". Arrow keys rotate the view. Plus and minus zoom."}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointer.current=[e.clientX,e.clientY]}}
      onLostPointerCapture={()=>pointer.current=null}
      onPointerMove={e=>{
        if(!pointer.current || !e.currentTarget.hasPointerCapture(e.pointerId))return;
        const [x,y]=pointer.current;pointer.current=[e.clientX,e.clientY];
        draw.current((x-e.clientX)*.0045,(e.clientY-y)*.0045);
      }}
      onKeyDown={e=>{
        const keys:Record<string,[number,number,number]>={ArrowLeft:[-.16,0,0],ArrowRight:[.16,0,0],ArrowUp:[0,.13,0],ArrowDown:[0,-.13,0],"+":[0,0,.15],"-":[0,0,-.15]};
        if(keys[e.key]){e.preventDefault();draw.current(...keys[e.key])}
      }}/>
    <div className="tour-zoom">
      <button aria-label="Zoom in" onClick={()=>draw.current(0,0,.2)}>+</button>
      <button aria-label="Zoom out" onClick={()=>draw.current(0,0,-.2)}>−</button>
      <button aria-label="Reset camera" onClick={()=>draw.current(0,0,0,true)}>↺</button>
    </div>
    <span className="tour-hint">{notice}</span>
  </>
}
