import * as THREE from 'three';

// Procedural celestial tower built from stacked cylinders, buttresses and spires.
// Dark silhouette by design — reads strongly against the sun.
export class CelestialTower {
  constructor() {
    this.group = new THREE.Group();

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0a0d12,
      roughness: 0.9, metalness: 0.2,
      emissive: 0x000000,
    });
    this.mat = darkMat;

    // Main shaft, segmented
    const shaftHeights = [0, 3, 6.5, 10, 13.5, 17, 20.5, 24];
    const radii = [2.6, 2.4, 2.2, 2.0, 1.8, 1.6, 1.2, 0.8];
    for (let i = 0; i < shaftHeights.length - 1; i++) {
      const h = shaftHeights[i + 1] - shaftHeights[i];
      const geo = new THREE.CylinderGeometry(radii[i + 1], radii[i], h, 24, 1, false);
      const m = new THREE.Mesh(geo, darkMat);
      m.position.y = shaftHeights[i] + h / 2;
      this.group.add(m);

      // ring band
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radii[i] + 0.08, 0.14, 8, 32),
        darkMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = shaftHeights[i];
      this.group.add(ring);
    }

    // Buttresses — 6 radial fins near base/mid
    const finGeo = new THREE.BoxGeometry(0.4, 10, 1.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, darkMat);
      fin.position.set(Math.cos(a) * 2.2, 4.5, Math.sin(a) * 2.2);
      fin.rotation.y = a + Math.PI / 2;
      this.group.add(fin);
    }

    // Upper flying buttresses (smaller)
    const finGeo2 = new THREE.BoxGeometry(0.3, 6, 0.8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const fin = new THREE.Mesh(finGeo2, darkMat);
      fin.position.set(Math.cos(a) * 1.5, 14, Math.sin(a) * 1.5);
      fin.rotation.y = a + Math.PI / 2;
      this.group.add(fin);
    }

    // Spire at top
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.6, 6, 20),
      darkMat,
    );
    spire.position.y = 27;
    this.group.add(spire);

    // Tiny needle
    const needle = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 2.5, 12),
      darkMat,
    );
    needle.position.y = 31;
    this.group.add(needle);

    // Window specks (emerald, hidden until corruption / emergence)
    const windowMat = new THREE.MeshBasicMaterial({
      color: 0x30c89c, transparent: true, opacity: 0.0,
    });
    this.windowMat = windowMat;
    const wgeo = new THREE.BoxGeometry(0.1, 0.25, 0.05);
    for (let i = 0; i < 44; i++) {
      const y = 2 + Math.random() * 20;
      const a = Math.random() * Math.PI * 2;
      const r = 2.2 - y * 0.06;
      const w = new THREE.Mesh(wgeo, windowMat);
      w.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      w.lookAt(0, y, 0);
      this.group.add(w);
    }

    // Satellite monoliths (two smaller towers flanking)
    for (const sign of [-1, 1]) {
      const sub = new THREE.Group();
      const subH = 12;
      const g = new THREE.CylinderGeometry(0.6, 0.9, subH, 16);
      const m = new THREE.Mesh(g, darkMat);
      m.position.y = subH / 2;
      sub.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.5, 12), darkMat);
      cap.position.y = subH + 1.2;
      sub.add(cap);
      sub.position.set(sign * 6, 0, -3);
      this.group.add(sub);
    }

    // Base plinth
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 4.4, 1.2, 36),
      darkMat,
    );
    base.position.y = -0.6;
    this.group.add(base);

    this.group.position.set(0, 0, -5);

    this.state = { windowGlow: 0 };
  }

  setWindowGlow(a) {
    this.windowMat.opacity = a;
  }

  syncFromState() { this.setWindowGlow(this.state.windowGlow); }
}
