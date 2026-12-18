import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const grainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.06 },
    uVignette: { value: 0.9 },
    uRgbShift: { value: 0.0 },  // 0..1 chromatic aberration pulse
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uGrain; uniform float uVignette; uniform float uRgbShift;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);}
    void main(){
      vec2 dir = vUv - vec2(0.5, 0.58);
      float amt = uRgbShift * 0.015;
      vec2 ro = dir * amt;
      vec4 c;
      if (uRgbShift > 0.001) {
        c.r = texture2D(tDiffuse, vUv + ro).r;
        c.g = texture2D(tDiffuse, vUv).g;
        c.b = texture2D(tDiffuse, vUv - ro).b;
        c.a = 1.0;
      } else {
        c = texture2D(tDiffuse, vUv);
      }
      float g = (hash(vUv * vec2(1920.0,1080.0) + uTime*0.73) - 0.5) * uGrain;
      c.rgb += g;
      vec2 q = vUv - 0.5;
      float v = smoothstep(0.85, 0.2, length(q) * uVignette);
      c.rgb *= mix(0.55, 1.0, v);
      c.rgb = pow(c.rgb, vec3(0.92));
      gl_FragColor = c;
    }`,
};

export class Renderer {
  constructor(canvas, { quality = 'medium' } = {}) {
    this.canvas = canvas;
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: false, alpha: false, powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;

    this.scene = new THREE.Scene();
    // Fog with a faint emerald tint — deepens the gothic atmosphere.
    this.scene.fog = new THREE.FogExp2(0x060c0a, 0.013);

    this._size = new THREE.Vector2();
    this._pxRatio = this._pickPixelRatio();

    this.composer = null;
    this.bloomPass = null;
    this.grainPass = null;

    this._tmpClock = new THREE.Clock();
  }

  _pickPixelRatio() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Cap DPR conservatively for mobile — fill-rate is the main bottleneck.
    if (this.quality === 'high') return Math.min(dpr, 1.75);
    if (this.quality === 'medium') return Math.min(dpr, 1.35);
    return 1;
  }

  setupComposer(camera) {
    this.camera = camera;
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._pxRatio);
    const renderPass = new RenderPass(this.scene, camera);
    this.composer.addPass(renderPass);

    const bloomStrength = this.quality === 'low' ? 0.42 : this.quality === 'medium' ? 0.62 : 0.80;
    // Threshold 0.78 lets emerald windows + gold trim bloom cleanly without hazing the sky.
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this._size.x, this._size.y),
      bloomStrength, 0.55, 0.78,
    );
    this.composer.addPass(this.bloomPass);

    this.grainPass = new ShaderPass(grainShader);
    this.composer.addPass(this.grainPass);
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent.getBoundingClientRect();
    // Portrait framing: cap to 9:16 slot when the window is wider than tall.
    let w = rect.width, h = rect.height;
    const framed = document.getElementById('app').classList.contains('framed');
    if (framed) {
      const ratio = 9 / 16;
      // size according to --vw/--vh if set, else compute 9:16 that fits
      const cssW = getComputedStyle(document.getElementById('app')).getPropertyValue('--vw');
      if (cssW && cssW.trim()) {
        // CSS already set; use parent rect = full viewport but we only render where canvas sits
        // Read the canvas's own layout rect instead.
        const r = this.canvas.getBoundingClientRect();
        w = r.width; h = r.height;
      } else {
        if (w / h > ratio) { w = h * ratio; } else { h = w / ratio; }
      }
    }
    this._size.set(Math.max(1, w), Math.max(1, h));
    this.renderer.setPixelRatio(this._pxRatio);
    this.renderer.setSize(this._size.x, this._size.y, false);
    if (this.composer) {
      this.composer.setSize(this._size.x, this._size.y);
      if (this.bloomPass) {
        this.bloomPass.setSize(this._size.x, this._size.y);
      }
    }
    if (this.camera) {
      this.camera.aspect = this._size.x / this._size.y;
      this.camera.updateProjectionMatrix();
    }
  }

  setQuality(q) {
    this.quality = q;
    this._pxRatio = this._pickPixelRatio();
    if (this.bloomPass) {
      this.bloomPass.strength = q === 'low' ? 0.42 : q === 'medium' ? 0.62 : 0.80;
    }
    this.resize();
  }

  render(dt, t) {
    if (this.grainPass) this.grainPass.uniforms.uTime.value = t;
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  get size() { return this._size; }
}
