import * as THREE from 'three';
import { sharedMats, tower, windowSlits, makeWindowMat } from './arch.js';

// Forested valley with a winding river (shader ribbon), a small village of
// stone cottages, and an ancient watch-tower.
export class WesternValley {
  constructor() {
    this.group = new THREE.Group();
    const windowMat = makeWindowMat();
    this.windowMat = windowMat;

    // --- Village cottages (instanced boxes + roof cones) ---
    const cottageMat = new THREE.MeshStandardMaterial({
      color: 0x1a140c, roughness: 0.95, metalness: 0.0,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x0b0806, roughness: 0.5, metalness: 0.3,
    });
    const cottageGeo = new THREE.BoxGeometry(2.4, 1.6, 2.0);
    const roofGeo = new THREE.ConeGeometry(1.8, 1.2, 4);
    const cottageCount = 14;
    const cottages = new THREE.InstancedMesh(cottageGeo, cottageMat, cottageCount);
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, cottageCount);
    const d = new THREE.Object3D();
    const sites = [];
    for (let i = 0; i < cottageCount; i++) {
      const x = -8 + Math.random() * 16;
      const z = -8 + Math.random() * 16;
      const ry = Math.random() * Math.PI;
      sites.push({ x, z, ry });
      d.position.set(x, 0.8, z);
      d.rotation.set(0, ry, 0);
      d.updateMatrix();
      cottages.setMatrixAt(i, d.matrix);
      d.position.y = 2.2;
      d.rotation.set(0, ry + Math.PI / 4, 0);
      d.updateMatrix();
      roofs.setMatrixAt(i, d.matrix);
    }
    cottages.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    cottages.castShadow = true; cottages.receiveShadow = true;
    this.group.add(cottages); this.group.add(roofs);

    // Village windows (3 slits per cottage)
    const slitPositions = [];
    for (const s of sites) {
      const nx = Math.cos(s.ry), nz = Math.sin(s.ry);
      slitPositions.push({ x: s.x + nx * 1.0, y: 1.0, z: s.z + nz * 1.0, ry: s.ry });
    }
    this.group.add(windowSlits(slitPositions, windowMat, 0.2, 0.6));

    // --- Watch-tower ---
    const watch = tower(10, 1.3, 1.1, { spire: true });
    watch.position.set(10, 0, -10);
    this.group.add(watch);

    // --- Forest of instanced trees ---
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 1 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0d1a0e, roughness: 0.9 });
    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.22, 2.4, 5);
    const canopyGeo = new THREE.ConeGeometry(1.1, 3.2, 6);

    const treeCount = 60;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * 30;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r + 5;
      // Skip trees over the river band (z ≈ 15 offset in world, here river is at valley z=0 roughly)
      if (Math.abs(z - 0) < 4 && x > -40 && x < 20) continue;
      const scale = 0.8 + Math.random() * 1.6;
      d.position.set(x, 1.2 * scale, z);
      d.rotation.set(0, Math.random() * Math.PI, 0);
      d.scale.setScalar(scale);
      d.updateMatrix();
      trunks.setMatrixAt(i, d.matrix);
      d.position.y = 2.8 * scale;
      d.updateMatrix();
      canopies.setMatrixAt(i, d.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    trunks.castShadow = true;
    canopies.castShadow = true;
    this.group.add(trunks); this.group.add(canopies);

    // --- Stone bridge over the river ---
    const bridgeMat = sharedMats.stoneDark;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.4, 7), bridgeMat);
    bridge.position.set(0, 1.0, 0);
    bridge.castShadow = true; bridge.receiveShadow = true;
    this.group.add(bridge);
    const archBr = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.3, 6, 12, Math.PI), bridgeMat);
    archBr.position.set(0, 0.2, 0);
    archBr.rotation.y = Math.PI / 2;
    this.group.add(archBr);

    this.state = { windowGlow: 0 };
  }

  syncFromState() { this.windowMat.opacity = this.state.windowGlow; }
}
