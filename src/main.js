import * as THREE from 'three';
import { Renderer } from './core/Renderer.js';
import { CameraController } from './core/CameraController.js';
import { SceneManager } from './core/SceneManager.js';
import { TimelineController } from './core/TimelineController.js';

import { Sun } from './objects/Sun.js';
import { CloudLayer } from './objects/CloudLayer.js';
import { CelestialFortress } from './objects/CelestialFortress.js';
import { CastleGrounds } from './objects/CastleGrounds.js';
import { Terrain } from './objects/Terrain.js';
import { DistantMountains } from './objects/DistantMountains.js';

import { ParticleSystem } from './effects/ParticleSystem.js';
import { LightningEffect } from './effects/LightningEffect.js';
import { FractureEffect } from './effects/FractureEffect.js';
import { Atmosphere } from './effects/Atmosphere.js';
import { FlyingDebris } from './effects/FlyingDebris.js';

import { buildVoid } from './scenes/VoidScene.js';
import { buildSunrise } from './scenes/SunriseScene.js';
import { buildCorruption } from './scenes/CorruptionScene.js';
import { buildFracture } from './scenes/FractureScene.js';
import { buildEmergence } from './scenes/EmergenceScene.js';

import { AudioManager } from './audio/AudioManager.js';
import { setupStartScreen } from './ui/StartExperience.js';
import { setupDebugPanel } from './ui/DebugPanel.js';

import logoUrl from './assets/logo/sastranet-logo.webp?url';

function applyPortraitFrame() {
  const app = document.getElementById('app');
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (vw < 700) {
    app.classList.remove('framed');
    app.style.removeProperty('--vw');
    app.style.removeProperty('--vh');
    return;
  }
  app.classList.add('framed');
  const ratio = 9 / 16;
  let w = vh * ratio;
  let h = vh;
  if (w > vw) { w = vw; h = w / ratio; }
  w = Math.min(w, 540);
  h = w / ratio;
  app.style.setProperty('--vw', `${w}px`);
  app.style.setProperty('--vh', `${h}px`);
}

