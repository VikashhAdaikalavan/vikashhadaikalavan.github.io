(() => {
  const canvas = document.querySelector('.model canvas');
  const ctx = canvas.getContext('2d');
  const { sin, cos, PI, hypot } = Math;
  const tau = 2 * PI;
  const shapes = [
    {
      name: 'Trefoil knot', pose: [-0.28, 0.18, 0.38], radius: 0.78, rings: 168, sides: 28,
      curve: t => [sin(t) + 2 * sin(2*t), cos(t) - 2 * cos(2*t), -sin(3*t)]
    },
    {
      name: 'Wavy torus', pose: [0.64, 0.2, -0.38], radius: 1.04, rings: 104, sides: 36,
      curve: t => [2.5 * cos(t), 2.5 * sin(t), 0.78 * sin(4*t)]
    },
    {
      name: 'Cinquefoil knot', pose: [0.42, 0.29, 0.15], radius: 0.49, rings: 200, sides: 20,
      curve: t => [(2.5 + cos(5*t))*cos(2*t), (2.5 + cos(5*t))*sin(2*t), sin(5*t)]
    }
  ];
  const infinity = {
    name: 'Infinity loop', pose: [0, 0, 0], radius: .55, rings: 144, sides: 24,
    curve: t => [3*sin(t), 1.5*sin(2*t), .78*cos(t)]
  };
  const promptButton = document.getElementById('prompt');
  const [chipHint, planeHint] = document.querySelectorAll('.model .clue');
  let ascii = false;
  function showClue() {
    planeHint.hidden = shapes[index] !== infinity;
    chipHint.hidden = !ascii || !planeHint.hidden;
  }
  function revealModel() {
    if (canvas.getBoundingClientRect().bottom > innerHeight) {
      canvas.closest('figure').scrollIntoView({block:'center'});
    }
  }
  promptButton.addEventListener('click', () => {
    ascii = !ascii;
    promptButton.setAttribute('aria-pressed', String(ascii));
    promptButton.title = ascii ? 'Back to wireframe' : 'What if the knot was made of text?';
    showClue();
    schedule();
    if (ascii) revealModel();
  });

  const unit = v => {
    const length = hypot(...v);
    return v.map(n => n / length);
  };
  const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const subtract = (a,b) => a.map((v,i) => v - b[i]);

  // Build circular cross sections perpendicular to the curve at equal arc intervals.
  function buildTube({ curve, radius, rings, sides }) {
    const points = [], faces = [], lengths = [0];
    const samples = rings * 12;
    for (let i = 1; i <= samples; i++) {
      const segment = subtract(curve(tau*i/samples), curve(tau*(i-1)/samples));
      lengths.push(lengths[i-1] + hypot(...segment));
    }
    let step = 1;
    for (let i = 0; i < rings; i++) {
      const distance = lengths[samples]*i/rings;
      while (lengths[step] < distance) step++;
      const fraction = (distance-lengths[step-1])/(lengths[step]-lengths[step-1]);
      const t = tau * (step-1+fraction)/samples;
      const center = curve(t);
      const tangent = unit(subtract(curve(t+.001),curve(t-.001)));
      const u = unit(cross(tangent, [0,0,1]));
      const v = cross(tangent,u);
      for (let j = 0; j < sides; j++) {
        const angle = tau*j/sides;
        points.push(center.map((n,k) => n + radius*(u[k]*cos(angle)+v[k]*sin(angle))));
        const row = i*sides, next = (i+1)%rings*sides, col = (j+1)%sides;
        faces.push([row+j, row+col, next+col, next+j]);
      }
    }
    // A sphere around the model fits every pose without changing the camera.
    const extent = points.reduce((max, point) => Math.max(max, hypot(...point)), 0);
    return { points, faces, extent };
  }

  let index = 0, mesh, pitch, yaw, roll, frame, drag;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('rotation');
  let playing = !motion.matches, inViewport = false, last = 0, phase = 0;
  const palette = Array.from({length:101}, (_,i) => [
    'rgb(12,' + (17+i*.14) + ',16)',
    'rgb(' + 1.62*i + ',' + 2.52*i + ',' + .85*i + ')'
  ]);

  function setRotation(on) {
    playing = on;
    document.querySelector('.landing').classList.toggle('paused', !on);
    const label = playing ? 'Pause rotation' : 'Start rotation';
    toggle.setAttribute('aria-label',label);
    toggle.title = label;
    toggle.querySelector('path').setAttribute('d',playing ? 'M7 5v14m10-14v14' : 'M6 4l13 8-13 8Z');
    last = 0;
    schedule();
  }
  toggle.addEventListener('click', () => setRotation(!playing));
  motion.addEventListener('change', () => setRotation(!motion.matches));
  new IntersectionObserver(([entry]) => {
    inViewport = entry.isIntersecting;
    last = 0;
    if (inViewport) schedule();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (!document.hidden) schedule();
  });
  setRotation(playing);

  function reset() {
    phase = 0;
    [pitch,yaw,roll] = shapes[index].pose;
    schedule();
  }
  function select(offset) {
    index = (index+offset+shapes.length)%shapes.length;
    mesh = buildTube(shapes[index]);
    canvas.setAttribute('aria-label', '3D ' + shapes[index].name);
    document.getElementById('shape').textContent = shapes[index].name;
    showClue();
    reset();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function paintFaces(target, faces, solid) {
    target.lineJoin = 'round';
    for (const {a,b,c,d,shade} of faces) {
      target.beginPath();
      target.moveTo(a[0],a[1]);
      target.lineTo(b[0],b[1]);
      target.lineTo(c[0],c[1]);
      target.lineTo(d[0],d[1]);
      target.closePath();
      const [fill,line] = palette[shade];
      target.fillStyle = solid ? line : fill;
      target.strokeStyle = line;
      target.fill();
      target.stroke();
    }
  }

  // Shade the same projected faces on a grid with one pixel per character.
  const grid = document.createElement('canvas');
  const ink = grid.getContext('2d', {willReadFrequently:true});
  function drawText(faces, width, height, zoom) {
    const letters = 'VIKASHH';
    const lineHeight = Math.max(8, height / 43);
    ctx.font = 'bold ' + lineHeight + 'px monospace';
    const cell = ctx.measureText('M').width;
    const cols = Math.max(1,Math.floor(width/cell)), rows = Math.max(1,Math.floor(height/lineHeight));
    if (grid.width !== cols || grid.height !== rows) {
      grid.width = cols;
      grid.height = rows;
    }
    ink.setTransform(zoom/cell,0,0,zoom/lineHeight,cols/2,rows/2);
    ink.fillStyle = 'black';
    ink.fillRect(-width,-height,2*width,2*height);
    ink.lineWidth = cell/zoom;
    paintFaces(ink, faces, true);
    const pixels = ink.getImageData(0,0,cols,rows).data;
    ctx.fillStyle = '#b2ff72';
    ctx.textBaseline = 'middle';
    for (let y=0; y<rows; y++) {
      let row = '';
      for (let x=0; x<cols; x++) {
        const light = pixels[4*(y*cols+x)+1];
        row += light < 145 ? ' .:+='[Math.floor(light/29)] : letters[(x+2*y)%letters.length];
      }
      ctx.fillText(row,-cols*cell/2,(y+.5-rows/2)*lineHeight);
    }
    // Mask the lit surface with the letters, retaining depth as the knot turns.
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(grid,-cols*cell/2,-rows*lineHeight/2,cols*cell,rows*lineHeight);
    ctx.globalCompositeOperation = 'source-over';
  }

  function draw(now) {
    frame = null;
    if (playing && inViewport && !drag && !document.hidden) {
      schedule();
      if (last && now - last < 30) return;
      phase += last ? Math.min(now - last, 80) * .00027 : 0;
      last = now;
    }
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(2.5,Math.max(1.5,window.devicePixelRatio));
    const w = Math.round(width*scale), h = Math.round(height*scale);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,width,height);
    // Spin about the origin. Neither the pivot nor scale depends on projected bounds.
    const cr = cos(roll + phase), sr = sin(roll + phase);
    const cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw);
    const vertices = mesh.points.map(([x,y,z]) => {
      const a = x*cr-y*sr, b = x*sr+y*cr;
      const X = a*cy+z*sy, depth = z*cy-a*sy;
      const Y = b*cp-depth*sp, Z = b*sp+depth*cp;
      return [X,Y,Z];
    });
    const zoom = Math.min(width,height)*.49 / mesh.extent;
    ctx.translate(width/2,height/2);

    // Only draw outward faces. Nearer patches hide the grid on the far side.
    const visible = [];
    for (const face of mesh.faces) {
      const [a,b,c,d] = face.map(i => vertices[i]);
      const normal = cross(subtract(b,a),subtract(d,a));
      if (normal[2] <= 0) continue;
      const z = (a[2]+c[2])/2;
      const [nx,ny,nz] = unit(normal);
      const light = Math.max(0, -.33*nx-.62*ny+.7*nz);
      const intensity = Math.min(1,Math.max(.18,.49+.4*light+z*.12));
      visible.push({ a,b,c,d,z,shade:Math.round(intensity*100) });
    }
    visible.sort((a,b) => a.z-b.z);
    if (ascii) return drawText(visible,width,height,zoom);
    ctx.scale(zoom,zoom);
    ctx.lineWidth = Math.min(1,width/480)/zoom;
    paintFaces(ctx, visible, false);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, pitch, yaw, id: e.pointerId };
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const speed = PI/canvas.clientWidth;
    yaw = drag.yaw + (e.clientX-drag.x)*speed;
    pitch = drag.pitch + (e.clientY-drag.y)*speed;
    schedule();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; last = 0; schedule(); });
  canvas.addEventListener('dblclick', reset);
  canvas.addEventListener('keydown', e => {
    switch(e.key) {
      case 'ArrowUp': pitch -= .15; break;
      case 'ArrowDown': pitch += .15; break;
      case 'ArrowRight': yaw += .15; break;
      case 'ArrowLeft': yaw -= .15; break;
      case 'Home': reset(); break;
      default: return;
    }
    e.preventDefault();
    schedule();
  });
  document.getElementById('previous').addEventListener('click', () => select(-1));
  document.getElementById('next').addEventListener('click', () => select(1));
  new ResizeObserver(schedule).observe(canvas);
  function openShape() {
    const fromPuzzle = location.hash === '#infinity';
    if (!fromPuzzle && !hasLoop()) return;
    if (!shapes.includes(infinity)) shapes.push(infinity);
    if (!fromPuzzle) return;
    select(shapes.indexOf(infinity)-index);
    revealModel();
  }
  function hasLoop() {
    try { return sessionStorage.getItem('infinity') === 'unlocked'; }
    catch { return false; }
  }
  window.addEventListener('hashchange', openShape);
  window.addEventListener('pageshow', e => { if (e.persisted) openShape(); });
  select(0);
  openShape();
})();
