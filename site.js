const copyrightYear = document.querySelector('.footer-info time');
if (copyrightYear) copyrightYear.textContent = new Date().getFullYear();

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const links = [...nav.querySelectorAll('a')];

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.querySelector('path').setAttribute('d', open ? 'M5 5l14 14M5 19 19 5' : 'M3 7h18M3 17h18');
}
menu.addEventListener('click', () => {
  setMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) links[0].focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});
matchMedia('(max-width:45em)').addEventListener('change', () => setMenu(false));

const email = document.querySelector('.email');
const statusText = document.getElementById('status');
let copyTimeout;
document.getElementById('copy')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email.textContent);
    statusText.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusText.textContent = 'Email selected. Use Copy to save it.';
  }
  clearTimeout(copyTimeout);
  copyTimeout = setTimeout(() => { statusText.textContent = ''; }, 3000);
});

const panels = [...document.querySelectorAll('.panel')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const processor = document.querySelector('.processor');
processor?.addEventListener('pointerenter', event => {
  if (motion.matches || event.pointerType === 'touch') return;
  // Reset the one-shot animations together before sending another wave.
  processor.classList.remove('pulsing');
  processor.getBoundingClientRect();
  processor.classList.add('pulsing');
});

const byte = document.getElementById('byte');
if (byte) {
  const switches = byte.querySelector('.switches');
  const result = byte.querySelector('.byte-result');
  const unlock = byte.querySelector('.unlock');
  const goal = 'V'.charCodeAt(0);
  let value = 0;
  function updateByte() {
    byte.querySelector('#decimal').textContent = value;
    const printable = value > 32 && value < 127;
    byte.querySelector('#ascii').textContent = printable ? String.fromCharCode(value)
      : value === 0 ? 'NUL' : value === 32 ? 'Space' : value < 128 ? 'Ctrl' : 'N/A';
    unlock.hidden = value !== goal;
    if (!unlock.hidden) {
      // The direct link still works if storage is blocked.
      try { sessionStorage.setItem('infinity','unlocked'); } catch {}
    }
    result.textContent = value === goal ? 'V for Vikashh. You unlocked a fourth shape!'
      : value > goal ? 'Over by ' + (value-goal) + '.' : (goal-value) + ' to go.';
  }
  for (let bit=128; bit>=1; bit/=2) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-label','Bit worth ' + bit);
    button.innerHTML = '<span>0</span>' + bit;
    button.addEventListener('click', () => {
      value ^= bit;
      button.setAttribute('aria-pressed',String(Boolean(value & bit)));
      button.firstElementChild.textContent = value & bit ? '1' : '0';
      updateByte();
    });
    switches.append(button);
  }
  updateByte();
  document.querySelector('.chip').addEventListener('click', () => {
    byte.showModal();
    switches.firstElementChild.focus();
  });
}

