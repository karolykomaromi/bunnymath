/* Play the MP3 clips listed in sounds/original/map.txt in place of speech synthesis. */
(function () {
  const baseUrl = new URL('sounds/original/', document.baseURI);
  // Playback-rate multiplier: 1.25 means 25% faster. Adjust this value to fine-tune.
  const playbackRate = 1.25;
  const numberWords = [
    'egy', 'kettő', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc', 'tíz',
    'tizenegy', 'tizenkettő', 'tizenhárom', 'tizennégy', 'tizenöt', 'tizenhat',
    'tizenhét', 'tizennyolc', 'tizenkilenc', 'húsz', 'huszonegy', 'huszonkettő',
    'huszonhárom', 'huszonnégy', 'huszonöt', 'huszonhat', 'huszonhét', 'huszonnyolc',
    'huszonkilenc', 'harminc', 'harmincegy'
  ];
  const clipsByNumber = new Map();
  let generation = 0;
  let activeAudio = null;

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
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
  }

  function playClips(clips, clipIndex, run, utterance) {
    if (run !== generation) return;
    if (clipIndex >= clips.length) {
      activeAudio = null;
      if (typeof utterance.onend === 'function') utterance.onend();
      return;
    }

    const audio = new Audio(new URL(`${clips[clipIndex]}.mp3`, baseUrl));
    audio.playbackRate = playbackRate;
    activeAudio = audio;
    audio.onended = () => {
      if (run === generation) playClips(clips, clipIndex + 1, run, utterance);
    };
    audio.onerror = () => {
      if (run !== generation) return;
      activeAudio = null;
      if (typeof utterance.onerror === 'function') utterance.onerror({ error: 'audio-playback-failed' });
    };
    audio.play().then(() => {
      if (run === generation && typeof utterance.onstart === 'function' && clipIndex === 0) {
        utterance.onstart();
      }
    }).catch((error) => {
      if (run !== generation) return;
      activeAudio = null;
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
