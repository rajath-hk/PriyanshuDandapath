import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Spring, Spring3, smoothstep } from "./springs";

/**
 * "Reel" — a soft, toy-like mascot whose head is a vintage film camera.
 * The lens is its eye, two film reels are its ears, and it holds a clapperboard.
 * Everything is built from primitives so it loads instantly and stays crisp.
 *
 * Coordinate system: the mascot faces +Z (towards the camera), feet on y = 0.
 */

const COLORS = {
  shell: "#2a2a2e",
  shellFace: "#35353b",
  cream: "#ece5d8",
  creamShade: "#d9d0c0",
  metal: "#c9c5bd",
  rec: "#ff4a3d",
  ink: "#0b0c10",
  iris: "#2c3346",
};

type Arm = {
  side: 1 | -1;
  shoulder: THREE.Vector3;
  upper: THREE.Mesh;
  lower: THREE.Mesh;
  hand: THREE.Group;
  target: THREE.Vector3;
  rest: THREE.Vector3;
  weight: number;
};

const UP = new THREE.Vector3(0, 1, 0);
const UPPER_LEN = 0.52;
const LOWER_LEN = 0.5;

function mat(color: string, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.55,
    metalness: 0,
    clearcoat: 0.15,
    clearcoatRoughness: 0.6,
    ...opts,
  });
}

function stripeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f1ece2";
  g.fillRect(0, 0, 256, 32);
  g.fillStyle = "#141416";
  for (let x = -32; x < 288; x += 48) {
    g.beginPath();
    g.moveTo(x, 32);
    g.lineTo(x + 24, 0);
    g.lineTo(x + 48, 0);
    g.lineTo(x + 24, 32);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function slateTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = "#18181b";
  g.fillRect(0, 0, 256, 192);
  g.strokeStyle = "rgba(241,236,226,0.55)";
  g.lineWidth = 3;
  [64, 112, 160].forEach((y) => {
    g.beginPath();
    g.moveTo(14, y);
    g.lineTo(242, y);
    g.stroke();
  });
  g.beginPath();
  g.moveTo(128, 64);
  g.lineTo(128, 160);
  g.stroke();
  g.fillStyle = "rgba(241,236,226,0.85)";
  g.font = "500 22px ui-monospace, Menlo, monospace";
  g.fillText("SCENE 01", 18, 98);
  g.fillText("TAKE 03", 140, 98);
  g.fillText("PRIYANSART", 18, 146);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.55)");
  grd.addColorStop(0.45, "rgba(0,0,0,0.25)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function reelGeometry(radius: number, depth: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const holes = 5;
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2 + Math.PI / 2;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56, radius * 0.24, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  const hub = new THREE.Path();
  hub.absarc(0, 0, radius * 0.1, 0, Math.PI * 2, true);
  shape.holes.push(hub);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 40,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function createMascot() {
  const root = new THREE.Group();
  root.name = "mascot";
  const textures: THREE.Texture[] = [];

  const shellMat = mat(COLORS.shell, { roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const faceMat = mat(COLORS.shellFace, { roughness: 0.5 });
  const creamMat = mat(COLORS.cream, { roughness: 0.68, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color("#fff6e8") });
  const creamShadeMat = mat(COLORS.creamShade, { roughness: 0.75 });
  const metalMat = mat(COLORS.metal, { metalness: 0.75, roughness: 0.32, clearcoat: 0 });
  const recMat = mat(COLORS.rec, { roughness: 0.5, clearcoat: 0.3 });
  const inkMat = mat(COLORS.ink, { roughness: 0.3 });
  const soleMat = mat("#f4efe6", { roughness: 0.8 });

  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, material: THREE.Material, pos: [number, number, number], rot?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ---------------------------------------------------------------- shadow
  const shadowTex = shadowTexture();
  textures.push(shadowTex);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  root.add(shadow);

  // ---------------------------------------------------------------- legs + sneakers
  const legGeo = new THREE.CapsuleGeometry(0.15, 0.36, 6, 16);
  const footGeo = new RoundedBoxGeometry(0.34, 0.17, 0.5, 4, 0.08);
  const soleGeo = new RoundedBoxGeometry(0.36, 0.06, 0.52, 3, 0.03);
  [-1, 1].forEach((s) => {
    add(root, legGeo, creamShadeMat, [s * 0.26, 0.42, 0]);
    add(root, footGeo, recMat, [s * 0.27, 0.12, 0.08]);
    add(root, soleGeo, soleMat, [s * 0.27, 0.04, 0.08]);
  });

  // ---------------------------------------------------------------- hips pivot (body leans from here)
  const hips = new THREE.Group();
  hips.position.y = 0.7;
  root.add(hips);

  const torso = add(hips, new THREE.CapsuleGeometry(0.58, 0.2, 10, 28), creamMat, [0, 0.55, 0]);
  torso.scale.set(1, 1, 0.84);
  // hoodie pocket
  add(hips, new RoundedBoxGeometry(0.68, 0.26, 0.1, 3, 0.05), creamShadeMat, [0, 0.3, 0.43]);
  // collar
  add(hips, new THREE.TorusGeometry(0.27, 0.07, 12, 32), creamShadeMat, [0, 1.12, 0], [Math.PI / 2, 0, 0]);
  // drawstrings (REC red)
  const stringGeo = new THREE.CapsuleGeometry(0.025, 0.22, 4, 8);
  [-1, 1].forEach((s) => add(hips, stringGeo, recMat, [s * 0.11, 0.9, 0.47], [0.18, 0, 0]));

  // ---------------------------------------------------------------- head (vintage film camera)
  const neck = new THREE.Group();
  neck.position.set(0, 1.18, 0);
  hips.add(neck);
  add(neck, new THREE.CylinderGeometry(0.16, 0.2, 0.18, 20), shellMat, [0, 0.05, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0);
  neck.add(head);

  const shell = add(head, new RoundedBoxGeometry(1.56, 1.04, 1.0, 6, 0.2), shellMat, [0, 0.55, 0]);
  add(head, new RoundedBoxGeometry(1.36, 0.86, 0.06, 4, 0.03), faceMat, [0, 0.55, 0.49]);

  // side viewfinder + eyecup
  add(head, new RoundedBoxGeometry(0.22, 0.34, 0.62, 3, 0.07), shellMat, [0.86, 0.62, -0.05]);
  add(head, new THREE.CylinderGeometry(0.11, 0.13, 0.12, 20), inkMat, [0.86, 0.62, -0.42], [Math.PI / 2, 0, 0]);

  // top rail between the reels
  add(head, new RoundedBoxGeometry(0.9, 0.1, 0.3, 3, 0.04), metalMat, [0, 1.11, -0.08]);

  // film reels as ears
  const reelGeo = reelGeometry(0.36, 0.08);
  const reels: THREE.Mesh[] = [];
  [-1, 1].forEach((s) => {
    add(head, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), metalMat, [s * 0.4, 1.2, -0.08]);
    const reel = add(head, reelGeo, metalMat, [s * 0.42, 1.48, -0.08]);
    reels.push(reel);
  });

  // tally light (REC)
  add(head, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), inkMat, [-0.56, 0.9, 0.5], [Math.PI / 2, 0, 0]);
  const tallyMat = new THREE.MeshStandardMaterial({ color: COLORS.rec, emissive: COLORS.rec, emissiveIntensity: 2.2, roughness: 0.3 });
  add(head, new THREE.SphereGeometry(0.065, 20, 16), tallyMat, [-0.56, 0.9, 0.54]);

  // lens barrel — the eye
  const lens = new THREE.Group();
  lens.position.set(0.06, 0.5, 0.5);
  head.add(lens);
  add(lens, new THREE.CylinderGeometry(0.4, 0.42, 0.14, 48), shellMat, [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  const focusRing = add(lens, new THREE.CylinderGeometry(0.39, 0.39, 0.12, 48), creamShadeMat, [0, 0, 0.18], [Math.PI / 2, 0, 0]);
  // focus ring grip ridges
  const ridgeGeo = new THREE.BoxGeometry(0.025, 0.12, 0.03);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = add(focusRing, ridgeGeo, creamMat, [Math.cos(a) * 0.395, 0, Math.sin(a) * 0.395], [0, -a, 0]);
    r.castShadow = false;
  }
  add(lens, new THREE.CylinderGeometry(0.36, 0.38, 0.1, 48), shellMat, [0, 0, 0.29], [Math.PI / 2, 0, 0]);
  add(lens, new THREE.TorusGeometry(0.34, 0.018, 10, 64), recMat, [0, 0, 0.345]);
  // dark lens interior, sitting just in front of the barrel cap
  add(lens, new THREE.CircleGeometry(0.325, 48), inkMat, [0, 0, 0.342]);

  // iris + pupil + catchlights (moves inside the lens towards the cursor)
  const eye = new THREE.Group();
  eye.position.z = 0.346;
  lens.add(eye);
  const irisMat = new THREE.MeshStandardMaterial({ color: COLORS.iris, roughness: 0.4, metalness: 0.3 });
  const iris = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.2, 48), irisMat);
  eye.add(iris);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.1, 40), new THREE.MeshBasicMaterial({ color: "#020203" }));
  pupil.position.z = 0.001;
  eye.add(pupil);
  const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const glintA = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), glintMat);
  glintA.position.set(0.08, 0.09, 0.004);
  const glintB = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), glintMat);
  glintB.position.set(-0.07, -0.06, 0.004);
  eye.add(glintA, glintB);

  // glass dome over the eye
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#9fb4d8",
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 0,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.48, 48, 24, 0, Math.PI * 2, 0, Math.PI / 4.2), glassMat);
  glass.rotation.x = Math.PI / 2;
  glass.position.z = 0.222;
  glass.scale.set(1, 0.35, 1);
  lens.add(glass);

  // ---------------------------------------------------------------- arms (2-bone IK)
  const upperGeo = new THREE.CapsuleGeometry(0.12, UPPER_LEN, 6, 16);
  const lowerGeo = new THREE.CapsuleGeometry(0.11, LOWER_LEN, 6, 16);
  const handGeo = new THREE.SphereGeometry(0.17, 24, 18);
  const thumbGeo = new THREE.SphereGeometry(0.075, 16, 12);
  const cuffGeo = new THREE.TorusGeometry(0.115, 0.04, 10, 24);

  const makeArm = (side: 1 | -1): Arm => {
    const upper = add(hips, upperGeo, creamMat, [0, 0, 0]);
    const lower = add(hips, lowerGeo, creamMat, [0, 0, 0]);
    const hand = new THREE.Group();
    hips.add(hand);
    const palm = add(hand, handGeo, soleMat, [0, 0, 0]);
    palm.scale.set(1, 0.92, 0.85);
    add(hand, thumbGeo, soleMat, [side * -0.13, 0.06, 0.06]);
    add(hand, cuffGeo, recMat, [0, -0.1, 0], [Math.PI / 2, 0, 0]);
    const shoulder = new THREE.Vector3(side * 0.56, 0.9, 0);
    // resting hands sit just outside the body and slightly in front of it
    const rest = side === 1 ? new THREE.Vector3(0.78, 0.18, 0.4) : new THREE.Vector3(-0.8, 0.06, 0.24);
    return { side, shoulder, upper, lower, hand, target: rest.clone(), rest, weight: 0 };
  };
  const armL = makeArm(-1); // screen-left arm (mascot's right)
  const armR = makeArm(1); // screen-right arm, holds the clapperboard

  // ---------------------------------------------------------------- clapperboard
  const clapper = new THREE.Group();
  hips.add(clapper);
  const stripes = stripeTexture();
  const slate = slateTexture();
  textures.push(stripes, slate);
  const boardMat = new THREE.MeshStandardMaterial({ map: slate, roughness: 0.6 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.04), [inkMat, inkMat, inkMat, inkMat, boardMat, inkMat]);
  board.castShadow = true;
  clapper.add(board);
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.55 });
  const barGeo = new THREE.BoxGeometry(0.62, 0.08, 0.045);
  const baseBar = new THREE.Mesh(barGeo, [inkMat, inkMat, inkMat, inkMat, stripeMat, inkMat]);
  baseBar.position.y = 0.27;
  clapper.add(baseBar);
  const stickPivot = new THREE.Group();
  stickPivot.position.set(-0.31, 0.31, 0);
  clapper.add(stickPivot);
  const stick = new THREE.Mesh(barGeo, [inkMat, inkMat, inkMat, inkMat, stripeMat, inkMat]);
  stick.position.set(0.31, 0.04, 0);
  stick.castShadow = true;
  stickPivot.add(stick);

  // ---------------------------------------------------------------- hit targets for hover
  const hitTargets: THREE.Object3D[] = [shell, torso];

  // ---------------------------------------------------------------- state
  const tmp = {
    v1: new THREE.Vector3(),
    v2: new THREE.Vector3(),
    v3: new THREE.Vector3(),
    v4: new THREE.Vector3(),
    local: new THREE.Vector3(),
    q: new THREE.Quaternion(),
  };
  // Follow-through chain: the eye moves first, then head, neck and body, each a little later.
  const springs = {
    eyeX: new Spring(),
    eyeY: new Spring(),
    headYaw: new Spring(),
    headPitch: new Spring(),
    neckYaw: new Spring(),
    leanZ: new Spring(),
    turnY: new Spring(),
    wL: new Spring(),
    wR: new Spring(),
    wave: new Spring(),
    iris: new Spring(1),
    focus: new Spring(),
    reel: new Spring(0.6),
    clapperYaw: new Spring(),
  };
  const goalV = new THREE.Vector3();
  const cursorLocal = new THREE.Vector3();
  const armAim = {
    L: { angle: new Spring(-1.1), extend: new Spring(0.65) },
    R: { angle: new Spring(-0.6), extend: new Spring(0.65) },
  };
  const armSprings = new Map<Arm, Spring3>([
    [armL, new Spring3(armL.rest)],
    [armR, new Spring3(armR.rest)],
  ]);
  const clapperPos = new Spring3(new THREE.Vector3(armR.rest.x + 0.06, armR.rest.y + 0.2, armR.rest.z + 0.12));
  const state = {
    time: 0,
    blinkIn: 2.5,
    blink: 0,
    clap: 0,
    hop: 0,
    flash: 0,
    reelAngle: 0,
    idleTime: 0,
    activeSide: -1 as 1 | -1,
    lastTarget: new THREE.Vector3(),
  };

  const place = (mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => {
    tmp.v4.subVectors(to, from);
    mesh.position.copy(from).addScaledVector(tmp.v4, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, tmp.v4.normalize());
  };

  // Analytic two-bone IK. The elbow always bends down, outward and back, and the arm
  // never locks fully straight, so the reach reads as soft and relaxed.
  const solveArm = (arm: Arm, targetLocal: THREE.Vector3, dt: number) => {
    const S = arm.shoulder;
    const toT = tmp.v1.subVectors(targetLocal, S);
    const maxReach = (UPPER_LEN + LOWER_LEN) * 0.94;
    const d = THREE.MathUtils.clamp(toT.length(), 0.25, maxReach);
    const dir = toT.normalize();
    const cosA = THREE.MathUtils.clamp((UPPER_LEN * UPPER_LEN + d * d - LOWER_LEN * LOWER_LEN) / (2 * UPPER_LEN * d), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const pole = tmp.v2.set(arm.side * 0.75, -1, -0.55);
    pole.addScaledVector(dir, -pole.dot(dir));
    if (pole.lengthSq() < 1e-4) pole.set(arm.side, -0.5, -1);
    pole.normalize();
    const E = tmp.v3.copy(S).addScaledVector(dir, UPPER_LEN * cosA).addScaledVector(pole, UPPER_LEN * sinA);
    const H = tmp.local.copy(S).addScaledVector(dir, d);
    place(arm.upper, S, E);
    place(arm.lower, E, H);
    arm.hand.position.copy(H);
    // the hand eases towards the forearm direction instead of snapping to it
    tmp.v4.subVectors(H, E).normalize();
    tmp.q.setFromUnitVectors(UP, tmp.v4);
    arm.hand.quaternion.slerp(tmp.q, 1 - Math.exp(-14 * dt));
  };

  /** The mascot's action beat: clap the slate, hop and flash. */
  const action = () => {
    state.clap = 1;
    state.hop = 1;
    state.flash = 1;
    springs.reel.vel += 25;
  };

  /**
   * @param dt seconds since last frame
   * @param cursorWorld cursor projected into the world, in front of the mascot
   * @param opts hover: pointer over the mascot; speed: cursor speed; reduced: prefers-reduced-motion; engage: 0..1
   */
  const update = (
    dt: number,
    cursorWorld: THREE.Vector3,
    opts: { hover: boolean; speed: number; reduced: boolean; engage: number }
  ) => {
    state.time += dt;
    const t = state.time;
    const slow = opts.reduced ? 2.5 : 1; // reduced motion: everything settles more gently
    const engage = opts.engage;

    if (cursorWorld.distanceToSquared(state.lastTarget) > 0.0004) {
      state.idleTime = 0;
      state.lastTarget.copy(cursorWorld);
    } else {
      state.idleTime += dt;
    }

    root.updateMatrixWorld();

    // ---- where is the cursor relative to the head
    const headWorld = tmp.v1.set(0, 0.6, 0);
    head.localToWorld(headWorld);
    const dx = cursorWorld.x - headWorld.x;
    const dy = cursorWorld.y - headWorld.y;
    const dz = Math.max(1.2, cursorWorld.z - headWorld.z);
    // soft limits (tanh) instead of hard clamps, so turns never hit a wall
    const yawGoal = Math.tanh(Math.atan2(dx, dz) / 0.9) * 0.8 * engage;
    const pitchGoal = Math.tanh(-Math.atan2(dy, dz) / 0.6) * 0.4 * engage;

    // ---- eye, head, neck, body
    eye.position.x = springs.eyeX.to(Math.tanh(dx * 0.25) * 0.07 * engage, 0.07 * slow, dt);
    eye.position.y = springs.eyeY.to(Math.tanh(dy * 0.35) * 0.06 * engage, 0.07 * slow, dt);

    const headYaw = springs.headYaw.to(yawGoal, 0.2 * slow, dt);
    const headPitch = springs.headPitch.to(pitchGoal, 0.22 * slow, dt);
    const neckYaw = springs.neckYaw.to(yawGoal, 0.34 * slow, dt);
    neck.rotation.y = neckYaw * 0.3;
    head.rotation.y = headYaw * 0.7;
    head.rotation.x = headPitch;
    head.rotation.z = -headYaw * 0.06;

    const lean = springs.leanZ.to(Math.tanh(dx * 0.12) * 0.09 * engage, 0.5 * slow, dt);
    const turn = springs.turnY.to(Math.tanh(dx * 0.15) * 0.12 * engage, 0.6 * slow, dt);
    hips.rotation.z = -lean;
    hips.rotation.y = turn;

    // breathing and a slow weight shift, so it is never perfectly still
    const breathe = opts.reduced ? 0 : Math.sin(t * 1.9) * 0.012;
    torso.scale.set(1 - breathe * 0.5, 1 + breathe, 0.84);
    hips.rotation.x = opts.reduced ? 0 : Math.sin(t * 0.7) * 0.006;

    // ---- hop on action: a smooth arc with a small squash on landing
    state.hop = Math.max(0, state.hop - dt * 2.2);
    const h = 1 - state.hop;
    const hopY = state.hop > 0 ? Math.sin(h * Math.PI) * 0.2 : 0;
    const squash = state.hop > 0 && h > 0.85 ? Math.sin(((h - 0.85) / 0.15) * Math.PI) * 0.02 : 0;
    hips.position.y = 0.7 + hopY - squash;

    // ---- arms
    // The gesture is built in the body's front plane, so it always reads clearly from the camera:
    // the arm on the cursor's side points towards it with a natural elbow bend, never above the
    // head and never behind the body. The free left hand points; the right hand presents the slate.
    // own vector: solveArm uses the shared scratch vectors, so the cursor must not live in one
    const local = cursorLocal.copy(cursorWorld);
    hips.worldToLocal(local);
    if (local.x < -0.15) state.activeSide = -1;
    else if (local.x > 0.45) state.activeSide = 1; // hysteresis band so the active arm never flickers
    armL.weight = springs.wL.to(state.activeSide === -1 ? engage : 0, 0.4 * slow, dt);
    armR.weight = springs.wR.to(state.activeSide === 1 ? engage : 0, 0.4 * slow, dt);

    const wave = springs.wave.to(!opts.reduced && state.idleTime > 4 ? 1 : 0, 0.5, dt);
    const armLen = UPPER_LEN + LOWER_LEN;
    const goal = goalV;

    [armL, armR].forEach((arm) => {
      const sp = arm === armL ? armAim.L : armAim.R;
      // direction from the shoulder to the cursor, measured outward from the body
      const ox = Math.max((local.x - arm.shoulder.x) * arm.side, 0.2);
      const oy = local.y - arm.shoulder.y;
      const isFree = arm === armL;
      // the slate arm exaggerates the angle a little so lifting the slate reads clearly
      const rawAngle = Math.atan2(oy, ox) * (isFree ? 1 : 1.35);
      const angleGoal = THREE.MathUtils.clamp(rawAngle, isFree ? -0.95 : -0.5, isFree ? 0.85 : 1.0);
      const distance = Math.hypot(ox, oy);
      const extendGoal = (isFree ? 0.62 : 0.74) + (isFree ? 0.3 : 0.18) * smoothstep(0.4, 2.2, distance);
      const angle = sp.angle.to(angleGoal, 0.22 * slow, dt);
      const extend = sp.extend.to(extendGoal, 0.3 * slow, dt);

      // pointing pose: out to the side, slightly forward
      const reach = armLen * extend;
      goal.set(
        arm.shoulder.x + arm.side * Math.cos(angle) * reach,
        arm.shoulder.y + Math.sin(angle) * reach,
        0.38 + 0.12 * (1 - extend)
      );
      goal.lerpVectors(arm.rest, goal, arm.weight);
      if (!opts.reduced) goal.y += Math.sin(t * 1.5 + arm.side * 1.3) * 0.02 * (1 - arm.weight);

      if (arm === armL && wave > 0.001) {
        const waveAt = tmp.v4.set(arm.shoulder.x - 0.5, arm.shoulder.y + 0.5, 0.36);
        waveAt.x += Math.sin(t * 7) * 0.09 * wave;
        goal.lerp(waveAt, wave);
      }
      arm.target.copy(armSprings.get(arm)!.to(goal, 0.12 * slow, dt));
      solveArm(arm, arm.target, dt);
    });

    // the clapperboard sits in front of the right hand, facing the viewer, and tilts towards the cursor
    goal.copy(armR.hand.position).add(tmp.v4.set(0.1, 0.24, 0.16));
    clapper.position.copy(clapperPos.to(goal, 0.04, dt));
    const clapYaw = springs.clapperYaw.to(-0.18 + headYaw * 0.15, 0.3, dt);
    clapper.rotation.set(-0.08, clapYaw, -0.08 + armAim.R.angle.v * 0.35 * armR.weight);
    state.clap = Math.max(0, state.clap - dt * 3);
    stickPivot.rotation.z = state.clap > 0 ? Math.sin(state.clap * Math.PI) * 0.7 : 0.3 + Math.sin(t * 1.3) * 0.03;

    // ---- blink: the iris closes like a shutter
    state.blinkIn -= dt;
    if (state.blinkIn <= 0 && !opts.reduced) {
      state.blink = 1;
      state.blinkIn = 2.6 + Math.random() * 3.4;
    }
    state.blink = Math.max(0, state.blink - dt * 6);
    const lid = state.blink > 0 ? 1 - Math.sin(state.blink * Math.PI) : 1;
    const iris = springs.iris.to(opts.hover ? 1.3 : 1, 0.18, dt);
    eye.scale.set(iris, iris * Math.max(0.06, lid), 1);

    // ---- focus ring turns with the gaze, reels spin with cursor speed
    focusRing.rotation.y = springs.focus.to(headYaw * 2.2, 0.4, dt);
    const reelGoal = (opts.reduced ? 0.2 : 0.6) + Math.min(opts.speed, 1.5) * 8 + (opts.hover ? 2.5 : 0);
    state.reelAngle += springs.reel.to(reelGoal, 0.6, dt) * dt;
    reels[0].rotation.z = state.reelAngle;
    reels[1].rotation.z = -state.reelAngle * 0.92;

    // ---- REC tally: a soft pulse, it is always recording
    tallyMat.emissiveIntensity = 2.4 * (opts.reduced ? 1 : 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(t * Math.PI)));

    // ---- flash on action
    state.flash = Math.max(0, state.flash - dt * 3.5);
    glassMat.emissiveIntensity = state.flash * 1.4;
    glassMat.opacity = 0.22 + state.flash * 0.6;
  };

  const dispose = () => {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mm) => mm.dispose());
      }
    });
    textures.forEach((t) => t.dispose());
  };

  return { root, update, action, hitTargets, dispose, flashLevel: () => state.flash };
}

export type Mascot = ReturnType<typeof createMascot>;