const airmail = document.querySelector('.airmail');
if (airmail) {
  const plane = airmail.querySelector('.plane');
  const route = airmail.querySelector('#route');
  const trail = airmail.querySelector('#trail use');
  const stamp = airmail.querySelector('.postmark g');
  const status = document.getElementById('flight-status');
  const length = route.getTotalLength();
  trail.style.strokeDasharray = length;
  let frame;
  function fly() {
    const start = performance.now();
    const duration = 2700;
    cancelAnimationFrame(frame);
    airmail.classList.add('loopback');
    airmail.title = 'Reset plane';
    airmail.setAttribute('aria-label','Reset paper plane');
    status.textContent = '';
    function tick(now) {
      const t = motion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/duration));
      const shrink = Math.min(1,t/.16);
      const scale = 1 - .82*shrink*(2-shrink);
      const progress = Math.min(1, Math.max(0,(t-.12)/.78));
      const distance = length * (.5 - .5*Math.cos(progress*Math.PI));
      const p = route.getPointAtLength(distance);
      const before = route.getPointAtLength(Math.max(0,distance-1));
      const after = route.getPointAtLength(Math.min(length,distance+1));
      const angle = Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI + 41;
      plane.setAttribute('transform', 'translate('+p.x+' '+p.y+') rotate('+angle+') scale('+scale+') translate(-240 -210)');
      trail.style.strokeDashoffset = length-distance;
      stamp.style.opacity = Math.max(0,(t-.9)*10);
      if (t < 1) frame = requestAnimationFrame(tick);
      else status.textContent = 'Return to sender. 127.0.0.1';
    }
    tick(performance.now());
  }
  airmail.addEventListener('click', () => {
    if (!airmail.classList.contains('loopback')) return fly();
    cancelAnimationFrame(frame);
    airmail.classList.remove('loopback');
    plane.removeAttribute('transform');
    status.textContent = '';
    airmail.title = 'Test flight';
    airmail.setAttribute('aria-label','Fly the paper plane');
  });
}
const clamp = value => Math.min(1, Math.max(0, value));
const landing = document.querySelector('.landing');
const entries = [...document.querySelectorAll('.entry, .entry-block')];
const steps = document.querySelector('.steps');
const sectionLinks = steps ? [...steps.querySelectorAll('a')] : landing ? links.slice(0,2) : [];
const sections = sectionLinks.map(a => document.querySelector(a.hash || '#top'));
const reader = document.querySelector('.reader');
const progress = reader?.querySelector('.meter input');
const [previousSection, nextSection] = reader?.querySelectorAll('button') ?? [];
if (reader) {
  const summary = steps.querySelector('summary');
  const close = () => { steps.open = false; };
  steps.addEventListener('toggle', () => {
    if (steps.open) steps.querySelector('[aria-current]')?.scrollIntoView({block:'nearest', behavior:'instant'});
  });
  steps.addEventListener('click', event => {
    if (event.target.closest('a')) close();
  });
  document.addEventListener('click', event => {
    if (!steps.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (!steps.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && steps.open) {
      close();
      summary.focus({preventScroll:true});
    }
  });

  progress.addEventListener('input', () => {
    const limit = document.documentElement.scrollHeight - innerHeight;
    scrollTo({top:limit * progress.valueAsNumber / 100, behavior:'instant'});
  });
  previousSection.addEventListener('click', () => sectionLinks[active-1]?.click());
  nextSection.addEventListener('click', () => sectionLinks[active+1]?.click());
}
let active, updateDemo, pending = false;

// Measure untransformed containers, then update the artwork in one frame.
function updateScene() {
  pending = false;
  const h = window.innerHeight;
  updateDemo?.();
  const still = motion.matches;
  if (sections.length) {
    const marker = document.querySelector('header').offsetHeight;
    const line = marker + Math.min(125,h*.22);
    let current = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= line) current = i;
    }
    if (reader) {
      const limit = Math.max(1,document.documentElement.scrollHeight - h);
      const percent = clamp(scrollY / limit) * 100;
      if (scrollY >= limit - 2) current = sections.length - 1;
      progress.value = percent;
      progress.style.setProperty('--progress', percent + '%');
      progress.nextElementSibling.textContent = Math.round(percent) + '%';
    }
    if (!steps && sections[1].getBoundingClientRect().bottom <= line) current = 0;
    if (active !== current) {
      sectionLinks.forEach((a,i) => {
        if (i === current) a.setAttribute('aria-current',i===0 && !steps ? 'page' : 'location');
        else a.removeAttribute('aria-current');
      });
      if (reader) {
        reader.querySelector('.current-section').textContent = sectionLinks[current].querySelector('span').textContent;
        previousSection.disabled = current === 0;
        nextSection.disabled = current === sections.length - 1;
      }
      active = current;
    }
  }
  const positions = entries.map(entry => entry.getBoundingClientRect().top);
  if (landing) {
    const travel = still ? 0 : Math.min(scrollY, h);
    landing.style.setProperty('--drift', travel * .16 + 'px');
  }
  entries.forEach((entry,i) => {
    entry.style.setProperty('--rise', still ? 0 : 1-clamp((h-positions[i])/(h*.32)));
  });
}
function requestUpdate() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(updateScene);
}
window.addEventListener('scroll', requestUpdate, {passive:true});
window.addEventListener('resize', requestUpdate);
window.addEventListener('pageshow', requestUpdate);
motion.addEventListener('change',requestUpdate);
new ResizeObserver(requestUpdate).observe(document.body);
updateScene();

