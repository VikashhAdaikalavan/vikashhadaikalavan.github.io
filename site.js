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
const clamp = value => Math.min(1, Math.max(0, value));
const landing = document.querySelector('.landing');
const entries = [...document.querySelectorAll('.entry, .entry-block')];
let pending = false;

// Measure untransformed containers, then update the artwork in one frame.
function updateScene() {
  pending = false;
  const h = window.innerHeight;
  const still = motion.matches;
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
  const reveal = new IntersectionObserver(changes => {
    for (const { target, isIntersecting, boundingClientRect } of changes) {
      if (isIntersecting) target.classList.add('arriving');
      else if (boundingClientRect.top >= innerHeight) target.classList.remove('arriving');
    }
  }, { threshold: [0, .12] });

  for (const panel of panels) {
    reveal.observe(panel);
    const button = panel.querySelector('h2 button');
    const dialog = panel.querySelector('dialog');
    button.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }
}
