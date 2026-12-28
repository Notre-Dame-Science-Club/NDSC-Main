const mix = (x, y, t) => x + (y - x) * t,
  pct = (x, a, b) => {
    const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };
// Six scientific line studies share a grid. Each point retains its address as the surface changes.
function shape6(kind, i, j, phase) {
  const sn = Math.sin,
    cs = Math.cos,
    pi = Math.PI,
    a = pi * 2 * j,
    v = i * 2 - 1;
  if (kind === 0) {
    const u = 2 * pi * i,
      f = .48 + Math.sin(3 * u + phase * .54) * .37;
    let r = .64 + .24 * cs(a),
      t = .44 * sn(a);
    return [r * cs(u) - t * sn(u) * f, r * sn(u) + t * cs(u) * f, .48 * sn(a) + .14 * cs(3 * u + phase * .54)];
  }
  if (kind === 1) {
    let u = pi * 2 * i,
      t = v * 0 + 2 * j - 1,
      w = u + .84 * t,
      r = .365 + .34 * t * t;
    return [r * cs(w), .74 * t, r * sn(w)];
  }
  if (kind === 2) {
    const u = (j - .5) * 1.84,
      b = (i - .5) * 2.52 + .09 * sn(phase * 1.32 + 3 * i);
    return [.74 * sn(b + u * .25) * (.94 + .16 * cs(3 * u)), .69 * u + .23 * cs(b * 2 + u * 1.55), .86 * cs(b + u * .25) - .59 + u * .16];
  }
  if (kind === 3) {
    const b = 2 * pi * i,
      t = (j - .5) * 1.76,
      r = .215 + .086 * cs(7 * t + phase);
    return [t, .31 * sn(t * 4 + phase) + r * cs(b), .29 * cs(t * 4 + phase) + r * sn(b)];
  }
  if (kind === 4) {
    const b = pi * 2 * i,
      L = (j - .5) * 2,
      r = .64 / Math.max(Math.abs(cs(b)), Math.abs(sn(b))),
      u = b + .24 * sn(2.55 * L + phase);
    return [r * cs(u), .626 * L, r * sn(u)];
  }
  const b = 2 * pi * i,
    t = a * 2,
    r = .486 + .273 * cs(3 * a) + .13 * cs(b);
  return [r * cs(t), r * sn(t), .32 * sn(3 * a) + .13 * sn(b)];
}
export function project6(adv, time, px, py, compact, fn, detail = 62) {
  let from = Math.floor(adv),
    into = Math.min(from + 1, 5),
    frac = pct(adv - from, .08, .92);
  const tilts = [.86, .27, -.11, .3, .48, .17],
    turns = [.2, .33, -.6, -.16, .72, .1],
    slopes = [-.48, -.38, .17, -.36, .08, .24];
  const interp = v => mix(v[from], v[into], frac);
  const A = interp(tilts) + Math.sin(time * .62) * .175 + py * .52,
    B = interp(turns) + Math.cos(time * .51) * .29 + px * .52,
    C = interp(slopes) + Math.sin(time * .5) * .12 + Math.sin(frac * Math.PI) * .48;
  const co = Math.cos,
    si = Math.sin,
    ca = co(A),
    sa = si(A),
    cb = co(B),
    sb = si(B),
    cc = co(C),
    sc = si(C);
  const rows = compact ? 8 : detail,
    cols = compact ? 46 : 108;
  for (let m = 0; m < rows; m++) {
    let avg = 0,
      line = [];
    for (let k = 0; k <= cols; k++) {
      const q = shape6(from, m / (rows - 1), k / cols, time);
      if (frac) {
        let q2 = shape6(into, m / (rows - 1), k / cols, time);
        for (let l = 0; l < 3; l++) q[l] = mix(q[l], q2[l], frac);
      }
      const x = cb * q[0] + sb * q[2],
        z = cb * q[2] - sb * q[0],
        y = ca * q[1] - sa * z,
        h = ca * z + sa * q[1];
      const d = 221 / (1 - .136 * h);
      line.push((x * cc - y * sc) * d, (y * cc + x * sc) * d);
      avg += h;
    }
    fn(line, avg / (cols + 1), m);
  }
}
