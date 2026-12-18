import * as THREE from 'three';

export class CameraController {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.1, 500);
    this.camera.position.set(0, 7, 80);
    this.camera.lookAt(0, 15, 0);
    this.target = new THREE.Vector3(0, 15, 0);
    this.shake = { x: 0, y: 0, intensity: 0 };
  }

  setLook(x, y, z, tx, ty, tz) {
    this.camera.position.set(x, y, z);
    this.target.set(tx, ty, tz);
    this.camera.lookAt(this.target);
  }

  update(dt, t) {
    if (this.shake.intensity > 0.0001) {
      const s = this.shake.intensity;
      this.camera.position.x += (Math.sin(t * 73.2) * 0.5) * s;
      this.camera.position.y += (Math.cos(t * 61.7) * 0.5) * s;
      this.shake.intensity *= 0.90;
    }
    this.camera.lookAt(this.target);
  }

  kick(intensity = 0.4) {
    this.shake.intensity = Math.max(this.shake.intensity, intensity);
  }
}
