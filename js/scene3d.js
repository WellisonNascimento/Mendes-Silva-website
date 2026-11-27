'use strict';

/* ══════════════════════════════════════════════════════════════
   CENA 3D DO HERO — malha jurisdicional
   Renderizador próprio sobre Canvas 2D: projeção em perspectiva,
   ordenação por profundidade e amortecimento de rotação.
   Sem bibliotecas externas, sem CDN, sem WebGL — máximo controle
   e nenhuma superfície de ataque adicional.
   ══════════════════════════════════════════════════════════════ */

const TAU = Math.PI * 2;
const NODE_COUNT = 184;
const HUB_COUNT = 14;

/** Distribuição quase uniforme de pontos sobre a esfera (Fibonacci). */
function fibonacciSphere(total) {
  const pts = [];
  const golden = Math.PI * (1 + Math.sqrt(5));
  for (let i = 0; i < total; i += 1) {
    const k = i + 0.5;
    const phi = Math.acos(1 - (2 * k) / total);
    const theta = golden * k;
    pts.push({
      x: Math.cos(theta) * Math.sin(phi),
      y: Math.cos(phi),
      z: Math.sin(theta) * Math.sin(phi),
    });
  }
  return pts;
}

function normalize(p) {
  const l = Math.hypot(p.x, p.y, p.z) || 1;
  return { x: p.x / l, y: p.y / l, z: p.z / l };
}

/** Interpolação esférica (great-circle) entre dois vetores unitários. */
function slerp(a, b, t) {
  let dot = a.x * b.x + a.y * b.y + a.z * b.z;
  dot = Math.min(1, Math.max(-1, dot));
  const omega = Math.acos(dot);
  if (omega < 1e-5) return { x: a.x, y: a.y, z: a.z };
  const so = Math.sin(omega);
  const s1 = Math.sin((1 - t) * omega) / so;
  const s2 = Math.sin(t * omega) / so;
  return { x: a.x * s1 + b.x * s2, y: a.y * s1 + b.y * s2, z: a.z * s1 + b.z * s2 };
}

/** Anéis de latitude e meridianos, como polilinhas de pontos unitários. */
function buildGraticule() {
  const lines = [];
  const STEPS = 64;

  for (const lat of [-60, -30, 0, 30, 60]) {
    const rad = (lat * Math.PI) / 180;
    const r = Math.cos(rad);
    const y = Math.sin(rad);
    const ring = [];
    for (let i = 0; i <= STEPS; i += 1) {
      const a = (i / STEPS) * TAU;
      ring.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r });
    }
    lines.push({ pts: ring, weight: lat === 0 ? 1.5 : 1 });
  }

  for (let m = 0; m < 6; m += 1) {
    const lon = (m / 6) * Math.PI;
    const mer = [];
    for (let i = 0; i <= STEPS; i += 1) {
      const a = (i / STEPS) * TAU;
      const sx = Math.sin(a);
      mer.push({ x: sx * Math.cos(lon), y: Math.cos(a), z: sx * Math.sin(lon) });
    }
    lines.push({ pts: mer, weight: 0.85 });
  }
  return lines;
}

/** Arestas: cada nó ligado aos vizinhos mais próximos (grafo esparso). */
function buildEdges(nodes) {
  const edges = [];
  const seen = new Set();
  for (let i = 0; i < nodes.length; i += 1) {
    const dists = [];
    for (let j = 0; j < nodes.length; j += 1) {
      if (i === j) continue;
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      dists.push({ j, d: dx * dx + dy * dy + dz * dz });
    }
    dists.sort((a, b) => a.d - b.d);
    for (let k = 0; k < 3; k += 1) {
      const j = dists[k].j;
      const key = i < j ? i + ':' + j : j + ':' + i;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([i, j]);
    }
  }
  return edges;
}

