import * as THREE from "three";

/**
 * Critically damped spring (the SmoothDamp formulation): eases in and out,
 * never overshoots and never snaps, at any frame rate.
 */
export class Spring {
  v: number;
  vel = 0;

  constructor(v = 0) {
    this.v = v;
  }

  to(target: number, smoothTime: number, dt: number) {
    const omega = 2 / Math.max(0.0001, smoothTime);
    const x = omega * dt;
    const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = this.v - target;
    const temp = (this.vel + omega * change) * dt;
    this.vel = (this.vel - omega * temp) * exp;
    this.v = target + (change + temp) * exp;
    return this.v;
  }
}

export class Spring3 {
  private x: Spring;
  private y: Spring;
  private z: Spring;
  readonly out = new THREE.Vector3();

  constructor(v: THREE.Vector3) {
    this.x = new Spring(v.x);
    this.y = new Spring(v.y);
    this.z = new Spring(v.z);
    this.out.copy(v);
  }

  to(t: THREE.Vector3, smoothTime: number, dt: number) {
    return this.out.set(this.x.to(t.x, smoothTime, dt), this.y.to(t.y, smoothTime, dt), this.z.to(t.z, smoothTime, dt));
  }
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
