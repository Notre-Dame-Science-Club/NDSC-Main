import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { disposeScene } from "./dispose";
export function createCampus({
  id,
  put,
  pref,
  mix,
  clamp,
  ease,
  pct,
  signal,
  background = false
}) {
  const D = {};
  let lettering, W, H;
  const pathKeys = [[0, [-77, -127, 98], [5, -27, 8], 50], [.075, [-26, -116, 77], [4, -29, 10], 52], [.15, [21, -90, 60], [2, -27, 10], 54], [.2, [41.84, -68.42, 49], [1, -23, 12], 55], [.28, [33, -39, 36], [1, -13, 11], 60], [.345, [20, -30, 28], [5, -6, 11], 65], [.4, [6.2, -30.55, 14.55], [7, -5, 12.4], 68], [.49, [-2, -26, 7.4], [-3, -5, 9], 71], [.6, [.17, -23.5, 3.11], [-9, -5.3, 7.6], 70], [.661, [13, -24, 2.7], [20, -6, 6], 74], [.711, [28, -26, 2.4], [46, -20, 5], 73], [.774, [42.2, -28.34, 2.1], [60, -28, 5], 71], [.8, [48.1, -28.375, 2.05], [66, -27.4, 5], 73], [.873, [58, -28.5, 2.5], [75, -28, 6], 73], [.89, [27.64, -15, 2.3], [27.65, -4, 3], 71], [.958, [27.61, -6.1, 2.25], [27.62, 4, 2.55], 74], [1, [27.959, -.996, 1.911], [27, 7, 2], 74]];
  const V = a => new THREE.Vector3(a[0], a[2], -a[1]);
  function pose(p) {
    let i = 0;
    while (i < pathKeys.length - 2 && pathKeys[i + 1][0] < p) i++;
    const a = pathKeys[i],
      b = pathKeys[i + 1],
      t = clamp((p - a[0]) / (b[0] - a[0])),
      before = pathKeys[i - 1] || a,
      after = pathKeys[i + 2] || b;
    function curve(k) {
      if (i === 13) return V(t < .5 ? a[k] : b[k]);
      const v0 = V(i === 14 ? a[k] : before[k]),
        v1 = V(a[k]),
        v2 = V(b[k]),
        v3 = V(i === 12 ? b[k] : after[k]);
      return v1.clone().lerp(v2, ease(t)).addScaledVector(v2.clone().sub(v0), .5 * t * (1 - t) * (1 - t)).addScaledVector(v3.sub(v1), -.5 * t * t * (1 - t));
    }
    return [curve(1), curve(2), mix(a[3], b[3], t)];
  }
  async function resource(name) {
    const res = await fetch('/tidal/' + name, {
      signal
    });
    if (!res.ok) throw Error('Missing campus asset: ' + name);
    return res;
  }
  async function unpack(name) {
    const res = await resource(name);
    const data = await res.arrayBuffer();
    if (new Uint8Array(data)[0] !== 31) return data;
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  // Keep procedural detail anchored to the measured model, in metres.
  function campusMaterial() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide });
    mat.onBeforeCompile = shader => {
      const decl = 'varying vec3 realPos; varying float code;\n';
      shader.vertexShader = 'attribute float codeID; ' + decl + shader.vertexShader.replace(
        '#include <project_vertex>', `
        #include <project_vertex>
        vec4 pointOnSite = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pointOnSite=instanceMatrix*pointOnSite;
        #endif
        realPos=(modelMatrix*pointOnSite).xyz;
        code=codeID;
      `);
      shader.fragmentShader = decl + `
        float fleck(vec2 p) {
          vec3 s=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
          s+=dot(s,s.yzx+33.33);
          return fract((s.x+s.y)*s.z);
        }
        float grainAt(vec2 p) {
          vec2 i=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),
                     mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 nw=normalize(cross(dFdx(realPos),dFdy(realPos)));
        vec2 xy=abs(nw.y)>.7 ? realPos.xz : vec2(abs(nw.x)>.5 ? realPos.z : realPos.x,realPos.y);
        float idMat=floor(code+.5);
        float footprint=length(fwidth(xy));
        float closeDetail=1.-smoothstep(.017,.115,footprint);
        float speckle=fleck(floor(xy*112.))-.5;
        float weather=grainAt(xy*1.2)*.65+grainAt(xy*5.9)*.35;
        float chips=grainAt(xy*24.);
        bool glazing=(idMat>=49.&&idMat<=53.)||(idMat>=63.&&idMat<=68.);
        bool leaves=idMat>=32.&&idMat<=45.;
        vec3 eyeDir=normalize(cameraPosition-realPos);
        vec3 reflected=reflect(-eyeDir,nw);
        float grazing=pow(clamp(1.-abs(dot(nw,eyeDir)),0.,1.),4.);
        vec3 bounce=vec3(0.);
        if(idMat==29.||idMat==30.||idMat==24.) {
          vec2 row=xy*vec2(4.05,12.15);
          row.x+=mod(floor(row.y),2.)*.5;
          float fired=fleck(floor(row));
          vec2 gap=abs(fract(row)-.5);
          float seam=smoothstep(.422,.494,max(gap.y,.5-(.5-gap.x)*2.)+.047*(chips-.5));
          diffuseColor.rgb*=1.+closeDetail*((fired-.5)*.37+speckle*.18)+.19*(weather-.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.186,.138),seam*.7*closeDetail);
        }else if(idMat==46.||idMat==85.||idMat==69.){
          // Mineral aggregate with wide patches of rain absorption visible from above.
          float wet=grainAt(xy*.16+weather*.42);
          float runoff=grainAt(xy*vec2(.54,2.4)+.38*wet);
          float mottling=.76+.24*wet+.15*weather+.11*runoff;
          diffuseColor.rgb*=mottling+closeDetail*(.36*speckle+.19*(chips-.5));
          diffuseColor.rgb*=mix(vec3(.8,.85,.91),vec3(1.16,1.08,.95),smoothstep(.25,.75,wet));
          bounce=vec3(.059,.073,.092)*grazing*(1.-wet);
        }else if(glazing){
          // Fresnel reflection with a broken treeline and skyline.
          vec2 r=reflected.xz/(.3+abs(reflected.y));
          float leavesAtHorizon=grainAt(r*6.+realPos.xz*.06);
          float horizonHeight=.015+.19*leavesAtHorizon+.045*grainAt(r*27.);
          float skyMask=smoothstep(horizonHeight-.012,horizonHeight+.012,reflected.y+realPos.y*.012);
          vec3 tree=vec3(.025,.054,.028)*(.65+leavesAtHorizon);
          vec3 sky=mix(vec3(.67,.73,.8),vec3(.14,.32,.6),clamp(reflected.y*1.6,0.,1.));
          bounce=mix(tree,sky,skyMask)*(.141+.51*grazing)*(.87+.19*weather);
          diffuseColor.rgb*=.72;
        }else if(leaves){
          float veins=grainAt(realPos.xz*8.1+realPos.y*3.);
          float sunlit=smoothstep(2.,17.,realPos.y);
          diffuseColor.rgb*=mix(vec3(.48,.65,.6),vec3(1.42,1.19,.68),.37*sunlit+.63*veins);
          bounce=vec3(.046,.075,.013)*veins*(.45+sunlit);
        }else if(idMat==0.){
          float bark=grainAt(xy*vec2(35.,3.8)+weather*2.);
          diffuseColor.rgb*=.61+.65*bark+.22*weather+speckle*.24*closeDetail;
        }else if(idMat==57.||idMat==88.||idMat==26.){
          float worn=grainAt(xy*.35+weather*1.4);
          diffuseColor.rgb*=mix(vec3(.67,.8,.65),vec3(1.69,1.36,.85),worn);
          diffuseColor.rgb*=.84+.32*chips+speckle*closeDetail*.64;
          if(idMat!=26.) bounce=vec3(.011,.021,.004)*(.42+worn);
        }else if(idMat==109.||idMat==91.){
          bounce=vec3(.98,.81,.53);
        }else if((idMat>=95.&&idMat<=101.)||idMat==89.||idMat==55.){
          float flute=sin(xy.x*75.4);
          diffuseColor.rgb*=.94+.145*flute*closeDetail+.09*weather;
          bounce=vec3(.135,.16,.2)*(.19+.7*grazing)*(.92+.08*flute);
        }else{
          float damp=1.-smoothstep(.02,1.31,realPos.y+.29*weather);
          float streak=grainAt(xy*vec2(9.,.49)+.33*weather);
          diffuseColor.rgb*=.91+.12*weather+.075*streak-.144*damp+closeDetail*(.096*speckle+.09*(chips-.5));
          if(idMat==25.||idMat==112.||idMat==102.){
            vec2 edges=abs(fract(xy*(idMat==25.?1.37:3.28))-.5);
            diffuseColor.rgb*=1.-.36*closeDetail*smoothstep(.477,.5,max(edges.x,edges.y));
            bounce=vec3(.044,.055,.064)*grazing;
          }
        }
      `).replace('#include <opaque_fragment>', `
        outgoingLight+=bounce;
        #include <opaque_fragment>
      `);
    };
    return mat;
  }
  function signage(g, name, lo, step, xyz) {
    let cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 150;
    const d = cv.getContext('2d');
    d.fillStyle = '#e3d6b2';
    d.fillRect(0, 0, 1024, 150);
    d.font = 'bold 92px "Noto Serif Bengali", serif';
    d.fillStyle = '#142333';
    d.textAlign = 'center';
    d.fillText(name.split('.')[0], 512, 109, 975);
    let uv = [];
    for (let j = 0; j < xyz.length; j += 3) uv.push(Math.abs((name.includes('গাঙ্গুলী') || name.includes('কলেজ') ? 1 : 0) - (xyz[j] - lo[0]) / (65535 * step[0])), (xyz[j + 2] - lo[2]) / (65535 * step[2]));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    let tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshLambertMaterial({
      map: tex,
      side: THREE.DoubleSide
    });
  }
  function assemble(raw, ao, root, material, low = false) {
    let off = 0,
      occ = 0;
    const colors = D.model.colors,
      table = new THREE.Matrix4();
    for (const [name, c, n, lo, step, ms] of D.model.meshes) {
      const packed = new Uint16Array(raw, off, n * 9),
        ids = new Uint8Array(raw, off + n * 18, n),
        architecture = !['05', '06'].includes(c);
      off += n * 19 + n % 2;
      let transforms = ms;
      if (c === '06' && low && ms.length > 1) transforms = ms.filter(m => Math.hypot(m[3], m[7]) < 122);
      if (c === '05' && ms.length > 1) transforms = ms.filter(m => Math.hypot(m[3] - 7, m[7] + 22) < (low ? 73 : 110));
      if (!transforms.length) continue;
      const coords = new Float32Array(n * 9),
        rgb = new Float32Array(n * 9),
        codes = new Uint8Array(n * 3);
      for (let j = 0; j < n * 3; j++) {
        const code = ids[Math.floor(j / 3)],
          col = colors[code],
          a = architecture ? .28 + .72 * ao[occ++] / 255 : 1;
        codes[j] = code;
        for (let k = 0; k < 3; k++) {
          const idx = 3 * j + k;
          coords[idx] = packed[idx] * step[k] + lo[k];
          rgb[idx] = col[k] * a;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(coords, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      geo.setAttribute('codeID', new THREE.BufferAttribute(codes, 1));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      let mat = n === 2 && typeof document !== 'undefined' ? signage(geo, name, lo, step, coords) : material;
      const chunk = c === '05' ? 12 : 20;
      for (let start = 0; start < transforms.length; start += chunk) {
        const batch = transforms.slice(start, start + chunk),
          multi = batch.length > 1;
        let o = multi ? new THREE.InstancedMesh(geo, mat, batch.length) : new THREE.Mesh(geo, mat);
        if (multi) {
          batch.forEach((m, j) => o.setMatrixAt(j, table.set(...m)));
          o.computeBoundingSphere();
        } else {
          o.matrix.set(...batch[0]);
          o.matrixAutoUpdate = false;
        }
        o.castShadow = c !== '06' && (!low || c !== '05' || ids[0] >= 32 && ids[0] <= 45);
        o.receiveShadow = c !== '06' && (!low || c !== '05');
        o.name = name;
        o.userData.category = c;
        root.add(o);
      }
    }
    if (occ !== ao.length || off !== raw.byteLength) throw Error('Campus data length mismatch');
    root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);
  }
  const world = id('world'),
    webgl = id('webgl');
  let renderer,
    camera,
    scene,
    root,
    sun,
    hemi,
    requested = false,
    ready = false,
    dirty = true,
    drawn = -1;
  function addDaylight() {
    // Centre a distant sky on the camera so its apparent direction is continuous
    // from the aerial view down to the path through Benjamin Prangon.
    const uniforms = {
      raySun: {value:new THREE.Vector3()},
      season: {value:0}
    };
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite:false, uniforms,
      vertexShader: `
        varying vec3 aimSky;
        void main(){
          aimSky=position;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position.z=gl_Position.w;
        }
      `,
      fragmentShader: `
        varying vec3 aimSky;
        uniform vec3 raySun;
        uniform float season;
        float atCell(vec2 p){
          vec3 s=fract(p.xyx*vec3(.1017,.1099,.0981));
          s+=dot(s,s.zxy+27.81);
          return fract((s.x+s.y)*s.z);
        }
        float field(vec2 p){
          vec2 i=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(atCell(i),atCell(i+vec2(1.,0.)),f.x),
                     mix(atCell(i+vec2(0.,1.)),atCell(i+1.),f.x),f.y);
        }
        void main(){
          vec3 d=normalize(aimSky);
          float warm=1.-abs(1.-season), overcast=step(1.5,season);
          float alt=max(0.,d.y);
          float towards=clamp(dot(raySun,d),0.,1.);
          vec3 horizon=mix(vec3(.78,.84,.87),vec3(1.,.56,.29),warm);
          vec3 upper=mix(vec3(.073,.227,.47),vec3(.24,.35,.47),overcast);
          vec3 skyCol=mix(horizon,upper,1.-exp(-3.45*alt));
          if(alt>.015){
            vec2 v=d.xz*vec2(1.35,2.9)/(.075+alt);
            float mist=0.,contribution=.54;
            for(int k=0;k<5;k++){
              mist+=field(v)*contribution;
              v=mat2(1.83,.92,-.92,1.83)*v+13.8;
              contribution*=.501;
            }
            float cumulus=smoothstep(.48-.19*overcast,.74,mist);
            vec3 bank=mix(vec3(.93,.94,.98),vec3(.54,.63,.72),cumulus)*mix(vec3(1.),vec3(1.17,.82,.62),warm);
            skyCol=mix(skyCol,bank,cumulus*smoothstep(.015,.21,alt));
          }
          skyCol+=mix(vec3(1.,.917,.74),vec3(1.,.56,.22),warm)*
            (.22*pow(towards,7.)+.46*pow(towards,88.)+2.*pow(towards,2600.))*(1.-.9*overcast);
          gl_FragColor=vec4(skyCol,1.);
          #include <colorspace_fragment>
        }
      `
    });
    const dome=new THREE.Mesh(new THREE.SphereGeometry(340,32,16),material);
    dome.frustumCulled=false;
    dome.renderOrder=90;
    scene.add(dome);
    return uniforms;
  }
  let atmosphere;
  function relight() {
    if (!sun) return;
    const [sunColor, power, sky, amb, x, y, z, air] = [[0xffe2c2, 3.55, 0xd6e6ff, 2.04, -62, 95, 82, 0xd2e1e7], [0xffaf6b, 3.79, 0xc7d9fc, 1.74, -105, 45, 26, 0xf9d5b1], [0xf2f7ff, .72, 0xebf4ff, 3.6, -22, 108, 29, 0xc7d3da]][pref.light] || [];
    sun.color.set(sunColor);
    sun.intensity = power;
    sun.position.set(x, y, z);
    atmosphere.raySun.value.copy(sun.position).sub(sun.target.position).normalize();
    atmosphere.season.value=pref.light;
    hemi.color.set(sky);
    hemi.intensity = amb;
    scene.fog.color.set(air);
    scene.fog.far = [305,280,242][pref.light];
    world.style.background = ['linear-gradient(#619fd5,#f3e9d6 55%,#99997c)', 'linear-gradient(#a5bbdb,#ffd6a6 55%,#b69172)', 'linear-gradient(#aebdce,#e2e7ea 55%,#9da79e)'][pref.light];
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function sizeWorld() {
    if (!renderer || !camera) return;
    let w = world.clientWidth,
      h = world.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2000000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function failTour() {
    ready = false;
    world.classList.add('no3d');
    if(!background) id('sceneWord').classList.add('visible');
  }
  async function setupWorld() {
    if (requested) return;
    requested = true;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true
      });
      renderer.domElement.setAttribute('aria-label', 'Notre Dame College, Dhaka');
      renderer.domElement.onwebglcontextlost = e => {
        e.preventDefault();
        failTour();
      };
      webgl.append(renderer.domElement);
      const small = W < 750 || navigator.hardwareConcurrency < 5;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(58, 1, .065, 520);
      scene.fog = new THREE.Fog(0xd2e1e7, 48, 263);
      hemi = new THREE.HemisphereLight(0xe3efff, 0xb2a291, 2.1);
      scene.add(hemi);
      sun = new THREE.DirectionalLight(0xffedd1, 2.7);
      sun.castShadow = true;
      sun.target.position.set(13, 0, 22);
      const res = small ? 1536 : 3072;
      sun.shadow.mapSize.set(res, res);
      Object.assign(sun.shadow.camera, {
        top: 72,
        bottom: -72,
        left: -79,
        right: 79,
        near: .2,
        far: 260
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = .047;
      sun.shadow.bias = -.00018;
      scene.add(sun, sun.target);
      atmosphere=addDaylight();
      relight();
      sizeWorld();
      const [raw, ao, metadata, font] = await Promise.all([unpack('campus.bin'), unpack('illumination.bin'), resource('meshes.json').then(r => r.json()), background ? null : resource('lettering.json').then(r => r.json()), document.fonts.ready]);
      if (signal.aborted) return;
      D.model = metadata;
      lettering = font;
      root = new THREE.Group();
      scene.add(root);
      assemble(raw, new Uint8Array(ao), root, campusMaterial(), small);
      D.model = null;
      ready = true;
      dirty = true;
      if (!background) buildWords();
    } catch (e) {
      if (!signal.aborted) {
        console.error(e);
        failTour();
      }
    }
  }

  /* Copyright @ 2004 by MAGENTA Ltd. All Rights Reserved.

  Permission is hereby granted, free of charge, to any person obtaining a copy of the fonts accompanying this license ("Fonts") and associated documentation files (the "Font Software"), to reproduce and distribute the Font Software, including without limitation the rights to use, copy, merge, publish, distribute, and/or sell copies of the Font Software, and to permit persons to whom the Font Software is furnished to do so, subject to the following conditions:

  The above copyright and this permission notice shall be included in all copies of one or more of the Font Software typefaces.

  The Font Software may be modified, altered, or added to, and in particular the designs of glyphs or characters in the Fonts may be modified and additional glyphs or characters may be added to the Fonts, only if the fonts are renamed to names not containing the word "MgOpen", or if the modifications are accepted for inclusion in the Font Software itself by the each appointed Administrator.

  This License becomes null and void to the extent applicable to Fonts or Font Software that has been modified and is distributed under the "MgOpen" name.

  The Font Software may be sold as part of a larger software package but no copy of one or more of the Font Software typefaces may be sold by itself.

  THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL MAGENTA OR PERSONS OR BODIES IN CHARGE OF ADMINISTRATION AND MAINTENANCE OF THE FONT SOFTWARE BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.
   */
  function typeface() {
    return new FontLoader().parse(lettering);
  }
  const chapters = [[.045, 46, 'PIONEERS', 'South Asia’s first college science club took shape here in Dhaka.'], [.226, 23, 'AFTER CLASS', 'One early meeting went from a talk on calculus to the mysteries of mould.'], [.415, 10, 'HANDS ON', 'A fire extinguisher became a live demonstration for the club.'], [.61, 7, 'TEAM SPIRIT', 'Gold, Red, Green and Blue carry Notre Dame into the quiz arena.'], [.803, 6, 'REINVENTION', 'When classrooms closed, members took the BrainRain olympiad online.'], [.978, .82, 'NEXT UP', 'The next question could be yours.']];
  let wordIx = -1,
    letters = [];
  function buildWords() {
    const face = typeface(),
      cache = new Map();
    for (const [mark, range, word] of chapters) {
      const rig = new THREE.Group(),
        faceMat = new THREE.MeshStandardMaterial({
          color: 0xfff1d4,
          roughness: .38,
          metalness: .25,
          emissive: 0x756957
        }),
        side = new THREE.MeshStandardMaterial({
          color: 0xbd783a,
          roughness: .32,
          metalness: .47
        });
      let u = 0;
      for (const ch of word) {
        if (ch === ' ') {
          u += .42;
          continue;
        }
        if (!cache.has(ch)) {
          const g = new THREE.ExtrudeGeometry(face.generateShapes(ch, 1), {
            depth: .14,
            bevelThickness: .018,
            bevelSize: .013,
            bevelSegments: 3,
            curveSegments: 8
          });
          g.computeBoundingBox();
          g.center();
          cache.set(ch, g);
        }
        const geom = cache.get(ch),
          size = geom.boundingBox.getSize(new THREE.Vector3()).x;
        let letter = new THREE.Mesh(geom, [faceMat, side]);
        letter.userData.x = u + size * .5;
        u += size + .072;
        letter.castShadow = false;
        rig.add(letter);
      }
      const [v, target] = pose(mark),
        axis = target.sub(v).normalize(),
        center = v.clone().addScaledVector(axis, range);
      rig.position.copy(center);
      rig.lookAt(v);
      rig.rotateY(mark < .5 ? -.135 : .13);
      letters.push({
        rig,
        width: u - .072,
        center
      });
      rig.visible = false;
      scene.add(rig);
    }
    id('sceneWord').classList.remove('visible');
  }
  function storyDraw(p) {
    const stage = p * 5,
      k = Math.min(4, Math.floor(stage)),
      phase = stage - k;
    const idx = clamp(Math.round(stage), 0, 5);
    const at = chapters[idx][0],
      d = stage - idx;
    const motion = pref.motion ? 1 : 0;
    const t = pref.motion ? mix(chapters[k][0], chapters[k + 1][0], ease(phase)) : at;
    if (!background) {
    if (idx !== wordIx) {
      wordIx = idx;
      put('sceneWord', chapters[idx][2]);
      put('storyText', chapters[idx][3]);
    }
    let panel = id('sceneCap');
    panel.style.opacity = 1 - pct(Math.abs(d), .24, .5);
    panel.style.transform = 'translate3d(' + -d * motion * 25 + '%,0,0)';
    id('iris').style.opacity = pct(t, .85, .877) * (1 - pct(t, .895, .92));
    }
    if (!ready || !dirty && Math.abs(drawn - p) < .000025) return;
    const [v, target, fov] = pose(t);
    camera.position.copy(v);
    camera.lookAt(target);
    camera.fov = fov + (camera.aspect < .92 ? 12 : 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    letters.forEach(({
      rig,
      width,
      center
    }, i) => {
      rig.visible = idx === i;
      if (i !== idx) return;
      const depth = chapters[idx][1],
        h = depth * 2 * Math.tan(camera.fov * Math.PI / 360);
      let unit = Math.min(h * .158, h * camera.aspect * (camera.aspect < .92 ? .73 : .64) / width),
        direction = i % 2 ? -1 : 1;
      const aim = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(depth).add(v);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion),
        right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      rig.position.copy(aim).lerp(center, .11).addScaledVector(up, h * .075);
      rig.position.addScaledVector(right, -direction * motion * h * camera.aspect * .26 * d);
      rig.scale.setScalar(unit);
      rig.children.forEach((l, j) => {
        let offset = (j / (rig.children.length - 1) - .5) * .13,
          turn = d < 0 ? -pct(-d, .075 - offset, .49) : pct(d, .075 + offset, .49);
        let a = turn * motion;
        l.position.set(l.userData.x - width / 2 + direction * a * width * .34, a * (i % 3 === 0 ? 4 : -3), Math.abs(a) * 1.2);
        l.rotation.set(a * 1.1, a * direction * .75, 0);
        l.visible = Math.abs(turn) < .97 || !motion;
      });
    });
    renderer.render(scene, camera);
    if(background) webgl.dataset.drawn = "yes";
    drawn = p;
    dirty = false;
  }
  return {
    resize(width, height) {
      W = width;
      H = height;
      sizeWorld();
    },
    start() {
      if (!requested) setupWorld();
    },
    draw: storyDraw,
    relight,
    dispose() {
      disposeScene(scene);
      renderer?.dispose();
      webgl.replaceChildren();
    }
  };
}
