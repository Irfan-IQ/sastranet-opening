// ACT III — The Corruption (10-15s)
// The sun is eclipsed, gold becomes emerald, windows ignite. Camera begins a
// slow parallax arc around the castle to show its full depth.
export function buildCorruption(tl, ctx) {
  const { atmosphere, sun, clouds, cam, sceneMgr, tower, particlesGreen, audio } = ctx;

  // Flicker, then eclipse crosses the sun
  tl.to(sun.halo.material, { opacity: 0.55, duration: 0.18, yoyo: true, repeat: 3, ease: 'power1.inOut' }, 10.0);
  tl.fromTo(sun.mat.uniforms.uEclipse, { value: 0.0 }, { value: 1.0, duration: 3.0, ease: 'power2.inOut' }, 10.3);

  // Gold → green across sky, sun and clouds
  tl.to(sun.mat.uniforms.uCorrupt, { value: 1.0, duration: 3.6, ease: 'power2.inOut' }, 10.4);
  tl.to(atmosphere.mat.uniforms.uCorrupt, { value: 1.0, duration: 4.0, ease: 'power2.inOut' }, 10.5);
  tl.to(clouds.state, { corrupt: 1.0, duration: 4.0, ease: 'power2.inOut' }, 10.5);

  // Directional light cools and dims; emerald fill rises
  tl.to(sceneMgr.lights.sun.color, { r: 0.3, g: 1.0, b: 0.6, duration: 3.5, ease: 'power2.inOut' }, 10.6);
  tl.to(sceneMgr.lights.sun, { intensity: 0.85, duration: 3.5, ease: 'power2.inOut' }, 11.0);
  tl.to(sceneMgr.lights.emerald, { intensity: 2.6, duration: 3.5, ease: 'power2.out' }, 10.8);

  // The castle wakes — windows glow emerald, gold trim energises
  if (tower.state) {
    tl.to(tower.state, { windowGlow: 1.0, energyFlow: 1.0, duration: 3.0, ease: 'power2.out' }, 11.0);
  }

  // Emerald particles stream in
  tl.to(particlesGreen.mat.uniforms.uOpacity, { value: 0.9, duration: 1.8, ease: 'power2.out' }, 11.4);

  // Camera: slow parallax arc. Keep the castle centered, apex in frame.
  tl.to(cam.camera.position, { x: 12, y: 13, z: 68, duration: 2.6, ease: 'sine.inOut' }, 10.0);
  tl.to(cam.target, { x: 0, y: 16, z: 0, duration: 2.6, ease: 'sine.inOut' }, 10.0);
  tl.to(cam.camera.position, { x: -8, y: 15, z: 66, duration: 2.4, ease: 'sine.inOut' }, 12.6);

  if (audio) {
    tl.add(() => audio.cue('drone'), 10.4);
    tl.add(() => audio.cue('whisper'), 11.8);
    tl.add(() => audio.cue('thunderMid'), 13.4);
  }
}
