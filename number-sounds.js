/* Play available MP3 clips for Hungarian numbers 1-100; skip missing audio. */
(function () {
  const speech = window.speechSynthesis;
  if (!speech) return;

  const nativeCancel = speech.cancel.bind(speech);
  let clipsByNumber = new Map();
  let baseUrl;
  let selectedFolder;
  let playbackRate = 1.25;
  let clipOverlapSeconds = 0.02;
  let generation = 0;
  let mapReady;
  const activeAudios = new Set();
  const scheduledStarts = new Set();

  function loadMap(folder) {
    const folderUrl = new URL(`sounds/${encodeURIComponent(folder)}/`, document.baseURI);
    return fetch(new URL('map.json', folderUrl))
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load sound map (${response.status})`);
        return response.json();
      })
      .then((config) => {
        if (!Array.isArray(config.numbers)) throw new Error(`Sound map for ${folder} must contain a numbers array.`);
        const nextClips = new Map();
        config.numbers.forEach((value, index) => {
          const clips = Array.isArray(value) ? value : typeof value === 'string' ? value.split('|') : [];
          const validClips = clips.map((clip) => String(clip).trim()).filter((clip) => /^[a-z0-9-]+$/.test(clip));
          if (index < 100 && validClips.length) nextClips.set(index + 1, validClips);
        });
        if (folder === selectedFolder) {
          clipsByNumber = nextClips;
          baseUrl = folderUrl;
          playbackRate = Number.isFinite(config.playbackRate) && config.playbackRate > 0 ? config.playbackRate : 1.25;
          clipOverlapSeconds = Number.isFinite(config.clipOverlapSeconds) && config.clipOverlapSeconds >= 0
            ? config.clipOverlapSeconds
            : 0.02;
        }
      });
  }

  const ready = fetch(new URL('sounds/sets.json', document.baseURI))
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load sound-set list (${response.status})`);
      return response.json();
    })
    .then((sets) => {
      if (!Array.isArray(sets)) throw new Error('Sound-set list must be an array.');
      const validSets = sets.filter((set) => typeof set?.id === 'string' && /^[a-z0-9-]+$/.test(set.id));
      if (!validSets.length) throw new Error('No valid sound sets were found.');
      const savedFolder = localStorage.getItem('numberSoundFolder');
      selectedFolder = validSets.some((set) => set.id === savedFolder) ? savedFolder : validSets[0].id;
      mapReady = loadMap(selectedFolder);
      return mapReady.then(() => ({ sets: validSets, selectedFolder }));
    })
    .catch((error) => {
      console.error('Number sound sets could not be loaded.', error);
      return { sets: [], selectedFolder: null };
    });

  function setFolder(folder) {
    return ready.then(async ({ sets }) => {
      if (!sets.some((set) => set.id === folder) || folder === selectedFolder) return;
      cancel();
      selectedFolder = folder;
      localStorage.setItem('numberSoundFolder', folder);
      mapReady = loadMap(folder);
      await mapReady;
    });
  }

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

  window.numberSoundSettings = { ready, setFolder };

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
    const run = generation;
    await ready;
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
