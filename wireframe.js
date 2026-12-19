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
    reset();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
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
    ctx.scale(zoom,zoom);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.min(1,width/480)/zoom;

    // Only draw outward faces. Nearer patches hide the grid on the far side.
    const visible = [];
    for (const face of mesh.faces) {
      const [a,b,c,d] = face.map(i => vertices[i]);
      const normal = cross(subtract(b,a),subtract(d,a));
      if (normal[2] <= 0) continue;
      visible.push({ a,b,c,d, normal, z:(a[2]+c[2])/2 });
    }
    visible.sort((a,b) => a.z-b.z);
    for (const {a,b,c,d,normal,z} of visible) {
      const [nx,ny,nz] = unit(normal);
      const light = Math.max(0, -.33*nx-.62*ny+.7*nz);
      const intensity = Math.min(1,Math.max(.18,.49+.4*light+z*.12));
      ctx.beginPath();
      ctx.moveTo(a[0],a[1]);
      ctx.lineTo(b[0],b[1]);
      ctx.lineTo(c[0],c[1]);
      ctx.lineTo(d[0],d[1]);
      ctx.closePath();
      const [fill, line] = palette[Math.round(intensity*100)];
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.stroke();
    }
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
  select(0);
})();