export function initGlobe(canvas) {
  if (!canvas || !canvas.getContext) return null;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nodes = fibonacciSphere(NODE_COUNT);
  const edges = buildEdges(nodes);
  const graticule = buildGraticule();

  // hubs = "jurisdições": nós destacados em dourado
  const hubs = [];
  const step = Math.floor(NODE_COUNT / HUB_COUNT);
  for (let i = 0; i < HUB_COUNT; i += 1) hubs.push(i * step + 3);
  const hubSet = new Set(hubs);

  // arcos entre pares de hubs
  const arcs = [];
  for (let i = 0; i < HUB_COUNT; i += 1) {
    const a = hubs[i];
    const b = hubs[(i * 5 + 3) % HUB_COUNT];
    if (a === b) continue;
    arcs.push({
      a: nodes[a],
      b: nodes[b],
      t: Math.random(),
      speed: 0.055 + Math.random() * 0.05,
    });
  }

  const state = {
    ay: 0.4,
    ax: -0.22,
    targetAy: 0,
    targetAx: 0,
    spin: reduced ? 0 : 0.085,
    inertia: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    w: 0,
    h: 0,
    dpr: 1,
    visible: true,
    raf: 0,
    last: 0,
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = Math.round(rect.width);
    state.h = Math.round(rect.height);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function rotate(p) {
    const cy = Math.cos(state.ay);
    const sy = Math.sin(state.ay);
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    const cx = Math.cos(state.ax);
    const sx = Math.sin(state.ax);
    const y2 = p.y * cx - z1 * sx;
    const z2 = p.y * sx + z1 * cx;
    return { x: x1, y: y2, z: z2 };
  }

  const CAM = 3.2;
  function project(p, cx, cy, R) {
    const s = (R * CAM) / (CAM - p.z);
    return { x: cx + p.x * s, y: cy + p.y * s, z: p.z, s: s / R };
  }

  function draw(dt) {
    const { w, h } = state;
    if (!w || !h) return;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.34;

    ctx.clearRect(0, 0, w, h);

    // halo interno
    const halo = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.7);
    halo.addColorStop(0, 'rgba(28, 66, 122, 0.5)');
    halo.addColorStop(0.45, 'rgba(11, 26, 54, 0.32)');
    halo.addColorStop(1, 'rgba(4, 8, 15, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.7, 0, TAU);
    ctx.fill();

    // corpo da esfera
    const body = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, R * 0.05, cx, cy, R * 1.02);
    body.addColorStop(0, 'rgba(21, 51, 96, 0.92)');
    body.addColorStop(0.6, 'rgba(8, 19, 40, 0.9)');
    body.addColorStop(1, 'rgba(3, 7, 16, 0.96)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();

    // graticulado
    ctx.lineWidth = 1;
    for (const line of graticule) {
      const pts = line.pts.map((p) => project(rotate(p), cx, cy, R));
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const front = p.z > -0.02;
        if (!front) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.strokeStyle = 'rgba(139, 166, 205, ' + (0.13 * line.weight).toFixed(3) + ')';
      ctx.stroke();
    }

    // nós rotacionados
    const rp = new Array(nodes.length);
    for (let i = 0; i < nodes.length; i += 1) {
      rp[i] = project(rotate(nodes[i]), cx, cy, R);
    }

    // arestas (profundidade define opacidade)
    for (let e = 0; e < edges.length; e += 1) {
      const a = rp[edges[e][0]];
      const b = rp[edges[e][1]];
      const depth = (a.z + b.z) / 2;
      if (depth < -0.35) continue;
      const alpha = 0.05 + Math.max(0, depth + 0.35) * 0.2;
      ctx.strokeStyle = 'rgba(158, 186, 226, ' + alpha.toFixed(3) + ')';
      ctx.lineWidth = depth > 0.3 ? 0.9 : 0.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // arcos entre jurisdições + pulso viajante
    for (const arc of arcs) {
      if (!reduced) {
        arc.t += arc.speed * dt;
        if (arc.t > 1.35) arc.t = -0.2;
      }
      const segs = 26;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i <= segs; i += 1) {
        const t = i / segs;
        const base = slerp(arc.a, arc.b, t);
        const lift = 1 + 0.19 * Math.sin(Math.PI * t);
        const p = project(rotate({ x: base.x * lift, y: base.y * lift, z: base.z * lift }), cx, cy, R);
        if (p.z < -0.15) {
          drawing = false;
          continue;
        }
        if (!drawing) {
          ctx.moveTo(p.x, p.y);
          drawing = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.strokeStyle = 'rgba(200, 164, 92, 0.2)';
      ctx.stroke();

      // pulso
      if (arc.t >= 0 && arc.t <= 1) {
        const trail = 0.16;
        for (let i = 0; i < 9; i += 1) {
          const t = arc.t - (i / 9) * trail;
          if (t < 0) break;
          const base = slerp(arc.a, arc.b, t);
          const lift = 1 + 0.19 * Math.sin(Math.PI * t);
          const p = project(rotate({ x: base.x * lift, y: base.y * lift, z: base.z * lift }), cx, cy, R);
          if (p.z < -0.1) continue;
          const alpha = (1 - i / 9) * 0.85 * Math.min(1, (p.z + 0.4) / 0.8);
          ctx.fillStyle = 'rgba(244, 230, 196, ' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.1 * p.s, 0, TAU);
          ctx.fill();
        }
      }
    }

    // nós
    for (let i = 0; i < rp.length; i += 1) {
      const p = rp[i];
      if (p.z < -0.42) continue;
      const depth = (p.z + 1) / 2;
      const isHub = hubSet.has(i);
      const r = (isHub ? 2.5 : 1.25) * p.s;

      if (isHub) {
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5.5);
        glow.addColorStop(0, 'rgba(226, 201, 143, ' + (0.5 * depth).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(200, 164, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 5.5, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = isHub
        ? 'rgba(244, 230, 196, ' + (0.35 + depth * 0.6).toFixed(3) + ')'
        : 'rgba(176, 200, 232, ' + (0.12 + depth * 0.42).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    }

    // terminador: sombra suave no limbo
    const shade = ctx.createRadialGradient(cx + R * 0.35, cy + R * 0.4, R * 0.2, cx, cy, R * 1.03);
    shade.addColorStop(0, 'rgba(3, 6, 12, 0)');
    shade.addColorStop(0.72, 'rgba(3, 6, 12, 0.12)');
    shade.addColorStop(1, 'rgba(3, 6, 12, 0.66)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();

    // anel de contorno
    ctx.strokeStyle = 'rgba(200, 164, 92, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
  }

  function frame(now) {
    const dt = Math.min((now - state.last) / 1000 || 0, 0.05);
    state.last = now;

    state.ay += state.spin * dt + state.inertia;
    state.inertia *= 0.93;
    if (Math.abs(state.inertia) < 1e-5) state.inertia = 0;

    const k = reduced ? 0.14 : 0.055;
    state.ay += (state.targetAy - state.ay) * k * 0.35;
    state.ax += (state.targetAx - state.ax) * k;

    draw(dt);
    state.raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (state.raf) return;
    state.last = performance.now();
    state.raf = window.requestAnimationFrame(frame);
  }
  function stop() {
    if (!state.raf) return;
    window.cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  /* ── interação ─────────────────────────────────────────── */
  const host = canvas.parentElement || canvas;

  function pointerAim(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    state.targetAx = -0.22 + ny * 0.85;
    state.targetAy = state.ay + nx * 0.5;
  }

  host.addEventListener('pointermove', (ev) => {
    if (state.dragging) return;
    pointerAim(ev.clientX, ev.clientY);
  });
  host.addEventListener('pointerleave', () => {
    if (state.dragging) return;
    state.targetAx = -0.22;
    state.targetAy = state.ay;
  });

  canvas.addEventListener('pointerdown', (ev) => {
    state.dragging = true;
    state.lastX = ev.clientX;
    state.lastY = ev.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!state.dragging) return;
    const dx = ev.clientX - state.lastX;
    const dy = ev.clientY - state.lastY;
    state.lastX = ev.clientX;
    state.lastY = ev.clientY;
    state.ay += dx * 0.006;
    state.targetAy = state.ay;
    state.ax = Math.max(-1.1, Math.min(1.1, state.ax + dy * 0.005));
    state.targetAx = state.ax;
    state.inertia = dx * 0.0009;
  });
  const endDrag = () => {
    state.dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  /* ── ciclo de vida ─────────────────────────────────────── */
  const ro = new ResizeObserver(() => {
    resize();
    draw(0);
  });
  ro.observe(canvas);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          state.visible = entry.isIntersecting;
          if (entry.isIntersecting) start();
          else stop();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (state.visible) start();
  });

  resize();
  draw(0);
  start();

  return {
    nodes: nodes.length,
    hubs: hubs.length,
    destroy() {
      stop();
      ro.disconnect();
    },
  };
}