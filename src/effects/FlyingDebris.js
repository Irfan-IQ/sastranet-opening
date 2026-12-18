import * as THREE from 'three';

// Instanced small tetrahedron chunks swirling in the air — storm debris that
// gives the scene motion and a sense of wind.
export class FlyingDebris {
  constructor({ count = 60 } = {}) {
    this.count = count;
    const geo = new THREE.TetrahedronGeometry(0.15, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0a0d12, roughness: 0.7, metalness: 0.2,
      emissive: 0x001008, emissiveIntensity: 0.1,
    });
    this.mat = mat;
    this.inst = new THREE.InstancedMesh(geo, mat, count);
    this.inst.frustumCulled = false;

    this._seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      this._seeds[i * 4 + 0] = (Math.random() - 0.5) * 60;   // x center
      this._seeds[i * 4 + 1] = 2 + Math.random() * 25;        // y center
      this._seeds[i * 4 + 2] = -30 + Math.random() * 30;      // z center
      this._seeds[i * 4 + 3] = Math.random() * Math.PI * 2;   // phase
    }
    this._dummy = new THREE.Object3D();
    this.update(0, 0);
  }

  update(dt, t) {
    const d = this._dummy;
    for (let i = 0; i < this.count; i++) {
      const bx = this._seeds[i * 4 + 0];
      const by = this._seeds[i * 4 + 1];
      const bz = this._seeds[i * 4 + 2];
      const ph = this._seeds[i * 4 + 3];
      const x = bx + Math.sin(t * 0.4 + ph) * 2.5;
      const y = by + Math.cos(t * 0.3 + ph * 1.3) * 1.5;
      const z = bz + Math.sin(t * 0.25 + ph * 0.9) * 2.0;
      d.position.set(x, y, z);
      d.rotation.set(t * 0.4 + ph, t * 0.6 + ph * 0.5, t * 0.3 + ph);
      d.scale.setScalar(0.6 + 0.4 * Math.sin(ph + t * 0.5));
      d.updateMatrix();
      this.inst.setMatrixAt(i, d.matrix);
    }
    this.inst.instanceMatrix.needsUpdate = true;
  }

  setOpacity(o) {
    // Debris material isn't transparent — fake by scaling emissive and darkening.
    this.mat.emissiveIntensity = o * 0.5;
  }
}
