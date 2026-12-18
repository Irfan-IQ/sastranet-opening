import * as THREE from 'three';

// Big sky dome shader that fades from deep night through dawn to corruption.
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
        uZenith: { value: new THREE.Color(0x02030a) },
        uHorizonGold: { value: new THREE.Color(0xffb86a) },
        uHorizonGreen: { value: new THREE.Color(0x1a7a56) },
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uRise, uCorrupt, uDark;
        uniform vec3 uZenith, uHorizonGold, uHorizonGreen;
        varying vec3 vPos;
        void main(){
          vec3 dir = normalize(vPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 horizon = mix(uHorizonGold, uHorizonGreen, uCorrupt);
          vec3 sky = mix(horizon, uZenith, pow(h, 0.6));
          sky *= mix(0.05, 1.0, uRise);
          sky = mix(vec3(0.0), sky, uDark);
          gl_FragColor = vec4(sky, 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 24), this.mat);
  }

  update(dt, t) { this.mat.uniforms.uTime.value = t; }
}
