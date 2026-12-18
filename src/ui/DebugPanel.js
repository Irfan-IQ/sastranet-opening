export function setupDebugPanel({ timeline, audio, renderer, onQuality, onRatio }) {
  const panel = document.getElementById('debug-panel');
  const debugFlag = location.hash.includes('debug') || new URLSearchParams(location.search).has('debug');
  if (!debugFlag) return;

  panel.classList.remove('hidden');

  panel.querySelector('[data-act="play"]').onclick = () => { audio.resume(); timeline.play(); };
  panel.querySelector('[data-act="pause"]').onclick = () => timeline.pause();
  panel.querySelector('[data-act="resume"]').onclick = () => timeline.resume();
  panel.querySelector('[data-act="restart"]').onclick = () => { audio.stopAll(); timeline.restart(); };
  panel.querySelector('[data-act="mute"]').onclick = (e) => {
    const next = !audio.muted;
    audio.setMuted(next);
    e.currentTarget.textContent = next ? 'Unmute' : 'Mute';
  };
  const scrub = panel.querySelector('#scrub');
  const dur = timeline.duration || 24;
  scrub.oninput = () => timeline.seek(parseFloat(scrub.value) * dur);
  panel.querySelectorAll('[data-scene]').forEach((b) => {
    b.onclick = () => timeline.jumpToScene(parseInt(b.dataset.scene, 10));
  });
  const q = panel.querySelector('#quality');
  q.onchange = () => onQuality(q.value);
  panel.querySelectorAll('[data-ratio]').forEach((b) => {
    b.onclick = () => onRatio(b.dataset.ratio);
  });

  const fpsEl = panel.querySelector('#fps');
  let last = performance.now(), frames = 0;
  function loop() {
    frames++;
    const now = performance.now();
    if (now - last > 500) {
      const fps = Math.round((frames / (now - last)) * 1000);
      fpsEl.textContent = `FPS: ${fps}`;
      frames = 0; last = now;
    }
    const d = timeline.duration || 24;
    scrub.value = (timeline.time / d).toString();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
