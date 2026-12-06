// The 3D world: one renderer, an Arctic sky (gradient, stars, moon, northern lights), falling snow, lights with
// moods, a camera with a composed view per scene, and the frame clock everything else runs on.
// Nothing in the app uses setTimeout for game timing: waits and tweens run on this clock (see Scope), so tests can
// run time forward with world.advance(sec) even when the tab is hidden, and `?fast=4` speeds everything up.
import * as THREE from 'three';

export const EASE = {
  lin: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: t => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
  elastic: t => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
};

// The moods. Colours are sRGB hex; `sun` is the moon, really: in December the Sun never rises at the North Pole.
const MOODS = {
  bluehour: {
    top: '#07133a', mid: '#1f3c86', low: '#7b95dc', glow: '#f3b3c6', glowAmt: 0.7,
    hemiSky: '#9db6ff', hemiGround: '#c7d0ee', hemi: 1.3, sun: '#e6eeff', sunAmt: 1.6, sunDir: [-0.55, 0.9, 0.5],
    fog: '#7b95dc', fogNear: 60, fogFar: 300, stars: 0.9, aurora: 1, snow: 1, moon: [-0.42, 0.52, -0.75],
  },
  moonlit: {
    top: '#0e2158', mid: '#3158a8', low: '#9fb8ec', glow: '#ffcdbd', glowAmt: 0.8,
    hemiSky: '#b0c6ff', hemiGround: '#d5dcf2', hemi: 1.45, sun: '#f2f5ff', sunAmt: 1.8, sunDir: [-0.5, 0.85, 0.35],
    fog: '#8fa9e4', fogNear: 60, fogFar: 260, stars: 0.75, aurora: 0.85, snow: 0.6, moon: [0.38, 0.5, -0.78],
  },
  night: {
    top: '#050b24', mid: '#122660', low: '#3a5bb0', glow: '#7f8fe0', glowAmt: 0.5,
    hemiSky: '#7f9cf0', hemiGround: '#b8c4ee', hemi: 1.35, sun: '#d6e2ff', sunAmt: 1.85, sunDir: [-0.4, 0.85, 0.55],
    fog: '#22398a', fogNear: 70, fogFar: 300, stars: 1, aurora: 0.8, snow: 0.5, moon: [0.3, 0.42, -0.85],
  },
  indoor: {
    top: '#3a2418', mid: '#5a3824', low: '#7a4c30', glow: '#ffcf8a', glowAmt: 0.3,
    hemiSky: '#ffe9cf', hemiGround: '#d9b08a', hemi: 1.9, sun: '#fff0d8', sunAmt: 1.6, sunDir: [-0.35, 0.95, 0.6],
    fog: '#6b4630', fogNear: 60, fogFar: 200, stars: 0, aurora: 0, snow: 0, moon: null,
  },
};

const col = hex => new THREE.Color(hex);

// Drawing quality, best first. The pixel ratio is also capped by the screen's own; never below 1 (it would look soft).
const QUALITY = [
  { ratio: 1.5, shadow: 2048 },
  { ratio: 1.25, shadow: 2048 },
  { ratio: 1.25, shadow: 1024 },
  { ratio: 1.0, shadow: 1024 },
];
const QKEY = 'astranorth.quality';

