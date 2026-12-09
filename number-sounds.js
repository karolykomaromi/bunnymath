/* Play the MP3 clips listed in sounds/original/map.txt in place of speech synthesis. */
(function () {
  const baseUrl = new URL('sounds/original/', document.baseURI);
  // Playback-rate multiplier: 1.25 means 25% faster. Adjust this value to fine-tune.
  const playbackRate = 1.25;
  // Start the next mapped clip this many seconds before the current clip ends.
  const clipOverlapSeconds = 0.12;
  const numberWords = [
    'egy', 'kettő', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc', 'tíz',
    'tizenegy', 'tizenkettő', 'tizenhárom', 'tizennégy', 'tizenöt', 'tizenhat',
    'tizenhét', 'tizennyolc', 'tizenkilenc', 'húsz', 'huszonegy', 'huszonkettő',
    'huszonhárom', 'huszonnégy', 'huszonöt', 'huszonhat', 'huszonhét', 'huszonnyolc',
    'huszonkilenc', 'harminc', 'harmincegy'
  ];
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
        if (Number.isInteger(number) && number > 0 && clips.length) {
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
      if (clipIndex + 1 < clips.length) {
        // Metadata may not be available in time; still advance if the clip ended.
        startNext();
      } else if (typeof utterance.onend === 'function') {
        utterance.onend();
      }
    };
    audio.onerror = () => {
      activeAudios.delete(audio);
      if (run !== generation) return;
      if (typeof utterance.onerror === 'function') utterance.onerror({ error: 'audio-playback-failed' });
    };
    audio.play().then(() => {
      if (run === generation && typeof utterance.onstart === 'function' && clipIndex === 0) {
        utterance.onstart();
      }
    }).catch((error) => {
      activeAudios.delete(audio);
      if (run !== generation) return;
      console.warn('Number audio could not be played.', error);
      if (typeof utterance.onerror === 'function') utterance.onerror({ error: 'audio-playback-failed' });
    });
  }

  const speech = window.speechSynthesis;
  if (!speech) return;

  speech.cancel = cancel;
  speech.speak = async function (utterance) {
    const run = generation;
    await mapReady;
    if (run !== generation) return;

    const wordIndex = numberWords.indexOf(String(utterance.text || '').trim().toLocaleLowerCase('hu-HU'));
    // The existing game passes count N as word N (array index N); index N-1
    // is the spoken name of N, so preserve that convention for MP3 lookup.
    const number = wordIndex;
    const clips = clipsByNumber.get(number);
    if (!clips) {
      if (typeof utterance.onerror === 'function') utterance.onerror({ error: 'number-audio-not-found' });
      return;
    }
    playClips(clips, 0, run, utterance);
  };
})();
