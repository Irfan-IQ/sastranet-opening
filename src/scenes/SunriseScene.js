// ACT II — The Last Dawn (4-10s)
// Storm clears. Dim gold light grazes the castle. Camera begins a slow dolly
// forward, revealing architectural depth.
export function buildSunrise(tl, ctx) {
  const { atmosphere, sun, cam, sceneMgr, audio, textEls, tower } = ctx;

  // Atmosphere: subdued imperial dawn — gold against black, never full day
  tl.to(atmosphere.mat.uniforms.uDark, { value: 1.0, duration: 2.0, ease: 'power2.in' }, 4);
  tl.to(atmosphere.mat.uniforms.uRise, { value: 0.55, duration: 3.5, ease: 'power2.out' }, 4.2);

  // Sun low on the horizon behind the castle — never reaches full height
  tl.fromTo(sun.core.position, { y: -8, z: -70 }, { y: 18, z: -70, duration: 5.5, ease: 'power2.out' }, 4.0);
  tl.fromTo(sun.mat.uniforms.uRise, { value: 0.0 }, { value: 0.9, duration: 4.0, ease: 'power2.out' }, 4.0);
  tl.to(sun.halo.position, { y: 18, z: -70, duration: 5.5, ease: 'power2.out' }, 4.0);
  tl.to(sun.rays.position, { y: 18, z: -70, duration: 5.5, ease: 'power2.out' }, 4.0);
  tl.to(sun.halo.material, { opacity: 0.85, duration: 3.0, ease: 'power2.out' }, 4.3);
  tl.to(sun.rays.material, { opacity: 0.35, duration: 3.5, ease: 'power2.out' }, 4.3);

  tl.to(sceneMgr.lights.sun, { intensity: 2.4, duration: 3.5, ease: 'power2.out' }, 4.0);
  tl.to(sceneMgr.lights.ambient, { intensity: 0.75, duration: 3.5 }, 4.0);

  // Camera: slow cinematic dolly-in. Reveal defensive walls and towers.
  // Keep the apex comfortably inside the frame throughout.
  // 4.0 → 7.0: approach + slight rise
  tl.to(cam.camera.position, { x: 0, y: 11, z: 82, duration: 3.0, ease: 'sine.inOut' }, 4.0);
  tl.to(cam.target, { y: 15, duration: 3.0, ease: 'sine.inOut' }, 4.0);
  // 7.0 → 10.0: subtle lateral drift + continued push, framing the central keep
  tl.to(cam.camera.position, { x: -4, y: 10, z: 70, duration: 3.0, ease: 'sine.inOut' }, 7.0);
  tl.to(cam.target, { x: 0, y: 16, z: 0, duration: 3.0, ease: 'sine.inOut' }, 7.0);

  // Intertitle: Act II
  const t2 = textEls.text1;
  tl.add(() => { t2.textContent = 'AN EMPIRE BUILT TO STAND ETERNAL.'; }, 6.6);
  tl.to(t2, { opacity: 1, duration: 1.0, ease: 'power2.out' }, 6.8);
  tl.to(t2, { opacity: 0, duration: 0.8, ease: 'power2.in' }, 8.6);

  // Faintest emerald window hint
  if (tower.state) {
    tl.to(tower.state, { windowGlow: 0.04, duration: 3.0, ease: 'power2.out' }, 5.8);
  }

  if (audio) {
    tl.add(() => audio.cue('dawnPad'), 4.3);
    tl.add(() => audio.cue('windSwell'), 5.5);
  }
}
