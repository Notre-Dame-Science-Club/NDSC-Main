// Read the portrait and individual quote words once, then update only visible rows.
export function prepareInterviews(root) {
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n))
  const pct=(x,a,b)=>{
    const t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
  }
  const voiceTiles=Array.from(root.querySelectorAll('.interview'),el=>({
    el,photo:el.querySelector('figure'),img:el.querySelector('img'),
    q:el.querySelector('blockquote'),labels:el.querySelectorAll('blockquote span'),
    cite:el.querySelector('.author')
  }))
  return (H, motion)=>{
    voiceTiles.forEach(({
      el,
      photo,
      img,
      q,
      labels,
      cite
    }, i) => {
      const c = el.getBoundingClientRect();
      if (c.top > H * 1.23 || c.bottom < -H * .22) return;
      const s = photo.getBoundingClientRect(),
        enter = motion ? pct(H - s.top, -30, Math.min(H * .59, s.height * .85)) : 1;
      const t = motion ? clamp((s.top + s.height * .5 - H * .5) / (H + s.height), -.5, .5) : 0;
      const b = q.getBoundingClientRect(),
        pos = motion ? clamp((H * .94 - b.top) / (b.height + H * .14)) : 1;
      photo.style.clipPath = 'inset(' + (1 - enter) * 19 + '% ' + (i ? 0 : 1 - enter) * 78 + '% 0 ' + (i ? 1 - enter : 0) * 78 + '%)';
      img.style.transform = 'translateY(' + -t * 12 + '%) scale(' + (1.125 + (1 - enter) * .24) + ')';
      labels.forEach((e, k) => {
        e.style.opacity = .62 + .38 * pct(pos, k / labels.length * .74 - .05, k / labels.length * .74 + .10);
      });
      cite.style.transform = 'translateY(' + (1 - pct(pos, .4, 1)) * 19 + 'px)';
    });
  }
}
