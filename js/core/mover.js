// Shared by people and reindeer: smooth joints, and walking about on the ground.
import * as THREE from 'three';

export const damp = (a, b, dt, k = 12) => a + (b - a) * (1 - Math.exp(-k * dt));
export const turnTo = (a, b, dt, k = 9) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * (1 - Math.exp(-k * dt)); };

// Anything that stands on the ground and walks about.
export class Mover {
  constructor() { this.group = new THREE.Group(); this.heading = 0; this.goal = null; this.gait = 0; this.phase = 0; this.t = Math.random() * 20; this.groundY = null; }
  get position() { return this.group.position; }
  place(x, z, facing) { this.group.position.set(x, this.groundY ? this.groundY(x, z) : this.group.position.y, z); if (facing != null) { this.heading = facing; this.group.rotation.y = facing; } return this; }
  face(yaw) { this.heading = yaw; return this; }
  faceTo(x, z) { this.heading = Math.atan2(x - this.group.position.x, z - this.group.position.z); return this; }
  // Walk in a straight line to (x, z). Resolves on arrival. opts: { speed (m/s), face (final heading) }.
  walkTo(x, z, opts = {}) {
    return new Promise(res => {
      if (this.goal) this.goal.res();
      this.goal = { x, z, speed: opts.speed || this.walkSpeed, face: opts.face, res };
    });
  }
  stop() { if (this.goal) { const g = this.goal; this.goal = null; g.res(); } }
  _move(dt) {
    const g = this.goal, p = this.group.position;
    if (g) {
      const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), step = g.speed * dt;
      if (d <= step) {
        p.x = g.x; p.z = g.z; this.goal = null;
        if (g.face != null) this.heading = g.face;
        g.res();
      } else {
        p.x += dx / d * step; p.z += dz / d * step;
        this.heading = Math.atan2(dx, dz);
        this.phase += dt * g.speed * this.stride;
      }
    }
    if (this.groundY) p.y = this.groundY(p.x, p.z) + (this.lift || 0);
    this.gait = damp(this.gait, this.goal ? 1 : 0, dt, 10);
    this.group.rotation.y = turnTo(this.group.rotation.y, this.heading, dt);
  }
}
