import * as THREE from 'three';

// Dust / mote / emerald particle field that can shift color, density and
// motion mode (drift, inward-converge).
export class ParticleSystem {
  constructor({ count = 400, radius = 25, color = 0xffd090 } = {}) {
    this.count = count;
    this.radius = radius;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const origin = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 0.6) * radius;
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.4) * radius * 1.4;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 10;
      positions[i * 3 + 0] = x;
      positions[i * 3 + 1] = y + 6;
      positions[i * 3 + 2] = z;
      origin[i * 3 + 0] = x;
      origin[i * 3 + 1] = y + 6;
      origin[i * 3 + 2] = z;
      seeds[i * 3 + 0] = Math.random() * 100;
      seeds[i * 3 + 1] = 0.6 + Math.random() * 1.6;
      seeds[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aOrigin', new THREE.BufferAttribute(origin, 3));

    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 2.0 },
        uColor: { value: new THREE.Color(color) },
        uConverge: { value: 0 },      // 0..1 particles pulled to center
        uOpacity: { value: 0.0 },
        uPixelRatio: { value: Math.min(devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute vec3 aSeed, aOrigin;
        uniform float uTime, uSize, uConverge, uPixelRatio;
        varying float vLife;
        void main(){
          vec3 p = aOrigin;
          float t = uTime * aSeed.y * 0.3 + aSeed.x;
          p.y += sin(t) * 0.6 + uTime * 0.25;
          p.x += cos(t*0.7 + aSeed.z) * 0.6;
          p.z += sin(t*0.5) * 0.4;
          // converge to (0, 6, -8) for emergence
          vec3 center = vec3(0.0, 6.0, -8.0);
          p = mix(p, center + vec3(cos(aSeed.z+uTime)*0.5, sin(aSeed.x*0.1+uTime*0.6)*0.8, cos(aSeed.x*0.2)*0.4), uConverge);
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPixelRatio * (300.0 / -mv.z);
          vLife = fract(t * 0.2);
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uOpacity;
        varying float vLife;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float a = smoothstep(0.5, 0.0, d);
          a = pow(a, 2.0);
          gl_FragColor = vec4(uColor * (1.0 + vLife * 0.5), a * uOpacity);
        }`,
    });

    this.points = new THREE.Points(geo, mat);
    this.mat = mat;
  }

  setColor(hex) { this.mat.uniforms.uColor.value.set(hex); }
  setOpacity(o) { this.mat.uniforms.uOpacity.value = o; }
  setConverge(c) { this.mat.uniforms.uConverge.value = c; }
  update(dt, t) { this.mat.uniforms.uTime.value = t; }
}
