import * as THREE from 'three';

// Big faint rectangle that flashes the whole frame. The actual silhouette of
// the tower benefits visually from the ambient light bump without needing
// geometry-based bolts.
export class LightningEffect {
  constructor() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x5affc2, transparent: true, opacity: 0.0, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    // render in front of everything via a huge quad attached to camera? Keep it simple: put on a far plane.
    this.mesh.position.set(0, 10, -50);
    this.mesh.scale.set(200, 200, 1);
    this.mat = mat;
  }

  pulse(gsapTl, pos, intensity = 0.4) {
    gsapTl.to(this.mat, { opacity: intensity, duration: 0.05, ease: 'power2.out' }, pos);
    gsapTl.to(this.mat, { opacity: 0, duration: 0.5, ease: 'power3.out' }, pos + 0.05);
  }
}
