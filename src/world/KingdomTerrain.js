import * as THREE from 'three';

// Large (480x480) displaced ground spanning the whole kingdom. Biome blobs
// shape the surface under each region so the camera flyover feels geographical.
//
// Biomes:
//   - central hill under the Imperial Capital at (0,0,0)
//   - tall northern mountain ridge behind z=-180
//   - rocky plateau under the Eastern Citadel at (+120, 0, -80)
//   - depressed collapsed ground under Southern Ruins at (0, 0, +100)
//   - wide valley floor under the Western Valley at (-140, 0, +20), river gorge
//
export class KingdomTerrain {
  constructor() {
    this.group = new THREE.Group();

    const SIZE = 480;
    const SEG = 180;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const color = new Float32Array(pos.count * 3);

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
    const fbm = (x, z, octaves = 5) => {
      let v = 0, amp = 0.5, freq = 0.04;
      for (let i = 0; i < octaves; i++) {
        v += noise(x * freq, z * freq) * amp;
        freq *= 2.02; amp *= 0.5;
      }
      return v;
    };

    // Biome height contributors — returns a y offset
    const biomeHeight = (x, z) => {
      // Central hill (capital) — flat top radius ~26
      const dc = Math.hypot(x, z);
      const capital = Math.max(0, 1 - Math.pow(dc / 30, 4)) * 3.0;

      // Northern ridge — long east-west mountain wall behind z=-170
      const nz = z + 185;
      const northBand = Math.exp(-Math.pow(nz / 60, 2));
      const northHeight = 42 * northBand * (0.6 + fbm(x * 0.02 + 10, z * 0.02 + 30) * 0.8);

      // Eastern plateau — raised flat area at (120,-80), radius ~36
      const de = Math.hypot(x - 120, z + 80);
      const plateau = Math.max(0, 1 - Math.pow(de / 40, 3)) * 12;

      // Southern depression — dip at (0, 100)
      const ds = Math.hypot(x - 0, z - 100);
      const dip = Math.max(0, 1 - Math.pow(ds / 50, 2)) * -4;

      // Western valley — lowered strip (-140, 20) with river carve
      const dw = Math.hypot(x + 140, z - 20);
      const valley = Math.max(0, 1 - Math.pow(dw / 70, 2)) * -2;
      // River trench: x from -180 to 0, z around 20, 4 wide
      const riverDist = Math.max(0, 1 - Math.pow((z - 20 + Math.sin(x * 0.02) * 6) / 5, 2));
      const riverCarve = (x < 10 && x > -200) ? -3 * riverDist : 0;

      // Distant mountain rim beyond radius 180
      const rimDist = Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 170) / 40);
      const rim = Math.pow(Math.min(1, rimDist), 1.5) * 50;

      // Base fbm bumps
      const bumps = (fbm(x + 400, z + 200, 5) - 0.5) * 6.0;

      return capital + northHeight + plateau + dip + valley + riverCarve + rim + bumps;
    };

    // Biome tint — produces vertex colour variations (snow in north, moss in valley, etc.)
    const colAt = (x, z, y) => {
      // Base stone — brighter so sun actually lights it
      let r = 0.22, g = 0.23, b = 0.27;
      // Snow on the northern ridge
      const nz = z + 185;
      const northW = Math.exp(-Math.pow(nz / 60, 2));
      if (northW > 0.3 && y > 18) {
        const snow = Math.min(1, (y - 18) / 10) * northW;
        r = lerp(r, 0.85, snow);
        g = lerp(g, 0.90, snow);
        b = lerp(b, 1.0, snow);
      }
      // Moss / forest green in the western valley
      const dw = Math.hypot(x + 140, z - 20);
      if (dw < 70) {
        const moss = Math.max(0, 1 - dw / 70) * 0.7;
        r = lerp(r, 0.04, moss);
        g = lerp(g, 0.10, moss);
        b = lerp(b, 0.05, moss);
      }
      // Southern burnt umber under ruins
      const ds = Math.hypot(x, z - 100);
      if (ds < 50) {
        const burnt = Math.max(0, 1 - ds / 50) * 0.6;
        r = lerp(r, 0.10, burnt);
        g = lerp(g, 0.07, burnt);
        b = lerp(b, 0.05, burnt);
      }
      // Eastern rocky tint (slightly cooler)
      const de = Math.hypot(x - 120, z + 80);
      if (de < 40) {
        const rock = Math.max(0, 1 - de / 40) * 0.5;
        r = lerp(r, 0.07, rock);
        g = lerp(g, 0.08, rock);
        b = lerp(b, 0.10, rock);
      }
      return [r, g, b];
    };

    function lerp(a, b, t) { return a + (b - a) * t; }

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = biomeHeight(x, z);
      pos.setY(i, y);
      const [cr, cg, cb] = colAt(x, z, y);
      color[i * 3 + 0] = cr;
      color[i * 3 + 1] = cg;
      color[i * 3 + 2] = cb;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1.0, metalness: 0.05,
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
