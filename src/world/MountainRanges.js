import * as THREE from 'three';

// Multiple far mountain rings to fence the horizon in all directions.
// Pure dark silhouettes against the sky.
export class MountainRanges {
  constructor() {
    this.group = new THREE.Group();

    const makeRidge = (cx, cz, radius, width, peakMin, peakMax, segments, color, rotate = 0) => {
      const shape = new THREE.Shape();
      shape.moveTo(-width, 0);
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -width + t * width * 2;
        const r = Math.abs(
          Math.sin(t * Math.PI * 7 + cx * 0.03) +
          Math.sin(t * Math.PI * 13 + cz * 0.02) * 0.6 +
          Math.sin(t * Math.PI * 3 + 7) * 0.4
        );
        shape.lineTo(x, peakMin + r * (peakMax - peakMin) / 2);
      }
      shape.lineTo(width, 0);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx, -5, cz);
      mesh.rotation.y = rotate;
      return mesh;
    };

    // Far ring at cardinal directions
    const far = 260;
    this.group.add(makeRidge(0, -far, 320, 320, 10, 70, 90, 0x060a10));            // north
    this.group.add(makeRidge(0, far, 320, 320, 10, 50, 80, 0x070a0e, Math.PI));    // south
    this.group.add(makeRidge(-far, 0, 320, 320, 10, 55, 90, 0x060a10, Math.PI / 2));// west
    this.group.add(makeRidge(far, 0, 320, 320, 10, 55, 90, 0x060a10, -Math.PI / 2));// east

    // Nearer mountain fragments to break the horizon
    const near = 170;
    this.group.add(makeRidge(0, -near, 160, 240, 8, 34, 80, 0x040608));
    this.group.add(makeRidge(140, -140, 140, 180, 6, 28, 70, 0x050709, -Math.PI / 4));
    this.group.add(makeRidge(-140, -140, 140, 180, 6, 28, 70, 0x050709, Math.PI / 4));
  }
}