// A group of waits, tweens and per-frame jobs that can all be stopped at once (when a game is left half-way).
// Stopping never rejects: pending promises simply never settle, so the game's script freezes where it was and
// the clean-ups registered with onCancel() run. A game must therefore keep everything it makes inside its ctx.
export class Scope {
  constructor(world) { this.world = world; this.fns = new Set(); this.cleanups = []; this.dead = false; }
  // fn(dt, t) every frame until the returned function is called (or the scope stops).
  every(fn) {
    if (this.dead) return () => {};
    let t = 0;
    const w = dt => { t += dt; fn(dt, t); };
    this.fns.add(w); this.world.updaters.add(w);
    return () => { this.fns.delete(w); this.world.updaters.delete(w); };
  }
  // Runs fn(eased 0..1, raw 0..1) for sec seconds. Resolves at the end.
  tween(sec, fn, ease = 'inOut') {
    return new Promise(res => {
      if (this.dead) return;
      const E = typeof ease === 'function' ? ease : EASE[ease] || EASE.inOut;
      if (sec <= 0) { fn && fn(1, 1); return res(); }
      let t = 0;
      const off = this.every(dt => {
        t += dt;
        const k = Math.min(1, t / sec);
        fn && fn(E(k), k);
        if (k >= 1) { off(); res(); }
      });
    });
  }
  wait(sec) { return this.tween(sec, null); }
  until(cond) { return new Promise(res => { if (this.dead) return; const off = this.every(() => { if (cond()) { off(); res(); } }); }); }
  // A promise for something outside the clock (a tap, a button). executor(resolve) as usual.
  promise(executor) { return new Promise(res => { if (this.dead) return; executor(v => { if (!this.dead) res(v); }); }); }
  onCancel(fn) { if (this.dead) fn(); else this.cleanups.push(fn); }
  cancel() {
    if (this.dead) return;
    this.dead = true;
    for (const w of this.fns) this.world.updaters.delete(w);
    this.fns.clear();
    for (const fn of this.cleanups.splice(0).reverse()) { try { fn(); } catch (e) { console.error(e); } }
  }
}

