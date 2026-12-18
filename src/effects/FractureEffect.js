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
        float hash(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          // Centered on the castle's apex in frame.
          vec2 uv = vUv;
          vec2 origin = vec2(0.5, 0.52);
          vec2 d = uv - origin;
          // Compensate for portrait aspect so the shockwave is round.
          d.x *= 1.78;
          float rad = length(d);
          float ang = atan(d.y, d.x);

          // Expanding shockwave ring — thin, bright, fades fast.
          float ringR = uProgress * 0.42;
          float ring = exp(-pow((rad - ringR) * 36.0, 2.0));
          ring *= smoothstep(0.0, 0.08, uProgress) * smoothstep(1.0, 0.55, uProgress);

          // Radial lightning lanes — only within a tight disc around the origin.
          float laneMask = 1.0 - smoothstep(0.08, 0.38, rad);
          float lanes = 0.0;
          for (float i = 0.0; i < 12.0; i += 1.0) {
            float a0 = (i / 12.0) * 6.2831 + hash(i) * 6.28;
            float diff = abs(mod(ang - a0 + 3.14159, 6.2831) - 3.14159);
            float jitter = sin(ang * 22.0 + uTime * 2.0 + i) * 0.015;
            lanes += smoothstep(0.015 + jitter, 0.0, diff) * (0.4 + hash(i + 1.7) * 0.6);
          }
          lanes *= laneMask * smoothstep(0.0, 0.25, uProgress);

          // Hot core — a bright kernel at impact that fades through the act.
          float core = exp(-rad * rad * 65.0) * (uProgress * 2.0 - uProgress * uProgress);

          vec3 inner = vec3(0.90, 1.00, 0.95);
          vec3 outer = vec3(0.18, 1.00, 0.55);
          vec3 col = outer * (ring + lanes * 0.8) + inner * core * 1.2;

          float a = clamp(ring * 0.95 + lanes * 0.7 + core * 0.9, 0.0, 1.0) * uIntensity;
          gl_FragColor = vec4(col * uIntensity, a);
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
    this.count = 70;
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
      this._scales[i] = 0.22 + Math.random() * 0.55;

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
    // Intensity peaks early then fades, so the ring is only briefly visible.
    const pulse = Math.sin(Math.min(1, p) * Math.PI);
    this.crackMat.uniforms.uIntensity.value = pulse * 0.9;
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
