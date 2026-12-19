// Use gravity-relative tilt so crossing the upright position doesn't invert the scene.
(() => {
  const button = document.getElementById('tilt');
  const notice = document.getElementById('tiltNotice');
  const scene = document.querySelector('main');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(any-pointer: coarse)');
  const sensor = window.DeviceOrientationEvent;
  if (!sensor || !window.isSecureContext) return;

  const preference = 'rashal.tilt';
  const needsPermission = typeof sensor.requestPermission === 'function';
  let wanted = true;
  try {
    wanted = localStorage.getItem(preference) !== 'off';
  } catch { /* Storage can be disabled in private browsing. */ }
  let permitted = !needsPermission;

  function updateButton() {
    const active = wanted && permitted && !button.hidden;
    button.setAttribute('aria-pressed', active);
    button.querySelector('span').textContent = active ? 'Tilt on' : 'Tilt';
  }
  let base;
  let frame;
  let timeout;
  let messageTimer;
  let x = 0, y = 0, goalX = 0, goalY = 0;
  const rad = Math.PI / 180;
  const clamp = n => Math.max(-1, Math.min(1, n));

  function message(text) {
    clearTimeout(messageTimer);
    notice.textContent = text;
    messageTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
  }

  function animate() {
    x += (goalX - x) * .13;
    y += (goalY - y) * .13;
    scene.style.setProperty('--dx', x.toFixed(2) + 'px');
    scene.style.setProperty('--dy', y.toFixed(2) + 'px');
    frame = Math.abs(goalX - x) + Math.abs(goalY - y) > .05
      ? requestAnimationFrame(animate) : null;
  }

  function orient({beta, gamma}) {
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    clearTimeout(timeout);
    if (!permitted) {
      // A returning browser may already deliver readings without a new prompt.
      permitted = true;
      updateButton();
    }
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
    const roll = Math.cos(beta * rad) * Math.sin(gamma * rad);
    const pitch = Math.sin(beta * rad);
    const depth = Math.cos(beta * rad) * Math.cos(gamma * rad);
    const horizontal = roll * Math.cos(angle) + pitch * Math.sin(angle);
    const vertical = pitch * Math.cos(angle) - roll * Math.sin(angle);
    if (!base) {
      base = {horizontal, vertical, depth};
      scene.classList.add('motion');
      return;
    }
    const limit = Math.min(18, innerWidth * .034, innerHeight * .034);
    goalX = -limit * clamp((horizontal - base.horizontal) * 3.5);
    goalY = limit * clamp(((vertical - base.vertical) * base.depth -
      (depth - base.depth) * base.vertical) * 3.5);
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function refresh() {
    window.removeEventListener('deviceorientation', orient);
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    base = frame = null;
    x = y = goalX = goalY = 0;
    scene.style.removeProperty('--dx');
    scene.style.removeProperty('--dy');
    scene.classList.remove('motion');
    button.hidden = reduced.matches || !(touch.matches || navigator.maxTouchPoints);
    updateButton();
    if (button.hidden || !wanted || document.hidden || document.querySelector('dialog[open]')) return;
    window.addEventListener('deviceorientation', orient);
  }

  button.onclick = async () => {
    message('');
    button.disabled = true;
    try {
      const turnOn = !wanted || !permitted;
      if (turnOn && needsPermission && !permitted) {
        if (await sensor.requestPermission() !== 'granted') {
          message('Allow motion access to use tilt.');
          return;
        }
        permitted = true;
      }
      wanted = turnOn;
      try {
        localStorage.setItem(preference, wanted ? 'on' : 'off');
      } catch { /* Still allow toggling for this visit. */ }
      refresh();
      if (wanted) {
        timeout = setTimeout(() => {
          message('No tilt signal. Check motion access in your browser settings.');
        }, 4000);
      }
    } catch {
      message('Motion access is unavailable in this browser.');
    } finally {
      button.disabled = false;
    }
  };

  const panels = new MutationObserver(refresh);
  document.querySelectorAll('dialog').forEach(el =>
    panels.observe(el, {attributes: true, attributeFilter: ['open']}));
  document.addEventListener('visibilitychange', refresh);
  screen.orientation?.addEventListener('change', refresh);
  window.addEventListener('orientationchange', refresh);
  reduced.addEventListener('change', refresh);
  touch.addEventListener('change', refresh);
  refresh();
})();
