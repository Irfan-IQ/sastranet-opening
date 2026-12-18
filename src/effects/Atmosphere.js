import * as THREE from 'three';

// Sky dome with a cooler, imperial palette. Deep indigo zenith, a muted
// amber-green horizon at its brightest, and an emerald wash under corruption.
// Sunrise is kept subdued so the dark gothic mood dominates.
export class Atmosphere {
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRise: { value: 0 },     // 0..1 sunrise
        uCorrupt: { value: 0 },  // 0..1 gold->green
        uDark: { value: 1 },     // 0..1 pure black
        uZenith: { value: new THREE.Color(0x030810) },
        uHorizonGold: { value: new THREE.Color(0x3d4030) },     // olive dusk, not warm brown
        uHorizonGreen: { value: new THREE.Color(0x0e4a3a) },    // deep emerald
        uNight: { value: new THREE.Color(0x0a1420) },           // cool night band
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uRise, uCorrupt, uDark;
        uniform vec3 uZenith, uHorizonGold, uHorizonGreen, uNight;
        varying vec3 vPos;
        // Hash noise for a faint star field
        float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
        void main(){
          vec3 dir = normalize(vPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

          // Base horizon tint: night → muted gold (dawn) → emerald (corruption)
          vec3 horizonDay = mix(uNight, uHorizonGold, uRise);
          vec3 horizon = mix(horizonDay, uHorizonGreen, uCorrupt);

          // Sky gradient from horizon to zenith with a softer curve
          vec3 sky = mix(horizon, uZenith, pow(h, 0.55));

          // Subtle horizon band accent for atmosphere
          float band = smoothstep(0.35, 0.5, h) * (1.0 - smoothstep(0.5, 0.75, h));
          sky += horizon * band * 0.12;

          sky *= mix(0.18, 1.0, uRise);
          sky = mix(vec3(0.0), sky, uDark);

          // Faint stars, visible in the darker parts
          float darkness = 1.0 - clamp(uRise * 0.9, 0.0, 1.0);
          float starField = step(0.9985, hash(floor(dir * 450.0)));
          sky += vec3(0.55, 0.75, 0.85) * starField * darkness * 0.85 * uDark;

          gl_FragColor = vec4(sky, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 24), this.mat);
  }

  update(dt, t) { this.mat.uniforms.uTime.value = t; }
}
