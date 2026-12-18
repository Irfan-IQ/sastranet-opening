import * as THREE from 'three';
import { sharedMats, tower, wallSegment, windowSlits, makeWindowMat } from './arch.js';

// Snow-crowned fortress perched on the north ridge. Narrower and taller than
// the capital, with stark angular silhouette and bright snow caps.
export class NorthernFortress {
  constructor() {
    this.group = new THREE.Group();
    const windowMat = makeWindowMat();
    this.windowMat = windowMat;

    // Central keep: tall slim tower
    const keep = tower(28, 2.0, 1.4, { spire: true, segments: 6 });
    this.group.add(keep);

    // Snowcap on the spire (cone)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3, 6), sharedMats.snow);
    cap.position.y = 24;
    this.group.add(cap);

    // Four buttress towers arranged in a plus pattern
    const positions = [
      [ 6, 0,  0, 14], [-6, 0, 0, 14],
      [ 0, 0,  6, 12], [ 0, 0, -6, 12],
    ];
    for (const [x, , z, h] of positions) {
      const t = tower(h, 1.1, 0.9, { spire: true });
      t.position.set(x, 0, z);
      this.group.add(t);

      // Window slits
      const slits = [];
      for (let tier = 0; tier < 2; tier++) {
        for (let k = 0; k < 3; k++) {
          const wa = (k / 3) * Math.PI * 2 + tier * Math.PI / 3;
          slits.push({ x: x + Math.cos(wa) * 1.2, y: 2 + tier * 4, z: z + Math.sin(wa) * 1.2, ry: wa });
        }
      }
      this.group.add(windowSlits(slits, windowMat));
    }

    // Snowy base plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(10, 13, 2.5, 8),
      sharedMats.snow,
    );
    plinth.position.y = -1.0;
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // Narrow bridge going downslope to the south
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.4, 20),
      sharedMats.stoneMid,
    );
    bridge.position.set(0, 3.2, 15);
    bridge.rotation.x = 0.1;
    bridge.castShadow = true; bridge.receiveShadow = true;
    this.group.add(bridge);

    this.state = { windowGlow: 0 };
  }

  syncFromState() { this.windowMat.opacity = this.state.windowGlow; }
}
