import { createSky } from "./sky";
import { createCampus } from "./campus";
import { DEPARTMENTS } from "../home2/DepartmentsSection";
import { LEADERS } from "../home2/LeadersSection";
import dates from "./dates.json";
import im from "./images.json";
import glance from "./glance.json";
import { project6 } from "./geometry";
export function mount(host, signal) {
  const D = {
    dates,
    departments: DEPARTMENTS,
    leaders: LEADERS
  };
  const $ = s => host.querySelector(s),
    $$ = s => [...host.querySelectorAll(s)],
    id = k => $("#" + k),
    put = (k, s) => {
      if (id(k).textContent !== String(s)) id(k).textContent = s;
    };
  const mod = (a, b) => (a % b + b) % b,
    clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    mix = (a, b, t) => a + (b - a) * t,
    ease = t => t * t * (3 - 2 * t),
    pct = (x, a, b) => ease(clamp((x - a) / (b - a))),
    pad = n => String(n).padStart(2, '0');
  let W,
    H,
    segments = {},
    clock = 0,
    mx = 0,
    my = 0,
    cx = 0,
    cy = 0,
    progress = {},
    stamp = performance.now(),
    first = true;
  const pref = {
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    light: 0,
    palette: 0,
    speed: 1,
    rate: 1
  };
  let animation = 0;
  const listen = (type, handler) => window.addEventListener(type, handler, {
    signal
  });
  const site = '';
  const originURL = '/activities/';
  function animate(el, frames, ms = 640) {
    if (pref.motion && el.animate) el.animate(frames, {
      duration: ms,
      easing: 'cubic-bezier(.2,.75,.18,1)'
    });
  }
  function pop(el) {
    animate(el, [{
      opacity: 0,
      translate: '0 16px',
      filter: 'blur(4px)'
    }, {
      opacity: 1,
      translate: '0 0',
      filter: 'blur(0px)'
    }], 535);
  }
  function btn(label, action, parent, aria) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = action;
    if (aria) b.setAttribute('aria-label', aria);
    parent.appendChild(b);
    return b;
  }
  function picture(key, alt, parent) {
    let i = new Image();
    i.src = im[key];
    i.alt = alt || '';
    i.decoding = 'async';
    parent.append(i);
    return i;
  }
  function go(k, n = 0, exact = false) {
    const el = id(k),
      s = segments[k],
      top = s ? s.top + n * s.span : el.getBoundingClientRect().top + scrollY + n * (el.offsetHeight - H);
    window.scrollTo({
      top,
      behavior: pref.motion && !exact ? 'smooth' : 'instant'
    });
  }
  function show(k) {
    id(k).showModal();
    id(k).scrollTop = 0;
  }
  $$('.close').forEach(b => b.onclick = () => b.closest('dialog').close());
  host.addEventListener('click', e => {
    let a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    a.closest('dialog')?.close();
    let k = a.hash.slice(1);
    if (a.id === 'launchDown' && scrollY > segments.home.span * .886) go('glance');else if (a.id === 'launchDown') go('home', Math.min(1, (Math.floor(clamp(scrollY / segments.home.span) * 6.97 + .18) + 1) / 6.97));else if (k === 'issue') go('publication');else if (id(k)) go(k);
  }, {
    signal
  });
  $$('a[href^="https:"]').forEach(a => {
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const headlines = glance.map(x => x.title);
  let openPrint = 0;
  function exhibit(i) {
    openPrint = mod(i, 14);
    put('photoName', pad(openPrint + 1) + '   /   ' + headlines[openPrint]);
    const p = id('largePrint');
    p.src = papers[openPrint].img.src;
    p.alt = headlines[openPrint];
    if (!id('printView').open) show('printView');
    pop(p);
  }
  id('printPrev').onclick = () => exhibit(openPrint - 1);
  id('printNext').onclick = () => exhibit(openPrint + 1);
  id('printView').onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      exhibit(openPrint + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
  const papers = $$('#magazine article').map((art, i) => {
    const frame = art.firstElementChild;
    frame.querySelector('button').onclick = () => exhibit(i);
    return {
      art,
      frame,
      img: frame.querySelector('img'),
      copy: art.lastElementChild,
      blades: [...frame.querySelectorAll('.shutter i')],
      stamp: frame.querySelector('.printNumber')
    };
  });
  let desired = 0,
    slide = 0,
    selected = -1,
    cycleAt = 0,
    drag = null,
    swiped = false,
    lastP = 0,
    count = 0,
    slides = [],
    posts = [];
  const urlFor = slug => slug ? originURL + encodeURIComponent(slug) : '/activities';
  function activityPic(container, i) {
    const [title,, src] = posts[i],
      photo = new Image();
    photo.alt = title;
    photo.loading = i < 4 ? 'eager' : 'lazy';
    photo.decoding = 'async';
    photo.onerror = () => {
      photo.onerror = null;
      photo.src = im.crest;
      photo.className = 'fallbackCrest';
    };
    photo.src = src || im.crest;
    if (!src) photo.className = 'fallbackCrest';
    container.append(photo);
  }
  function makeActivity(rows) {
    if (!rows.length) return;
    let old = posts[mod(Math.round(slide), count || 1)]?.[1];
    posts = rows;
    count = rows.length;
    const j = rows.findIndex(d => d[1] === old);
    desired = slide = j >= 0 ? j : 0;
    selected = -1;
    cycleAt = 0;
    id('reel').replaceChildren();
    id('catalog').replaceChildren();
    slides = rows.map(([title, slug], i) => {
      const b = btn('', () => {
        if (swiped) return;
        let d = mod(i - Math.round(slide) + count / 2, count) - count / 2;
        if (Math.abs(d) < .01) {
          selectAct(Math.round(slide));
          go('activities', .92);
        } else selectAct(Math.round(slide) + d);
      }, id('reel'), title);
      b.className = 'shot';
      activityPic(b, i);
      b.insertAdjacentHTML('beforeend', '<b>' + pad(i + 1) + '</b>');
      const a = link(id('catalog'), urlFor(slug));
      activityPic(a, i);
      const t = document.createElement('strong');
      t.textContent = title + ' ↗';
      a.append(t);
      return b;
    });
    caption(desired);
  }
  function caption(i) {
    if (i === selected) return;
    selected = i;
    let [title, slug, url, type, date] = posts[i];
    put('frameTitle', title);
    put('actnum', pad(i + 1) + ' / ' + count);
    put('sidecount', pad(i + 1));
    put('actTitle', title);
    put('actCopy', [type || 'NDSC', date].filter(Boolean).join('   ·   '));
    id('allActs').href = urlFor(slug);
    id('actTitle').style.setProperty('--factor', title.length > 69 ? .52 : title.length > 42 ? .69 : 1);
    pop(id('frameTitle'));
    if (lastP > .4) {
      animate(id('focus'), [{
        opacity: .15,
        translate: '9% 0'
      }, {
        opacity: 1,
        translate: '0 0'
      }], 800);
      animate(slides[i].querySelector('img'), [{
        transform: 'translateX(10%) scale(1.2)',
        opacity: .36
      }, {
        transform: 'translateX(0) scale(1)',
        opacity: 1
      }], 950);
    }
  }
  id('seeGlance').onclick = () => show('activitiesList');
  function selectAct(n) {
    if (!count) return;
    desired = n;
    cycleAt = clock + 3.8;
    if (lastP > .24 || !pref.motion) slide = n;
  }
  $$('[data-go]').forEach(b => b.onclick = () => selectAct(Math.round(slide) + Number(b.dataset.go)));
  id('frameTitle').onclick = id('scrollintro').onclick = () => {
    selectAct(Math.round(slide));
    go('activities', .92);
  };
  id('reel').onpointerdown = e => {
    desired = Math.round(slide);
    drag = {
      x: e.clientX,
      y: e.clientY,
      s: slide
    };
    swiped = false;
    cycleAt = clock + 8;
  };
  listen('pointermove', e => {
    mx = e.clientX / W - .5;
    my = e.clientY / H - .5;
    if (!drag) return;
    let delta = drag.x - e.clientX;
    if (Math.abs(delta) > 10 && Math.abs(delta) > Math.abs(drag.y - e.clientY)) {
      swiped = true;
      if (lastP < .22) slide = drag.s + delta / (W * (W < 760 ? .58 : .245));
    }
  });
  function endDrag(e) {
    if (!drag) return;
    if (swiped) selectAct(lastP > .22 ? Math.round(desired) + Math.sign(drag.x - e.clientX) : Math.round(slide));
    drag = null;
    setTimeout(() => swiped = false, 90);
  }
  listen('pointerup', endDrag);
  listen('pointercancel', endDrag);
  const timeline = [[1958, 'The first group portrait', 0, 28, 'Three years after the first meeting, the club gathered for this 1958 portrait. Audri preserves the photograph alongside the students’ later exhibits.'], [1963, 'A fair on campus', 4, 33, 'The club’s early science fairs gave students a place to show their experiments. Here a student stands beside his apparatus at the 1963 fair.'], [1968, 'Across Dhaka', 1, 28, 'The archive places Notre Dame students at the science fair at Dacca College. Three years later, the Liberation War interrupted club life. Members rebuilt the club after independence.'], [1988, 'Science Week', 5, 35, 'The 12th National Science and Technology Week brought science to a public stage. Audri preserves the opening ceremony and the students’ participation.'], [1996, 'Building in public', 6, 36, 'A banner marks the third National Science Project Workshop. The 1990s also brought general knowledge competitions and a growing tradition of student presentations.'], [2005, 'A golden jubilee', 3, 30, 'The annual science festival began in 2001. Four years later the club turned fifty, with its emblem drawn in icing on the anniversary cake.'], [2015, 'Sixty candles', 8, 39, 'Students and teachers released balloons in the courtyard to mark the club’s sixtieth year. An anniversary magazine collected memories from six decades.'], [2017, 'A campus full of science', 9, 40, 'The annual science festival filled the college grounds. That year students also explored astronomy with Dr. Arshad Momen in A Journey Around the Galaxy.'], [2023, 'A new research wing', 10, 43, 'After the pandemic years of online competitions and Elucidation Hour, students returned to campus. A dedicated Research & Development wing followed in 2023.'], [2025, 'The seventieth year', 11, 44, 'On 18 September, alumni and students celebrated seventy years together. The closing edition of Audri brings the story back to the students who are writing its next chapter.']];
  let eraIndex = -1;
  const prints = timeline.map(([year, title, photo, page], i) => {
    const b = btn('', () => reader(page), id('printstack'), 'Read Audri page ' + page);
    picture('h' + photo, title, b);
    b.style.zIndex = 20 - i;
    btn(year, () => go('history', i / (timeline.length - 1)), id('decades'));
    return b;
  });
  function historyFrame(p) {
    let n = p * (timeline.length - 1),
      idx = Math.round(n);
    if (idx !== eraIndex) {
      eraIndex = idx;
      const [year, title,, page, body] = timeline[idx];
      put('era', year);
      put('eraTitle', title);
      put('eraBody', body);
      put('pagehint', 'Audri  /  ' + year + '  ·  Page ' + page);
      id('readEra').onclick = () => reader(page);
      pop($('.archCopy'));
      pop(id('era'));
      $$('#decades button').forEach((b, i) => b.classList.toggle('on', i === idx));
    }
    prints.forEach((b, i) => {
      const d = i - n,
        t = pct(-d, .08, .9),
        a = clamp(d / 3);
      b.style.visibility = d > 3 || d < -1 ? 'hidden' : 'visible';
      b.style.pointerEvents = i === idx ? 'auto' : 'none';
      b.tabIndex = i === idx ? 0 : -1;
      b.style.opacity = 1 - pct(-d, .55, .95);
      b.style.transform = 'translate(' + (-144 * t + 2 * d) + '%,' + (-26 * t - 3 * a) + '%) rotate(' + ((i % 2 ? 1 : -1) * (2 + 4 * a) - 26 * t) + 'deg) scale(' + (1 - a * .095) + ')';
    });
  }
  let pg = 27;
  const sheet = $('.sheet'),
    pageImg = $('.sheet img');
  function page(n) {
    let old = pg;
    pg = clamp(n, 27, 44);
    pageImg.src = im['p' + pg];
    pageImg.alt = 'Audri 70th anniversary closing edition, page ' + pg;
    put('pageNumber', 'Page ' + pg + '  /  27–44');
    id('pageSlide').value = pg;
    id('prevPage').disabled = pg === 27;
    id('nextPage').disabled = pg === 44;
    sheet.scrollTo(0, 0);
    animate(pageImg, [{
      transform: 'rotateY(' + (old <= pg ? 26 : -26) + 'deg)',
      opacity: .25
    }, {
      transform: 'rotateY(0)',
      opacity: 1
    }], 400);
  }
  function reader(n) {
    sheet.classList.remove('zoom');
    put('zoom', 'Zoom +');
    show('reader');
    page(n);
  }
  $$('[data-read]').forEach(b => b.onclick = () => reader(+b.dataset.read));
  id('prevPage').onclick = () => page(pg - 1);
  id('nextPage').onclick = () => page(pg + 1);
  id('pageSlide').oninput = e => page(+e.target.value);
  id('zoom').onclick = () => {
    let z = sheet.classList.toggle('zoom');
    put('zoom', z ? 'Fit page' : 'Zoom +');
    sheet.scrollTo(0, 0);
  };
  pageImg.onclick = id('zoom').onclick;
  [28, 44, 33].forEach((n, i) => {
    const b = btn('', () => reader(n), id('issue'), 'Audri page ' + n);
    picture('p' + n, '', b).loading = 'lazy';
    b.style.transform = 'rotate(' + [-14, 13, -2][i] + 'deg) translateY(' + [3, 5, -2][i] + '%)';
  });
  const labIdeas = ['Orbital balance', 'Structural geometry', 'Page curvature', 'Wave propagation', 'Network lattice', 'Trefoil knot'];
  const labWork = ['Coordination & outreach', 'Design & experimentation', 'Audri & scientific writing', 'Library, workshop & seminar', 'Digital infrastructure', 'Q-League & competitions'];
  let chosenDept = -1,
    printedAt = -10,
    printedN = -1;
  function jumpLab(i) {
    go('people', .055 + .89 * clamp(i, 0, 5) / 5);
  }
  const deptTiles = D.departments.map((d, i) => {
    const tab = btn('', () => jumpLab(i), id('depts'), d.name);
    let path = '';
    project6(i, 0, 0, 0, true, points => {
      for (let k = 0; k < points.length; k += 2) path += (k ? 'L' : 'M') + Math.round(points[k]) + ' ' + Math.round(points[k + 1]);
    });
    tab.innerHTML = '<svg viewBox="-259 -259 518 518" aria-hidden="true"><path d="' + path + '"/></svg><span>' + d.name + '</span><small class="mono">' + d.n + '</small>';
    tab.onkeydown = e => {
      if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
      e.preventDefault();
      const j = mod(i + (/Left|Up/.test(e.key) ? -1 : 1), 6);
      deptTiles[j].focus({
        preventScroll: true
      });
      jumpLab(j);
    };
    return tab;
  });
  id('prevLab').onclick = () => jumpLab(chosenDept - 1);
  id('nextLab').onclick = () => jumpLab(chosenDept + 1);
  let grab6;
  id('apparatus').onpointerdown = e => {
    grab6 = e.clientX;
  };
  id('apparatus').onpointerup = e => {
    if (grab6 != null && Math.abs(e.clientX - grab6) > 35) jumpLab(chosenDept + Math.sign(grab6 - e.clientX));
    grab6 = null;
  };
  function facultyDraw(p) {
    let advance = clamp((p - .055) / .89) * 5,
      sel = Math.round(advance);
    if (!pref.motion) advance = sel;
    const tick = pref.motion ? clock : 0;
    if (sel !== chosenDept) {
      const d = D.departments[sel],
        dir = chosenDept < sel ? 1 : -1;
      chosenDept = sel;
      put('labFig', 'Fig. ' + d.n + '  /  ' + labIdeas[sel]);
      put('index6', labWork[sel]);
      put('divisionName', d.name);
      put('divisionDesc', d.desc);
      id('prevLab').disabled = !sel;
      id('nextLab').disabled = sel === 5;
      id('lab6').style.setProperty('--labInk', ['#163bc1', '#036362', '#512eac', '#2449c1', '#12587a', '#873430'][sel]);
      deptTiles.forEach((tab, j) => tab.setAttribute('aria-pressed', j === sel));
      for (const [j, key] of ['index6', 'divisionName', 'divisionDesc'].entries()) animate(id(key), [{
        opacity: .05,
        transform: 'translateY(' + dir * 22 + 'px)',
        clipPath: 'inset(0 0 65% 0)'
      }, {
        opacity: 1,
        transform: 'translateY(0)',
        clipPath: 'inset(0)'
      }], 420 + j * 80);
    }
    if (printedN === advance && tick - printedAt >= 0 && tick - printedAt < .028 && !first) return;
    printedAt = tick;
    printedN = advance;
    const canvas = id('specimen'),
      c = canvas.getContext('2d');
    if (!c) return;
    const size = Math.round(Math.min(1500, Math.max(600, canvas.clientWidth * Math.min(2, devicePixelRatio) * 1.25)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    c.setTransform(size / 600, 0, 0, size / 600, size * .5, size * .5);
    c.clearRect(-300, -300, 600, 600);
    const fn = clamp(advance / 5);
    id('labProgress').style.transform = 'scaleX(' + (.12 + .88 * fn) + ')';
    id('plate').style.transform = 'rotate(' + (tick * 2 + fn * 180) + 'deg)';
    c.strokeStyle = c.fillStyle = ['#113dc6', '#006962', '#582bb7', '#2046cb', '#074d83', '#a73a31'][sel];
    c.lineJoin = 'round';
    c.lineCap = 'round';
    let prev;
    project6(advance, tick, cx, cy, false, (points, z, index) => {
      c.globalAlpha = clamp(.65 + z * .55, .2, .95);
      c.lineWidth = 1.04 + clamp(z + .45) * .86;
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let k = 2; k < points.length; k += 2) c.lineTo(points[k], points[k + 1]);
      c.stroke();
      if (sel === 1 || sel === 4) {
        c.globalAlpha = .34;
        c.lineWidth = 1.1;
        c.beginPath();
        if (prev) for (let k = 0; k < points.length; k += sel === 1 ? 12 : 24) {
          c.moveTo(prev[k], prev[k + 1]);
          c.lineTo(points[k], points[k + 1]);
        }
        c.stroke();
      }
      if (sel === 4 && index % 6 === 0) {
        for (let k = 0; k < points.length; k += 24) {
          c.globalAlpha = .86;
          c.beginPath();
          c.arc(points[k], points[k + 1], 2.85, 0, 6.284);
          c.fill();
        }
      }
      prev = points;
    });
  }
  const voiceTiles = D.leaders.map((d, i) => {
    const el = document.createElement('article'),
      photo = document.createElement('figure'),
      words = document.createElement('div');
    el.className = 'interview';
    photo.className = 'interviewPhoto';
    words.className = 'interviewText';
    const img = picture(i ? 'pict0' : 'pict2', d.name, photo);
    img.loading = 'lazy';
    const q = document.createElement('blockquote'),
      parts = d.quote.split(' '),
      labels = [];
    q.setAttribute('aria-label', d.quote);
    for (let k = 0; k < parts.length; k++) {
      const label = document.createElement('span');
      label.setAttribute('aria-hidden', 'true');
      label.textContent = parts[k] + (k === parts.length - 1 ? '' : ' ');
      labels.push(label);
      q.append(label);
    }
    const cite = document.createElement('div');
    cite.className = 'author';
    cite.innerHTML = '<div class="mono">' + d.role + '</div><h4>' + d.name + '</h4><a class="under" href="' + site + d.link + '" target="_blank" rel="noopener">Full message ↗</a>';
    words.append(q, cite);
    el.append(photo, words);
    id('leaders').append(el);
    return {
      el,
      photo,
      img,
      q,
      labels,
      cite
    };
  });
  function interviews() {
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
        enter = pref.motion ? pct(H - s.top, -30, Math.min(H * .59, s.height * .85)) : 1;
      const t = pref.motion ? clamp((s.top + s.height * .5 - H * .5) / (H + s.height), -.5, .5) : 0;
      const b = q.getBoundingClientRect(),
        pos = pref.motion ? clamp((H * .94 - b.top) / (b.height + H * .14)) : 1;
      photo.style.clipPath = 'inset(' + (1 - enter) * 19 + '% ' + (i ? 0 : 1 - enter) * 78 + '% 0 ' + (i ? 1 - enter : 0) * 78 + '%)';
      img.style.transform = 'translateY(' + -t * 12 + '%) scale(' + (1.125 + (1 - enter) * .24) + ')';
      labels.forEach((e, k) => {
        e.style.opacity = .38 + .62 * pct(pos, k / labels.length * .74 - .05, k / labels.length * .74 + .10);
      });
      cite.style.transform = 'translateY(' + (1 - pct(pos, .4, 1)) * 19 + 'px)';
    });
  }
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const opts = (k, list) => list.forEach((v, i) => id(k).add(new Option(v, i)));
  opts('month', ['All months', ...months]);
  const topics = ['All categories', ...new Set(D.dates.map(d => d.group))];
  opts('subject', topics);
  let limit = 6;
  function calendar() {
    const q = id('find').value.toLowerCase().trim(),
      m = +id('month').value,
      t = +id('subject').value,
      rows = D.dates.filter(d => (!m || +d.date.slice(0, 2) === m) && (!t || d.group === topics[t]) && [d.title, d.description, d.year].join(' ').toLowerCase().includes(q));
    put('datesno', rows.length + ' dates');
    id('entries').innerHTML = rows.slice(0, limit).map(d => '<details><summary><time class="mono">' + d.date.slice(-2) + ' ' + months[+d.date.slice(0, 2) - 1].slice(0, 3) + ' ' + (d.year || '') + '</time>' + d.title + '</summary><div><p>' + d.description + '</p><a class="under" target="_blank" rel="noopener" href="' + d.source + '">Read the source ↗</a></div></details>').join('') || '<p>No matching dates. Try a different month or name.</p>';
    id('more').hidden = limit >= rows.length;
  }
  for (let k of ['month', 'subject', 'find']) id(k).oninput = () => {
    limit = 6;
    calendar();
  };
  id('more').onclick = () => {
    limit += 10;
    calendar();
  };
  calendar();
  function theme() {
    first = true;
    put('pauseFeature', pref.motion ? 'Ⅱ' : '▶');
    id('pauseFeature').setAttribute('aria-label', pref.motion ? 'Pause motion' : 'Resume motion');
    host.classList.toggle('still', !pref.motion);
    id('pause').classList.toggle('off', !pref.motion);
    $('#pause span:last-child').textContent = pref.motion ? 'Pause motion' : 'Play motion';
    put('gentle', pref.motion ? 'Ⅱ  Pause motion' : '▷  Play motion');
  }
  id('pause').onclick = () => {
    pref.motion = !pref.motion;
    desired = slide;
    cycleAt = clock;
    theme();
  };
  theme();
  function link(p, url) {
    let a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    p.append(a);
    return a;
  }
  let selectedVideo = '';
  function mediaList(rows) {
    const queue = id('queue'),
      screen = id('screen');
    queue.replaceChildren();
    let index = -1;
    function filmPicture(container, j) {
      const [, video, custom] = rows[j];
      const pic = new Image();
      pic.alt = '';
      pic.decoding = 'async';
      const sources = [custom, 'https://i.ytimg.com/vi/' + video + '/maxresdefault.jpg',
        'https://i.ytimg.com/vi/' + video + '/hqdefault.jpg',
        'https://i.ytimg.com/vi/' + video + '/mqdefault.jpg'].filter(Boolean);
      let index = 0;
      const next = () => {
        if (index < sources.length) pic.src = sources[index++];
        else pic.hidden = true;
      };
      pic.onerror = next;
      pic.onload = () => { if (pic.naturalWidth <= 120 && index < sources.length) next(); };
      container.append(pic);
      next();
      return pic;
    }
    function watch(i) {
      i = mod(i, rows.length);
      if (index === i) return;
      const dir = index < 0 || mod(i - index, rows.length) === 1 || i > index ? 1 : -1;
      index = i;
      let [title, v] = rows[i];
      selectedVideo = v;
      const previous = screen.children[screen.children.length - 1];
      const feature = link(screen, 'https://www.youtube.com/watch?v=' + v);
      feature.className = 'bill';
      feature.setAttribute('aria-label', 'Watch ' + title + ' on YouTube');
      const still = filmPicture(feature, i);
      const label = document.createElement('div');
      label.className = 'filmCopy';
      const chip = document.createElement('div');
      chip.className = 'mono index';
      chip.textContent = title.includes('Anniversary') ? '70th anniversary' : title.includes('Elucidation') ? 'Elucidation Hour' : 'Notre Dame Science Club';
      const heading = document.createElement('h3');
      heading.textContent = title.replace(/^Elucidation Hour\s*[·—–-]?\s*/i, '').replace(/^NDSC 70th Anniversary /, '');
      const cta = document.createElement('span');
      cta.className = 'playNow';
      cta.innerHTML = '<i><svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M5 2L22 12L5 22Z"/></svg></i>Watch on YouTube ↗';
      label.append(chip, heading, cta);
      feature.append(label);
      if (previous) {
        previous.setAttribute('aria-hidden', 'true');
        previous.tabIndex = -1;
        if (pref.motion) setTimeout(() => previous.remove(), 830);else previous.remove();
      }
      animate(feature, [{
        clipPath: dir === 1 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'
      }, {
        clipPath: 'inset(0)'
      }], 795);
      animate(still, [{
        transform: 'scale(1.22) translateX(' + dir * 5 + '%)'
      }, {
        transform: 'scale(1)'
      }], 1260);
      animate(label, [{
        transform: 'translateX(' + dir * 65 + 'px)',
        opacity: 0
      }, {
        transform: 'translateX(0)',
        opacity: 1
      }], 980);
      put('filmIndex', pad(i + 1) + ' / ' + pad(rows.length));
      Array.from(queue.children).forEach((b, j) => {
        b.setAttribute('aria-pressed', i === j);
        b.classList.toggle('on', i === j);
      });
      if (queue.scrollWidth > queue.clientWidth && queue.children[i]) queue.scrollTo({
        left: queue.children[i].offsetLeft - queue.clientWidth * .15,
        behavior: pref.motion ? 'smooth' : 'instant'
      });
    }
    rows.forEach(([t], i) => {
      const b = btn('', () => watch(i), queue, 'Select ' + t),
        photo = document.createElement('span');
      photo.className = 'frameArt';
      filmPicture(photo, i);
      const num = document.createElement('small');
      num.className = 'mono';
      num.textContent = pad(i + 1);
      photo.append(num);
      const name = document.createElement('span');
      name.textContent = t;
      b.append(photo, name);
      b.onkeydown = e => {
        if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
        e.preventDefault();
        watch(i + (e.key === 'ArrowLeft' ? -1 : 1));
        queue.children[index].focus({
          preventScroll: true
        });
      };
    });
    id('filmBack').onclick = () => watch(index - 1);
    id('filmNext').onclick = () => watch(index + 1);
    screen.replaceChildren();
    watch(Math.max(0, rows.findIndex(x => x[1] === selectedVideo)));
  }
  id('pauseFeature').onclick = id('gentle').onclick = id('pause').onclick;
  listen('keydown', e => {
    if (id('reader').open && e.target !== id('pageSlide')) {
      if (e.key === 'ArrowLeft') page(pg - 1);
      if (e.key === 'ArrowRight') page(pg + 1);
    } else if (count && !e.defaultPrevented && !e.target.closest('input,select,button') && !$('dialog[open]') && Math.abs(scrollY - segments.activities.top) < H * 1.8 && ['ArrowLeft', 'ArrowRight'].includes(e.key)) selectAct(Math.round(slide) + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  const mast = id('mast'),
    focusBox = id('focus'),
    bottomBar = id('bottom'),
    orbits = id('ellipses'),
    reel = id('reel'),
    shade = $('.shade'),
    marked = id('sidecount'),
    flanks = id('flanks');
  const fade = (el, value) => {
    el.style.opacity = value;
    el.style.visibility = value < .002 ? 'hidden' : 'visible';
  };
  const api = {
    id,
    put,
    $$,
    pref,
    mix,
    clamp,
    pct,
    ease,
    fade,
    segments,
    signal
  };
  const sky = createSky(api),
    campus = createCampus(api);
  let highlightAt = 0;
  function heroFrame(raw, dt, now) {
    if (!count) return;
    const p = raw <= .34 ? raw * .135 / .34 : .135 + (raw - .34) * .865 / .66;
    if (p < .835 || !pref.motion || drag || document.hidden || $('dialog[open]') || focusBox.matches(':hover, :focus-within')) highlightAt = clock + 6.3;else if (clock > highlightAt && clock > cycleAt && count > 1) {
      selectAct(Math.round(slide) + 1);
      highlightAt = clock + 6.3;
    }
    const progressIn = pct(p, .135, .79),
      detail = pct(p, .6, .83),
      exit = pct(p, .135, .46),
      small = W <= 800 || W / H < .82;
    if (!drag && p >= .135 && lastP < .135) desired = Math.round(slide);
    if (!drag && pref.motion && p < .135 && count > 1 && scrollY > segments.activities.top - H * .52 && clock >= cycleAt && !$('dialog[open]') && !document.hidden && !reel.querySelector('button:focus-visible')) desired += dt * pref.rate * (small ? .224 : .295);
    if (!drag) slide = pref.motion ? mix(slide, desired, 1 - Math.exp(-dt * (p > .12 ? 19 : 6.6))) : desired;
    if (Math.abs(desired - slide) < .0008 && !drag) slide = desired;
    if (!drag && Math.abs(desired) > count * 100) {
      const step = Math.trunc(slide / count) * count;
      slide -= step;
      desired -= step;
    }
    const center = Math.round(slide),
      which = mod(center, count);
    caption(which);
    lastP = p;
    const start = pref.motion ? clamp((scrollY - segments.activities.top + H) / H) : 1;
    const active = clamp(1 - progressIn),
      damp = active * (pref.motion ? 1 : 0);
    mast.style.transform = 'translate(' + -cx * 15 * damp + 'px,' + (-exit * H * .32 - cy * 10 * damp) + 'px) scale(' + (1 + .38 * exit) + ')';
    fade(mast, 1 - exit);
    fade(flanks, 1 - exit);
    fade(orbits, 1 - exit);
    fade(bottomBar, 1 - pct(p, .13, .255));
    if (start === 1) bottomBar.style.animation = 'none';
    for (let j = 0; j < 2; j++) {
      const a = clock * .21 + .85 + Math.PI * j,
        x = Math.cos(a) * 925,
        y = Math.sin(a) * 256;
      let dot = id('dot' + (j + 1));
      dot.setAttribute('cx', 720 + x * .9703 - y * .2419);
      dot.setAttribute('cy', 462 + x * .2419 + y * .9703);
    }
    const bh = H < 530 ? H * .235 : Math.min((small ? .365 : .265) * H, W * (small ? .45 : .162)),
      bw = Math.min(bh * (small ? 1.43 : 1.55), W * (small ? .67 : .255));
    const cy0 = H * (small && H > 600 ? .66 : .725),
      gap = Math.max(9, W * .012);
    slides.forEach((el, i) => {
      const d = mod(i - center + count / 2, count) - count / 2 + center - slide,
        r = Math.abs(d),
        chosen = i === which,
        film = chosen ? progressIn : 0;
      if (r > Math.ceil(W / bw * .56) + 1 || !chosen && progressIn > .999) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      el.style.display = 'block';
      el.style.zIndex = chosen ? 12 : Math.max(1, 10 - Math.round(r));
      let wave = Math.sin(clock * .92 + i * 1.37) * H * .006 * damp,
        lift = Math.min(2.6, r) * Math.min(2.5, r) * H * (small ? .04 : .032);
      let k = start === 1 ? 1 : pct(start, .05 * r, .78 + .04 * r),
        arrive = 1 - Math.pow(1 - k, 2.2);
      let x = (bw + gap) * d * (1 - .023 * Math.min(3, r)) * (1 + progressIn * 1.7) * arrive + cx * (16 + 18 * r) * damp;
      let y = cy0 - H * .5 - lift + wave + cy * 19 * damp + (1 - arrive) * H * .42 + (!chosen ? H * progressIn * .11 : 0);
      const angle = (-d * (small ? 7.5 : 6.5) + cx * 2 * damp + Math.sin(clock * .63 + i) * 1.4 * damp) * active + (1 - arrive) * d * 8;
      const w = mix(bw, W + 2, film),
        h = mix(bh, H + 2, film);
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.style.borderRadius = (small ? 9 : 13) * (1 - film) + 'px';
      el.style.transform = 'translate(-50%,-50%) translate3d(' + x * (1 - film) + 'px,' + y * (1 - film) + 'px,0) perspective(' + Math.max(W * .95, 850) + 'px) rotateZ(' + angle + 'deg) rotateY(' + -d * 12 * active + 'deg) rotateX(' + (3 + cy * 7) * damp + 'deg)';
      el.style.opacity = chosen ? 1 : 1 - pct(progressIn, .35, .91);
      el.tabIndex = progressIn > .66 ? -1 : 0;
      el.querySelector('b').style.opacity = 1 - pct(progressIn, .04, .45);
      el.style.pointerEvents = progressIn > .42 ? 'none' : 'auto';
    });
    shade.style.opacity = pct(p, .35, .8);
    fade(focusBox, detail);
    fade(marked, detail * .86);
    focusBox.style.pointerEvents = detail > .5 ? 'auto' : 'none';
    focusBox.style.transform = 'translateY(' + (1 - detail) * 64 + 'px)';
  }
  const flow = $$('.show,.chronicle>div:last-child,.stats>div,.publication>div,#end h2');
  function resize() {
    first = true;
    W = id('stage').clientWidth;
    H = id('stage').clientHeight;
    for (const k of ['home', 'activities', 'about', 'history', 'people']) {
      let s = id(k);
      segments[k] = {
        top: s.getBoundingClientRect().top + scrollY,
        span: Math.max(1, s.offsetHeight - H)
      };
    }
    campus.resize(W, H);
    sky.resize(W, H);
  }
  function subtle(el, j) {
    const b = el.getBoundingClientRect();
    if (b.top > H * 1.2 || b.bottom < -.3 * H) return;
    const v = pref.motion ? pct(H - b.top, 0, Math.min(H * .37, b.height * .8 + 128)) : 1;
    const shift = j % 2 === 0 ? 1 : -1;
    el.style.opacity = v;
    el.style.transform = 'translate3d(' + shift * (1 - v) * Math.min(145, W * .16) + 'px,' + (1 - v) * 54 + 'px,0)';
  }
  function paper() {
    let b = id('overview').getBoundingClientRect(),
      dr = pref.motion ? clamp((b.top - H * .31) / H, -.6, .8) : 0;
    id('overview').firstElementChild.style.transform = 'translateX(' + -dr * 21 + 'vw)';
    id('overview').lastElementChild.style.transform = 'translateX(' + dr * 25 + 'vw)';
    const div = id('glance').getBoundingClientRect(),
      offset = clamp((H - div.top) / (H + div.height));
    id('glance').style.setProperty('--passage', offset);
    id('compass').style.transform = 'rotate(' + (pref.motion ? offset * 650 - 18 : 0) + 'deg)';
    papers.forEach(({
      art,
      frame,
      img,
      copy,
      blades,
      stamp
    }, i) => {
      const r = art.getBoundingClientRect();
      if (r.top > H * 1.18 || r.bottom < -H * .2) return;
      const s = i % 2 ? 1 : -1,
        m = pref.motion;
      const t = m ? clamp((r.top + r.height * .5 - H * .5) / (H + r.height), -.55, .55) : 0;
      const enter = m ? clamp((H - r.top + 8) / Math.min(H * .66, r.height * .97)) : 1;
      const settle = 1 - Math.pow(1 - enter, 3);
      frame.style.transform = 'perspective(1200px) translate3d(' + (1 - settle) * s * 12 + '%,0,0) rotateX(' + -15 * (1 - settle) + 'deg) rotateZ(' + (1 - settle) * s * 5 + 'deg)';
      blades.forEach((el, j) => {
        const f = pct(enter, .065 * (s > 0 ? j : 4 - j), .69 + .065 * (s > 0 ? j : 4 - j));
        el.style.transform = 'scaleY(' + (1 - f) + ')';
      });
      img.style.transform = 'translateY(' + -t * 17 + '%) scale(' + (1.205 + (1 - settle) * .22) + ')';
      stamp.style.transform = 'translate3d(0,' + (-16 * t + (1 - settle) * 70) + '%,0)';
      stamp.style.opacity = settle;
      copy.style.transform = 'translate3d(' + s * (1 - settle) * 18 + '%,' + (1 - settle) * 24 + 'px,0)';
      copy.style.setProperty('--line', pct(enter, .19, .91));
    });
    interviews();
    const cinema = id('media').getBoundingClientRect();
    if (cinema.top < H && cinema.bottom > 0) {
      const ratio = pref.motion ? pct(H - cinema.top, 0, H * .76) : 1;
      id('screen').style.setProperty('--crop', (1 - ratio) * 21 + '%');
      id('screen').style.setProperty('--scale', 1 + (1 - ratio) * .25);
      Array.from(id('queue').children).forEach((b, j) => {
        const r = b.getBoundingClientRect(),
          g = pref.motion ? pct(H - r.top, -12 - j * 6, H * .25) : 1;
        b.style.transform = 'translateY(' + (1 - g) * 56 + 'px)';
        b.style.opacity = g;
      });
    }
    flow.forEach(subtle);
    const r = $('.portrait').getBoundingClientRect();
    if (r.top < H && r.bottom > 0) id('roots').style.setProperty('--reveal', pref.motion ? pct(H - r.top, 0, H * .7) : 1);
  }
  let lastFrameY = -1;
  function frame(now) {
    if (signal.aborted) return;
    const dt = clamp((now - stamp) / 1000, .001, .11);
    stamp = now;
    if (pref.motion && !$('dialog[open]') && !document.hidden) clock += dt;
    cx = pref.motion ? mix(cx, mx, 1 - Math.exp(-6 * dt)) : 0;
    cy = pref.motion ? mix(cy, my, 1 - Math.exp(-6 * dt)) : 0;
    const y = scrollY,
      sc = segments.about;
    if (y > sc.top - 2.6 * H && y < sc.top + sc.span + H * 2) campus.start();
    if (y !== lastFrameY || first) {
      id('indicator').style.transform = 'scaleX(' + clamp(y / (document.documentElement.scrollHeight - innerHeight)) + ')';
      paper();
      lastFrameY = y;
    }
    for (const k in segments) {
      let s = segments[k],
        goal = clamp((y - s.top) / s.span),
        live = y > s.top - H * 1.12 && y < s.top + s.span + H * 1.12;
      let prev = progress[k] ?? goal,
        n = !pref.motion || !live || Math.abs(goal - prev) > .58 ? goal : mix(prev, goal, 1 - Math.exp(-dt * 12));
      if (Math.abs(n - goal) < .00008) n = goal;
      progress[k] = n;
      if (!live) continue;
      if (k === 'home') sky.draw(n, dt, clock, cx, cy, first);
      if (k === 'activities') heroFrame(n, dt, now);
      if (k === 'people') facultyDraw(n);
      if (k === 'about') campus.draw(n);
      if (k === 'history' && (prev !== n || eraIndex < 0)) historyFrame(n);
    }
    first = false;
    animation = requestAnimationFrame(frame);
  }
  listen('resize', resize);
  listen('load', resize);
  document.fonts.ready.then(() => {
    if (!signal.aborted) resize();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  sky.start();
  animation = requestAnimationFrame(frame);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(animation);
    observer.disconnect();
    sky.dispose();
    campus.dispose();
    for (const d of $$("dialog[open]")) d.close();
    for (const k of ["leaders", "depts", "catalog", "reel", "entries", "month", "subject", "issue", "printstack", "decades", "archiveGrid", "screen", "queue"]) id(k)?.replaceChildren();
  }, {
    once: true
  });
  function asset(url) {
    if (typeof url !== 'string') return '';
    try {
      const u = new URL(url, location.origin);
      return url.trim() && (u.origin === location.origin || u.protocol === 'https:') ? u.href : '';
    } catch {
      return '';
    }
  }
  function focal(img, row) {
    function value(k) {
      const n = row[k];
      return Number.isFinite(n) ? clamp(n, 0, 100) + '%' : '50%';
    }
    for (const mode of ['mobile', 'desktop']) img.style.setProperty('--' + mode + '-focus', value(mode + '_focal_x') + ' ' + value(mode + '_focal_y'));
    img.classList.add('adminPhoto');
  }
  async function feed(route, onData, unavailable = () => {}) {
    try {
      const res = await fetch('/api/' + route, {
        signal,
        cache: 'no-store'
      });
      if (!res.ok) throw Error('Unavailable feed');
      const data = await res.json();
      if (!signal.aborted) onData(data);
    } catch {
      if (!signal.aborted) unavailable();
    }
  }
  feed('glance-gallery', rows => {
    if (!Array.isArray(rows)) return;
    const bySlot = new Map(rows.map(row => [row.slot_key, row]));
    for (const {
      art,
      copy,
      img
    } of papers) {
      const row = bySlot.get(art.dataset.slot);
      if (!row) continue;
      const pic = asset(row.image_url),
        href = asset(row.learn_more_url);
      if (pic) {
        const fallback = img.src;
        img.onerror = () => {
          img.onerror = null;
          img.src = fallback;
        };
        img.src = pic;
        focal(img, row);
      }
      if (href) {
        const a = copy.querySelector('.learn');
        a.href = href;
        a.hidden = false;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    }
  });
  feed('legacy-gallery', rows => {
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      const src = asset(row.image_url);
      if (!src) continue;
      const figure = document.createElement('figure'),
        img = new Image();
      img.loading = 'lazy';
      img.alt = 'Notre Dame Science Club ' + (row.year_label || 'archive');
      img.src = src;
      focal(img, row);
      const caption = document.createElement('figcaption');
      caption.textContent = row.year_label || '';
      figure.append(img, caption);
      id('archiveGrid').append(figure);
    }
    if (id('archiveGrid').childElementCount) {
      id('legacyOpen').hidden = false;
      id('legacyOpen').onclick = () => show('legacyPhotos');
    }
  });
  feed('publications?latest=true&category=annual_magazine', data => {
    const pub = Array.isArray(data) ? data[0] : data;
    const src = asset(pub?.cover_image_url);
    if (!src) return;
    const a = document.createElement('a'),
      cover = new Image();
    a.className = 'currentIssue';
    a.href = '/publication';
    cover.loading = 'lazy';
    cover.alt = pub.title || 'Latest annual magazine';
    cover.src = src;
    a.append(cover, document.createTextNode('Latest issue ↗'));
    id('publication').lastElementChild.append(a);
  });
  function noActivities(message) {
    id('activities').classList.add('feedEmpty');
    put('feedStatus', message);
    id('seeGlance').textContent = 'Browse activities ↗';
    id('seeGlance').onclick = () => location.assign('/activities');
    resize();
  }
  const videoID = url => String(url || '').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/|^)([\w-]{11})(?![\w-])/)?.[1];
  feed('activity-sessions-public', rows => {
    const posts = Array.isArray(rows) ? rows.filter(v => v?.title).slice(0, 25) : [];
    if (!posts.length) {
      noActivities('No activities have been posted yet.');
      return;
    }
    id('feedStatus').hidden = true;
    makeActivity(posts.map(v => {
      const yt = videoID(v.youtube_url);
      return [v.title, v.slug, asset(v.cover_image_url) || (yt ? 'https://img.youtube.com/vi/' + yt + '/hqdefault.jpg' : ''), v.activity_types?.name || v.activity_types?.slug, v.session_date];
    }));
  }, () => noActivities('The activity feed is temporarily unavailable.'));
  function noFilms() {
    put('filmStatus', 'Visit our YouTube channel for more films.');
    id('media').classList.add('feedEmpty');
  }
  feed('science-media', data => {
    const films = Array.isArray(data) ? data.map(v => [String(v.title || 'NDSC'), videoID(v.youtube_url), v.thumbnail_url || '']).filter(v => v[1]) : [];
    if (!films.length) return noFilms();
    id('filmStatus').hidden = true;
    mediaList(films);
  }, noFilms);
  feed('admin/appearance-settings', data => {
    if (!data) return;
    pref.speed = {
      gentle: .68,
      normal: 1,
      vivid: 1.37
    }[data.tidal_flow] || 1;
    pref.rate = {
      gentle: .68,
      normal: 1,
      vivid: 1.42
    }[data.tidal_feed] || 1;
    pref.palette = data.tidal_palette === 'ember' ? 1 : data.tidal_palette === 'polar' ? 2 : 0;
    pref.light = {
      day: 0,
      golden: 1,
      cloud: 2
    }[data.tidal_campus] || 0;
    if (/^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(data.accent_color || '')) host.style.setProperty('--red', data.accent_color);
    if (data.tidal_motto) put('slogan', data.tidal_motto);
    campus.relight();
    first = true;
  });
}
