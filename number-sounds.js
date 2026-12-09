/* Play available MP3 clips for Hungarian numbers 1-100; skip missing audio. */
(function () {
  const baseUrl = new URL('sounds/original/', document.baseURI);
  const playbackRate = 1.25;
  const clipOverlapSeconds = 0.02;
  const speech = window.speechSynthesis;
  if (!speech) return;

  const nativeCancel = speech.cancel.bind(speech);
  const clipsByNumber = new Map();
  let generation = 0;
  const activeAudios = new Set();
  const scheduledStarts = new Set();

  const mapReady = fetch(new URL('map.txt', baseUrl))
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load sound map (${response.status})`);
      return response.text();
    })
    .then((text) => {
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        const separator = line.indexOf(':');
        if (separator < 1) continue;
        const number = Number(line.slice(0, separator).trim());
        const clips = line.slice(separator + 1).split('|').map((clip) => clip.trim()).filter(Boolean);
        if (Number.isInteger(number) && number >= 1 && number <= 100 && clips.length) {
          clipsByNumber.set(number, clips);
        }
      }
    })
    .catch((error) => console.error('Number sound map could not be loaded.', error));

  function cancel() {
    generation++;
    for (const timer of scheduledStarts) clearTimeout(timer);
    scheduledStarts.clear();
    for (const audio of activeAudios) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.currentTime = 0;
    }
    activeAudios.clear();
    nativeCancel();
  }

  function skipNumber(utterance) {
    if (typeof utterance.onerror === 'function') {
      utterance.onerror({error: 'number-audio-not-found'});
    } else if (typeof utterance.onend === 'function') {
      utterance.onend();
    }
  }

  function playClips(clips, clipIndex, run, utterance) {
    if (run !== generation) return;
    if (clipIndex >= clips.length) return;

    const audio = new Audio(new URL(`${clips[clipIndex]}.mp3`, baseUrl));
    audio.playbackRate = playbackRate;
    audio.preload = 'auto';
    activeAudios.add(audio);
    let nextStarted = false;

    const startNext = () => {
      if (nextStarted || run !== generation || clipIndex + 1 >= clips.length) return;
      nextStarted = true;
      playClips(clips, clipIndex + 1, run, utterance);
    };

    audio.onloadedmetadata = () => {
      if (run !== generation || clipIndex + 1 >= clips.length) return;
      const remainingSeconds = audio.duration / playbackRate - audio.currentTime / playbackRate;
      const delay = Math.max(0, (remainingSeconds - clipOverlapSeconds) * 1000);
      const timer = setTimeout(() => {
        scheduledStarts.delete(timer);
        startNext();
      }, delay);
      scheduledStarts.add(timer);
    };
    audio.onended = () => {
      activeAudios.delete(audio);
      if (run !== generation) return;
      if (clipIndex + 1 < clips.length) startNext();
      else if (typeof utterance.onend === 'function') utterance.onend();
    };
    audio.onerror = () => {
      activeAudios.delete(audio);
      if (run !== generation) return;
      skipNumber(utterance);
    };
    audio.play().then(() => {
      if (run === generation && typeof utterance.onstart === 'function' && clipIndex === 0) {
        utterance.onstart();
      }
    }).catch((error) => {
      activeAudios.delete(audio);
      if (run !== generation) return;
      console.warn('Number audio could not be played; skipping it.', error);
      skipNumber(utterance);
    });
  }

  speech.cancel = cancel;
  speech.speak = async function (utterance) {
    // Share a cancellation epoch, not a playback generation: each utterance
    // owns its clip sequence so a new touch can speak while earlier ones play.
    const run = generation;
    await mapReady;
    if (run !== generation) return;

    const number = Number.isInteger(utterance.number) ? utterance.number : null;
    const clips = number !== null ? clipsByNumber.get(number) : null;
    if (!clips) {
      skipNumber(utterance);
      return;
    }
    playClips(clips, 0, run, utterance);
  };
})();
