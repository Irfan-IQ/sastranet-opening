import * as THREE from 'three';

// Flowing river ribbon — a shader plane with scrolling bands that looks like a
// dark reflective surface with soft emerald flow lines once corruption rises.
export class River {
  constructor() {
    this.group = new THREE.Group();

    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCorrupt: { value: 0 },
        uBase: { value: new THREE.Color(0x0a1420) },
        uGold: { value: new THREE.Color(0x80502a) },
        uGreen: { value: new THREE.Color(0x30c89c) },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uCorrupt;
        uniform vec3 uBase, uGold, uGreen;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453);}
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          vec2 u = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                     mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
        }
        void main(){
          float t = uTime * 0.15;
          // flow bands along U (direction of flow)
          float bands = noise(vec2(vUv.x * 2.0 + t, vUv.y * 20.0));
          float ripples = noise(vec2(vUv.x * 10.0 - t * 2.0, vUv.y * 60.0));
          float shimmer = pow(bands * 0.6 + ripples * 0.4, 2.0);

          // edge fade across the width (v axis)
          float edge = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);

          vec3 col = mix(uBase, uGold, shimmer * 0.4);
          col = mix(col, mix(uBase, uGreen, shimmer * 0.9), uCorrupt);
          float a = edge * (0.7 + shimmer * 0.5);
          gl_FragColor = vec4(col, a);
        }`,
    });

    // Create a long thin curved plane approximating the winding river.
    // We bake the curve as a BufferGeometry built from a Catmull-Rom spline.
    const points = [
      new THREE.Vector3(-200, 0, 20),
      new THREE.Vector3(-160, 0, 24),
      new THREE.Vector3(-120, 0, 20),
      new THREE.Vector3(-80, 0, 16),
      new THREE.Vector3(-40, 0, 20),
      new THREE.Vector3(0, 0, 18),
      new THREE.Vector3(40, 0, 22),
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    const segments = 80;
    const width = 5;
    const verts = new Float32Array((segments + 1) * 2 * 3);
    const uvs = new Float32Array((segments + 1) * 2 * 2);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const left = p.clone().addScaledVector(normal, -width);
      const right = p.clone().addScaledVector(normal, width);
      verts.set([left.x, left.y, left.z], i * 6);
      verts.set([right.x, right.y, right.z], i * 6 + 3);
      uvs.set([t, 0, t, 1], i * 4);
    }
    const indices = [];
    for (let i = 0; i < segments; i++) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.position.y = -2.4;
    mesh.rotation.x = 0; // already in XZ plane
    this.group.add(mesh);
    this.state = { corrupt: 0 };
  }

  update(dt, t) {
    this.mat.uniforms.uTime.value = t;
  }

  syncFromState() { this.mat.uniforms.uCorrupt.value = this.state.corrupt; }
}
