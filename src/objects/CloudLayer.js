import * as THREE from 'three';

// Shader-based volumetric-looking cloud bands drawn on tall planes.
// Each layer slowly scrolls with its own speed and depth tint.
export class CloudLayer {
  constructor({ count = 4 } = {}) {
    this.group = new THREE.Group();
    this.layers = [];
    this.state = { corrupt: 0, density: 1 };

    for (let i = 0; i < count; i++) {
      const z = -55 - i * 7;
      const scale = 1.6 + i * 0.35;
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: 0.012 + i * 0.006 },
          uDensity: { value: 0.65 - i * 0.07 },
          uCorrupt: { value: 0 },
          uGold: { value: new THREE.Color(0xffb766) },
          uDark: { value: new THREE.Color(0x0a0b12) },
          uGreen: { value: new THREE.Color(0x225a44) },
          uSeed: { value: i * 23.17 },
          uSunY: { value: 0.55 },
        },
        transparent: true, depthWrite: false,
        blending: THREE.NormalBlending,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          precision highp float;
          uniform float uTime, uSpeed, uDensity, uCorrupt, uSeed, uSunY;
          uniform vec3 uGold, uDark, uGreen;
          varying vec2 vUv;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453);}
          float noise(vec2 p){
            vec2 i = floor(p), f = fract(p);
            vec2 u = f*f*(3.0-2.0*f);
            return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                       mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
          }
          float fbm(vec2 p){
            float v = 0.0, a = 0.5;
            mat2 r = mat2(0.8,-0.6,0.6,0.8);
            for(int i=0;i<6;i++){ v += a*noise(p); p = r*p*2.0; a *= 0.5; }
            return v;
          }
          void main(){
            vec2 uv = vUv;
            // horizontal drift
            uv.x += uTime * uSpeed;
            float n = fbm(uv * vec2(2.2, 1.1));
            float cloud = smoothstep(0.42, 0.82, n);
            float dens = cloud * uDensity;

            // light attenuation towards sun (center-upper)
            float sunDist = distance(vUv, vec2(0.5, uSunY));
            float lit = exp(-sunDist * 1.8);

            vec3 litCol = mix(uDark, uGold, lit);
            litCol = mix(litCol, mix(uDark * 1.3, uGreen, lit), uCorrupt);

            float a = dens * mix(0.85, 1.0, lit);
            gl_FragColor = vec4(litCol, a);
          }`,
      });

      const geo = new THREE.PlaneGeometry(160 * scale, 90 * scale, 1, 1);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 24 + i * 2.0, z);
      this.group.add(mesh);
      this.layers.push({ mat, mesh, baseDensity: mat.uniforms.uDensity.value });
    }
  }

  setCorrupt(v) {
    for (const l of this.layers) l.mat.uniforms.uCorrupt.value = v;
  }

  setDensityScale(v) {
    for (const l of this.layers) l.mat.uniforms.uDensity.value = l.baseDensity * v;
  }

  update(dt, t) {
    for (const l of this.layers) l.mat.uniforms.uTime.value = t;
  }

  syncFromState() {
    this.setCorrupt(this.state.corrupt);
    this.setDensityScale(this.state.density);
  }
}
