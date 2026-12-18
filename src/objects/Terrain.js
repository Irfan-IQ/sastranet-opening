import * as THREE from 'three';

// Near / foreground terrain — a large displaced plane giving the fortress a
// base of rocky ground, dropping into a dark valley rim.
export class Terrain {
  constructor({ size = 240, segments = 120 } = {}) {
    this.group = new THREE.Group();
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;

    // Simple hash-based noise displacement
    const hash = (x, z) => {
      const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
      return h - Math.floor(h);
    };
    const noise = (x, z) => {
      const ix = Math.floor(x), iz = Math.floor(z);
      const fx = x - ix, fz = z - iz;
      const a = hash(ix, iz), b = hash(ix + 1, iz);
      const c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
      const ux = fx * fx * (3 - 2 * fx);
      const uz = fz * fz * (3 - 2 * fz);
      return a * (1 - ux) * (1 - uz) + b * ux * (1 - uz) + c * (1 - ux) * uz + d * ux * uz;
    };
    const fbm = (x, z) => {
      let v = 0, amp = 0.5, freq = 0.08;
      for (let i = 0; i < 5; i++) {
        v += noise(x * freq, z * freq) * amp;
        freq *= 2.02; amp *= 0.5;
      }
      return v;
    };

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.hypot(x, z);
      // Carve a flat mesa (radius ~26) under the fortress, drop into valley around it,
      // then rise again at the edges for mountainous horizon.
      const mesa = Math.max(0, 1 - Math.pow(d / 26, 6)) * 2.0;
      const valley = Math.max(0, 1 - Math.pow((d - 38) / 18, 2)) * -4.5;
      const rise = Math.max(0, (d - 60) / 40) * 22;
      const bumps = (fbm(x + 100, z + 200) - 0.5) * 3.0 * Math.min(1, d / 30);
      const h = mesa + valley + rise + bumps;
      pos.setY(i, h);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x0d1114, roughness: 1.0, metalness: 0.05,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.position.y = -2;
    this.group.add(mesh);
    this.mat = mat;
    this.mesh = mesh;
  }
}
