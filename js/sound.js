/* Sound effects (files made by tools/make-sounds.ps1) and the Sounds on/off button. */
(function () {
  'use strict';

  const KEY = 'excelQuest.sound';
  // Loudness of each file, so frequent sounds stay gentle.
  const VOLUME = { tap: 0.5, good: 0.3, wrong: 0.55, solved: 0.4, fanfare: 0.45, warning: 0.9 };
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* storage blocked */ }
  let timers = [];

  /* play('good') or play('good', { rate: 1.2, delay: 500 }). A higher rate also raises the pitch. */
  function play(name, options = {}) {
    if (!on) return;
    const start = () => {
      const sound = new Audio(`audio/sfx/${name}.mp3`);
      sound.volume = VOLUME[name] || 0.4;
      if (options.rate) { sound.preservesPitch = false; sound.playbackRate = options.rate; }
      const started = sound.play();
      if (started) started.catch(() => { /* a missing file or a blocked sound never stops the game */ });
    };
    if (options.delay) timers.push(setTimeout(start, options.delay)); else start();
  }

  // Forget sounds still waiting their turn (the player moved to another screen).
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  const button = document.getElementById('sound-toggle');
  const label = () => {
    button.textContent = on ? '🔊 Sounds on' : '🔇 Sounds off';
    button.setAttribute('aria-pressed', String(on));
  };
  button.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage blocked */ }
    if (!on) stop();
    label();
    play('tap');
  });
  label();

  // A soft tap for ordinary buttons. Buttons that answer with their own sound are left out.
  document.addEventListener('click', e => {
    const hit = e.target.closest('button');
    if (hit && !hit.matches('#sound-toggle, .keys, .pip-help, .pip-voice-test, .pip-voice')) play('tap');
  }, true);

  window.XQSound = { play, stop };
})();
