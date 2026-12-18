import * as THREE from 'three';
import { CelestialFortress } from '../objects/CelestialFortress.js';
import { sharedMats, tower, wallSegment, windowSlits, makeWindowMat } from './arch.js';

// The Imperial Capital. Takes the existing CelestialFortress as the central
// palace and ringed it with an outer city: an encircling wall with gatehouses,
// cathedral-row of spires along a plaza axis, and a long causeway bridge.
export class ImperialCapital {
  constructor() {
    this.group = new THREE.Group();
    const windowMat = makeWindowMat();
    this.windowMat = windowMat;

    // --- Central palace (existing fortress module) ---
    const palace = new CelestialFortress();
    this.palace = palace;
    // Expose its own window material to the outside list
    this._paletteMats = [palace.mats.goldTrim, palace.windowMat, windowMat];
    palace.group.position.set(0, 0, 0);
    palace.group.scale.setScalar(1.1);
    this.group.add(palace.group);

    // --- Outer city wall (hexagonal ring) ---
    const outerR = 36;
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      const a2 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / 6;
      const x1 = Math.cos(a) * outerR, z1 = Math.sin(a) * outerR;
      const x2 = Math.cos(a2) * outerR, z2 = Math.sin(a2) * outerR;
      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      const len = Math.hypot(x2 - x1, z2 - z1) - 3.5;
      const ang = Math.atan2(z2 - z1, x2 - x1);
      const seg = wallSegment(len, 6);
      seg.position.set(mx, 0, mz);
      seg.rotation.y = -ang;
      this.group.add(seg);

      // Gate tower at each corner
      const t = tower(10, 1.6, 1.4, { spire: true });
      t.position.set(x1, 0, z1);
      this.group.add(t);

      // Tower windows (slits)
      const positions = [];
      for (let tier = 0; tier < 2; tier++) {
        for (let k = 0; k < 3; k++) {
          const wa = (k / 3) * Math.PI * 2 + tier * Math.PI / 3;
          positions.push({ x: x1 + Math.cos(wa) * 1.5, y: 2 + tier * 3, z: z1 + Math.sin(wa) * 1.5, ry: wa });
        }
      }
      this.group.add(windowSlits(positions, windowMat));
    }

    // --- Cathedral row along -z axis (behind palace) ---
    for (const dx of [-14, 0, 14]) {
      const h = dx === 0 ? 18 : 14;
      const t = tower(h, 1.3, 1.0, { spire: true });
      t.position.set(dx, 0, -24);
      this.group.add(t);
    }

    // --- Elevated causeway bridge going outward to +z ---
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.6, 30),
      sharedMats.stoneMid,
    );
    bridge.position.set(0, 4.5, 18);
    bridge.castShadow = true; bridge.receiveShadow = true;
    this.group.add(bridge);

    // Bridge pillars
    for (let i = 0; i < 4; i++) {
      const pz = 8 + i * 8;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 5, 2.4),
        sharedMats.stoneDark,
      );
      pillar.position.set(0, 2.0, pz);
      pillar.castShadow = true; pillar.receiveShadow = true;
      this.group.add(pillar);
    }

    // Plaza (dark disc under the whole city)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(40, 46, 1.2, 36),
      sharedMats.stoneDark,
    );
    plaza.position.y = -0.6;
    plaza.receiveShadow = true;
    this.group.add(plaza);

    this.state = { windowGlow: 0, energyFlow: 0 };
  }

  syncFromState() {
    // Propagate to all window materials (palace + outer ring)
    for (const m of this._paletteMats) {
      if (m === sharedMats.goldTrim || m === this.palace.mats.goldTrim) {
        m.emissiveIntensity = 0.4 + this.state.energyFlow * 1.6;
      } else {
        m.opacity = this.state.windowGlow;
      }
    }
  }
}
