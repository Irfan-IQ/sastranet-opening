import * as THREE from 'three';

// Animated sun: a sphere with a procedural fragment shader (plasma + eclipse mask),
// surrounded by a billboarded halo sprite and a godray-style glow plane.
export class Sun {
  constructor() {
    this.group = new THREE.Group();

    const sunMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRise: { value: 0 },                       // 0..1 reveal from behind tower
        uCorrupt: { value: 0 },                    // 0..1 gold -> green
        uEclipse: { value: 0 },                    // 0..1 dark circle across face
        uFractureBreak: { value: 0 },              // 0..1 kills the sun at climax
        uColorHot: { value: new THREE.Color(0xfff2c0) },
        uColorWarm: { value: new THREE.Color(0xb57640) },
        uColorCorrupt: { value: new THREE.Color(0x3fff9a) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec2 vUv;
        void main(){
          vNormal = normalize(normalMatrix * normal);
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uRise;
        uniform float uCorrupt;
        uniform float uEclipse;
        uniform float uFractureBreak;
        uniform vec3 uColorHot;
        uniform vec3 uColorWarm;
        uniform vec3 uColorCorrupt;
        varying vec3 vNormal;
        varying vec2 vUv;

        // iq hash
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          vec2 u = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                     mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
        }
        float fbm(vec2 p){
          float v = 0.0, a = 0.5;
          for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.02; a *= 0.5; }
          return v;
        }
        void main(){
          vec2 uv = vUv * 3.5;
          float n = fbm(uv + vec2(uTime * 0.05, -uTime*0.03));
          float n2 = fbm(uv * 2.0 - vec2(uTime*0.02, uTime*0.04));
          float plasma = smoothstep(0.2, 1.0, n * 0.8 + n2 * 0.4);

          vec3 col = mix(uColorWarm, uColorHot, plasma);
          col = mix(col, uColorCorrupt * (0.9 + 0.4*plasma), uCorrupt);

          // rim softening — fresnel
          float rim = pow(1.0 - clamp(dot(normalize(vNormal), vec3(0.0,0.0,1.0)),0.0,1.0), 2.0);
          col += rim * mix(vec3(1.0,0.75,0.3), vec3(0.3,1.0,0.7), uCorrupt) * 0.6;

          // eclipse: circular shadow across face in screen uv space
          float d = distance(vUv, vec2(0.5));
          float ecl = smoothstep(0.35, 0.33, d + (uEclipse - 0.5) * 0.9);
          col = mix(col, col * 0.05, ecl * uEclipse);

          // fracture: kill brightness
          col *= (1.0 - uFractureBreak);

          // rise fade (keeps lower hemisphere dark while behind tower)
          col *= mix(0.1, 1.0, uRise);

          gl_FragColor = vec4(col, 1.0);
        }`,
    });

    this.core = new THREE.Mesh(new THREE.SphereGeometry(7.5, 64, 48), sunMat);
    this.core.position.set(0, 20, -90);
    this.group.add(this.core);

    // Halo billboard
    const haloTex = this._makeRadialTex('#ffdca0', '#ffdca000');
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.0,
    }));
    this.halo.scale.set(55, 55, 1);
    this.halo.position.copy(this.core.position);
    this.group.add(this.halo);

    // Rays plane behind — soft godray card
    this.rays = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this._makeRadialTex('#fff2c0', '#fff2c000'),
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.0,
    }));
    this.rays.scale.set(140, 140, 1);
    this.rays.position.copy(this.core.position);
    this.rays.position.z -= 2;
    this.group.add(this.rays);

    this.mat = sunMat;
  }

  _makeRadialTex(cHot, cCold) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
    g.addColorStop(0, cHot);
    g.addColorStop(0.3, cHot);
    g.addColorStop(1, cCold);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  setHaloColor(hex) {
    this.halo.material.color.set(hex);
    this.rays.material.color.set(hex);
  }

  setHaloOpacity(o) {
    this.halo.material.opacity = o;
    this.rays.material.opacity = o * 0.5;
  }

  update(dt, t) {
    this.mat.uniforms.uTime.value = t;
    this.core.rotation.y += dt * 0.02;
  }
}
