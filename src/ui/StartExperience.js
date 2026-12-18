export function setupStartScreen(onStart) {
  const screen = document.getElementById('start-screen');
  const btn = document.getElementById('start-btn');
  const go = async () => {
    btn.disabled = true;
    screen.classList.add('hidden');
    await onStart();
  };
  btn.addEventListener('click', go, { once: true });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); go(); }, { once: true });
}
