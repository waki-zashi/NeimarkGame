'use strict';

const gameAudio = (() => {
  const effects = new Map();
  const lastPlayed = new Map();
  let musicContext;
  let musicBuffer;
  let musicGain;
  let musicFilter;
  let inElevator = false;
  let musicSource;
  let inArena = false;
  let roofMusicPhase = null;
  let roofContext;
  let roofBuffer;
  let roofSource;
  let muted = false;
  let paused = false;
  let menuHero;
  const menuMusic = makeAudio('music/neimark-menu-dark-160bpm.wav', .25);
  menuMusic.loop = true;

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

  function syncMenuAudio() {
    if (muted || !menuHero) {
      menuMusic.pause();
      if (!menuHero) menuMusic.currentTime = 0;
      return;
    }
    if (menuMusic.paused) play(menuMusic);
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

  function prepareRoofMusic() {
    if (roofContext) return;
    roofContext = new AudioContext();
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(bossfightMp3)
      : Uint8Array.from(atob(bossfightMp3), char => char.charCodeAt(0));
    roofContext.decodeAudioData(bytes.buffer).then(decoded => {
      // Remove the short encoder lead-in while keeping the musical tail.
      const channels = Array.from({length: decoded.numberOfChannels}, (_, i) => decoded.getChannelData(i));
      const cap = Math.min(Math.round(decoded.sampleRate * .04), decoded.length - 1);
      let start = 0;
      while (start < cap && channels.every(samples => Math.abs(samples[start]) < .001)) start++;
      const buffer = roofContext.createBuffer(decoded.numberOfChannels, decoded.length - start, decoded.sampleRate);
      for (let channel = 0; channel < channels.length; channel++) {
        buffer.copyToChannel(channels[channel].subarray(start), channel);
      }
      // Match the endpoints over a tiny window without shifting the beat.
      const seamFrames = Math.min(Math.round(buffer.sampleRate * .0015), buffer.length >> 1);
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const samples = buffer.getChannelData(channel);
        const last = samples.length - 1;
        const midpoint = (samples[0] + samples[last]) * .5;
        const openingOffset = midpoint - samples[0];
        const closingOffset = midpoint - samples[last];
        for (let i = 0; i < seamFrames; i++) {
          const weight = .5 + .5 * Math.cos(Math.PI * i / seamFrames);
          samples[i] += openingOffset * weight;
          samples[last - i] += closingOffset * weight;
        }
      }
      roofBuffer = buffer;
      syncMusic();
    }).catch(error => console.error('Unable to decode boss music', error));
  }

  function syncRoofMusic() {
    if (roofMusicPhase !== 'fight' || paused || muted) {
      roofContext?.suspend().catch(() => {});
      return;
    }
    if (!roofBuffer) return;
    if (!roofSource) {
      const gain = roofContext.createGain();
      gain.gain.value = .19;
      gain.connect(roofContext.destination);
      roofSource = roofContext.createBufferSource();
      roofSource.buffer = roofBuffer;
      roofSource.loop = true;
      roofSource.connect(gain);
      roofSource.onended = () => gain.disconnect();
      roofSource.start();
    }
    roofContext.resume().catch(() => {});
  }

  function syncMusic() {
    if (!inArena) return;
    if (roofMusicPhase) {
      musicContext?.suspend().catch(() => {});
      syncRoofMusic();
      return;
    }
    if (paused || muted) {
      musicContext?.suspend().catch(() => {});
      return;
    }
    if (!musicContext) {
      musicContext = new AudioContext();
      musicBuffer = makeMusicBuffer(musicContext);
      musicGain = musicContext.createGain();
      musicGain.gain.value = inElevator ? .14 : .24;
      musicFilter = musicContext.createBiquadFilter();
      musicFilter.type = 'highshelf';
      musicFilter.frequency.value = 780;
      musicFilter.gain.value = inElevator ? -24 : 0;
      musicFilter.connect(musicGain);
      musicGain.connect(musicContext.destination);
    }
    if (!musicSource) {
      musicSource = musicContext.createBufferSource();
      musicSource.buffer = musicBuffer;
      musicSource.loop = true;
      musicSource.connect(musicFilter);
      musicSource.start();
    }
    musicContext.resume().catch(() => {});
  }

  function setRoofMusic(phase) {
    if (roofMusicPhase === phase) return;
    roofMusicPhase = phase;
    if (phase !== 'fight') {
      roofSource?.stop();
      roofSource = null;
      roofContext?.suspend().catch(() => {});
    }
    syncMusic();
  }

  function startArena() {
    inArena = true;
    prepareRoofMusic();
    syncMusic();
  }

  function setPaused(value, audible = true) {
    paused = value;
    syncMusic();
    if (paused) stopEffects();
    if (audible) cue(paused ? 'ui/pause.ogg' : 'ui/resume.ogg', .25);
  }

  function setElevatorRide(value) {
    inElevator = value;
    if (!musicFilter) return;
    const time = musicContext.currentTime;
    musicFilter.gain.setTargetAtTime(value ? -24 : 0, time, .09);
    musicGain.gain.setTargetAtTime(value ? .14 : .24, time, .09);
  }

  function leaveArena() {
    inElevator = false;
    if (musicFilter) {
      const time = musicContext.currentTime;
      musicFilter.gain.cancelScheduledValues(time);
      musicFilter.gain.setValueAtTime(0, time);
      musicGain.gain.cancelScheduledValues(time);
      musicGain.gain.setValueAtTime(.24, time);
    }
    inArena = false;
    setRoofMusic(null);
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
  return {cue, setPaused, startArena, leaveArena, setMenuHero, setElevatorRide, setRoofMusic};
})();