export class World {
  constructor(host) {
    this.host = host;
    const q = new URLSearchParams(location.search);
    this.speed = Math.max(0.1, +q.get('fast') || 1);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') });
    this.maxRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(this.maxRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'stage';
    host.appendChild(renderer.domElement);
    this.renderer = renderer;
    this.canvas = renderer.domElement;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#6f8fd6', 55, 240);
    this.camera = new THREE.PerspectiveCamera(36, 1.6, 0.3, 900);
    this.view = { pos: new THREE.Vector3(0, 6, 16), target: new THREE.Vector3(0, 1, 0), fov: 36 };
    this.shake = 0;
    this.lift = 0;       // how far up the screen the view's target sits above the middle (0.1 = a tenth of the height): room for cards below

    this.hemi = new THREE.HemisphereLight('#a9c1ff', '#e9e2f5', 1.25);
    this.sun = new THREE.DirectionalLight('#dfe9ff', 1.35);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 4;
    this.sunDir = new THREE.Vector3(-0.55, 0.9, 0.5).normalize();
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.setShadowArea(0, 0, 22);

    this.stage = new THREE.Group();          // everything a screen makes goes in here and is cleared when it ends
    this.scene.add(this.stage);

    this.time = 0;
    this.updaters = new Set();
    this._buildSky();
    this.setMood('bluehour');

    this.clock = new THREE.Clock();
    this.running = false;
    this._loop = this._loop.bind(this);
    new ResizeObserver(() => this.resize()).observe(host);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); else this.start(); });
    // Quality: `?quality=0..3` fixes it; screenshots and `?noadapt` keep the best; otherwise it adapts, starting
    // where it settled last time on this tablet.
    const forced = q.get('quality'), saved = +(() => { try { return localStorage.getItem(QKEY) || 0; } catch (e) { return 0; } })();
    this.quality = { level: 0, top: 0, frames: [], since: 0, calm: 0, probing: 0, fixed: forced != null || q.has('shot') || q.has('noadapt') };
    this.setQuality(forced != null ? +forced : this.quality.fixed ? 0 : saved);
    this.resize();
    if (q.has('fps')) this.stats(true);
  }

  setQuality(level) {
    const Q = this.quality, L = Math.max(0, Math.min(QUALITY.length - 1, level | 0)), want = QUALITY[L];
    Q.level = L; Q.frames = []; Q.since = 0;            // (the next window measures only the new setting)
    this.renderer.setPixelRatio(Math.min(this.maxRatio, want.ratio));
    if (this.sun.shadow.mapSize.x !== want.shadow) {
      this.sun.shadow.mapSize.set(want.shadow, want.shadow);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    if (!Q.fixed) { try { localStorage.setItem(QKEY, String(L)); } catch (e) { /* ignore */ } }
    if (this.starMat) this.resize();
  }
  // Every 2.5 s of drawing: if the middle frame took longer than 24 ms (under about 40 frames a second), draw less;
  // after 20 smooth seconds, try one step better, and if that turns out slow, stay below it for the session.
  _watch(raw) {
    const Q = this.quality;
    if (Q.fixed || raw <= 0 || raw > 0.5) return;
    Q.frames.push(raw); Q.since += raw;
    if (Q.since < 2.5) return;
    const f = Q.frames.sort((a, b) => a - b), mid = f[f.length >> 1];
    Q.frames = []; Q.since = 0;
    if (mid > 0.024 && Q.level < QUALITY.length - 1) {
      if (Q.probing > 0) Q.top = Q.level + 1;      // the step we just tried was too much: never try it again
      Q.probing = 0; Q.calm = 0;
      this.setQuality(Q.level + 1);
      return;
    }
    if (Q.probing > 0) Q.probing--;                // (a step up holds after two smooth windows)
    if (mid < 0.0185 && Q.level > Q.top) { if (++Q.calm >= 8) { Q.calm = 0; Q.probing = 2; this.setQuality(Q.level - 1); } }
    else Q.calm = 0;
  }

  /* ---------------- Sky ---------------- */

  _buildSky() {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(700, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: col('#0b1a44') }, mid: { value: col('#2a4a94') }, low: { value: col('#8fa9e8') }, glow: { value: col('#f6b9c8') }, glowAmt: { value: 0.75 } },
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform vec3 top, mid, low, glow; uniform float glowAmt; varying vec3 d;
          void main(){
            float h = clamp(d.y, -0.2, 1.0);
            vec3 c = mix(low, mid, smoothstep(0.0, 0.28, h));
            c = mix(c, top, smoothstep(0.22, 0.85, h));
            float g = exp(-max(h, 0.0) * 9.0) * glowAmt;          // a warm band low on the horizon
            c = mix(c, glow, clamp(g, 0.0, 1.0));
            c = mix(c, low, smoothstep(0.0, -0.12, h));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }));
    sky.renderOrder = -10; sky.frustumCulled = false;
    this.sky = sky;

    // Stars: points on the upper dome that twinkle.
    const N = 520, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    let s = 12345;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2, y = 0.06 + rnd() * 0.94, r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 650, y * 650, Math.sin(a) * r * 650], i * 3);
      seed[i] = rnd();
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, amt: { value: 1 }, px: { value: 1 } },
      vertexShader: `attribute float seed; uniform float t, px; varying float a;
        void main(){ a = 0.55 + 0.45 * sin(t * (0.6 + seed * 2.2) + seed * 40.0); gl_PointSize = (1.2 + seed * 2.6) * px;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float amt; varying float a;
        void main(){ float d = length(gl_PointCoord - 0.5); float s = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), s * a * amt); }`,
    });
    this.stars = new THREE.Points(sg, this.starMat);
    this.stars.frustumCulled = false; this.stars.renderOrder = -9;

    // The Moon: a pale disc with a soft halo.
    const mc = document.createElement('canvas'); mc.width = mc.height = 256;
    const g = mc.getContext('2d');
    let gr = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,245,0.55)'); gr.addColorStop(0.4, 'rgba(210,225,255,0.16)'); gr.addColorStop(1, 'rgba(200,220,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(128, 128, 44, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(190,200,225,0.5)';
    for (const [x, y, r] of [[112, 116, 9], [140, 138, 12], [146, 108, 6], [118, 146, 5]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, depthWrite: false, fog: false }));
    this.moon.scale.setScalar(170); this.moon.renderOrder = -8;

    // The northern lights: three long curtains of light that ripple.
    this.auroraMat = [];
    this.aurora = new THREE.Group();
    const curtain = (radius, y, height, a0, a1, c1, c2, phase) => {
      const geo = new THREE.PlaneGeometry(1, 1, 96, 1), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = a0 + (a1 - a0) * u;
        const r = radius + Math.sin(u * 9 + phase) * 26;
        p.setXYZ(i, Math.sin(a) * r, y + v * height + Math.sin(u * 23 + phase * 2) * height * 0.07, -Math.cos(a) * r);
      }
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 }, amt: { value: 1 }, c1: { value: col(c1) }, c2: { value: col(c2) }, ph: { value: phase } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float t, amt, ph; uniform vec3 c1, c2; varying vec2 u;
          void main(){
            float x = u.x * 6.2831 + ph;
            float fold = smoothstep(-0.35, 0.75, sin(x * 3.0 + t * 0.2) * 0.6 + sin(x * 7.3 - t * 0.31) * 0.4);      // slow, broad folds
            float fine = 0.55 + 0.45 * sin(x * 86.0 + sin(x * 11.0 + t * 0.8) * 2.5);                             // thin rays that shimmer
            float rays = fold * fine;
            float v = smoothstep(0.0, 0.035, u.y) * exp(-u.y * 3.4) * (1.0 - u.y);
            float ends = smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x);
            vec3 c = mix(c1, c2, smoothstep(0.1, 0.9, u.y));
            gl_FragColor = vec4(c, rays * v * ends * amt * 0.62);
          }`,
      });
      this.auroraMat.push(m);
      const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = -7;
      this.aurora.add(mesh);
    };
    curtain(520, 50, 200, -1.25, 0.55, '#45f5a2', '#7a5cff', 0.0);
    curtain(560, 88, 180, -0.35, 1.3, '#5cf7c4', '#b05cff', 2.1);
    curtain(600, 40, 150, -1.7, -0.5, '#3fe89a', '#4c8dff', 4.4);

    // Falling snow: one draw call, moved in the shader.
    const SN = 900, sp = new Float32Array(SN * 3), ss = new Float32Array(SN);
    for (let i = 0; i < SN; i++) { sp.set([rnd() * 70 - 35, rnd() * 34, rnd() * 70 - 35], i * 3); ss[i] = rnd(); }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    ng.setAttribute('seed', new THREE.BufferAttribute(ss, 1));
    this.snowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { t: { value: 0 }, amt: { value: 1 }, px: { value: 1 }, centre: { value: new THREE.Vector3() } },
      vertexShader: `attribute float seed; uniform float t, px; uniform vec3 centre; varying float a;
        void main(){
          vec3 p = position;
          p.y = mod(p.y - t * (1.1 + seed * 1.3), 34.0);
          p.x += sin(t * (0.4 + seed) + seed * 30.0) * 0.8;
          p.z += cos(t * (0.3 + seed * 0.7) + seed * 17.0) * 0.8;
          p.xz = mod(p.xz - centre.xz + 35.0, 70.0) - 35.0 + centre.xz;
          p.y += centre.y - 6.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          a = smoothstep(60.0, 20.0, -mv.z) * smoothstep(0.6, 2.5, -mv.z);
          gl_PointSize = px * (26.0 + seed * 34.0) / max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float amt; varying float a;
        void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.15, d) * a * amt * 0.9); }`,
    });
    this.snow = new THREE.Points(ng, this.snowMat);
    this.snow.frustumCulled = false; this.snow.renderOrder = 20;

    this.scene.add(sky, this.stars, this.moon, this.aurora, this.snow);
  }

  // 'bluehour' (the village), 'moonlit' (brighter, the slope), 'night' (the sleigh ride), 'indoor' (the workshop).
  // Any value can be overridden: setMood('night', { snow: 0 }).
  setMood(name, over = {}) {
    const m = { ...(MOODS[name] || MOODS.bluehour), ...over };
    this.mood = name;
    const u = this.sky.material.uniforms;
    u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low); u.glow.value.set(m.glow); u.glowAmt.value = m.glowAmt;
    this.hemi.color.set(m.hemiSky); this.hemi.groundColor.set(m.hemiGround); this.hemi.intensity = m.hemi;
    this.sun.color.set(m.sun); this.sun.intensity = m.sunAmt;
    this.sunDir.set(...m.sunDir).normalize();
    this.setShadowArea(this.shadow.x, this.shadow.z, this.shadow.half);
    this.scene.fog.color.set(m.fog); this.scene.fog.near = m.fogNear; this.scene.fog.far = m.fogFar;
    this.starMat.uniforms.amt.value = m.stars; this.stars.visible = m.stars > 0;
    for (const a of this.auroraMat) a.uniforms.amt.value = m.aurora;
    this.aurora.visible = m.aurora > 0;
    this.snowMat.uniforms.amt.value = m.snow; this.snow.visible = m.snow > 0;
    this.moon.visible = !!m.moon;
    this._moonDir = m.moon ? new THREE.Vector3(...m.moon).normalize().multiplyScalar(640) : null;
    this.sky.visible = true;
  }

  // Where shadows are drawn: a square of side 2 x half centred on (x, z).
  setShadowArea(x, z, half) {
    this.shadow = { x, z, half };
    const sc = this.sun.shadow.camera;
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = half * 5 + 40;
    sc.updateProjectionMatrix();
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x, 0, z).addScaledVector(this.sunDir, half * 2.5 + 20);
    this.sun.target.updateMatrixWorld();
  }

  /* ---------------- Camera ---------------- */

  // A composed view. fov is the vertical field of view on a 16:10 screen; narrower screens keep the same width
  // of scene in shot by opening the lens.
  setView(pos, target, fov = this.view.fov) {
    this.view.pos.set(...(pos.isVector3 ? pos.toArray() : pos));
    this.view.target.set(...(target.isVector3 ? target.toArray() : target));
    this.view.fov = fov;
    this._applyView();
  }
  _applyView() {
    const cam = this.camera, a = (this.w || 16) / (this.h || 10);
    // view.fitW: the screen shape whose full width is kept in shot (16:10 by default; a smaller number lets an upright
    // screen crop the sides a little so the subject is bigger)
    const half = Math.tan(THREE.MathUtils.degToRad(this.view.fov) / 2) * (this.view.fitW || 1.6);      // horizontal half-width at distance 1
    cam.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(half / Math.max(a, 0.5))), this.view.fov, 82);
    if (a > (this.view.fitW || 1.6)) cam.fov = this.view.fov;
    cam.aspect = a;
    cam.position.copy(this.view.pos);
    if (this.shake > 0.0005) cam.position.add(new THREE.Vector3(Math.sin(this.time * 61) * this.shake, Math.cos(this.time * 53) * this.shake, 0));
    cam.lookAt(this.view.target);
    const W = this.w || 16, H = this.h || 10;
    if (this.lift) cam.setViewOffset(W, H, 0, H * this.lift, W, H); else if (cam.view) cam.clearViewOffset();
    cam.aspect = a;
    cam.updateProjectionMatrix();
  }
  // Glide to a new view. Returns a promise (use a Scope's version inside games: ctx.flyTo).
  flyTo(scope, pos, target, sec = 1.2, fov = this.view.fov, ease = 'inOut') {
    const p0 = this.view.pos.clone(), t0 = this.view.target.clone(), f0 = this.view.fov;
    const p1 = new THREE.Vector3(...(pos.isVector3 ? pos.toArray() : pos)), t1 = new THREE.Vector3(...(target.isVector3 ? target.toArray() : target));
    return scope.tween(sec, e => { this.view.pos.lerpVectors(p0, p1, e); this.view.target.lerpVectors(t0, t1, e); this.view.fov = f0 + (fov - f0) * e; }, ease);
  }

  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    const px = this.renderer.getPixelRatio() * Math.max(0.8, h / 800);
    this.starMat.uniforms.px.value = px; this.snowMat.uniforms.px.value = px;
    this._applyView();
  }

  /* ---------------- Picking ---------------- */

  ray(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const p = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(p, this.camera);
    return ray;
  }
  // The first of `objects` (or one of their children) under a screen point, as { object: the entry in the list, point }.
  pick(clientX, clientY, objects) {
    const list = objects.filter(o => o && o.visible !== false);
    const hits = this.ray(clientX, clientY).intersectObjects(list, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !list.includes(o)) o = o.parent;
      if (o) return { object: o, point: h.point };
    }
    return null;
  }
  // Where a screen point meets the ground plane y = height.
  groundAt(clientX, clientY, height = 0) {
    const out = new THREE.Vector3();
    return this.ray(clientX, clientY).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), out) ? out : null;
  }
  toScreen(v) {
    const p = (v.isVector3 ? v.clone() : new THREE.Vector3(...v)).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, behind: p.z > 1 };
  }

  /* ---------------- Stage ---------------- */

  // Empties the stage and frees what was made for it (anything marked userData.shared is kept).
  clearStage() {
    // (a disposed texture is uploaded again if it is ever used again, so freeing too much is safe; too little leaks)
    const freeTex = t => { if (t && t.isTexture && !t.userData.shared) t.dispose(); };
    const kill = o => {
      o.traverse(n => {
        if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
        // Every jointed figure has a small texture holding its bone positions; only the skeleton can free it.
        if (n.isSkinnedMesh && n.skeleton) n.skeleton.dispose();
        const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
        for (const m of ms) {
          if (m.userData.shared) continue;
          for (const k of Object.keys(m)) freeTex(m[k]);
          if (m.uniforms) for (const u of Object.values(m.uniforms)) freeTex(u && u.value);
          m.dispose();
        }
      });
    };
    for (const c of [...this.stage.children]) { kill(c); this.stage.remove(c); }
    this.shake = 0; this.lift = 0; this.view.fitW = 0;
  }

  /* ---------------- Clock ---------------- */

  start() { if (this.running || document.hidden) return; this.running = true; this.clock.getDelta(); requestAnimationFrame(this._loop); }
  stop() { this.running = false; }
  _loop() {
    if (!this.running) return;
    const raw = this.clock.getDelta(), dt = Math.min(raw, 0.1) * this.speed;
    this._watch(raw);
    // Fast-forward in small steps so tweens and physics see ordinary frame times.
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let i = 0; i < n; i++) this.tick(dt / n);
    this.render();
    if (this._stats) this._tick(dt / this.speed);
    requestAnimationFrame(this._loop);
  }
  tick(dt) {
    this.time += dt;
    for (const fn of [...this.updaters]) { try { fn(dt); } catch (e) { console.error(e); this.updaters.delete(fn); } }
  }
  render() {
    const t = this.time;
    this.starMat.uniforms.t.value = t; this.snowMat.uniforms.t.value = t;
    for (const a of this.auroraMat) a.uniforms.t.value = t;
    this._applyView();
    this.snowMat.uniforms.centre.value.copy(this.view.target);
    this.sky.position.copy(this.camera.position);
    this.stars.position.copy(this.camera.position);
    this.aurora.position.set(this.camera.position.x, 0, this.camera.position.z);
    if (this.moon.visible && this._moonDir) this.moon.position.copy(this.camera.position).add(this._moonDir);
    this.renderer.render(this.scene, this.camera);
  }
  // Testing aid: run time forward (works while the tab is hidden).
  advance(sec, step = 1 / 30) { for (let t = 0; t < sec; t += step) this.tick(step); this.render(); }

  stats(on) {
    if (!on) { this._stats?.el.remove(); this._stats = null; return; }
    const el = document.createElement('div'); el.className = 'fps'; this.host.appendChild(el);
    this._stats = { el, n: 0, t: 0, worst: 0 };
  }
  _tick(dt) {
    const s = this._stats; s.n++; s.t += dt; s.worst = Math.max(s.worst, dt);
    if (s.t < 0.5) return;
    const r = this.renderer.info.render;
    s.el.textContent = `${(s.n / s.t).toFixed(0)} fps (slowest ${(1 / s.worst).toFixed(0)}) · ${(r.triangles / 1000).toFixed(0)}k tris · ${r.calls} calls · ${this.w}×${this.h} @${this.renderer.getPixelRatio().toFixed(2)} · quality ${this.quality.level}`;
    s.n = 0; s.t = 0; s.worst = 0;
  }
}
