// ACT IV — The Fracture (15-20s)
// A single catastrophic emerald shockwave. The castle's energy ignites,
// windows burn out, world collapses to black.
export function buildFracture(tl, ctx) {
  const { fracture, cam, sun, atmosphere, clouds, sceneMgr, tower, particlesGreen, audio, renderer, textEls } = ctx;

  const grain = renderer.grainPass && renderer.grainPass.uniforms;

  // Dead silence — camera settles on a strong head-on composition
  tl.to(cam.camera.position, { x: 0, y: 13, z: 70, duration: 0.4, ease: 'none' }, 15.0);
  tl.to(cam.target, { x: 0, y: 16, z: 0, duration: 0.4, ease: 'none' }, 15.0);
  tl.to(sun.halo.material, { opacity: 0.2, duration: 0.2 }, 15.0);

  // The hit
  tl.add(() => cam.kick(1.4), 15.5);
  if (audio) tl.add(() => audio.cue('impact'), 15.5);
  tl.fromTo(fracture.state, { flash: 0 }, { flash: 1.1, duration: 0.05, ease: 'power2.out' }, 15.5);
  tl.to(fracture.state, { flash: 0, duration: 0.55, ease: 'power3.out' }, 15.55);
  if (grain) {
    tl.fromTo(grain.uRgbShift, { value: 0 }, { value: 1.0, duration: 0.08, ease: 'power2.out' }, 15.5);
    tl.to(grain.uRgbShift, { value: 0, duration: 0.7, ease: 'power3.out' }, 15.58);
  }

  // Fracture shockwave grows
  tl.to(fracture.state, { progress: 1.0, duration: 3.2, ease: 'power2.inOut' }, 15.5);

  // Secondary beats
  for (const [t0, shake, flash] of [[16.3, 0.55, 0.45], [17.1, 0.75, 0.6], [18.0, 0.95, 0.85]]) {
    tl.add(() => cam.kick(shake), t0);
    tl.fromTo(fracture.state, { flash: 0 }, { flash, duration: 0.04, ease: 'power2.out' }, t0);
    tl.to(fracture.state, { flash: 0, duration: 0.5, ease: 'power3.out' }, t0 + 0.04);
    if (grain) {
      tl.fromTo(grain.uRgbShift, { value: 0 }, { value: flash * 0.6, duration: 0.06 }, t0);
      tl.to(grain.uRgbShift, { value: 0, duration: 0.5, ease: 'power3.out' }, t0 + 0.06);
    }
  }
  if (audio) {
    tl.add(() => audio.cue('glassCrack'), 16.3);
    tl.add(() => audio.cue('bigImpact'), 17.1);
    tl.add(() => audio.cue('bigImpact'), 18.0);
  }

  // Sun dies; castle windows burn out
  tl.to(sun.mat.uniforms.uFractureBreak, { value: 1.0, duration: 2.5, ease: 'power2.in' }, 15.8);
  tl.to(sun.halo.material, { opacity: 0.0, duration: 1.5, ease: 'power2.in' }, 16.5);
  tl.to(sun.rays.material, { opacity: 0.0, duration: 1.5, ease: 'power2.in' }, 16.5);
  if (tower.state) {
    tl.to(tower.state, { windowGlow: 0.0, energyFlow: 0.0, duration: 1.8 }, 17.6);
  }

  // Camera: kicked back on the big hits, then a slow drift as the world fades
  tl.to(cam.camera.position, { z: 78, duration: 1.2, ease: 'power2.inOut' }, 16.0);
  tl.to(cam.camera.position, { z: 86, y: 16, duration: 1.0, ease: 'power3.out' }, 18.0);
  tl.to(cam.camera.position, { z: 72, y: 14, duration: 1.4, ease: 'sine.inOut' }, 19.0);

  // Collapse to black
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.0, duration: 1.2, ease: 'power3.in' }, 18.6);
  tl.to(sceneMgr.lights.sun, { intensity: 0.0, duration: 1.2 }, 18.6);
  tl.to(sceneMgr.lights.emerald, { intensity: 0.0, duration: 1.2 }, 18.6);
  tl.to(clouds.state, { density: 0.0, duration: 1.2, ease: 'power2.in' }, 18.6);
  tl.to(particlesGreen.mat.uniforms.uOpacity, { value: 0.0, duration: 1.1 }, 18.8);
  tl.to(fracture.state, { progress: 0.0, duration: 1.0, ease: 'power2.inOut' }, 19.0);

  // Intertitle
  const t = textEls.text1;
  tl.add(() => { t.textContent = 'EVERY DAWN HAS ITS DOOM.'; }, 16.6);
  tl.to(t, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 16.8);
  tl.to(t, { opacity: 0, duration: 0.7, ease: 'power2.in' }, 18.6);
}