const terrain = document.querySelector('.terrain');
if (terrain) {
  const ctx = terrain.getContext('2d');
  // A wire landscape drawn once per resize, with denser lines near the horizon.
  function landscape() {
    const w = terrain.clientWidth, h = terrain.clientHeight;
    const ratio = Math.min(2,window.devicePixelRatio);
    terrain.width = w * ratio;
    terrain.height = h * ratio;
    ctx.scale(ratio,ratio);
    const point = (u,v) => {
      const x = .5 + (u-.5) * (1 + v * .62);
      const ridge = .13*Math.cos(x*7.1+v*3) + .08*Math.sin(x*11-v*4);
      const edges = Math.pow(Math.abs(x-.5)*2, 2.1);
      return [x*w, h*(.56 + .68*v*v + ridge - edges*.28)];
    };
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#a9ff7755';
    for (let i=0; i<=38; i++) {
      const v = i/38;
      ctx.globalAlpha = .15 + .7*Math.sin(v*Math.PI);
      ctx.beginPath();
      for (let j=0; j<=200; j++) ctx.lineTo(...point(j/200,v));
      ctx.stroke();
    }
    const columns = Math.ceil(w/19);
    for (let i=0; i<=columns; i++) {
      ctx.globalAlpha = .36;
      ctx.beginPath();
      for (let j=0; j<=38; j++) ctx.lineTo(...point(i/columns,j/38));
      ctx.stroke();
      if (i%4===0) {
        const [x,y] = point(i/columns, ((i*7)%22 + 7)/38);
        ctx.fillStyle = '#b7ff84';
        ctx.beginPath();
        ctx.arc(x,y,1.7,0,2*Math.PI);
        ctx.fill();
      }
    }
  }
  new ResizeObserver(landscape).observe(terrain);
}

if (landing) {
  // Let the field of dots follow the pointer without shifting the model's pivot.
  landing.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches) return;
    const box = landing.getBoundingClientRect();
    landing.style.setProperty('--dx', (event.clientX / box.width - .5) * 25 + 'px');
    landing.style.setProperty('--dy', ((event.clientY - box.top) / box.height - .5) * 20 + 'px');
  });
  landing.addEventListener('pointerleave', () => {
    landing.style.removeProperty('--dx');
    landing.style.removeProperty('--dy');
  });
}

