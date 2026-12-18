import * as THREE from 'three';

// Shared architectural material palette and helpers. All regions pull from the
// same materials so draw-call cost stays modest; a region can swap its own
// colour tint via `.clone()` where needed.

export const sharedMats = (() => {
  const stoneDark = new THREE.MeshStandardMaterial({
    color: 0x12161b, roughness: 0.95, metalness: 0.08,
  });
  const stoneMid = new THREE.MeshStandardMaterial({
    color: 0x191e25, roughness: 0.9, metalness: 0.1,
  });
  const roofMetal = new THREE.MeshStandardMaterial({
    color: 0x080a0e, roughness: 0.35, metalness: 0.75,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0x8a6a2b, roughness: 0.35, metalness: 0.8,
    emissive: 0x241706, emissiveIntensity: 0.4,
  });
  const snow = new THREE.MeshStandardMaterial({
    color: 0xdfe9ef, roughness: 0.9, metalness: 0.0,
  });
  const ruinStone = new THREE.MeshStandardMaterial({
    color: 0x1a1210, roughness: 0.95, metalness: 0.04,
  });
  return { stoneDark, stoneMid, roofMetal, goldTrim, snow, ruinStone };
})();

export function makeWindowMat() {
  return new THREE.MeshBasicMaterial({
    color: 0x72ffcc, transparent: true, opacity: 0.0,
    side: THREE.DoubleSide, toneMapped: false,
  });
}

// Simple polygonal tower primitive used by multiple regions.
//   height, baseR, topR, spire?, color?
export function tower(height, baseR, topR, {
  spire = true,
  mat = sharedMats.stoneDark,
  roofMat = sharedMats.roofMetal,
  trimMat = sharedMats.goldTrim,
  battlements = true,
  segments = 8,
} = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, baseR, height, segments),
    mat,
  );
  body.position.y = height / 2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  if (battlements) {
    const merlonCount = Math.max(6, segments * 2);
    const merlonGeo = new THREE.BoxGeometry(0.35, 0.7, 0.45);
    const merlons = new THREE.InstancedMesh(merlonGeo, mat, merlonCount);
    const d = new THREE.Object3D();
    for (let i = 0; i < merlonCount; i++) {
      const a = (i / merlonCount) * Math.PI * 2;
      d.position.set(Math.cos(a) * (topR + 0.15), height + 0.35, Math.sin(a) * (topR + 0.15));
      d.rotation.set(0, -a, 0);
      d.updateMatrix();
      merlons.setMatrixAt(i, d.matrix);
    }
    merlons.instanceMatrix.needsUpdate = true;
    merlons.castShadow = true;
    g.add(merlons);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(topR + 0.08, 0.08, 6, 24),
      trimMat,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height - 0.05;
    g.add(ring);
  }

  if (spire) {
    const sp = new THREE.Mesh(
      new THREE.ConeGeometry(topR * 0.9, height * 0.55, segments),
      roofMat,
    );
    sp.position.y = height + height * 0.28 + 0.6;
    sp.castShadow = true;
    g.add(sp);
  }
  return g;
}

// A straight rectangular wall segment with an optional merlon strip on top.
export function wallSegment(length, height = 7, thickness = 1.2, {
  mat = sharedMats.stoneMid,
  trimMat = sharedMats.goldTrim,
  topMat = sharedMats.stoneDark,
  merlons = true,
} = {}) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(length, height, thickness),
    mat,
  );
  wall.position.y = height / 2;
  wall.castShadow = true; wall.receiveShadow = true;
  g.add(wall);

  if (merlons) {
    const count = Math.max(6, Math.floor(length / 1.1));
    const merlonGeo = new THREE.BoxGeometry(0.5, 0.75, thickness);
    const inst = new THREE.InstancedMesh(merlonGeo, topMat, count);
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = -length / 2 + t * length;
      d.position.set(x, height + 0.4, 0);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    g.add(inst);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.15, thickness + 0.1),
      trimMat,
    );
    trim.position.y = height - 0.1;
    g.add(trim);
  }
  return g;
}

// Emissive narrow window slit.
export function windowSlits(positions, mat, w = 0.26, h = 1.5) {
  const geo = new THREE.PlaneGeometry(w, h);
  const inst = new THREE.InstancedMesh(geo, mat, positions.length);
  inst.frustumCulled = false;
  const d = new THREE.Object3D();
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    const nx = Math.cos(p.ry), nz = Math.sin(p.ry);
    d.position.set(p.x + nx * 0.08, p.y, p.z + nz * 0.08);
    d.rotation.set(0, p.ry + Math.PI / 2, 0);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}
