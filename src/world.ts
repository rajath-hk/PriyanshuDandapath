// The 3D stage. Two sets share one canvas:
//   ridge: a monumental cine lens on a misty ridge (hero, about, craft, dive, contact)
//   hall:  dark haze with the featured films as hanging screens, then the reel of all films
// Every scroll shot is a pair of camera/lens states; main.ts says which shot we are in.

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { stillUrl, type Film } from "./config";

const { lerp, clamp, smoothstep, degToRad } = THREE.MathUtils;
const LAMP = new THREE.Color("#ffa65c");
const AXIS_Y = 6; // height of the lens axis above the ridge

/* Shots ------------------------------------------------------------------- */

interface State {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Lens shift: where the subject sits on screen, -1..1 from centre. */
  shift: [number, number];
  /** 0 assembled, 1 exploded along its axis. */
  explode: number;
  /** Aperture in the lens, 0 closed, 1 wide open. */
  iris: number;
  /** 0 blue hour, 1 sunrise. */
  dawn: number;
  beam: number;
  /** Full-screen iris wipe, 0 black, 1 clear. */
  wipe: number;
}
interface Shot {
  set: "ridge" | "hall";
  from: State;
  to: State;
}

const base: State = {
  pos: [0, 0, 0], look: [0, 0, 0], fov: 32, shift: [0, 0],
  explode: 0, iris: 0.55, dawn: 0, beam: 0, wipe: 1,
};
const shot = (set: Shot["set"], from: Partial<State>, to: Partial<State>): Shot => {
  const a = { ...base, ...from };
  return { set, from: a, to: { ...a, ...to } };
};

const SCREEN_GAP = 30;
const screenX = (i: number) => (i % 2 ? 6.5 : -5.5);

function buildShots(featured: Film[]): Shot[] {
  const reelZ = -featured.length * SCREEN_GAP - 22;
  return [
    // Open: low three-quarter view, beam crossing the frame
    shot("ridge",
      { pos: [15, 3.4, 27], look: [0.5, 6.2, 1], fov: 31, shift: [0.06, 0.2], iris: 0.5, beam: 1 },
      { pos: [11, 4.4, 25], iris: 0.6 }),
    // About: square to the glass, the portrait behind the open blades
    shot("ridge",
      { pos: [0.6, AXIS_Y, 27], look: [0, AXIS_Y, 0], fov: 33, shift: [0.5, 0.02], iris: 0.74 },
      { pos: [0, AXIS_Y, 23.5], iris: 0.85 }),
    // Craft: the lens comes apart, camera trucks front to back
    shot("ridge",
      { pos: [21, 9.4, 31], look: [0, AXIS_Y, 12.5], fov: 36, shift: [0.42, 0.06], explode: 1, iris: 0.6 },
      { pos: [22, 8.6, 27], look: [0, AXIS_Y, 11] }),
    shot("ridge",
      { pos: [19, 8.8, 17], look: [0, AXIS_Y, 3], fov: 35, shift: [0.4, 0.06], explode: 1, iris: 0.85 },
      { pos: [18, 8, 13], look: [0, AXIS_Y, 2], iris: 0.2 }),
    shot("ridge",
      { pos: [20, 8.4, 3], look: [0, AXIS_Y, -7], fov: 35, shift: [0.42, 0.06], explode: 1, iris: 0.7 },
      { pos: [19, 7.4, -2], look: [0, AXIS_Y, -8] }),
    // Dive: straight down the axis, through every element
    shot("ridge",
      { pos: [0, AXIS_Y, 44], look: [0, AXIS_Y, -60], fov: 40, explode: 1, iris: 0.9 },
      { pos: [0, AXIS_Y, -3], fov: 58, iris: 1.5 }),
    // Work: one hanging screen per featured film
    ...featured.map((film, i) => {
      const z = -i * SCREEN_GAP;
      const wide = film.ratio === "16:9";
      const x = screenX(i);
      return shot("hall",
        { pos: [x * -0.12, 4.6, z + 20], look: [x, 4.9, z], fov: 32, shift: [Math.sign(x) * (wide ? 0.4 : 0.36), 0] },
        { pos: [x * 0.1, 4.6, z + (wide ? 17.5 : 16)] });
    }),
    // Reel: all films on one wheel
    shot("hall",
      { pos: [-9, 13, reelZ + 34], look: [0, 10, reelZ], fov: 38 },
      { pos: [6, 9, reelZ + 29] }),
    // Films list covers the canvas; the stage waits behind it for sunrise
    shot("ridge",
      { pos: [-13, 4.6, -21], look: [1, 7.4, 4], fov: 34, shift: [0.44, 0.02], iris: 0.8, dawn: 1, beam: 1 }, {}),
    shot("ridge",
      { pos: [-13, 4.6, -21], look: [1, 7.4, 4], fov: 34, shift: [0.44, 0.02], iris: 0.8, dawn: 1, beam: 1 },
      { pos: [-11, 6.2, -24] }),
  ];
}

const fields = (a: State, b: State, n: (x: number, y: number) => number): State => {
  return {
    pos: [n(a.pos[0], b.pos[0]), n(a.pos[1], b.pos[1]), n(a.pos[2], b.pos[2])],
    look: [n(a.look[0], b.look[0]), n(a.look[1], b.look[1]), n(a.look[2], b.look[2])],
    fov: n(a.fov, b.fov),
    shift: [n(a.shift[0], b.shift[0]), n(a.shift[1], b.shift[1])],
    explode: n(a.explode, b.explode), iris: n(a.iris, b.iris), dawn: n(a.dawn, b.dawn),
    beam: n(a.beam, b.beam), wipe: n(a.wipe, b.wipe),
  };
};
const mix = (a: State, b: State, t: number) => fields(a, b, (x, y) => lerp(x, y, t));

/** The move between two shots: leaves at the speed the first one ends with and arrives at the speed the next one starts with. */
function glide(s: Shot, next: Shot, t: number, arrive: number): State {
  const t2 = t * t, t3 = t2 * t;
  const out = t3 - 2 * t2 + t, inn = (t3 - t2) * arrive;
  const speedOut = fields(s.from, s.to, (x, y) => y - x), speedIn = fields(next.from, next.to, (x, y) => y - x);
  const drift = fields(speedOut, speedIn, (x, y) => x * out + y * inn);
  return fields(mix(s.to, next.from, t2 * (3 - 2 * t)), drift, (x, y) => x + y);
}

/* Shared shader pieces ------------------------------------------------------ */

