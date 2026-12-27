import * as THREE from "three";
import runs from "./crest-runs.json";
import { accretion, particles, glints } from "./light";
export function createSky({
  id,
  signal,
  $$,
  mix,
  pct,
  fade,
  pref,
  segments
}) {
  let W,
    H,
    cx = 0,
    cy = 0,
    clock = 0,
    first = true;
  const cosmos = id('skybox');
  let space, dustCanvas;
  function spaceStart() {
    let r;
    try {
      r = new THREE.WebGLRenderer({
        alpha: false,
        powerPreference: 'high-performance',
        antialias: false
      });
      const sc = new THREE.Scene(),
        cam = new THREE.PerspectiveCamera(55, 1, .1, 90);
      const u = {
        aim: {
          value: new THREE.Vector2()
        },
        tilt: {
          value: new THREE.Vector2()
        }
      };
      for (const name of ['aspect', 'dia', 'pass', 'age', 'depart', 'velocity', 'pixel', 'density', 'palette']) u[name] = {
        value: 0
      };
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec2 tex;void main(){tex=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: accretion,
        depthTest: false,
        depthWrite: false
      }));
      plane.frustumCulled = false;
      plane.renderOrder = -1;
      sc.add(plane);
      const n = runs.reduce((a, b) => a + b[1] - b[0], 0),
        pos = new Float32Array(n * 3),
        seeds = new Float32Array(n * 2);
      let rand = 26235,
        i = 0;
      const hash = () => (rand = Math.imul(rand, 1664525) + 1013904223 >>> 0) / 4294967296;
      for (const [start, end, y, family] of runs) for (let x = start; x < end; x++, i++) {
        pos[i * 3] = (x - 299.5) / 578;
        pos[i * 3 + 1] = (299.5 - y) / 578;
        pos[i * 3 + 2] = family;
        seeds[i * 2] = hash();
        seeds[i * 2 + 1] = hash();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('seeds', new THREE.BufferAttribute(seeds, 2));
      const glow = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: particles,
        fragmentShader: glints
      }));
      glow.frustumCulled = false;
      glow.renderOrder = 1;
      sc.add(glow);
      cosmos.append(r.domElement);
      space = {
        r,
        sc,
        cam,
        u
      };
      resizeSpace();
      r.domElement.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        space = null;
        r.domElement.hidden = true;
      });
      r.domElement.addEventListener('webglcontextrestored', () => {
        if (signal.aborted) return;
        space = {
          r,
          sc,
          cam,
          u
        };
        r.domElement.hidden = false;
        if (dustCanvas) dustCanvas.hidden = true;
        resizeSpace();
      });
    } catch {
      if (r) {
        r.domElement.hidden = true;
        r.dispose?.();
      }
      space = null;
    }
  }
  let quality = 1,
    elapsed = 0,
    meter = 0,
    prevPass = -1,
    rendered = -1,
    delay = 0;
  function resizeSpace() {
    rendered = -1;
    if (!space) return;
    const {
      r,
      u
    } = space;
    const detail = Math.min(devicePixelRatio, 1.8, Math.sqrt(1570000 / (W * H))) * quality;
    r.setPixelRatio(detail);
    r.setSize(W, H, false);
    u.aspect.value = W / H;
    u.density.value = detail;
    u.pixel.value = H;
  }
  // Simplified drawing for an unavailable or lost WebGL context. No sky photographs.
  function canvasLaunch(pass, ax, ay, dia, out) {
    if (!dustCanvas) {
      dustCanvas = document.createElement('canvas');
      cosmos.append(dustCanvas);
    }
    let res = Math.min(devicePixelRatio, 1.6, 1480 / W);
    dustCanvas.hidden = false;
    if (dustCanvas.width !== Math.floor(W * res) || dustCanvas.height !== Math.floor(H * res)) {
      dustCanvas.width = W * res;
      dustCanvas.height = H * res;
    }
    const ctx = dustCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const tone = pref.palette === 1 ? ['#762d1e','#693c29'] :
      pref.palette === 2 ? ['#143d58','#134754'] : ['#193f61','#692834'];
    for (let i=0; i<2; i++) {
      const x=W*(i ? .84 : .08)+cx*25, y=H*(.42+.092*Math.sin(clock*.08+i*2.));
      const light=ctx.createRadialGradient(x,y,1,x,y,Math.max(W,H)*.53);
      light.addColorStop(0, tone[i]+'b0');
      light.addColorStop(1, tone[i]+'00');
      ctx.fillStyle=light;
      ctx.fillRect(0,0,W,H);
    }
    ctx.save();
    ctx.translate(ax * W, (1 - ay) * H);
    ctx.rotate(-(.15 + cx * .31) * (1 - pct(pass, .7, 2)));
    let r = Math.min(.167 * H, .29 * W),
      t = pct(pass, .2, 1.83),
      pulse = pct(pass, 1.8, 3.5);
    let rim = mix(r, dia * H * .5, t),
      vis = 1 - pct(pass, 3.6, 5.5);
    for (let i = 0; i < 660; i++) {
      let s = Math.sin(i * 77.51),
        k = Math.cos(i * 81.12);
      ctx.fillStyle = 'rgba(244,220,202,' + (.22 + .21 * Math.sin(clock + 4 * i)) + ')';
      ctx.fillRect(W * .78 * s, H * .72 * k, 1.2, 1.2);
    }
    ctx.save();
    ctx.globalAlpha = vis;
    ctx.beginPath();
    ctx.arc(0, 0, rim, 0, 6.284);
    ctx.fillStyle = '#020308';
    ctx.fill();
    for (let j = 0; j < 2; j++) for (let i = 1; i < 270; i++) {
      const f = i / 270,
        rr = rim * (1.13 + f * 3.86),
        theta = clock * (1.2 - 1.1 * f) + i * 33.67;
      ctx.beginPath();
      ctx.lineWidth = .75 + f;
      ctx.strokeStyle = 'rgba(255,' + (111 + 109 * (1 - f)) + ',' + (44 + 121 * (1 - f)) + ',' + (.3 + .18 * Math.sin(i * 123)) * (1 - f) + ')';
      if (j === 0) ctx.ellipse(0, 0, rr, rr * mix(.14 + cy * .16, .97, t), 0, theta, theta + 2.76);else ctx.ellipse(0, 0, rim * (1.16 + 1.68 * f), rim * (1.06 + .63 * f), 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    const size = dia * H / 578 * (1 + .013 * Math.sin(clock));
    ctx.globalAlpha = pulse * (1 - out);
    ctx.scale(size, size);
    for (let j of [0, 2, 1, 3]) {
      const q = pct(pass, 2.73 + [0, .82, .43, 1.32][j], 4.49 + [0, .8, .23, 1.1][j]);
      if (q <= 0) continue;
      ctx.save();
      ctx.globalAlpha = q * (1 - out);
      ctx.rotate((1 - q) * (2 + j + Math.sin(clock * .6)) + .041 * cx + .019 * Math.sin(clock * .67));
      const k = 1 + (1 - q) * 1.4;
      ctx.scale(k, k);
      const ink = ctx.createLinearGradient(-280, 0, 280, 0);
      ink.addColorStop(0, j === 2 ? '#fa572c' : '#ffad58');
      ink.addColorStop(.51 + .44 * Math.sin(clock * .82), '#fff4d5');
      ink.addColorStop(1, j === 2 ? '#ed4818' : '#ffd58a');
      ctx.fillStyle = ink;
      for (const [x, end, y, g] of runs) if (g === j) ctx.fillRect(x - 300, y - 300, end - x, 1.18);
      ctx.restore();
    }
    ctx.restore();
  }
  const slideText = (el, p, dir) => {
    let exit = pct(p, 0, .88),
      inset = pct(-p, .03, .87);
    fade(el, 1 - pct(Math.abs(p), .24, .88));
    el.style.transform = 'translate3d(' + (inset - exit) * dir * 42 + '%,' + (inset + exit) * 26 + '%,0) scale(' + (1 - .13 * inset + .12 * exit) + ')';
  };
  function drawLaunch(p, dt) {
    const pass = Math.min(6.48, p * 6.97),
      phone = W / H <= 1.02;
    const out = pct((scrollY - segments.home.span) / H, 0, .75);
    if (pass === prevPass && rendered === clock && out === delay && !first || document.hidden) return;
    const move = pct(pass, 4.39, 5.82);
    const ax = .5 - (phone ? 0 : .22) * move + cx * mix(.095, .029, move);
    const ay = .5 + (phone ? .126 : .084) * (1 - pct(pass, .06, 1.22)) + (phone ? .175 : 0) * move + cy * mix(-.075, -.024, move);
    const diameter = phone ? Math.min(.38, .745 * W / H) : Math.min(.615, .398 * W / H);
    if (space) {
      const {
        u,
        r,
        cam,
        sc
      } = space;
      if (pref.motion && pass < 4.9 && rendered >= 0) {
        elapsed += dt;
        meter++;
        if (elapsed > 1.1) {
          if (meter / elapsed < 32 && quality > .477) {
            quality = Math.max(.47, quality * (meter / elapsed < 19 ? .66 : .83));
            resizeSpace();
          }
          elapsed = 0;
          meter = 0;
        }
      }
      if (pass > 5.18 && quality < .83) {
        quality = .83;
        resizeSpace();
      }
      u.age.value = clock * pref.speed;
      u.palette.value = pref.palette;
      u.pass.value = pass;
      u.dia.value = diameter;
      u.depart.value = out;
      u.aim.value.set(ax, ay);
      u.tilt.value.set(cx, cy);
      u.velocity.value = prevPass < 0 ? 0 : Math.min(Math.abs(pass - prevPass) / dt * .37, 1);
      r.render(sc, cam);
    } else canvasLaunch(pass, ax, ay, diameter, out);
    rendered = clock;
    prevPass = pass;
    delay = out;
    let exit = pct(pass, .09, .92);
    fade(id('major'), 1 - exit);
    fade(id('locator'), 1 - exit);
    id('slogan').style.transform = 'translateY(' + 95 * exit + 'px)';
    $$('#nameplate span').forEach((el, i) => el.style.transform = 'translate3d(' + (i ? 1 : -1) * exit * 75 + '%,' + -exit * 80 + '%,0) rotate(' + (i ? 1 : -1) * exit * 7 + 'deg)');
    slideText(id('part2'), (pass - 2.1) * 1.22, -1);
    slideText(id('part3'), Math.min(pass - 5.9, 0) + out, 1);
    id('travel').style.transform = 'scaleX(' + p + ')';
    id('part3').style.pointerEvents = pass > 5.52 ? 'auto' : 'none';
  }
  return {
    resize(width, height) {
      W = width;
      H = height;
      resizeSpace();
    },
    start: spaceStart,
    draw(p, dt, age, x, y, isFirst) {
      cx = x;
      cy = y;
      clock = age;
      first = isFirst;
      drawLaunch(p, dt);
    },
    dispose() {
      if (space) {
        disposeScene(space.sc);
        space.r.dispose();
      }
      cosmos.replaceChildren();
    }
  };
}
import { disposeScene } from "./dispose";
