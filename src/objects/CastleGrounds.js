import * as THREE from 'three';

// Complementary architecture that surrounds the main CelestialFortress. Small
// and focused — just enough to give the hero castle a sense of approach,
// without turning the view into a landscape. All tightly positioned within
// roughly a 50-unit radius of the fortress center.
export class CastleGrounds {
  constructor() {
    this.group = new THREE.Group();

    const stoneDark = new THREE.MeshStandardMaterial({
      color: 0x121619, roughness: 0.95, metalness: 0.1,
    });
    const stoneMid = new THREE.MeshStandardMaterial({
      color: 0x181d23, roughness: 0.9, metalness: 0.12,
    });
    const steel = new THREE.MeshStandardMaterial({
      color: 0x060709, roughness: 0.35, metalness: 0.85,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: 0x8a6a2b, roughness: 0.3, metalness: 0.85,
      emissive: 0x241706, emissiveIntensity: 0.4,
    });
    this.mats = { stoneDark, stoneMid, steel, gold };

    // --- Approach bridge in front of the castle (toward +z) ---
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.7, 26),
      stoneMid,
    );
    bridge.position.set(0, 3.2, 18);
    bridge.castShadow = true; bridge.receiveShadow = true;
    this.group.add(bridge);

    // Bridge supports: four stone pillars
    for (let i = 0; i < 4; i++) {
      const pz = 8 + i * 7;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 5.6, 2.6),
        stoneDark,
      );
      pillar.position.set(0, 1.9, pz);
      pillar.castShadow = true; pillar.receiveShadow = true;
      this.group.add(pillar);

      // Gothic pointed arch under each pillar span
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(2.0, 0.3, 6, 12, Math.PI),
        stoneDark,
      );
      arch.position.set(0, 1.2, pz - 3.5);
      arch.rotation.y = Math.PI / 2;
      this.group.add(arch);
    }

    // Bridge railings — instanced merlons
    const railGeo = new THREE.BoxGeometry(0.5, 0.7, 0.5);
    const railCount = 22;
    const rail = new THREE.InstancedMesh(railGeo, stoneDark, railCount * 2);
    const d = new THREE.Object3D();
    for (let i = 0; i < railCount; i++) {
      const t = (i + 0.5) / railCount;
      const z = 6 + t * 26;
      for (let side = 0; side < 2; side++) {
        d.position.set(side === 0 ? -3.1 : 3.1, 4.0, z);
        d.updateMatrix();
        rail.setMatrixAt(i * 2 + side, d.matrix);
      }
    }
    rail.instanceMatrix.needsUpdate = true;
    rail.castShadow = true;
    this.group.add(rail);

    // Gold trim under the bridge deck
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(6.1, 0.14, 26.2),
      gold,
    );
    trim.position.set(0, 2.78, 18);
    this.group.add(trim);

    // --- Outer gatehouse at the bridge's outer end ---
    for (const sx of [-1, 1]) {
      const g = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 10, 2.6),
        stoneDark,
      );
      g.position.set(sx * 4.2, 5, 32);
      g.castShadow = true; g.receiveShadow = true;
      this.group.add(g);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 4), steel);
      crown.position.set(sx * 4.2, 11.5, 32);
      crown.rotation.y = Math.PI / 4;
      crown.castShadow = true;
      this.group.add(crown);

      // Gold ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.08, 6, 20),
        gold,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx * 4.2, 9.5, 32);
      this.group.add(ring);
    }

    // Outer arch between gatehouse towers
    const outerArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.4, 8, 20, Math.PI),
      stoneDark,
    );
    outerArch.position.set(0, 7, 32);
    this.group.add(outerArch);

    // --- Two small watch-towers flanking the castle (left and right, forward) ---
    for (const sx of [-1, 1]) {
      const wt = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.3, 11, 7),
        stoneDark,
      );
      body.position.y = 5.5;
      body.castShadow = true; body.receiveShadow = true;
      wt.add(body);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 3.5, 7),
        steel,
      );
      roof.position.y = 12.8;
      roof.castShadow = true;
      wt.add(roof);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.08, 6, 20),
        gold,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 10.9;
      wt.add(ring);

      wt.position.set(sx * 14, 0, 12);
      this.group.add(wt);
    }

    // --- Two rearward smaller spires for silhouette depth ---
    for (const sx of [-1, 1]) {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 11, 6),
        steel,
      );
      spire.position.set(sx * 9, 5.5, -14);
      spire.castShadow = true;
      this.group.add(spire);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.1, 8, 6),
        stoneDark,
      );
      body.position.set(sx * 9, 4, -14);
      body.castShadow = true; body.receiveShadow = true;
      this.group.add(body);
    }

    // --- Low outer boundary wall arcing in front of the castle ---
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 0.8 + Math.PI * 0.1;
      const r = 36;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r + 2;
      // Only draw the front arc (z > -10)
      if (z < -8) continue;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 2.6, 0.9),
        stoneDark,
      );
      seg.position.set(x, 1.3, z);
      seg.rotation.y = -a;
      seg.castShadow = true; seg.receiveShadow = true;
      this.group.add(seg);
    }

    // --- A broad stone plinth underneath everything, slightly larger than the
    //     fortress plinth, so the castle "sits" on a plateau. ---
    const plateau = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 36, 2, 36),
      stoneDark,
    );
    plateau.position.y = -2;
    plateau.receiveShadow = true;
    this.group.add(plateau);
  }
}
