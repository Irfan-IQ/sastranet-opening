import * as THREE from 'three';

// Procedural gothic fortress. Composed of:
//   - central keep (tall multi-tiered)
//   - four corner towers with spires
//   - curtain walls with crenellations (instanced merlons)
//   - great gate and barbican
//   - flying buttresses, pointed arch bands
//   - emerald windows (two instanced grids: body + spires)
//   - foundation plinth
//
// Everything shares a couple of materials and uses InstancedMesh for repeated
// details so draw-call count stays small enough for mobile.
export class CelestialFortress {
  constructor() {
    this.group = new THREE.Group();

    const stoneDark = new THREE.MeshStandardMaterial({
      color: 0x14181d, roughness: 0.95, metalness: 0.08,
    });
    const stoneMid = new THREE.MeshStandardMaterial({
      color: 0x1b2026, roughness: 0.9, metalness: 0.1,
    });
    const roofMetal = new THREE.MeshStandardMaterial({
      color: 0x080a0e, roughness: 0.35, metalness: 0.75,
    });
    const goldTrim = new THREE.MeshStandardMaterial({
      color: 0x8a6a2b, roughness: 0.35, metalness: 0.8,
      emissive: 0x241706, emissiveIntensity: 0.4,
    });
    const windowEmissive = new THREE.MeshBasicMaterial({
      color: 0x72ffcc, transparent: true, opacity: 0.0, side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.mats = { stoneDark, stoneMid, roofMetal, goldTrim, windowEmissive };

    // Enable shadows on the solid materials
    [stoneDark, stoneMid, roofMetal, goldTrim].forEach((m) => { m.shadowSide = THREE.FrontSide; });

    // ============ Central Keep ============
    const keep = new THREE.Group();
    // stepped base
    const baseHeights = [0, 3.0, 6.0, 9.5, 13.5];
    const baseRadii = [5.2, 4.6, 4.0, 3.5, 3.0];
    for (let i = 0; i < baseHeights.length - 1; i++) {
      const h = baseHeights[i + 1] - baseHeights[i];
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(baseRadii[i + 1], baseRadii[i], h, 8, 1),
        i === 0 ? stoneDark : stoneMid,
      );
      seg.castShadow = true; seg.receiveShadow = true;
      seg.position.y = baseHeights[i] + h / 2;
      seg.rotation.y = Math.PI / 8;
      keep.add(seg);

      // gold band at each junction
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(baseRadii[i] + 0.06, 0.12, 6, 32),
        goldTrim,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = baseHeights[i];
      keep.add(band);
    }

    // upper narrowing tower
    const upperHeights = [13.5, 17, 20.5, 23.5, 25.5];
    const upperRadii = [3.0, 2.3, 1.8, 1.3, 0.8];
    for (let i = 0; i < upperHeights.length - 1; i++) {
      const h = upperHeights[i + 1] - upperHeights[i];
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(upperRadii[i + 1], upperRadii[i], h, 8, 1),
        stoneMid,
      );
      seg.position.y = upperHeights[i] + h / 2;
      seg.rotation.y = Math.PI / 8;
      seg.castShadow = true; seg.receiveShadow = true;
      keep.add(seg);
    }

    // main spire
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 8, 8), roofMetal);
    spire.position.y = 29.5;
    spire.castShadow = true;
    keep.add(spire);

    // tiny needle
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.2, 3, 6), roofMetal);
    needle.position.y = 35;
    needle.castShadow = true;
    keep.add(needle);

    // apex orb
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), goldTrim);
    orb.position.y = 37;
    keep.add(orb);

    // flying buttresses around keep base
    const flyer = new THREE.BoxGeometry(0.5, 11, 2.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const f = new THREE.Mesh(flyer, stoneDark);
      f.position.set(Math.cos(a) * 4.0, 5.0, Math.sin(a) * 4.0);
      f.lookAt(0, 8, 0);
      f.castShadow = true; f.receiveShadow = true;
      keep.add(f);
    }

    this.group.add(keep);

    // ============ Four corner towers ============
    const makeTower = (height, bodyR, topR, withSpire = true) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(topR, bodyR, height, 8, 1),
        stoneDark,
      );
      body.position.y = height / 2;
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);

      // battlement ring (merlons via instanced boxes)
      const merlonGeo = new THREE.BoxGeometry(0.4, 0.8, 0.5);
      const merlonCount = 12;
      const merlons = new THREE.InstancedMesh(merlonGeo, stoneDark, merlonCount);
      const d = new THREE.Object3D();
      for (let i = 0; i < merlonCount; i++) {
        const a = (i / merlonCount) * Math.PI * 2;
        d.position.set(Math.cos(a) * (topR + 0.2), height + 0.4, Math.sin(a) * (topR + 0.2));
        d.rotation.set(0, -a, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        merlons.setMatrixAt(i, d.matrix);
      }
      merlons.instanceMatrix.needsUpdate = true;
      merlons.castShadow = true;
      g.add(merlons);

      // gold ring under battlements
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(topR + 0.1, 0.1, 6, 24),
        goldTrim,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height - 0.1;
      g.add(ring);

      if (withSpire) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(topR * 0.9, height * 0.5, 8), roofMetal);
        sp.position.y = height + height * 0.25 + 1;
        sp.castShadow = true;
        g.add(sp);
      }
      return g;
    };

    // Corner tower positions
    const corners = [
      { x: -9, z: -9, h: 20 },
      { x:  9, z: -9, h: 20 },
      { x: -11, z: 4, h: 16 },
      { x:  11, z: 4, h: 16 },
    ];
    for (const c of corners) {
      const t = makeTower(c.h, 1.4, 1.2);
      t.position.set(c.x, 0, c.z);
      this.group.add(t);
    }

    // Side spires behind keep (taller, no body)
    for (const s of [{ x: -5, z: -7 }, { x: 5, z: -7 }]) {
      const t = makeTower(14, 0.9, 0.7);
      t.position.set(s.x, 0, s.z);
      this.group.add(t);
    }

    // ============ Curtain walls ============
    this._buildCurtainWalls(corners, stoneDark, stoneMid, goldTrim);

    // ============ Great gate / barbican (front) ============
    this._buildGate(stoneDark, stoneMid, goldTrim);

    // ============ Gothic pointed arches around keep base ============
    const arch = new THREE.TorusGeometry(1.2, 0.18, 6, 12, Math.PI);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(arch, stoneDark);
      m.position.set(Math.cos(a) * 5.4, 2.5, Math.sin(a) * 5.4);
      m.rotation.set(0, -a + Math.PI / 2, 0);
      this.group.add(m);
    }

    // ============ Windows (instanced emerald rectangles) ============
    this._buildWindowGrid(windowEmissive);

    // ============ Foundation plinth ============
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 20, 2.5, 10),
      stoneDark,
    );
    plinth.position.y = -1.25;
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // A huge stone "mesa" under everything
    const mesa = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 32, 10, 10),
      stoneDark,
    );
    mesa.position.y = -7;
    mesa.receiveShadow = true;
    this.group.add(mesa);

    // Energy state (used by scenes via syncFromState)
    this.state = { windowGlow: 0, energyFlow: 0 };

    this.group.position.set(0, 0, -5);
  }

  _buildCurtainWalls(corners, stoneDark, stoneMid, goldTrim) {
    // Connect adjacent corners with wall segments
    const pairs = [
      [corners[0], corners[1]], // back
      [corners[0], corners[2]], // left
      [corners[1], corners[3]], // right
      // Front wall is broken by the gate — skip; gate builder fills it.
    ];
    for (const [a, b] of pairs) {
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      const angle = Math.atan2(dz, dx);

      // Base wall
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(len - 2.6, 9, 1.3),
        stoneMid,
      );
      wall.position.set(mid.x, 4.5, mid.z);
      wall.rotation.y = -angle;
      wall.castShadow = true; wall.receiveShadow = true;
      this.group.add(wall);

      // Merlons on top (instanced)
      const merlonCount = Math.max(8, Math.floor(len / 1.1));
      const merlonGeo = new THREE.BoxGeometry(0.6, 0.9, 1.3);
      const merlons = new THREE.InstancedMesh(merlonGeo, stoneDark, merlonCount);
      const d = new THREE.Object3D();
      for (let i = 0; i < merlonCount; i++) {
        const t = i / (merlonCount - 1);
        const x = a.x + dx * t;
        const z = a.z + dz * t;
        // keep merlons inside corner towers
        const edgeDist = Math.min(t, 1 - t) * len;
        if (edgeDist < 1.3) continue;
        d.position.set(x, 9.5, z);
        d.rotation.y = -angle;
        d.updateMatrix();
        merlons.setMatrixAt(i, d.matrix);
      }
      merlons.instanceMatrix.needsUpdate = true;
      merlons.castShadow = true;
      this.group.add(merlons);

      // Gold trim band
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(len - 2.6, 0.2, 1.4),
        goldTrim,
      );
      trim.position.set(mid.x, 8.5, mid.z);
      trim.rotation.y = -angle;
      this.group.add(trim);
    }
  }

  _buildGate(stoneDark, stoneMid, goldTrim) {
    // Front wall with central gate opening; use two wall segments + gate tower.
    const frontZ = 4;
    const halfWidth = 7; // gate opening is center 6 units wide
    const wallSeg = (sign) => {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(halfWidth - 3, 9, 1.4),
        stoneMid,
      );
      seg.position.set(sign * ((halfWidth - 3) / 2 + 3), 4.5, frontZ);
      seg.castShadow = true; seg.receiveShadow = true;
      this.group.add(seg);
    };
    wallSeg(-1); wallSeg(1);

    // Gate towers (square)
    for (const sx of [-1, 1]) {
      const gt = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 12, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x10141a, roughness: 0.95, metalness: 0.1 }),
      );
      gt.position.set(sx * 3.1, 6, frontZ);
      gt.castShadow = true; gt.receiveShadow = true;
      this.group.add(gt);

      // crown
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 4), new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 0.3, metalness: 0.8 }));
      crown.position.set(sx * 3.1, 13.5, frontZ);
      crown.rotation.y = Math.PI / 4;
      this.group.add(crown);
    }

    // Arch above the gate opening
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.35, 8, 20, Math.PI),
      stoneDark,
    );
    arch.position.set(0, 5.5, frontZ);
    arch.rotation.z = 0;
    this.group.add(arch);

    // Gate doors (dark emissive hint)
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x050606, roughness: 0.5, metalness: 0.6,
      emissive: 0x001a10, emissiveIntensity: 0.2,
    });
    for (const sx of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.5, 0.2), doorMat);
      d.position.set(sx * 1.2, 2.75, frontZ + 0.1);
      this.group.add(d);
    }

    // Gold capstone above arch
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 1.8), goldTrim);
    cap.position.set(0, 8.2, frontZ);
    this.group.add(cap);
  }

  _buildWindowGrid(mat) {
    // Narrow vertical gothic slits — sparser, taller, feel hand-placed.
    const wGeo = new THREE.PlaneGeometry(0.28, 1.6);
    const positions = [];
    // Keep body — 4 orientations per tier, slight stagger
    for (let tier = 0; tier < 5; tier++) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + (tier % 2) * Math.PI / 4;
        const y = 2 + tier * 3.3;
        const r = 4.9 - tier * 0.55;
        positions.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, ry: a });
      }
    }
    // Upper keep — 3 per tier
    for (let tier = 0; tier < 2; tier++) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const y = 17 + tier * 3.0;
        const r = 2.5 - tier * 0.4;
        positions.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, ry: a });
      }
    }
    // Corner towers — 3 slits per tier, spread
    const corners = [[-9, -9], [9, -9], [-11, 4], [11, 4], [-5, -7], [5, -7]];
    for (const [cx, cz] of corners) {
      for (let tier = 0; tier < 3; tier++) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + (tier % 2) * Math.PI / 3;
          const y = 3 + tier * 4.5;
          const r = 1.35;
          positions.push({ x: cx + Math.cos(a) * r, y, z: cz + Math.sin(a) * r, ry: a });
        }
      }
    }

    const inst = new THREE.InstancedMesh(wGeo, mat, positions.length);
    inst.frustumCulled = false;
    const d = new THREE.Object3D();
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      // Push slightly outward from the tower surface so the plane is just
      // in front of stone and not z-fighting.
      const nx = Math.cos(p.ry), nz = Math.sin(p.ry);
      d.position.set(p.x + nx * 0.08, p.y, p.z + nz * 0.08);
      d.rotation.set(0, p.ry + Math.PI / 2, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.windows = inst;
    this.windowMat = mat;
    this.group.add(inst);
  }

  setWindowGlow(a) {
    this.windowMat.opacity = a;
  }

  syncFromState() {
    this.setWindowGlow(this.state.windowGlow);
    // energyFlow could drive gold trim emissive in a future pass
    this.mats.goldTrim.emissiveIntensity = 0.4 + this.state.energyFlow * 1.6;
  }
}
