'use strict';

const gameAudio = (() => {
  const effects = new Map();
  const lastPlayed = new Map();
  let musicContext;
  let musicBuffer;
  let musicGain;
  let musicSource;
  let inArena = false;
  let muted = false;
  let paused = false;
  let menuHero;
  let menuContext;
  let menuSource;
  let playingMenuHero;
  const menuBuffers = new Map();

  function makeAudio(file, volume) {
    const audio = new Audio('assets/audio/' + file);
    audio.preload = 'auto';
    audio.volume = volume;
    return audio;
  }

  function play(audio) {
    // The browser may block playback before its first keyboard or mouse gesture.
    audio.play().catch(() => {});
  }

  function setMenuHero(hero) {
    menuHero = hero;
    syncMenuAudio();
  }

  function makeMenuBuffer(hero) {
    const rate = menuContext.sampleRate;
    // Every carrier and modulation completes a whole number of cycles in two seconds.
    const buffer = menuContext.createBuffer(1, rate * 2, rate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const phase = 2 * Math.PI * i / rate;
      if (hero === 'sword') {
        const carrier = 110 * phase + .55 * Math.sin(2 * phase);
        let saw = 0;
        for (let harmonic = 1; harmonic <= 8; harmonic++) {
          saw -= Math.sin(harmonic * carrier) / harmonic;
        }
        samples[i] = .081 * (.27 * saw + .11 * Math.sin(440 * phase + .5 * Math.sin(phase)))
          * (.83 + .17 * Math.cos(3 * phase));
      } else {
        const tone = .29 * Math.sin(220 * phase + .55 * Math.sin(phase / 2))
          + .16 * Math.sin(330 * phase - .45 * Math.sin(phase))
          + .12 * Math.sin(660 * phase) * (.5 + .5 * Math.cos(phase));
        samples[i] = .081 * tone * (.76 + .24 * Math.cos(phase / 2));
      }
    }
    return buffer;
  }

  let menuMusicSource;
  let menuMusicBuffer;
  let menuMusicLoad;
  const menuMusicWav = '';

  function syncMenuMusic() {
    if (muted || !menuHero) {
      menuMusicSource?.stop();
      menuMusicSource = null;
      return;
    }
    menuContext ??= new AudioContext();
    if (menuMusicSource) return;
    if (!menuMusicBuffer) {
      if (!menuMusicLoad) {
        const bytes = Uint8Array.from(atob(menuMusicWav), char => char.charCodeAt(0));
        menuMusicLoad = menuContext.decodeAudioData(bytes.buffer).then(buffer => {
          menuMusicBuffer = buffer;
          syncMenuMusic();
        }).catch(error => {
          console.error('Menu music could not be decoded', error);
        });
      }
      return;
    }
    const gain = menuContext.createGain();
    gain.gain.value = .095;
    gain.connect(menuContext.destination);
    menuMusicSource = menuContext.createBufferSource();
    menuMusicSource.buffer = menuMusicBuffer;
    menuMusicSource.loop = true;
    menuMusicSource.connect(gain);
    menuMusicSource.onended = () => gain.disconnect();
    menuMusicSource.start();
  }

  function syncMenuAudio() {
    syncMenuMusic();
    const next = muted ? null : menuHero;
    if (next !== playingMenuHero) {
      menuSource?.stop();
      menuSource = null;
      playingMenuHero = next;
      if (!next) return;
      menuContext ??= new AudioContext();
      if (!menuBuffers.has(next)) menuBuffers.set(next, makeMenuBuffer(next));
      menuSource = menuContext.createBufferSource();
      menuSource.buffer = menuBuffers.get(next);
      menuSource.loop = true;
      menuSource.connect(menuContext.destination);
      menuSource.start();
    }
    if (next) menuContext.resume().catch(() => {});
  }

  function cue(file, volume = .36, interval = 55, group = file) {
    if (muted || (paused && file !== 'ui/pause.ogg')) return;
    const now = performance.now();
    if (now - (lastPlayed.get(group) ?? -Infinity) < interval) return;

    if (!effects.has(file)) effects.set(file, []);
    const voices = effects.get(file);
    let voice = voices.find(audio => audio.paused || audio.ended);
    if (!voice) {
      if (voices.length >= 2) return;
      voice = makeAudio(file, volume);
      voices.push(voice);
    }
    lastPlayed.set(group, now);
    voice.volume = volume;
    voice.currentTime = 0;
    play(voice);
    return true;
  }

  function stopEffects() {
    for (const voices of effects.values()) {
      for (const voice of voices) voice.pause();
    }
    lastPlayed.clear();
  }

  function makeMusicBuffer(context) {
    let bytes;
    if (Uint8Array.fromBase64) {
      bytes = Uint8Array.fromBase64(fonLoopPcm);
    } else {
      const binary = atob(fonLoopPcm);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    }
    const pcm = new Int16Array(bytes.buffer);
    const buffer = context.createBuffer(2, pcm.length / 2, 48000);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    for (let frame = 0; frame < buffer.length; frame++) {
      left[frame] = pcm[frame * 2] / 32768;
      right[frame] = pcm[frame * 2 + 1] / 32768;
    }
    return buffer;
  }

  function syncMusic() {
    if (!inArena) return;
    if (paused || muted) {
      musicContext?.suspend().catch(() => {});
      return;
    }
    if (!musicContext) {
      musicContext = new AudioContext();
      musicBuffer = makeMusicBuffer(musicContext);
      musicGain = musicContext.createGain();
      musicGain.gain.value = .24;
      musicGain.connect(musicContext.destination);
    }
    if (!musicSource) {
      musicSource = musicContext.createBufferSource();
      musicSource.buffer = musicBuffer;
      musicSource.loop = true;
      musicSource.connect(musicGain);
      musicSource.start();
    }
    musicContext.resume().catch(() => {});
  }

  function startArena() {
    inArena = true;
    syncMusic();
  }

  function setPaused(value, audible = true) {
    paused = value;
    syncMusic();
    if (paused) stopEffects();
    if (audible) cue(paused ? 'ui/pause.ogg' : 'ui/resume.ogg', .25);
  }

  function leaveArena() {
    inArena = false;
    musicSource?.stop();
    musicSource = null;
    musicContext?.suspend().catch(() => {});
    paused = false;
    stopEffects();
  }

  const toggle = document.querySelector('#audio-toggle');
  toggle.onclick = event => {
    muted = !muted;
    toggle.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
    toggle.setAttribute('aria-pressed', String(muted));
    if (muted) stopEffects();
    syncMenuAudio();
    syncMusic();
    if (event.detail > 0) toggle.blur();
  };
  window.addEventListener('click', syncMusic);
  window.addEventListener('keydown', syncMusic);
  window.addEventListener('click', syncMenuAudio);
  window.addEventListener('keydown', syncMenuAudio);
  return {cue, setPaused, startArena, leaveArena, setMenuHero};
})();
