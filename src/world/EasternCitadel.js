import * as THREE from 'three';
import { sharedMats, tower, wallSegment, windowSlits, makeWindowMat } from './arch.js';

// A dense industrial-gothic citadel on a raised rocky plateau. Box-stacked
// bodies, smokestacks, a central monumental tower and long arched bridges.
export class EasternCitadel {
  constructor() {
    this.group = new THREE.Group();
    const windowMat = makeWindowMat();
    this.windowMat = windowMat;

    // Monumental central tower
    const main = tower(22, 2.4, 2.0, { spire: true, segments: 6 });
    this.group.add(main);

    // Stacked industrial blocks around
    const blockMat = sharedMats.stoneMid;
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a, roughness: 0.9, metalness: 0.2,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 6 + (i % 2) * 2;
      const w = 2.5 + (i % 3) * 0.8;
      const h = 4 + (i % 4) * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), blockMat);
      b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
      b.rotation.y = a;
      b.castShadow = true; b.receiveShadow = true;
      this.group.add(b);

      // every third block has a smokestack
      if (i % 3 === 0) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 5, 6), smokeMat);
        s.position.set(Math.cos(a) * r, h + 2.5, Math.sin(a) * r);
        s.castShadow = true;
        this.group.add(s);
      }
    }

    // Window slits distributed on central tower
    const slits = [];
    for (let tier = 0; tier < 3; tier++) {
      for (let i = 0; i < 4; i++) {
        const wa = (i / 4) * Math.PI * 2 + tier * Math.PI / 4;
        slits.push({ x: Math.cos(wa) * 2.2, y: 3 + tier * 4.5, z: Math.sin(wa) * 2.2, ry: wa });
      }
    }
    this.group.add(windowSlits(slits, windowMat));

    // Arched bridges reaching out
    for (const dir of [-1, 1]) {
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.5, 16),
        sharedMats.stoneDark,
      );
      bridge.position.set(dir * 6, 5, 10);
      bridge.rotation.y = dir * 0.25;
      this.group.add(bridge);

      // arch under bridge
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.4, 6, 12, Math.PI),
        sharedMats.stoneDark,
      );
      arch.position.set(dir * 6, 2.5, 14);
      arch.rotation.set(0, dir * 0.25, 0);
      this.group.add(arch);
    }

    // Rocky plateau base
    const plateau = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 18, 2.5, 7),
      sharedMats.stoneDark,
    );
    plateau.position.y = -1.0;
    plateau.receiveShadow = true;
    this.group.add(plateau);

    this.state = { windowGlow: 0 };
  }

  syncFromState() { this.windowMat.opacity = this.state.windowGlow; }
}