// Nine overlapping blades, like a real iris: a point is under blade i when it lies past that
// blade's edge, and the visible blade is the last one in the run that covers it.
const IRIS_GLSL = /* glsl */ `
  vec4 irisBlades(vec2 p, float open) { // rgb shade, a = covered
    const float N = 9.0;
    float a0 = (1.0 - open) * 1.3 + 0.2;
    float shade = 0.0, covered = 0.0;
    for (float i = 0.0; i < N; i++) {
      float a = a0 + i * 6.2831853 / N, b = a + 6.2831853 / N;
      float d = dot(p, vec2(cos(a), sin(a))) - open * 0.94;
      float e = dot(p, vec2(cos(b), sin(b))) - open * 0.94;
      if (d > 0.0 && e <= 0.0) {
        covered = 1.0;
        float under = exp(e * 14.0);             // shadow cast by the next blade
        float edge = exp(-d * 60.0);             // bright ground edge
        shade = (0.10 + 0.09 * sin(a * 1.0 + 0.8) + 0.05 * p.y) * (1.0 - 0.75 * under) + edge * 0.35;
      }
    }
    return vec4(vec3(shade), covered);
  }`;

const noiseGLSL = /* glsl */ `
  uniform sampler2D uNoise;
  float fbm(vec2 p) {
    return texture2D(uNoise, p).r * 0.55 + texture2D(uNoise, p * 2.13 + 0.37).r * 0.3 + texture2D(uNoise, p * 4.7 + 0.11).r * 0.15;
  }`;

/** Seamless grey noise, sampled everywhere instead of computing noise per pixel. */
function noiseTexture(size = 256) {
  const rand = mulberry(7);
  const data = new Uint8Array(size * size * 4);
  const layers = [8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, rand) }));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let sum = 0, amp = 0.5;
      for (const { n, v } of layers) {
        const fx = (x / size) * n, fy = (y / size) * n;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = smoothstep(fx - ix, 0, 1), ty = smoothstep(fy - iy, 0, 1);
        const at = (a: number, b: number) => v[(b % n) * n + (a % n)];
        sum += amp * lerp(lerp(at(ix, iy), at(ix + 1, iy), tx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), tx), ty);
        amp /= 2;
      }
      data.fill(clamp(sum / 0.9375, 0, 1) * 255, (y * size + x) * 4, (y * size + x) * 4 + 4);
    }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A machined ring around the Z axis. Corner points are doubled so each face shades flat. */
function ring(outer: number, inner: number, depth: number, bevel = 0.12) {
  const h = depth / 2, b = bevel;
  const corners: [number, number][] = [
    [outer - b, -h], [outer, -h + b], [outer, h - b], [outer - b, h],
    [inner + b, h], [inner, h - b], [inner, -h + b], [inner + b, -h], [outer - b, -h],
  ];
  const pts = corners.flatMap(([x, y]) => [new THREE.Vector2(x, y), new THREE.Vector2(x, y)]).slice(1, -1); // a doubled end point has no normal
  return new THREE.LatheGeometry(pts, 128).rotateX(Math.PI / 2);
}

/**
 * Turned metal: fine lines around the barrel with the odd scratch. With `worn`, the rows that land on the
 * bevels of ring() are rubbed to bare metal, the way black paint goes on a lens that gets used.
 */
function metalTexture(worn: boolean) {
  const w = worn ? 2048 : 512, h = 512, rand = mulberry(worn ? 21 : 22);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const grey = (v: number, a = 1) => `rgb(${v} ${v} ${v} / ${a})`;
  // Coarse passes of the cutting tool under the fine ones, so the lines still read from a distance
  for (let y = 0, coarse = 36; y < h; y++) {
    if (rand() < 0.16) coarse = 18 + rand() * 40;
    c.fillStyle = grey(coarse + rand() * 18);
    c.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < w / 10; i++) { // handling marks: patches where the finish has dulled
    const x = rand() * w, y = rand() * h, r = 14 + rand() * 60;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rand() < 0.5 ? "rgb(0 0 0 / 0.3)" : grey(150, 0.16));
    g.addColorStop(1, "rgb(128 128 128 / 0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < w * 5; i++) { // grain
    c.fillStyle = grey(rand() < 0.5 ? 0 : 190, 0.22);
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand());
  }
  c.lineWidth = 1;
  for (let i = 0; i < w / 7; i++) { // scratches
    const x = rand() * w, y = rand() * h;
    c.strokeStyle = grey(230, 0.12 + rand() * 0.4);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 12 + rand() * 60, y + (rand() - 0.5) * 26);
    c.stroke();
  }
  if (worn)
    for (const k of [0, 2, 4, 6]) {
      const top = h - ((2 * k + 1) / 15) * h, band = h / 15;
      let wear = 0.5;
      for (let x = 0; x < w; x += 2) {
        wear = clamp(wear + (rand() - 0.5) * 0.22, 0.05, 1);
        c.fillStyle = grey(255, wear * 0.75);
        const tall = band * (0.35 + wear * 0.65);
        c.fillRect(x, top + (band - tall) / 2, 2, tall);
      }
    }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function textTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  draw(c);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

/* World --------------------------------------------------------------------- */

export type World = ReturnType<typeof createWorld>;

