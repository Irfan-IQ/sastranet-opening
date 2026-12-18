import * as THREE from 'three';

// SceneManager holds the single root scene and stage-level groups that
// per-scene modules populate. The whole cinematic lives in one THREE.Scene;
// the "scenes" in the storyboard manipulate shared objects over time.
export class SceneManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.groups = {
      background: new THREE.Group(),
      tower: new THREE.Group(),
      sun: new THREE.Group(),
      clouds: new THREE.Group(),
      atmosphere: new THREE.Group(),
      particles: new THREE.Group(),
      fracture: new THREE.Group(),
      emergence: new THREE.Group(),
      lightning: new THREE.Group(),
    };
    for (const k of Object.keys(this.groups)) this.root.add(this.groups[k]);

    this.lights = {};
    this._setupLights();
  }

  _setupLights() {
    // Cool emerald-tinted ambient so the dark stone never goes to pure black.
    const amb = new THREE.AmbientLight(0x1a2a28, 0.75);
    this.scene.add(amb);
    this.lights.ambient = amb;

    // Key "dawn" directional — subdued amber at its peak, never fully warm.
    const sunLight = new THREE.DirectionalLight(0xffc896, 0.0);
    sunLight.position.set(0, 20, -20);
    this.scene.add(sunLight);
    this.lights.sun = sunLight;

    // Moonlight rim — cool cyan from the opposite side of the castle. Always
    // on so the gothic silhouette keeps a cold edge even in Act I darkness.
    const moon = new THREE.DirectionalLight(0x6ab0d8, 0.55);
    moon.position.set(28, 35, 20);
    this.scene.add(moon);
    this.lights.moon = moon;

    // Emerald fill — scene-driven intensity (corruption, emergence).
    const rim = new THREE.PointLight(0x4affc2, 0.0, 70, 2);
    rim.position.set(0, 10, -10);
    this.scene.add(rim);
    this.lights.emerald = rim;
  }

  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose?.();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const k of Object.keys(m)) {
            const v = m[k];
            if (v && v.isTexture) v.dispose?.();
          }
          m.dispose?.();
        }
      }
    });
  }
}