if (panels.length) {
  // Keep the text steady when scrolling back up through a card.
  const reveal = new IntersectionObserver(changes => {
    for (const { target, isIntersecting, boundingClientRect } of changes) {
      if (isIntersecting) target.classList.add('arriving');
      else if (boundingClientRect.top >= innerHeight) target.classList.remove('arriving');
    }
  });

  // An illustration can disappear behind the sticky header while its card is
  // still visible. Rearm it at either edge, then wait for a clear re-entry.
  const header = document.querySelector('header');
  let thumbnails;
  new ResizeObserver(() => {
    thumbnails?.disconnect();
    thumbnails = new IntersectionObserver(changes => {
      for (const {target, isIntersecting, intersectionRatio} of changes) {
        if (!isIntersecting) target.classList.remove('playing');
        else if (intersectionRatio >= .12) target.classList.add('playing');
      }
    }, {rootMargin: `-${header.offsetHeight}px 0px 0px`, threshold: [0, .12]});
    for (const panel of panels) thumbnails.observe(panel.querySelector('.art'));
  }).observe(header);

  for (const panel of panels) reveal.observe(panel);
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

// A straight track illustrates the radius selected in StationPing.
const radius = document.querySelector('#radius');
if (radius) {
  const demo = radius.closest('.alarm-demo');
  const showRadius = () => {
    demo.style.setProperty('--distance', radius.value * 5 + '%');
    demo.querySelector('output').textContent = radius.value + ' km';
    radius.setAttribute('aria-valuetext', radius.value + ' km before the stop');
  };
  radius.addEventListener('input', showRadius);
  showRadius();
}

// Both bars use the same scale. Daytime in the selected zone is always 1.
const zones = document.querySelectorAll('.choices button');
for (const button of zones) {
  button.addEventListener('click', () => {
    for (const other of zones) other.setAttribute('aria-pressed', String(other === button));
    const chart = button.closest('.compare');
    chart.querySelector('.rate + .rate i').style.width = Number(button.dataset.ratio)*20 + '%';
    chart.querySelector('output').textContent = button.dataset.ratio + 'x';
  });
}

// Soften discrete wheel steps while leaving touch, zoom and fine scrolling native.
const finePointer = matchMedia('(any-pointer: fine)');
function enableWheelGlide() {
  let frame = 0, destination = 0, previous = 0, lastPosition = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  function advance(now) {
    // Yield if the browser moved the page (e.g. find-in-page or an anchor).
    if (Math.abs(scrollY - lastPosition) > 1) return stop();
    const elapsed = Math.min(60, Math.max(1, now - previous));
    previous = now;
    const remaining = destination - scrollY;
    const distance = remaining * (1 - Math.exp(-elapsed / 98));
    const done = Math.abs(remaining) <= 1;
    const next = scrollY + Math.sign(remaining) * Math.max(1, Math.abs(distance));
    scrollTo({top: done ? destination : next, behavior: 'instant'});
    lastPosition = scrollY;
    frame = done ? 0 : requestAnimationFrame(advance);
  }

  function wheel(event) {
    const {deltaMode, deltaY} = event;
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.deltaX || !deltaY ||
        (!deltaMode && (Math.abs(deltaY) < 50 || !Number.isInteger(deltaY))) ||
        event.target.closest?.('dialog, .outline, input, textarea, select, [contenteditable]')) return stop();

    const step = deltaY * (deltaMode === 1 ? 36 : deltaMode === 2 ? innerHeight : 1);
    const limit = document.documentElement.scrollHeight - innerHeight;
    if (limit <= 0) return stop();
    event.preventDefault();
    if (!frame || (destination - scrollY) * step < 0) destination = scrollY;
    destination = Math.max(0, Math.min(limit, destination + step));
    if (!frame) {
      previous = performance.now() - 12;
      lastPosition = scrollY;
      frame = requestAnimationFrame(advance);
    }
  }

  function sync() {
    stop();
    window.removeEventListener('wheel', wheel);
    if (finePointer.matches && !motion.matches)
      window.addEventListener('wheel', wheel, {passive:false});
  }
  for (const type of ['pointerdown','touchstart','keydown','hashchange','pagehide','resize']) {
    window.addEventListener(type, stop, {passive:true});
  }
  finePointer.addEventListener('change', sync);
  motion.addEventListener('change', sync);
  sync();
}
enableWheelGlide();

// Both the project tile and the explorer plot the same hourly pickup counts.
// A cell spans roughly 80 metres. The data contains no individual trip records.
const atlas = document.querySelector('.atlas');
if (atlas && typeof pickups !== 'undefined') {
  const canvas = atlas.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const range = atlas.querySelector('input');
  const toggle = atlas.querySelector('.playback');
  const count = atlas.querySelector('.ride-count');
  const clock = atlas.querySelector('.clock');
  const peak = Math.max(...pickups.totals);
  const bars = pickups.totals.map(n => {
    const bar = document.createElement('i');
    bar.style.height = n / peak * 100 + '%';
    atlas.querySelector('.hour-bars').append(bar);
    return bar;
  });
  let hour = 18, timer, visible = false, paused = motion.matches;
  let base, grids;

  function prepare() {
    const total = new Uint32Array(224 * 224);
    grids = pickups.cells.map(encoded => {
      const bytes = atob(encoded);
      const grid = new Uint16Array(total.length);
      let pos = 0, cell = 0;
      function read() {
        let value = 0, shift = 0, byte;
        do {
          byte = bytes.charCodeAt(pos++);
          value |= (byte & 127) << shift;
          shift += 7;
        } while (byte & 128);
        return value;
      }
      while (pos < bytes.length) {
        cell += read();
        grid[cell] = read();
        total[cell] += grid[cell];
      }
      return grid;
    });
    // Leave a dim imprint of all hours so visitors can follow the street grid.
    for (let i = 0; i < total.length; i++) {
      if (!total[i]) continue;
      ctx.fillStyle = total[i] > 5 ? '#42618b' : '#263d5c';
      ctx.fillRect(i%224*4, Math.floor(i/224)*4, 3, 3);
    }
    base = ctx.getImageData(0,0,canvas.width,canvas.height);
  }

  function showHour(h) {
    hour = h;
    if (!base) prepare();
    ctx.putImageData(base,0,0);
    const data = grids[h];
    const colors = ['#5996de','#8ac1f6','#ffe4a4','#ffba43','#ff8024','#fff5be'];
    for (let i = 0; i < data.length; i++) {
      const n = data[i];
      if (!n) continue;
      const level = Math.min(5, Math.floor(Math.log2(n)));
      ctx.fillStyle = colors[level];
      const side = level < 2 ? 3 : 4;
      ctx.fillRect(i%224*4, Math.floor(i/224)*4, side, side);
    }
    const time = (h%12 || 12) + (h < 12 ? ' am' : ' pm');
    clock.textContent = time;
    bars.forEach((bar,i) => bar.classList.toggle('current',i === h));
    if (range) {
      const n = pickups.totals[h].toLocaleString('en-US');
      range.value = h;
      range.setAttribute('aria-valuetext', time + ', ' + n + ' pickups citywide');
      count.textContent = n;
    }
  }

  function play() {
    clearInterval(timer);
    if (toggle) {
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.classList.toggle('stopped',paused);
    }
    if (visible && !paused && !document.hidden)
      timer = setInterval(() => showHour((hour+1)%24), range ? 1550 : 1150);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !base) showHour(hour);
    play();
  }).observe(atlas);
  range?.addEventListener('input', () => {
    paused = true;
    showHour(range.valueAsNumber);
    play();
  });
  toggle?.addEventListener('click', () => { paused = !paused; play(); });
  document.addEventListener('visibilitychange', play);
  motion.addEventListener('change', () => { paused = motion.matches; play(); });
}


