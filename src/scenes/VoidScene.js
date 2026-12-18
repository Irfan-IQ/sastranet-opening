// ACT I — The Void (0-4s)
// Black screen. Three green lightning flashes silhouette the gothic castle.
// Camera holds the establishing wide: the whole fortress visible, intimidating.
export function buildVoid(tl, ctx) {
  const { atmosphere, lightning, cam, audio, textEls } = ctx;

  // Opening shot — well back so the full fortress fits, with headroom above
  // the apex. Very slow dolly so the opening breathes.
  tl.set(cam.camera.position, { x: 0, y: 12, z: 105 }, 0);
  tl.set(cam.target, { x: 0, y: 15, z: 0 }, 0);
  tl.to(cam.camera.position, { z: 95, duration: 4, ease: 'power1.inOut' }, 0);

  tl.set(atmosphere.mat.uniforms.uDark, { value: 0.0 }, 0);
  tl.set(atmosphere.mat.uniforms.uRise, { value: 0.0 }, 0);
  tl.set(atmosphere.mat.uniforms.uCorrupt, { value: 0.0 }, 0);

  // Three green lightning silhouettes
  lightning.pulse(tl, 0.7, 0.9);
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.20, duration: 0.2, yoyo: true, repeat: 1 }, 0.7);
  lightning.pulse(tl, 1.8, 1.0);
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.26, duration: 0.25, yoyo: true, repeat: 1 }, 1.8);
  lightning.pulse(tl, 2.9, 0.75);
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.18, duration: 0.3, yoyo: true, repeat: 1 }, 2.9);

  // Ambient hold with faint emerald-tinted sky
  tl.to(atmosphere.mat.uniforms.uDark, { value: 0.14, duration: 1.0, ease: 'power2.out' }, 3.0);

  const t1 = textEls.text1;
  tl.add(() => { t1.textContent = 'A KINGDOM BUILT ON ETERNAL NIGHT.'; }, 2.5);
  tl.to(t1, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 2.7);
  tl.to(t1, { opacity: 0, duration: 0.7, ease: 'power2.in' }, 3.6);

  if (audio) {
    tl.add(() => audio.cue('rumble'), 0.0);
    tl.add(() => audio.cue('thunderFar'), 0.7);
    tl.add(() => audio.cue('thunderMid'), 1.8);
    tl.add(() => audio.cue('windSwell'), 2.4);
    tl.add(() => audio.cue('thunderFar'), 2.9);
  }
}