async function boot() {
  applyPortraitFrame();

  const canvas = document.getElementById('stage');
  const quality = pickDefaultQuality();
  const renderer = new Renderer(canvas, { quality });
  const cam = new CameraController();
  const sceneMgr = new SceneManager(renderer.scene);
  renderer.setupComposer(cam.camera);

  if (quality !== 'low') {
    renderer.renderer.shadowMap.enabled = true;
    renderer.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Moonlight is the shadow-caster (constant, cool) so the dark act still
    // reads with depth. The sun directional light stays shadowless.
    const moon = sceneMgr.lights.moon;
    moon.castShadow = true;
    const shadowRes = quality === 'high' ? 1024 : 768;
    moon.shadow.mapSize.set(shadowRes, shadowRes);
    moon.shadow.camera.near = 1;
    moon.shadow.camera.far = 140;
    moon.shadow.camera.left = -45;
    moon.shadow.camera.right = 45;
    moon.shadow.camera.top = 60;
    moon.shadow.camera.bottom = -20;
    moon.shadow.bias = -0.0005;
  }

  const atmosphere = new Atmosphere();
  sceneMgr.groups.atmosphere.add(atmosphere.mesh);

  const mountains = new DistantMountains();
  sceneMgr.groups.background.add(mountains.group);

  const terrain = new Terrain();
  sceneMgr.groups.background.add(terrain.group);

  const tower = new CelestialFortress();
  sceneMgr.groups.tower.add(tower.group);

  const grounds = new CastleGrounds();
  sceneMgr.groups.tower.add(grounds.group);

  const sun = new Sun();
  sceneMgr.groups.sun.add(sun.group);

  const clouds = new CloudLayer({ count: 5 });
  sceneMgr.groups.clouds.add(clouds.group);

  // Particle counts scale with the quality tier so weaker Androids stay smooth.
  const pGoldCount   = quality === 'low' ? 70  : quality === 'medium' ? 120 : 180;
  const pGreenCount  = quality === 'low' ? 140 : quality === 'medium' ? 260 : 380;
  const debrisCount  = quality === 'low' ? 24  : quality === 'medium' ? 48  : 70;

  const particlesGold = new ParticleSystem({ count: pGoldCount, color: 0xffd6a0, radius: 60 });
  particlesGold.mat.uniforms.uOpacity.value = 0.0;
  sceneMgr.groups.particles.add(particlesGold.points);

  const particlesGreen = new ParticleSystem({ count: pGreenCount, color: 0x4affc2, radius: 55 });
  sceneMgr.groups.particles.add(particlesGreen.points);

  const debris = new FlyingDebris({ count: debrisCount });
  sceneMgr.groups.particles.add(debris.inst);

  const lightning = new LightningEffect();
  sceneMgr.groups.lightning.add(lightning.mesh);

  const fracture = new FractureEffect();
  sceneMgr.groups.fracture.add(fracture.group);

  // Hemisphere fills shadows with a cool emerald sky and a very dark ground
  // so the gothic silhouette keeps its weight.
  const hemi = new THREE.HemisphereLight(0x3a6a5a, 0x050709, 0.6);
  renderer.scene.add(hemi);

  const logoImg = document.getElementById('logo-img');
  logoImg.src = logoUrl;
  const textEls = {
    text1: document.getElementById('scene-text-1'),
    text2: document.getElementById('scene-text-2'),
  };
  const logoEl = document.getElementById('logo-wrap');
  textEls.text1.style.opacity = '0';
  textEls.text2.style.opacity = '0';
  textEls.text1.textContent = '';
  textEls.text2.textContent = '';
  logoEl.style.opacity = '0';
  logoEl.style.transform = 'translate(-50%, -50%) scale(0.88)';

  const audio = new AudioManager();
  const timeline = new TimelineController();

  const ctx = {
    atmosphere, tower, grounds, sun, clouds, terrain, mountains, debris,
    particlesGold, particlesGreen,
    lightning, fracture,
    cam, sceneMgr, audio, renderer,
    textEls, logoEl,
  };

  timeline.addBuilder(buildVoid);
  timeline.addBuilder(buildSunrise);
  timeline.addBuilder(buildCorruption);
  timeline.addBuilder(buildFracture);
  timeline.addBuilder(buildEmergence);
  timeline.build(ctx);

  const ro = new ResizeObserver(() => renderer.resize());
  ro.observe(document.getElementById('app'));
  window.addEventListener('resize', () => { applyPortraitFrame(); renderer.resize(); });

  setupDebugPanel({
    timeline, audio, renderer,
    onQuality: (q) => renderer.setQuality(q),
    onRatio: (r) => applyRatio(r),
  });

  const clock = new THREE.Clock();
  let last = 0;
  function tick() {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - last); last = t;
    fracture.syncFromState();
    clouds.syncFromState();
    if (tower.syncFromState) tower.syncFromState();
    sun.update(dt, t);
    clouds.update(dt, t);
    atmosphere.update(dt, t);
    particlesGold.update(dt, t);
    particlesGreen.update(dt, t);
    debris.update(dt, t);
    fracture.update(dt, t);
    cam.update(dt, t);
    renderer.render(dt, t);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.__sas = { timeline, audio, renderer, cam, sun, sceneMgr, atmosphere, clouds, tower, grounds, fracture, particlesGreen, particlesGold, terrain, mountains, debris };

  setupStartScreen(async () => {
    await audio.resume();
    timeline.play();
  });

  const params = new URLSearchParams(location.search);
  if (params.has('autoplay') || params.has('seek')) {
    document.getElementById('start-screen').classList.add('hidden');
    await audio.resume();
    const t = parseFloat(params.get('seek') || '0');
    if (t > 0) { timeline.seek(t); if (!params.has('autoplay')) timeline.pause(); else timeline.play(); }
    else timeline.play();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) timeline.pause();
    else if (timeline.time > 0 && timeline.time < timeline.duration) timeline.resume();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'r') { audio.stopAll(); timeline.restart(); }
    if (e.key === 'd') document.getElementById('debug-panel').classList.toggle('hidden');
  });
}

function pickDefaultQuality() {
  const dpr = window.devicePixelRatio || 1;
  const narrow = Math.min(window.innerWidth, window.innerHeight) < 500;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  // Real-device heuristics for ~18k university Android users: stay conservative.
  if (cores <= 4 || mem <= 3) return 'low';
  if (narrow && dpr >= 3) return 'medium';
  if (cores >= 8 && dpr <= 2) return 'high';
  return 'medium';
}

function applyRatio(r) {
  const app = document.getElementById('app');
  if (r === 'full') {
    app.classList.remove('framed');
    app.style.removeProperty('--vw');
    app.style.removeProperty('--vh');
  } else {
    app.classList.add('framed');
    const [a, b] = r.split(':').map(parseFloat);
    const ratio = a / b;
    const vh = window.innerHeight;
    let w = vh * ratio, h = vh;
    if (w > window.innerWidth) { w = window.innerWidth; h = w / ratio; }
    w = Math.min(w, 540);
    h = w / ratio;
    app.style.setProperty('--vw', `${w}px`);
    app.style.setProperty('--vh', `${h}px`);
  }
  window.dispatchEvent(new Event('resize'));
}

boot();