const gallery = document.querySelector('.screens');
if (gallery) {
  const choices = [...gallery.querySelectorAll('.screen-choices a')];
  const preview = gallery.querySelector('.screen-view');
  const images = [...preview.querySelectorAll('img')];
  const expand = gallery.querySelector('.enlarge');
  const viewer = gallery.querySelector('.viewer');
  const area = viewer.querySelector('.zoom-area');
  const [previous, next, zoom, close] = viewer.querySelectorAll('button');
  const guided = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:530px)');
  const pin = gallery.querySelector('.demo-pin');
  let index = 0, scrollIndex = -1, lastFraction = 0;

  const distance = preview.querySelector('.distance');
  let tripFrame, tripProgress = 0;

  // Playback never moves the page. Scroll boundaries and taps take precedence.
  const playback = gallery.querySelector('.playback');
  let visible = false, paused = motion.matches, timer;
  function schedule() {
    clearTimeout(timer);
    if (visible && !paused && !viewer.open && !document.hidden) {
      timer = setTimeout(() => {
        tripProgress = 0;
        select(index+1);
      }, distance && index ? 6200 : 4500);
    }
  }
  function setPaused(value) {
    paused = value;
    playback.textContent = paused ? 'Play' : 'Pause';
    gallery.classList.toggle('paused',paused);
    if (distance && index) {
      if (paused) cancelAnimationFrame(tripFrame);
      else if (!gallery.classList.contains('arrived')) startTrip(true);
    }
    schedule();
  }
  playback.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => setPaused(motion.matches));
  setPaused(paused);


  function startTrip(resume = false) {
    cancelAnimationFrame(tripFrame);
    gallery.classList.remove('arrived');
    if (!index) return;
    const elapsed = resume ? (11.4 - parseFloat(distance.textContent)) / 6.4 * 3400 : 0;
    const start = performance.now() - elapsed;
    function tick(now) {
      const progress = motion.matches || paused ? 1 : Math.max(tripProgress, clamp((now-start-260)/3400));
      distance.textContent = (11.4 - progress*6.4).toFixed(1) + ' km';
      preview.style.setProperty('--train', (5 + 53*progress)+'%');
      if (progress < 1) tripFrame = requestAnimationFrame(tick);
      else {
        gallery.classList.add('arrived');
        preview.setAttribute('aria-label','Mysore Junction is 5 km away. Dismiss alarm and restart demo');
      }
    }
    tick(performance.now());
  }

  function setZoom(on, x = .5, y = .5) {
    area.classList.toggle('zoomed', on);
    zoom.setAttribute('aria-pressed', String(on));
    zoom.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in');
    if (on) {
      area.scrollLeft = area.scrollWidth*x - area.clientWidth/2;
      area.scrollTop = area.scrollHeight*y - area.clientHeight/2;
      area.focus({preventScroll:true});
    }
  }

  function select(i) {
    index = (i + choices.length) % choices.length;
    schedule();
    const choice = choices[index];
    gallery.dataset.slide = index;
    choices.forEach((a,j) => {
      if (j === index) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
      images[j].classList.toggle('showing', j === index);
      images[j].setAttribute('aria-hidden', String(j !== index));
    });
    viewer.querySelector('strong').textContent = choice.textContent;
    viewer.querySelector('a').href = expand.href = choice.href;
    const action = index === choices.length-1 ? 'Restart demo' : 'Next step: ' + choices[index+1].textContent;
    preview.setAttribute('aria-label',choice.textContent + '. ' + action);
    if (distance) startTrip();
    const large = area.querySelector('img');
    large.alt = images[index].alt;
    large.src = choice.href;
    setZoom(false);
  }

  // The sticky element stays in place for one short scroll per screen.
  // Tapping a step moves to its matching position in the walkthrough.
  function jump(i) {
    tripProgress = 0;
    select(i);
    if (gallery.classList.contains('guided') && !viewer.open) {
      const start = gallery.getBoundingClientRect().top - parseFloat(gallery.style.getPropertyValue('--pin'));
      const travel = gallery.offsetHeight - pin.offsetHeight;
      scrollTo({top:scrollY + start + travel * (distance ? index*.4 : index/(choices.length-1)), behavior:'instant'});
      scrollIndex = index;
    }
  }

  function measureDemo() {
    const headerHeight = document.querySelector('header').offsetHeight;
    const available = innerHeight - headerHeight - 95;
    const fits = guided.matches && pin.offsetHeight <= available + 15;
    gallery.classList.toggle('guided', fits);
    const top = fits ? headerHeight + Math.min(110, Math.max(8,(available-pin.offsetHeight)/2)) : headerHeight + 12;
    gallery.style.setProperty('--pin',top+'px');
    gallery.style.setProperty('--run',Math.round(innerHeight * (distance ? .85 : .42 * (choices.length-1)))+'px');
    requestUpdate();
  }
  updateDemo = () => {
    if (!gallery.classList.contains('guided') || viewer.open) return;
    const bounds = gallery.getBoundingClientRect();
    const travel = bounds.height - pin.offsetHeight;
    if (travel < 1) return;
    const top = parseFloat(gallery.style.getPropertyValue('--pin'));
    const fraction = clamp((top-bounds.top)/travel);
    const positionChanged = Math.abs(fraction-lastFraction) > .001;
    lastFraction = fraction;
    if (bounds.bottom > 0 && bounds.top < innerHeight)
      gallery.style.setProperty('--travel', fraction.toFixed(3));
    // Let fast scrolling bring the train to the alarm boundary before the phone unpins.
    if (distance && positionChanged) tripProgress = clamp((fraction-.4)/.5);
    const position = distance ? Number(fraction >= .3) : Math.round(fraction * (choices.length-1));
    if (position !== scrollIndex) {
      scrollIndex = position;
      if (position !== index) select(position);
    }
  };
  select(0);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    gallery.classList.toggle('in-view',visible);
    schedule();
  }, {threshold:.35}).observe(pin);
  new ResizeObserver(measureDemo).observe(pin);
  guided.addEventListener('change',measureDemo);
  window.addEventListener('resize',measureDemo);
  measureDemo();

  preview.addEventListener('click', () => jump(index+1));
  for (const link of gallery.querySelectorAll('a:not([target])')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      if (link === expand) { viewer.showModal(); schedule(); }
      else jump(choices.indexOf(link));
    });
  }
  previous.addEventListener('click', () => select(index-1));
  next.addEventListener('click', () => select(index+1));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => { setZoom(false); schedule(); });
  zoom.addEventListener('click', () => setZoom(!area.classList.contains('zoomed')));
  area.querySelector('img').addEventListener('click', event => {
    const r = event.target.getBoundingClientRect();
    setZoom(!area.classList.contains('zoomed'), (event.clientX-r.left)/r.width, (event.clientY-r.top)/r.height);
  });
  gallery.addEventListener('keydown', event => {
    if (area.classList.contains('zoomed') || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    jump(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (!viewer.open) choices[index].focus({preventScroll:true});
  });
}
