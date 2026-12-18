import * as THREE from 'three';
import { sharedMats } from './arch.js';

// Broken towers, collapsed walls, debris strewn around. Half-silhouettes,
// jagged tops, tilted blocks.
export class SouthernRuins {
  constructor() {
    this.group = new THREE.Group();

    const ruinMat = sharedMats.ruinStone;

    // Broken towers — cones that stop short, cylinders with cuts.
    const positions = [
      { x: 0, z: 0, h: 10, tilt: 0.1 },
      { x: -8, z: -4, h: 6, tilt: -0.08 },
      { x: 7, z: -3, h: 7, tilt: 0.12 },
      { x: -5, z: 6, h: 4, tilt: 0.15 },
      { x: 10, z: 5, h: 8, tilt: -0.1 },
      { x: -11, z: 2, h: 5, tilt: 0.05 },
    ];
    for (const p of positions) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 1.1, p.h, 6),
        ruinMat,
      );
      body.position.y = p.h / 2;
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      // Jagged top: a cone at an angle
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.4, 5), ruinMat);
      top.position.y = p.h + 0.4;
      top.rotation.z = p.tilt * 2;
      g.add(top);

      g.position.set(p.x, 0, p.z);
      g.rotation.z = p.tilt;
      this.group.add(g);
    }

    // Collapsed wall fragments
    const chunkGeo = new THREE.BoxGeometry(1.4, 0.8, 1.4);
    const chunks = new THREE.InstancedMesh(chunkGeo, ruinMat, 40);
    const d = new THREE.Object3D();
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 14;
      d.position.set(Math.cos(a) * r, 0.4 + Math.random() * 0.3, Math.sin(a) * r);
      d.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
      d.scale.setScalar(0.5 + Math.random() * 1.0);
      d.updateMatrix();
      chunks.setMatrixAt(i, d.matrix);
    }
    chunks.instanceMatrix.needsUpdate = true;
    chunks.castShadow = true;
    this.group.add(chunks);

    // Broken bridge (partial span, 2 pillars)
    for (let i = 0; i < 2; i++) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4, 1.5), ruinMat);
      pillar.position.set(-4 + i * 4, 2, 10);
      pillar.castShadow = true;
      this.group.add(pillar);
    }
    const spanPart = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, 6), ruinMat);
    spanPart.position.set(-2, 4.2, 12);
    spanPart.rotation.z = -0.1;
    this.group.add(spanPart);
  }

  syncFromState() {}
}