export function createWorld(canvas: HTMLCanvasElement, films: Film[], calm: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.setClearColor("#000000");
  const small = matchMedia("(max-width: 800px)").matches;
  const featured = films.filter((f) => f.featured);
  const shots = buildShots(featured);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 900);
  const ridge = new THREE.Group();
  const hall = new THREE.Group();
  scene.add(ridge, hall);

  const time = { value: 0 };
  const noise = { value: noiseTexture() };
  const fogColor = { value: new THREE.Color() };
  const dawn = { value: 0 };
  const lampPos = { value: new THREE.Vector3(0, AXIS_Y, 5) };
  const lampPower = { value: 1 };
  scene.fog = new THREE.FogExp2(0x000000, 0.0075);

  /* Light for the metal: a dim studio with two softboxes, baked to an environment map */
  {
    const studio = new THREE.Scene();
    studio.add(new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: `varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `varying vec3 d; void main(){ vec3 c = mix(vec3(.03,.035,.045), vec3(.34,.42,.52), smoothstep(-.25,.9,d.y)); c += vec3(.5,.28,.12)*pow(max(d.z,0.),6.); gl_FragColor = vec4(c,1.); }`,
      }),
    ));
    const box = (x: number, y: number, z: number, w: number, h: number, power: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 1.04, power * 1.1), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      studio.add(m);
    };
    box(22, 26, 14, 26, 7, 7);
    box(-30, 12, 8, 6, 30, 4);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio, 0.02).texture;
    pmrem.dispose();
  }
  const key = new THREE.DirectionalLight("#bcd0e6", 1.6);
  key.position.set(-30, 40, 26);
  ridge.add(key);

  /* Sky */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uNoise: noise, uTime: time, uDawn: dawn },
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform float uTime, uDawn; ${noiseGLSL}
        void main(){
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.);
          vec3 dusk = mix(vec3(.205,.262,.315), vec3(.045,.062,.088), smoothstep(0.,.55,h));
          float sun = max(dot(d, normalize(vec3(.18,.02,1.))), 0.);
          vec3 rise = mix(vec3(.62,.30,.155), vec3(.065,.085,.125), smoothstep(0.,.42,h)) ;
          rise = mix(vec3(.12,.14,.18), rise, .25 + .75*pow(sun, 1.6));
          rise += vec3(1.,.52,.22) * (pow(sun, 60.)*.9 + pow(sun, 8.)*.22);
          vec3 c = mix(dusk, rise, uDawn);
          vec2 uv = d.xz / (h + .22);
          float cloud = fbm(uv*.09 + vec2(uTime*.0006, 0.));
          c *= .82 + .42*smoothstep(.35,.75,cloud)*smoothstep(.0,.18,h);
          gl_FragColor = vec4(c,1.);
        }`,
    }),
  );
  ridge.add(sky);

  /* Terrain: ridged mountains around a flat shelf that carries the lens */
  const simplex = new SimplexNoise({ random: mulberry(11) });
  const ridged = (x: number, z: number) => {
    let sum = 0, amp = 0.5, f = 1;
    for (let i = 0; i < 5; i++) {
      sum += amp * (1 - Math.abs(simplex.noise(x * f, z * f)));
      amp *= 0.5;
      f *= 2.1;
    }
    return sum;
  };
  const height = (x: number, z: number) => {
    const d = Math.hypot(x, z * 0.72);
    const shelf = 1 - smoothstep(d, 6, 27);
    const valley = -7 + ridged(x * 0.022 + 4, z * 0.022) * 8 - 3;
    const far = smoothstep(d, 42, 150) * Math.pow(ridged(x * 0.0075, z * 0.0075 + 9), 2.2) * 62;
    const rough = (ridged(x * 0.16, z * 0.16) - 0.5) * lerp(1.5, 0.75, shelf);
    return lerp(valley, 0.9, shelf) + far + rough;
  };
  const terrainGeo = new THREE.PlaneGeometry(1, 1, small ? 200 : 320, small ? 200 : 320).rotateX(-Math.PI / 2);
  {
    const p = terrainGeo.attributes.position;
    const squeeze = (t: number) => 26 * t + 304 * Math.pow(t, 3.2);
    for (let i = 0; i < p.count; i++) {
      // Squeeze the grid toward the centre: dense rock near the lens, coarse mountains far away.
      const u = p.getX(i) * 2, v = p.getZ(i) * 2;
      const x = Math.sign(u) * squeeze(Math.abs(u)), z = Math.sign(v) * squeeze(Math.abs(v));
      p.setXYZ(i, x, height(x, z), z);
    }
    terrainGeo.computeVertexNormals();
    // The squeezed grid collapses to slivers on its centre lines, which have no usable normal.
    const n = terrainGeo.attributes.normal;
    for (let i = 0; i < n.count; i++) if (!(n.getY(i) > 0.05)) n.setXYZ(i, 0, 1, 0);
  }
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.ShaderMaterial({
      uniforms: { uNoise: noise, uFog: fogColor, uDawn: dawn, uLamp: lampPos, uPower: lampPower },
      vertexShader: /* glsl */ `varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP, vN; uniform vec3 uFog, uLamp; uniform float uDawn, uPower; ${noiseGLSL}
        float bump(vec2 p){ return fbm(p*.05)*.9 + fbm(p*.23+.3)*.34; }
        void main(){
          vec3 toCam = cameraPosition - vP; float dist = length(toCam);
          vec2 p = vP.xz + vP.y*vec2(.7,.4);
          float e = .12 + dist*.004;
          float b = bump(p);
          vec2 g = vec2(bump(p+vec2(e,0.))-b, bump(p+vec2(0.,e))-b)/e;
          vec3 n = normalize(normalize(vN) - vec3(g.x,0.,g.y)*.9/(1.+dist*.02));
          float snow = smoothstep(.62,.88, n.y + (b-.6)*.35);
          vec3 albedo = mix(vec3(.10,.105,.115), vec3(.46,.49,.53), snow) * (.75+.5*b);
          vec3 keyDir = normalize(mix(vec3(-.6,.62,.42), vec3(.2,.16,1.), uDawn));
          vec3 keyCol = mix(vec3(.62,.76,.92), vec3(1.7,.78,.34), uDawn);
          vec3 amb = mix(vec3(.20,.25,.31), vec3(.15,.16,.21), uDawn) * (.6+.4*n.y);
          vec3 c = albedo * (amb + keyCol * max(dot(n,keyDir),0.) * .8);
          vec3 l = uLamp - vP; float ld = length(l);
          c += albedo * vec3(1.,.56,.24) * uPower * 40. * max(dot(n,l/ld)*.8+.2,0.) / (12.+ld*ld);
          float f = 1. - exp(-pow(dist*.0075, 1.5));
          float mist = (1.-smoothstep(-6.,5., vP.y + fbm(vP.xz*.012)*6.)) * smoothstep(10.,60.,dist)*.8;
          f = clamp(max(f, mist), 0., 1.);
          vec3 fogc = uFog + vec3(.55,.24,.08)*uDawn*pow(max(dot(normalize(-toCam), normalize(vec3(.18,.02,1.))),0.),5.);
          gl_FragColor = vec4(mix(c, fogc, f), 1.);
        }`,
    }),
  );
  ridge.add(terrain);

  /* Drifting mist: soft cards that catch the lamp */
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uNoise: noise, uTime: time, uFog: fogColor, uDawn: dawn },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vP; varying float vSeed; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vSeed = modelMatrix[3].x*.013 + modelMatrix[3].z*.007; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vP; varying float vSeed; uniform float uTime, uDawn; uniform vec3 uFog; ${noiseGLSL}
      void main(){
        vec2 q = vUv*vec2(.9,.35) + vSeed;
        float n = fbm(q + vec2(uTime*.006, uTime*.0012));
        float a = smoothstep(.42,.85,n) * smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x)*smoothstep(0.,.4,vUv.y)*smoothstep(1.,.45,vUv.y);
        a *= smoothstep(3.,16., length(cameraPosition - vP)) * smoothstep(.8,5.5, vP.y) * .62; // gone before it meets the ground
        gl_FragColor = vec4(uFog*1.45 + vec3(.16,.07,.02)*uDawn, a);
      }`,
  });
  const mist: THREE.Mesh[] = [];
  for (const [x, y, z, w, h] of [
    [-24, 1, 14, 70, 13], [26, 0, 4, 80, 14], [-8, 0, -26, 110, 18], [10, -1, 36, 80, 10],
    [-50, 4, -50, 150, 30], [60, 4, -60, 160, 32], [0, 8, -110, 260, 40], [0, 3, 80, 220, 26],
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mistMat);
    m.position.set(x, y, z);
    mist.push(m);
    ridge.add(m);
  }

  /* The lens */
  const lens = new THREE.Group();
  lens.position.y = AXIS_Y;
  ridge.add(lens);
  const worn = metalTexture(true), grain = metalTexture(false);
  const black = new THREE.MeshStandardMaterial({ color: "#777f89", map: worn, metalness: 0.85, roughness: 0.42, bumpMap: worn, bumpScale: 1.5, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const rubber = new THREE.MeshStandardMaterial({ color: "#6a7079", map: grain, metalness: 0.6, roughness: 0.52, bumpMap: grain, bumpScale: 2, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ color: "#9a9fa5", metalness: 1, roughness: 0.3, bumpMap: grain, bumpScale: 0.8, envMapIntensity: 1.2, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ color: "#c08a4a", metalness: 1, roughness: 0.3, envMapIntensity: 1.2, side: THREE.DoubleSide });
  const ember = new THREE.MeshBasicMaterial({ color: LAMP.clone().multiplyScalar(1.6) });
  const engraved = (map: THREE.Texture, color = "#e9e4da") =>
    new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const parts: { g: THREE.Group; near: number; far: number }[] = [];
  const part = (near: number, far: number, ...children: THREE.Object3D[]) => {
    const g = new THREE.Group();
    g.add(...children);
    lens.add(g);
    parts.push({ g, near, far });
    return g;
  };
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.z = z;
    return m;
  };

  // Front ring with the maker's engraving, as on any real prime
  const nameRing = textTexture(2048, 2048, (c) => {
    c.translate(1024, 1024);
    const write = (text: string, centre: number) => {
      c.font = "600 66px Archivo, sans-serif";
      const widths = [...text].map((ch) => c.measureText(ch).width + 8);
      const radius = 925;
      let a = centre - widths.reduce((s, w) => s + w, 0) / radius / 2;
      [...text].forEach((ch, i) => {
        a += widths[i] / radius / 2;
        c.save();
        c.rotate(a);
        c.fillText(ch, 0, -radius);
        c.restore();
        a += widths[i] / radius / 2;
      });
    };
    write("PRIYANSART  CINE PRIME", 0);
    write("35 mm  T1.5", (Math.PI * 2) / 3);
    write("HOWRAH, INDIA", (-Math.PI * 2) / 3);
  });
  const face = new THREE.RingGeometry(3.7, 4.62, 128);
  // Focus scale around the front barrel
  const scale = textTexture(4096, 160, (c) => {
    c.font = "600 64px Archivo, sans-serif";
    const marks = ["0.3", "0.4", "0.5", "0.7", "1", "1.5", "2", "3", "5", "10", "∞", "m"];
    for (let k = 0; k < 2; k++)
      marks.forEach((m, i) => {
        const x = k * 2048 + 90 + i * 168;
        c.fillStyle = m === "∞" || m === "m" ? "#ffb36b" : "#fff";
        c.fillText(m, x, 60);
        c.fillRect(x - 2, 112, 5, 40);
        for (let t = 1; t < 5; t++) c.fillRect(x + t * 33, 128, 2, 24);
      });
  });
  /** A circle of slotted screws, as hold real lens groups together. */
  const screws = (count: number, radius: number, z: number) => {
    const g = new THREE.Group();
    const head = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20).rotateX(Math.PI / 2), slot = new THREE.BoxGeometry(0.2, 0.035, 0.02);
    const heads = new THREE.InstancedMesh(head, steel, count), slots = new THREE.InstancedMesh(slot, new THREE.MeshBasicMaterial({ color: "#08090b" }), count);
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.2;
      m.makeRotationZ(a * 5.3).setPosition(Math.cos(a) * radius, Math.sin(a) * radius, z);
      heads.setMatrixAt(i, m);
      m.setPosition(Math.cos(a) * radius, Math.sin(a) * radius, z + Math.sign(z) * 0.045);
      slots.setMatrixAt(i, m);
    }
    g.add(heads, slots);
    return g;
  };
  part(4.1, 17,
    mesh(ring(5.2, 4.6, 1.9), black),
    mesh(ring(4.7, 3.72, 0.5, 0.05), black, 0.1),
    mesh(ring(5.24, 5.1, 0.16, 0.03), brass, -0.7),
    mesh(face, engraved(nameRing), 0.36),
    mesh(new THREE.CylinderGeometry(5.22, 5.22, 0.9, 128, 1, true).rotateX(Math.PI / 2), engraved(scale), 0.15));

  const portrait = { value: 0 }; // 1 while About is on screen
  // Glass: edge reflections, coating colour and softbox streaks, no expensive refraction
  const glassMat = (tint: string) =>
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTint: { value: new THREE.Color(tint) }, uDawn: dawn, uNoise: noise, uPortrait: portrait },
      vertexShader: /* glsl */ `varying vec3 vN, vP; varying vec2 vL; void main(){ vL = position.xy; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN, vP; varying vec2 vL; uniform vec3 uTint; uniform float uDawn, uPortrait; ${noiseGLSL}
        float box(vec2 p, vec2 c, vec2 s, float soft){ vec2 d = abs(p-c)-s; return smoothstep(soft,0.,max(d.x,d.y)); }
        void main(){
          vec3 v = cameraPosition - vP; float dist = length(v); v /= dist;
          vec3 n = normalize(vN); if (dot(n,v) < 0.) n = -n;
          float f = pow(clamp(1. - dot(n,v), 0., 1.), 3.);
          vec3 r = reflect(-v, n);
          float s = box(r.xy, vec2(-.34,.42), vec2(.16,.09), .22) * step(0., r.z*sign(v.z)) + .5*box(r.xy, vec2(.45,-.28), vec2(.05,.15), .18);
          vec3 coat = .5 + .5*cos(6.283*(f*1.4 + vec3(.0,.33,.62)) + 1.2);
          vec3 c = uTint*(f*.9+.045) + mix(uTint, coat, .35)*s*.55 + vec3(.55,.68,.8)*f*f*.6;
          c += vec3(.5,.22,.08)*uDawn*f;
          // Lived-in glass: specks of dust, and a wiped smear that only shows where light lands on it
          float speck = smoothstep(.72,.82, texture2D(uNoise, vL*1.1+.17).r) + smoothstep(.72,.84, texture2D(uNoise, vL*2.3+.41).r)*.7;
          float smear = smoothstep(.45,.8, fbm(vec2(dot(vL,vec2(.8,.6))*.02, dot(vL,vec2(-.6,.8))*.22)+.3));
          c += vec3(1.,.86,.72)*speck*.15 + (mix(uTint,vec3(.8),.5)*(.05 + s*.35))*smear;
          gl_FragColor = vec4(c * smoothstep(.4,5.,dist) * (1. - .88*uPortrait), 1.);
        }`,
    });
  const glass = (r: number, front: number, back: number, tint: string) => {
    const cap = (curve: number) => {
      const pts = Array.from({ length: 25 }, (_, i) => {
        const x = (i / 24) * r;
        return new THREE.Vector2(Math.max(x, 0.0001), 0.12 + curve * (1 - (x / r) ** 2));
      });
      return new THREE.LatheGeometry(pts, 96).rotateX(Math.PI / 2);
    };
    const g = new THREE.Group();
    const m = glassMat(tint);
    g.add(new THREE.Mesh(cap(front), m), new THREE.Mesh(cap(back).rotateX(Math.PI), m), mesh(ring(r + 0.16, r - 0.02, 0.42, 0.04), steel));
    return g;
  };
  const front = part(3.1, 12.2, glass(3.7, 0.95, 0.35, "#7d6bd6"));
  part(1.1, 7.6, glass(3.3, 0.5, 0.6, "#4fb39a"));

  // Focus ring: grip blocks stand off a lit core and part around the pointer
  const TEETH = 64;
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.36, 2.5), rubber, TEETH);
  teeth.frustumCulled = false;
  const lift = new Float32Array(TEETH);
  part(1.75, 9.6, teeth, mesh(new THREE.CylinderGeometry(4.86, 4.86, 2.2, 96, 1, true).rotateX(Math.PI / 2), ember), mesh(ring(5.3, 4.5, 0.3, 0.06), black, 1.45), mesh(ring(5.3, 4.5, 0.3, 0.06), black, -1.45));

  // Iris
  const iris = { value: 0.5 };
  const irisPart = part(-0.35, 2.6,
    mesh(ring(4.95, 4.3, 0.7), black),
    screws(12, 4.64, 0.36),
    mesh(ring(4.36, 4.2, 0.5, 0.04), brass),
    mesh(
      new THREE.CircleGeometry(4.3, 96),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uOpen: iris, uPower: lampPower, uNoise: noise },
        vertexShader: `varying vec2 vP; void main(){ vP = position.xy/4.3; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `varying vec2 vP; uniform float uOpen, uPower; ${noiseGLSL} ${IRIS_GLSL}
          void main(){ vec4 b = irisBlades(vP, uOpen); if (b.a < .5) discard;
            float glow = exp(-max(length(vP)-uOpen*.94,0.)*9.);
            b.rgb *= .72 + .56*texture2D(uNoise, vec2(atan(vP.y,vP.x)*.35, length(vP)*2.6)).r; // brushed along the sweep
            gl_FragColor = vec4(b.rgb*vec3(.95,1.,1.08) + vec3(1.,.52,.2)*glow*.22*uPower, 1.); }`,
      }),
    ));

  // About portrait, pulled into focus behind the blades
  const portraitMap = new THREE.TextureLoader().load(document.querySelector<HTMLImageElement>(".portrait")!.src, (t) => uploads.push(t));
  portraitMap.colorSpace = THREE.SRGBColorSpace;
  const portraitDisc = mesh(
    new THREE.CircleGeometry(4.2, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uMap: { value: portraitMap }, uShow: portrait },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D uMap; uniform float uShow;
        void main(){ vec3 c = texture2D(uMap, vUv, (1.-uShow)*5.).rgb;
          gl_FragColor = vec4(c * mix(1., .45, smoothstep(.3,.48,length(vUv-.5))), smoothstep(0.,.6,uShow)); }`,
    }), -0.4);
  portraitDisc.renderOrder = -1; // before the glass, so reflections land on it
  irisPart.add(portraitDisc);

  // Stop ring with engraved T-stops
  const stops = textTexture(4096, 256, (c) => {
    const marks = ["1.5", "2", "2.8", "4", "5.6", "8", "11", "16", "22"];
    for (let k = 0; k < 2; k++)
      marks.forEach((m, i) => {
        const x = k * 2048 + 130 + i * 200;
        c.font = "600 92px Archivo, sans-serif";
        c.fillStyle = i === 0 ? "#ffb36b" : "#fff";
        c.fillText(m, x, 96);
        for (let t = 0; t < 4; t++) c.fillRect(x + t * 50 - 2, 178, t ? 3 : 6, t ? 34 : 56);
      });
  });
  part(-1.3, -1.6,
    mesh(ring(5.05, 4.4, 1.2), black),
    mesh(new THREE.CylinderGeometry(5.07, 5.07, 1, 128, 1, true).rotateX(Math.PI / 2), engraved(stops)));

  part(-1.9, -4.8, glass(2.9, 0.55, 0.3, "#c77a4c"));

  // Rear barrel steps down to the mount
  const barrel = [[4.9, -0.9], [4.9, 0.1], [4.9, 0.1], [4.1, 0.9], [4.1, 0.9], [4.1, 2.4], [4.1, 2.4], [3.6, 2.4]]
    .map(([r, z]) => new THREE.Vector2(r, z));
  const rear = part(-2.9, -8.6,
    mesh(new THREE.LatheGeometry(barrel, 128).rotateX(-Math.PI / 2), rubber),
    mesh(ring(4.2, 4.06, 0.2, 0.03), brass, -1.4));
  const rearGlass = part(-4.4, -7, glass(2.5, 0.4, 0.5, "#5b86d8"));
  const tabs = [0, 1, 2, 3].map((i) => {
    const t = mesh(new THREE.BoxGeometry(1.5, 0.5, 0.4), steel);
    t.position.set(Math.cos((i * Math.PI) / 2) * 3.9, Math.sin((i * Math.PI) / 2) * 3.9, -0.2);
    t.rotation.z = (i * Math.PI) / 2 + Math.PI / 2;
    return t;
  });
  part(-5.8, -13, mesh(ring(3.8, 2.9, 0.7), steel), screws(8, 3.35, -0.37), ...tabs);

  // Lamp behind the glass
  const glowTex = textTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,.5)");
    g.addColorStop(0.5, "rgba(255,255,255,.1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const glowSprite = (size: number, color: THREE.Color) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.scale.setScalar(size);
    return s;
  };
  const lampCore = glowSprite(9, LAMP.clone().multiplyScalar(2.4));
  part(-5, -15, lampCore);
  const flare = glowSprite(26, LAMP.clone().multiplyScalar(0.5));
  flare.position.set(0, 0, 4);
  lens.add(flare);
  const lampLight = new THREE.PointLight(LAMP, 120, 40, 1.6);
  lens.add(lampLight);

  // Beam: lit haze leaving the front glass
  const beamPower = { value: 1 };
  const beam = mesh(
    new THREE.CylinderGeometry(3.6, 15, 90, 64, 1, true).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNoise: noise, uTime: time, uPower: beamPower },
      vertexShader: /* glsl */ `varying vec3 vN, vP; varying float vT; void main(){ vT = (position.z+45.)/90.; vN = normalize(normalMatrix*normal); vec4 m = modelViewMatrix*vec4(position,1.); vP = m.xyz; gl_Position = projectionMatrix*m; }`,
      fragmentShader: /* glsl */ `varying vec3 vN, vP; varying float vT; uniform float uTime, uPower; ${noiseGLSL}
        void main(){
          float edge = pow(abs(dot(normalize(vN), normalize(-vP))), 2.6);
          float n = .55 + .9*fbm(vP.xy*.012 + vec2(uTime*.008, vT*.6));
          float a = edge * exp(-vT*4.2) * smoothstep(0.,.015,vT) * n * smoothstep(2.,14.,-vP.z);
          gl_FragColor = vec4(vec3(1.,.60,.30)*a*.42*uPower, 1.);
        }`,
    }), 49.5);
  beam.rotation.y = 0;
  lens.add(beam);

  /* Hall: hanging screens -------------------------------------------------- */

  const loader = new THREE.TextureLoader().setCrossOrigin("anonymous");
  const aspectOf = (f: Film) => (f.ratio === "9:16" ? 9 / 16 : 16 / 9);
  const stills = new Map<string, THREE.Texture>();
  const uploads: THREE.Texture[] = []; // sent to the GPU one per frame, so no single frame stalls
  const stillFor = (film: Film) => {
    let tex = stills.get(film.id);
    if (!tex) {
      const fresh = new THREE.Texture();
      fresh.colorSpace = THREE.SRGBColorSpace;
      const url = stillUrl(film);
      const fallback = () => loader.load(url.replace("maxresdefault", "hqdefault"), use);
      const use = (t: THREE.Texture) => {
        fresh.image = t.image;
        fresh.needsUpdate = true;
        uploads.push(fresh);
      };
      loader.load(url, (t) => (t.image.width < 200 ? void fallback() : use(t)), undefined, fallback);
      stills.set(film.id, fresh);
      tex = fresh;
    }
    return tex;
  };

  const SCREEN_FRAG = /* glsl */ `
    varying vec2 vUv; varying float vDist; uniform sampler2D uMap, uClip; uniform float uAspect, uLevel, uMirror, uPlay; uniform vec3 uFog; uniform vec2 uSize, uClipSize; ${noiseGLSL}
    vec2 crop(vec2 uv, vec2 size){                      // crop the source to the film's own ratio
      float src = size.x/size.y;
      return (uv-.5)*(src > uAspect ? vec2(uAspect/src,1.) : vec2(1.,src/uAspect))+.5;
    }
    vec3 pic(vec2 uv){
      vec3 c = texture2D(uMap, crop(uv, uSize)).rgb;
      return uPlay > 0. ? mix(c, texture2D(uClip, crop(uv, uClipSize)).rgb, uPlay) : c;
    }
    void main(){
      vec2 q = abs(vUv-.5)*vec2(uAspect,1.); vec2 half_ = vec2(uAspect,1.)*.5; float r = .022*min(uAspect,1.)+.006;
      float d = length(max(q-half_+r,0.))-r;
      float mask = 1.-smoothstep(-.002,.002,d);
      vec3 c; float a = mask;
      if (uMirror > .5) {
        float n = fbm(vUv*vec2(uAspect,1.)*.7);
        float b = .006 + (1.-vUv.y)*.0 + vUv.y*.05;
        c = vec3(0.);
        for (float i=-2.;i<=2.;i++) c += pic(clamp(vUv + vec2(i*b*.5 + (n-.5)*.03, i*b),0.,1.));
        c /= 5.; a *= pow(1.-vUv.y, 3.) * .42 * (.4+n);
      } else c = pic(vUv);
      float f = exp(-pow(vDist*.0125, 2.));
      gl_FragColor = vec4(mix(uFog, c*uLevel, f), a*smoothstep(.0,.12,f)*smoothstep(2.5,7.,vDist));
    }`;
  const screenMat = (film: Film, mirror: boolean) =>
    new THREE.ShaderMaterial({
      transparent: true, side: mirror ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !mirror,
      uniforms: {
        uNoise: noise, uFog: fogColor, uMap: { value: stillFor(film) as THREE.Texture }, uSize: { value: new THREE.Vector2(16, 9) },
        uClip: { value: null as THREE.Texture | null }, uClipSize: { value: new THREE.Vector2(16, 9) }, uPlay: { value: 0 },
        uAspect: { value: aspectOf(film) }, uLevel: { value: 1 }, uMirror: { value: mirror ? 1 : 0 },
      },
      vertexShader: `varying vec2 vUv; varying float vDist; void main(){ vUv = uv; vec4 m = modelViewMatrix*vec4(position,1.); vDist = length(m.xyz); gl_Position = projectionMatrix*m; }`,
      fragmentShader: SCREEN_FRAG,
    });

  interface Screen { film: Film; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; copies: THREE.ShaderMaterial[]; halo: THREE.Sprite; spill: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; video?: HTMLVideoElement }
  const screens: Screen[] = featured.map((film, i) => {
    const a = aspectOf(film);
    const h = a < 1 ? 8.2 : 5.8;
    const group = new THREE.Group();
    const x = screenX(i);
    group.position.set(x, 0, -i * SCREEN_GAP);
    group.rotation.y = -Math.sign(x) * 0.2;
    const geo = new THREE.PlaneGeometry(h * a, h);
    const m = new THREE.Mesh(geo, screenMat(film, false));
    const y = a < 1 ? 5 : 5.1;
    m.position.y = y;
    m.userData.film = film;
    const mirror = new THREE.Mesh(geo, screenMat(film, true));
    mirror.position.y = -y + 0.2;
    mirror.scale.y = -1;
    const glow = new THREE.Color(film.glow ?? "#8899aa");
    const halo = glowSprite(1, glow.clone().multiplyScalar(0.34));
    halo.scale.set(h * a * 2.6 + 8, h * 2.6, 1);
    halo.position.set(0, y, -0.6);
    const spill = new THREE.Mesh(
      new THREE.PlaneGeometry(h * a * 3 + 8, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: glowTex, color: glow.clone().multiplyScalar(0.28), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    spill.position.set(0, 0.1, 3);
    group.add(halo, spill, mirror, m);
    hall.add(group);

    const s: Screen = { film, mesh: m, copies: [m.material, mirror.material], halo, spill };
    if (film.clip && !calm) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none", src: `./clips/${film.clip}` });
      v.addEventListener("playing", () => {
        const tex = new THREE.VideoTexture(v);
        tex.colorSpace = THREE.SRGBColorSpace;
        for (const mat of s.copies) {
          mat.uniforms.uClip.value = tex;
          mat.uniforms.uClipSize.value.set(v.videoWidth, v.videoHeight);
        }
      }, { once: true });
      s.video = v;
    }
    return s;
  });

  /* Reel: every film on one wheel */
  const wheel = new THREE.Group();
  const reelZ = -featured.length * SCREEN_GAP - 22;
  wheel.position.set(0, 10.5, reelZ);
  hall.add(wheel);
  // Interleave the widescreen frames so the wheel stays balanced.
  const wide = films.filter((f) => f.ratio === "16:9");
  const tall = films.filter((f) => f.ratio === "9:16");
  const order: Film[] = [];
  for (let i = 0, w = 0, t = 0; i < films.length; i++)
    order.push(w < wide.length && (t >= tall.length || w / wide.length <= t / tall.length) ? wide[w++] : tall[t++]);
  const frames = order.map((film, i) => {
    const a = aspectOf(film);
    const h = a < 1 ? 3.7 : 2.05;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * a, h), screenMat(film, false));
    const angle = (-i / films.length) * Math.PI * 2;
    m.position.set(Math.sin(angle) * 8.6, Math.cos(angle) * 8.6, 0);
    m.rotation.z = -angle;
    m.material.side = THREE.DoubleSide;
    m.userData.film = film;
    wheel.add(m);
    return m;
  });
  const wheelGlow = glowSprite(34, new THREE.Color("#5c6a78").multiplyScalar(0.22));
  wheelGlow.position.set(0, 10.5, reelZ - 4);
  hall.add(wheelGlow);

  /* Dust, wrapped around the camera so it never runs out */
  const dustCount = small ? 500 : 1100;
  const dustGeo = new THREE.BufferGeometry();
  {
    const r = mulberry(3);
    dustGeo.setAttribute("position", new THREE.BufferAttribute(Float32Array.from({ length: dustCount * 3 }, () => r() * 50), 3));
  }
  const dustScale = { value: 1 };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uScale: dustScale },
    vertexShader: /* glsl */ `uniform float uTime, uScale; varying float vA;
      void main(){
        vec3 p = position + vec3(uTime*.35, sin(uTime*.2+position.x)*.5 - uTime*.18, uTime*.1);
        p = mod(p - cameraPosition + 25., 50.) - 25. + cameraPosition;
        vec4 m = viewMatrix*vec4(p,1.); float z = -m.z;
        vA = smoothstep(1.,5.,z)*smoothstep(25.,12.,z)*(.35+.65*fract(position.y*7.));
        gl_PointSize = uScale*(.05+.07*fract(position.x*3.))/max(z,.5);
        gl_Position = projectionMatrix*m;
      }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.85,.82,.78)*vA*smoothstep(.5,.1,d)*.4,1.); }`,
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  /* Finishing ---------------------------------------------------------------- */

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.75, 0.82);
  composer.addPass(bloom);
  const finish = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uTime: time, uAspect: { value: 1 }, uWipe: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime, uAspect, uWipe; ${IRIS_GLSL}
      void main(){
        vec2 p = vUv-.5; float r2 = dot(p,p);
        vec2 o = p*r2*.010;                                             // lateral colour at the corners
        vec3 c = vec3(texture2D(tDiffuse,vUv+o).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv-o).b);
        c *= 1. - r2*.75;
        float m = max(c.r, max(c.g, c.b));                              // only highlights roll off, and by brightness,
        if (m > .72) {                                                  // so footage stays true and the lamp stays amber
          float k = .72 + .28*(1.-exp(-(m-.72)/.28));
          c = mix(c*k/m, vec3(k), clamp((m-1.2)*.22, 0., .7));
        }
        c = mix(c*12.92, 1.055*pow(max(c,0.),vec3(1./2.4))-.055, step(.0031308,c));
        float g = fract(sin(dot(vUv*vec2(1921.,1083.)+fract(uTime)*61., vec2(12.9898,78.233)))*43758.5453);
        c += (g-.5)*.028;
        if (uWipe < .999) {
          vec2 q = p*vec2(uAspect,1.)/length(vec2(uAspect,1.)*.5);
          vec4 b = irisBlades(q, uWipe*1.12);
          c = mix(c, b.rgb*.55*smoothstep(0.,.5,uWipe), b.a);
        }
        gl_FragColor = vec4(c,1.);
      }`,
  }));
  composer.addPass(finish);

  /* Frame loop --------------------------------------------------------------- */

  let quality = Math.min(devicePixelRatio, small ? 1.5 : 1.75);
  let aspect = 1;
  let sizedFor = "";
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const size = `${w}x${h}@${quality}`;
    if (size === sizedFor) return; // a phone's address bar sliding away is not a resize
    sizedFor = size;
    aspect = w / h;
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(quality);
    composer.setSize(w, h);
    finish.uniforms.uAspect.value = aspect;
  }
  resize();
  addEventListener("resize", resize);

  // Slow machine: trade sharpness for smoothness, one step at a time.
  let slow = 0;
  function adapt(dt: number) {
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && quality > 0.75) {
      quality = Math.max(0.75, quality * 0.8);
      slow = 0;
      resize();
    }
  }

  const pointer = new THREE.Vector2(0.5, 0.5);
  const eased = new THREE.Vector2(0.5, 0.5);
  const ray = new THREE.Raycaster();
  const look = new THREE.Vector3();
  const v = new THREE.Vector3();
  const mat = new THREE.Matrix4(), quat = new THREE.Quaternion(), unit = new THREE.Vector3(1, 1, 1);
  const Z = new THREE.Vector3(0, 0, 1);
  const dusk = new THREE.Color(0.165, 0.212, 0.258), sunrise = new THREE.Color(0.17, 0.155, 0.165), dark = new THREE.Color(0.0075, 0.0085, 0.0105);
  const anchors: Record<string, THREE.Object3D> = { front, iris: irisPart, rear: rearGlass };
  let now: State = shots[0].from;
  let active = shots[0].set;
  let spin = 0;
  let sway = calm ? 0 : 1;
  let raise = 0;

  function resolve(i: number, hold: number, move: number): State {
    const s = shots[i], next = shots[i + 1];
    let state = mix(s.from, s.to, hold);
    if (i === 5) {
      // Dive: accelerate in, then the iris shuts on black
      state = mix(s.from, s.to, hold * hold * (1.4 - 0.4 * hold));
      state.wipe = 1 - smoothstep(hold, 0.74, 0.97);
      active = s.set;
      if (move > 0) {
        active = next.set;
        state = { ...next.from, wipe: smoothstep(move, 0.05, 0.75) };
      }
      return state;
    }
    active = s.set;
    if (move > 0 && next && next.set === s.set) {
      state = glide(s, next, move, i === 4 ? 0 : 1); // the dive starts from rest
      // Swing wide of the hanging screen while passing it, instead of brushing its edge
      const n = i - 6;
      if (n >= 0 && n < featured.length) state.pos[0] -= Math.sign(screenX(n)) * 4.5 * Math.sin(move * Math.PI) ** 2;
    }
    return state; // a different set next means the films list is sliding over us: hold the frame
  }

  function render(i: number, hold: number, move: number, opened: number, dt: number) {
    if (document.hidden) return;
    const upload = uploads.shift();
    if (upload) renderer.initTexture(upload);
    // The films list hides the stage completely except at its two ends.
    const list = shots.length - 2;
    if (i === list && move === 0) {
      screens.forEach((s) => s.video?.pause());
      return;
    }
    adapt(dt);
    if (!calm) time.value += dt;
    now = resolve(i, hold, move);
    const onRidge = active === "ridge";
    ridge.visible = onRidge;
    hall.visible = !onRidge;

    // Camera, with a little drift toward the pointer
    eased.lerp(pointer, 1 - Math.exp(-dt * 4));
    sway = lerp(sway, calm || i === 5 ? 0 : 1, 1 - Math.exp(-dt * 4));
    camera.position.set(...now.pos);
    look.set(...now.look);
    camera.lookAt(look);
    camera.translateX((eased.x - 0.5) * 1.3 * sway);
    camera.translateY((0.5 - eased.y) * 0.7 * sway);
    // Keep clear of the rocks; eased, because the ground is far bumpier than a camera move should be.
    const low = onRidge ? Math.max(0, height(camera.position.x, camera.position.z) + 1.4 - camera.position.y) : 0;
    raise = lerp(raise, low, 1 - Math.exp(-dt * 3));
    camera.position.y += raise;
    camera.lookAt(look);
    // Narrow screens widen the view so the subject still fits, and lift it above the text.
    const tallView = aspect < 1.05;
    const widen = clamp(1.25 / aspect, 1, 2.1);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(degToRad(now.fov / 2)) * widen));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = tallView ? 0 : -now.shift[0];
    const centred = (k: number) => (k === 5 || k === shots.length - 3 ? 0 : -0.34);
    camera.projectionMatrix.elements[9] = tallView ? lerp(centred(i), centred(i + 1), smoothstep(move, 0, 1)) : -now.shift[1];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    finish.uniforms.uWipe.value = now.wipe * lerp(0.0, 1, opened);
    dustScale.value = canvas.height / Math.tan(degToRad(camera.fov / 2)) / 2;

    portrait.value = i === 0 ? smoothstep(move, 0.5, 1) : i === 1 ? 1 - smoothstep(move, 0, 0.35) : 0;
    portraitDisc.visible = portrait.value > 0;
    if (onRidge) renderRidge(dt);
    else renderHall(i, hold, move, dt);

    (scene.fog as THREE.FogExp2).color.copy(fogColor.value);
    composer.render(dt);
  }

  function renderRidge(dt: number) {
    dawn.value = now.dawn;
    fogColor.value.copy(dusk).lerp(sunrise, now.dawn);
    key.intensity = lerp(1.6, 0.5, now.dawn);
    iris.value = now.iris;
    lampPower.value = 0.35 + now.iris * 0.9;
    const e = now.explode;
    parts.forEach(({ g, near, far }, n) => {
      // Parts leave in order from the front, each on its own overlapping window
      const start = (n / parts.length) * 0.35;
      g.position.z = lerp(near, far, smoothstep(e, start, start + 0.65));
    });
    lampPos.value.set(0, AXIS_Y, front.position.z + 3);
    lampLight.position.z = rear.position.z + 2;
    lampLight.intensity = 90 * lampPower.value;
    beamPower.value = now.beam * (0.5 + now.iris * 0.7);
    beam.visible = now.beam > 0.01;
    flare.position.z = front.position.z + 0.5;
    const facing = clamp((camera.position.z - flare.position.z) / camera.position.length(), 0, 1);
    (flare.material as THREE.SpriteMaterial).opacity = now.iris * Math.pow(facing, 2) * (1 - e) * 0.7 * (1 - portrait.value);
    (lampCore.material as THREE.SpriteMaterial).opacity = clamp(camera.position.distanceTo(lampCore.getWorldPosition(v)) / 12, 0.15, 1);
    sky.position.copy(camera.position);
    for (const m of mist) m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);

    ray.setFromCamera(v.set(pointer.x * 2 - 1, 1 - pointer.y * 2, 0) as unknown as THREE.Vector2, camera);
    spin += calm ? 0 : dt * 0.03;
    const tz = teeth.parent!.position.z;
    for (let k = 0; k < TEETH; k++) {
      const a = (k / TEETH) * Math.PI * 2 + spin;
      const x = Math.cos(a), y = Math.sin(a);
      const d = ray.ray.distanceToPoint(v.set(x * 5.2, y * 5.2 + AXIS_Y, tz));
      const want = calm ? 0 : 0.95 * Math.exp((-d * d) / 3.4) + 0.05 * Math.sin(time.value * 0.8 + k * 1.7);
      lift[k] += (want - lift[k]) * (1 - Math.exp(-dt * 7));
      const r = 5.18 + Math.max(0, lift[k]);
      mat.compose(v.set(x * r, y * r, 0), quat.setFromAxisAngle(Z, a), unit);
      teeth.setMatrixAt(k, mat);
    }
    teeth.instanceMatrix.needsUpdate = true;
    screens.forEach((s) => s.video && !s.video.paused && s.video.pause());
  }

  function renderHall(i: number, hold: number, move: number, dt: number) {
    fogColor.value.copy(dark);
    const first = 6, reelShot = first + screens.length;
    const at = i + move;
    screens.forEach((s, n) => {
      const off = Math.abs(at - (first + n));
      const on = i === 5 ? (n === 0 ? 1 : 0.05) : lerp(1, 0.05, smoothstep(off, 0.05, 0.85));
      s.halo.material.opacity = s.spill.material.opacity = on * smoothstep(camera.position.z + n * SCREEN_GAP, 3, 13);
      for (const m of s.copies) {
        m.uniforms.uLevel.value = on;
        if (m.uniforms.uClip.value) m.uniforms.uPlay.value = Math.min(1, m.uniforms.uPlay.value + dt * 1.5);
        const img = m.uniforms.uMap.value.image as HTMLImageElement | undefined;
        if (img?.width) m.uniforms.uSize.value.set(img.width, img.height);
      }
      if (s.video) {
        const near = off < 1.4;
        if (near && s.video.paused) s.video.play().catch(() => {}); // autoplay refused: the still stays up
        else if (!near && !s.video.paused) s.video.pause();
      }
    });
    const along = i === reelShot ? hold : 0;
    if (!calm) spin += dt * 0.02;
    wheel.rotation.set(-0.32 + along * 0.3, -0.35 + along * 0.55, spin + along * Math.PI * 1.1);
    const arrive = smoothstep(at, reelShot - 2, reelShot - 0.6);
    wheel.visible = arrive > 0;
    wheelGlow.material.opacity = arrive;
    const hovered = pick();
    for (const f of frames) {
      const img = f.material.uniforms.uMap.value.image as HTMLImageElement | undefined;
      if (img?.width) f.material.uniforms.uSize.value.set(img.width, img.height);
      const hot = hovered === f.userData.film;
      f.material.uniforms.uLevel.value = lerp(f.material.uniforms.uLevel.value, arrive * (hot ? 1.1 : hovered ? 0.5 : 0.85), 1 - Math.exp(-dt * 8));
      f.position.z = lerp(f.position.z, hot ? 1.2 : 0, 1 - Math.exp(-dt * 8));
    }
  }

  /** The film under the pointer, if any. */
  function pick(): Film | undefined {
    if (active !== "hall") return;
    ray.setFromCamera(v.set(pointer.x * 2 - 1, 1 - pointer.y * 2, 0) as unknown as THREE.Vector2, camera);
    const hit = ray.intersectObjects([...screens.map((s) => s.mesh), ...(wheel.visible ? frames : [])], false)[0];
    return hit?.object.userData.film;
  }

  // Draw both sets once behind the closed iris: shaders build now, not in the middle of a scroll.
  camera.position.set(0, 5, 20);
  composer.render(0);
  ridge.visible = false;
  for (const s of screens) s.mesh.material.uniforms.uPlay.value = 0;
  composer.render(0);

  return {
    render,
    pick,
    point: (x: number, y: number) => void pointer.set(x, y),
    project(name: string) {
      if (active !== "ridge") return;
      anchors[name].getWorldPosition(v);
      v.y += name === "iris" ? 4.4 : name === "front" ? -3.6 : -2.6;
      v.project(camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * canvas.clientHeight };
    },
    /** Focal length on a full-frame sensor and the stop the iris is really at. */
    readout() {
      const focal = 12 / Math.tan(degToRad(camera.fov / 2));
      const stop = active === "ridge" ? 1.5 / clamp(now.iris, 0.07, 1) : 1.5;
      return `${focal.toFixed(0)} mm  T${stop.toFixed(1)}`;
    },
  };
}
