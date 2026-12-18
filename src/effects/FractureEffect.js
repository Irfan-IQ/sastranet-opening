import * as THREE from 'three';

// Fracture: full-screen procedural crack overlay (voronoi + radial burst),
// an instanced glass-shard swarm that explodes through the camera, and a
// bright emerald flash quad for the impact beats.
export class FractureEffect {
  constructor() {
    this.group = new THREE.Group();

    // ---- 1) Crack overlay (NDC-space fullscreen quad) ----
    const crackMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },   // 0..1 cracks grow
        uIntensity: { value: 0 },  // 0..1 overall glow
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`,
      fragmentShader: `
        precision highp float;
        uniform float uTime, uProgress, uIntensity;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453);}
        // Voronoi edge network
        float cracks(vec2 uv, float scale){
          vec2 st = uv * scale;
          vec2 g = floor(st);
          vec2 f = fract(st);
          float minDistA = 8.0;
          float minDistB = 8.0;
          for(int y=-1;y<=1;y++){
            for(int x=-1;x<=1;x++){
              vec2 nb = vec2(float(x), float(y));
              vec2 p = vec2(hash(g+nb), hash(g+nb+17.1));
              vec2 r = nb + p - f;
              float d = dot(r,r);
              if(d < minDistA){ minDistB = minDistA; minDistA = d; }
              else if(d < minDistB){ minDistB = d; }
            }
          }
          return sqrt(minDistB) - sqrt(minDistA);
        }
        // Radial branching streaks emanating from origin
        float streaks(vec2 uv, vec2 origin){
          vec2 d = uv - origin;
          float ang = atan(d.y, d.x);
          float r = length(d);
          float n = hash(vec2(floor(ang * 10.0), 0.0));
          float lanes = sin(ang * 22.0 + n * 6.28) * 0.5 + 0.5;
          lanes = pow(lanes, 10.0);
          float radMask = smoothstep(0.0, 0.25, r) * (1.0 - smoothstep(0.1, 0.9, r));
          return lanes * radMask;
        }
        void main(){
          vec2 uv = vUv;
          vec2 origin = vec2(0.5, 0.58);
          float rad = distance(uv, origin);

          // growth mask radiates from origin, pushed by uProgress
          float grow = smoothstep(0.0, 0.55, uProgress * 1.05 - rad * 0.6);

          // primary voronoi cracks (large)
          float c1 = cracks(uv + vec2(uTime * 0.005, 0.0), 7.0);
          // secondary fine cracks (small)
          float c2 = cracks(uv * 1.4 + vec2(-uTime * 0.003, 0.002), 22.0);
          float edge1 = smoothstep(0.018, 0.0, c1);
          float edge2 = smoothstep(0.008, 0.0, c2) * 0.3;

          // radial streaks biased toward impact point — fade quickly outward
          float st = streaks(uv, origin) * smoothstep(1.0, 0.3, rad * 2.2);

          float lines = clamp(edge1 + edge2 + st * 0.4, 0.0, 1.0);
          float a = lines * grow;

          // core glow at origin, strongest early
          float core = pow(1.0 - smoothstep(0.0, 0.06, rad), 2.5) * clamp(uProgress * 2.0 - uProgress*uProgress, 0.0, 1.0);

          vec3 inner = vec3(0.85, 1.0, 0.92);
          vec3 outer = vec3(0.14, 0.95, 0.5);
          vec3 col = mix(outer, inner, pow(edge1, 2.0)) * lines;
          col += vec3(0.6, 1.0, 0.75) * core;

          float finalA = clamp(a * 0.9 + core * 0.7, 0.0, 1.0) * uIntensity;
          gl_FragColor = vec4(col * uIntensity * 0.8, finalA);
        }`,
    });
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), crackMat);
    this.crack.frustumCulled = false;
    this.crack.renderOrder = 998;
    this.group.add(this.crack);
    this.crackMat = crackMat;

    // ---- 2) Flash quad (also NDC-space) — pure emerald-white hit ----
    const flashMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uStrength: { value: 0 },
        uColor: { value: new THREE.Color(0xeafff2) },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9985, 1.0); }`,
      fragmentShader: `
        uniform float uStrength; uniform vec3 uColor;
        varying vec2 vUv;
        void main(){
          vec2 d = vUv - vec2(0.5, 0.58);
          float v = exp(-dot(d,d) * 12.0);
          gl_FragColor = vec4(uColor * v * uStrength * 0.8, v * uStrength);
        }`,
    });
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flashMat);
    this.flash.frustumCulled = false;
    this.flash.renderOrder = 997;
    this.group.add(this.flash);
    this.flashMat = flashMat;

    // ---- 3) Instanced glass shards ----
    const shardGeo = new THREE.TetrahedronGeometry(0.55, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x0d1114, emissive: 0x3cff9a, emissiveIntensity: 0.0,
      roughness: 0.15, metalness: 0.7, transparent: true, opacity: 0.0,
      side: THREE.DoubleSide,
    });
    this.shardMat = shardMat;
    this.count = 110;
    const inst = new THREE.InstancedMesh(shardGeo, shardMat, this.count);
    inst.frustumCulled = false;
    const dummy = new THREE.Object3D();
    this._basePos = new Float32Array(this.count * 3);
    this._baseRot = new Float32Array(this.count * 3);
    this._velDir = new Float32Array(this.count * 3);
    this._scales = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.8 + Math.random() * 6;
      const x = Math.cos(a) * r * 0.9;
      const y = 7 + (Math.random() - 0.5) * 7;
      const z = -6 + (Math.random() - 0.3) * 6;
      this._basePos[i * 3 + 0] = x;
      this._basePos[i * 3 + 1] = y;
      this._basePos[i * 3 + 2] = z;
      this._baseRot[i * 3 + 0] = Math.random() * Math.PI;
      this._baseRot[i * 3 + 1] = Math.random() * Math.PI;
      this._baseRot[i * 3 + 2] = Math.random() * Math.PI;
      // outward + mildly toward camera
      const outwardMag = 0.8 + Math.random() * 1.0;
      this._velDir[i * 3 + 0] = x * outwardMag * 0.14 + (Math.random() - 0.5) * 0.6;
      this._velDir[i * 3 + 1] = (y - 7) * 0.15 + (Math.random() - 0.3) * 1.1;
      this._velDir[i * 3 + 2] = 1.4 + Math.random() * 2.0;
      this._scales[i] = 0.35 + Math.random() * 0.75;

      dummy.position.set(x, y, z);
      dummy.rotation.set(this._baseRot[i * 3], this._baseRot[i * 3 + 1], this._baseRot[i * 3 + 2]);
      dummy.scale.setScalar(this._scales[i]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.inst = inst;
    this.group.add(inst);

    this.state = { progress: 0, flash: 0, shardSpin: 0 };
  }

  setProgress(p) {
    this.crackMat.uniforms.uProgress.value = p;
    this.crackMat.uniforms.uIntensity.value = Math.min(0.85, p * 1.2);
    this.shardMat.opacity = Math.min(1, p * 1.5);
    this.shardMat.emissiveIntensity = p * 0.9;

    const dummy = new THREE.Object3D();
    const k = Math.pow(p, 1.3);
    const spin = this.state.shardSpin;
    for (let i = 0; i < this.count; i++) {
      const bx = this._basePos[i * 3 + 0];
      const by = this._basePos[i * 3 + 1];
      const bz = this._basePos[i * 3 + 2];
      const vx = this._velDir[i * 3 + 0];
      const vy = this._velDir[i * 3 + 1];
      const vz = this._velDir[i * 3 + 2];
      dummy.position.set(bx + vx * k * 1.0, by + vy * k * 0.8, bz + vz * k * 1.1);
      dummy.rotation.set(
        this._baseRot[i * 3] + p * 4.0 + spin * 0.3,
        this._baseRot[i * 3 + 1] + p * 3.0 + spin * 0.5,
        this._baseRot[i * 3 + 2] + p * 3.5,
      );
      const s = this._scales[i] * (1 + p * 0.5);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      this.inst.setMatrixAt(i, dummy.matrix);
    }
    this.inst.instanceMatrix.needsUpdate = true;
  }

  syncFromState() {
    this.setProgress(this.state.progress);
    this.flashMat.uniforms.uStrength.value = this.state.flash;
  }

  update(dt, t) {
    this.crackMat.uniforms.uTime.value = t;
    this.state.shardSpin += dt;
  }
}
