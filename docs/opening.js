// Stream the original instrumental from the beginning while the artwork loads.
(() => {
  'use strict';
  const music = document.getElementById('soundtrack');
  const sound = document.getElementById('sound');
  const ride = document.querySelector('.ridePrompt');
  const withMusic = document.querySelector('.rideSound');
  let opening = true, attempt = 0, lastWheel = -Infinity;
  music.defaultMuted = false;
  music.muted = false;
  music.volume = .65;

  function update(playing, blocked = false) {
    document.body.classList.toggle('playing', playing);
    sound.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    ride.hidden = blocked;
    withMusic.hidden = !blocked;
  }
  function started() {
    if (music.paused) return;
    opening = false;
    music.autoplay = false;
    update(true);
  }
  function unavailable() {
    update(false, opening);
    const notice = document.getElementById('notice');
    if (!notice) return;
    notice.textContent = 'Music couldn’t load. Tap the music button to retry.';
    setTimeout(() => {
      if (notice.textContent.startsWith('Music couldn’t')) notice.textContent = '';
    }, 3500);
  }
  async function play() {
    const ticket = ++attempt;
    try {
      await music.play();
      if (ticket === attempt && !music.paused) started();
    } catch (error) {
      if (ticket !== attempt || !music.paused) return;
      if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
        update(false, opening);
      } else {
        unavailable();
      }
    }
  }
  // Retry once when the browser has buffered enough audio, unless playback
  // requires interaction. In that case only a guest gesture should retry.
  music.addEventListener('canplay', () => {
    if (opening && withMusic.hidden && !music.error) openWithMusic();
  }, {once:true});
  music.addEventListener('playing', started);
  music.addEventListener('pause', () => {
    if (music.paused) update(false, opening);
  });
  sound.onclick = () => {
    if (!music.paused) {
      ++attempt;
      opening = false;
      music.autoplay = false;
      music.pause();
      update(false);
    } else {
      if (music.error) music.load();
      play();
    }
  };

  // A real gesture can start playback when a browser declines audible autoplay.
  // Leave the guest's pause in force, even when the tab becomes visible again.
  function firstGesture(e) {
    if (!opening || !e.isTrusted || !music.paused || music.error) return;
    if (e.target.closest?.('#sound')) return;
    if (e.type === 'keydown' && (e.repeat || ['Escape','Tab','Shift','Control','Meta','Alt'].includes(e.key))) return;
    if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
    if (e.type === 'wheel') {
      const now = performance.now();
      if (now - lastWheel < 1000) return;
      lastWheel = now;
    }
    play();
  }
  for (const type of ['pointerdown','pointerup','touchend','click','keydown','wheel']) {
    window.addEventListener(type, firstGesture, { capture: true, passive: true });
  }
  function openWithMusic() {
    if (!opening || document.hidden) return;
    if (music.paused) play();
    else if (music.readyState >= 3) started();
  }
  document.addEventListener('visibilitychange', openWithMusic);
  window.addEventListener('pageshow', e => { if (e.persisted) openWithMusic(); });
  window.addEventListener('focus', openWithMusic);
  document.addEventListener('prerenderingchange', openWithMusic, {once:true});
  openWithMusic();
})();
