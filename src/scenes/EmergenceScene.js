// ACT V — The Emergence (20-26s)
// From black, an emerald heartbeat relights the castle, converges into the
// Sastranet emblem.
export function buildEmergence(tl, ctx) {
  const { sceneMgr, cam, particlesGreen, textEls, logoEl, atmosphere, tower, audio } = ctx;

  // Heartbeat
  tl.to(sceneMgr.lights.emerald, { intensity: 4.2, duration: 1.4, ease: 'power2.out' }, 20.2);
  tl.to(sceneMgr.lights.emerald.color, { r: 0.3, g: 1.0, b: 0.65, duration: 1.2 }, 20.2);

  // Faint emerald-tinted ambient so the silhouette is still readable
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.28, duration: 1.6, ease: 'power2.out' }, 20.4);
  tl.set(atmosphere.mat.uniforms.uRise, { value: 0.25 }, 20.4);
  tl.set(atmosphere.mat.uniforms.uCorrupt, { value: 1.0 }, 20.4);

  // Particle swell + convergence
  tl.to(particlesGreen.mat.uniforms.uOpacity, { value: 1.0, duration: 1.2, ease: 'power2.out' }, 20.4);
  tl.to(particlesGreen.mat.uniforms.uConverge, { value: 1.0, duration: 3.0, ease: 'power2.inOut' }, 20.8);

  // Castle re-ignites
  if (tower.state) {
    tl.to(tower.state, { windowGlow: 0.55, energyFlow: 0.5, duration: 1.4 }, 20.6);
  }

  // Camera slow push toward the castle for the reveal — logo sits in front.
  tl.to(cam.camera.position, { x: 0, y: 14, z: 58, duration: 4.0, ease: 'power2.out' }, 20.4);
  tl.to(cam.target, { x: 0, y: 15, z: 0, duration: 4.0, ease: 'power2.out' }, 20.4);

  // Logo reveal
  tl.set(logoEl, { xPercent: -50, yPercent: -50 }, 22.6);
  tl.fromTo(logoEl,
    { opacity: 0, scale: 0.82 },
    { opacity: 1, scale: 1.0, duration: 1.8, ease: 'power3.out' },
    22.6);

  // Tagline
  const t2 = textEls.text2;
  tl.add(() => { t2.textContent = 'EVERY DAWN HAS ITS DOOM.'; }, 23.6);
  tl.fromTo(t2, { opacity: 0 }, { opacity: 1, duration: 1.0, ease: 'power2.out' }, 23.8);

  // Particle recede
  tl.to(particlesGreen.mat.uniforms.uOpacity, { value: 0.55, duration: 1.4, ease: 'power2.inOut' }, 24.6);

  // Final hold
  tl.to({ v: 0 }, { v: 1, duration: 1.4, ease: 'none' }, 24.6);

  if (audio) {
    tl.add(() => audio.cue('revealSwell'), 20.2);
    tl.add(() => audio.cue('logoChime'), 22.8);
    tl.add(() => audio.cue('shimmer'), 24.0);
  }
}
