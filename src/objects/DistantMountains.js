import * as THREE from 'three';

// Two parallax silhouette rings of jagged mountains in the deep background.
// Not meant to be lit — pure dark shape against the sky.
export class DistantMountains {
  constructor() {
    this.group = new THREE.Group();

    const buildRing = (radius, baseY, peakMin, peakMax, segments, color, noiseFreq) => {
      const shape = new THREE.Shape();
      shape.moveTo(-radius * 1.5, baseY);
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -radius * 1.5 + t * radius * 3;
        const r = Math.abs(Math.sin(t * Math.PI * noiseFreq) + Math.sin(t * Math.PI * noiseFreq * 2.7) * 0.5);
        const h = peakMin + r * (peakMax - peakMin);
        shape.lineTo(x, baseY + h);
      }
      shape.lineTo(radius * 1.5, baseY);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.z = -radius;
      return { mesh, mat };
    };

    // Far layer (bluish, flatter)
    const far = buildRing(140, -2, 10, 32, 60, 0x0a1218, 6);
    far.mesh.position.z = -140;
    this.group.add(far.mesh);

    // Mid layer (darker, taller peaks)
    const mid = buildRing(80, -4, 8, 40, 80, 0x070a0e, 8);
    mid.mesh.position.z = -80;
    this.group.add(mid.mesh);

    // Near ridge (very dark, sharp)
    const near = buildRing(55, -5, 6, 26, 90, 0x030406, 10);
    near.mesh.position.z = -50;
    this.group.add(near.mesh);

    this.mats = [far.mat, mid.mat, near.mat];
  }

  setCorrupt(t) {
    // Slight green cast as corruption rises
    const cr = 0x070a0e + Math.floor(t * 0x002218);
    void cr; // unused — keep hook if we later want color shift
  }
}
