/*
 * eSpeak NG browser speech adapter.
 * eSpeak NG and its browser port are GPL-3.0-or-later.
 * The library/data are loaded from a pinned jsDelivr GitHub revision.
 */
(function () {
  const base = 'https://cdn.jsdelivr.net/gh/pettarin/espeakng.js-cdn@c023eaca5609b4523613f674d0ee67bd761502f1/js/';
  const nativeSpeak = window.speechSynthesis && window.speechSynthesis.speak.bind(window.speechSynthesis);
  const nativeCancel = window.speechSynthesis && window.speechSynthesis.cancel.bind(window.speechSynthesis);
  const synthesis = window.speechSynthesis;
  const NativeUtterance = window.SpeechSynthesisUtterance;
  const hungarianNumbers = [
    'egy', 'kettő', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc', 'tíz',
    'tizenegy', 'tizenkettő', 'tizenhárom', 'tizennégy', 'tizenöt', 'tizenhat',
    'tizenhét', 'tizennyolc', 'tizenkilenc', 'húsz', 'huszonegy', 'huszonkettő',
    'huszonhárom', 'huszonnégy', 'huszonöt', 'huszonhat', 'huszonhét', 'huszonnyolc',
    'huszonkilenc', 'harminc', 'harmincegy'
  ];

  if (!synthesis || !NativeUtterance || !window.Worker || !window.AudioContext) return;

  let engine = null;
  let engineReady = false;
  let engineFailed = false;
  let audioContext = null;
  let activeSource = null;
  let activeUtterance = null;
  let queue = [];
  let generation = 0;

  function normalizeHungarianNumber(utterance) {
    if (!utterance || !String(utterance.lang || '').toLowerCase().startsWith('hu')) return;
    const spoken = String(utterance.text || '').trim().toLocaleLowerCase('hu-HU');
    const index = hungarianNumbers.indexOf(spoken);
    // The game currently indexes its one-based count directly into a zero-based
    // word list. Shift the spoken word back one so 1 is “egy”, not “kettő”.
    if (index > 0) utterance.text = hungarianNumbers[index - 1];
  }

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load eSpeak NG JavaScript'));
      document.head.append(script);
    });
  }

  function failEngine(error) {
    console.warn('eSpeak NG could not start; using the browser voice if available.', error);
    engineFailed = true;
    const pending = queue;
    queue = [];
    for (const utterance of pending) nativeSpeak(utterance);
  }

  function initializeEngine() {
    loadScript(base + 'espeakng.js').then(() => new Promise((resolve, reject) => {
      if (typeof window.eSpeakNG !== 'function') {
        reject(new Error('eSpeak NG constructor is unavailable'));
        return;
      }

      const bootstrap = `var Module={locateFile:function(file){return ${JSON.stringify(base)}+file;}};importScripts(${JSON.stringify(base + 'espeakng.worker.js')});`;
      const workerUrl = URL.createObjectURL(new Blob([bootstrap], { type: 'text/javascript' }));
      try {
        engine = new window.eSpeakNG(workerUrl, resolve);
      } catch (error) {
        URL.revokeObjectURL(workerUrl);
        reject(error);
      }
    })).then(() => {
      engine.list_voices((voices) => {
        const hungarian = voices.find((voice) =>
          voice.identifier === 'hu' ||
          (voice.languages || []).some((language) => /\bhu\b|hungarian/i.test(`${language.name || ''} ${language.code || ''}`))
        );
        if (!hungarian) {
          failEngine(new Error('The Hungarian eSpeak NG voice was not found'));
          return;
        }
        engine.set_voice(hungarian.identifier);
        engine.set_pitch(99);
        engine.set_rate(99);
        engineReady = true;
        processQueue();
      });
    }).catch(failEngine);
  }

  function finishUtterance(utterance, callbackName) {
    if (utterance && typeof utterance[callbackName] === 'function') {
      utterance[callbackName]({ error: callbackName === 'onerror' ? 'synthesis-failed' : undefined });
    }
  }

  function speakWithEngine(utterance, run) {
    const chunks = [];
    try {
      engine.synthesize(String(utterance.text || ''), (samples) => {
        if (run !== generation) return;
        if (samples) {
          chunks.push(new Float32Array(samples));
          return;
        }

        const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
        if (!totalLength) {
          finishUtterance(utterance, 'onerror');
          activeUtterance = null;
          processQueue();
          return;
        }

        const context = audioContext || (audioContext = new AudioContext());
        context.resume().then(() => {
          if (run !== generation) return;
          const audio = context.createBuffer(1, totalLength, 22050);
          const channel = audio.getChannelData(0);
          let offset = 0;
          for (const chunk of chunks) {
            channel.set(chunk, offset);
            offset += chunk.length;
          }

          const source = context.createBufferSource();
          source.buffer = audio;

          // A modest pitch lift keeps the voice bright without making it
          // unnaturally fast or distorting the spoken counting sequence.
          source.playbackRate.value = 1.55;

          const filter = context.createBiquadFilter();
          filter.type = 'highshelf';
          filter.frequency.value = 900;
          filter.gain.value = 4;

          source.connect(filter);
          filter.connect(context.destination);
          activeSource = source;
          source.onended = () => {
            if (run !== generation) return;
            activeSource = null;
            activeUtterance = null;
            finishUtterance(utterance, 'onend');
            processQueue();
          };
          finishUtterance(utterance, 'onstart');
          source.start();
        }).catch(() => {
          if (run !== generation) return;
          activeUtterance = null;
          finishUtterance(utterance, 'onerror');
          processQueue();
        });
      });
    } catch (error) {
      console.warn('eSpeak NG synthesis failed.', error);
      activeUtterance = null;
      finishUtterance(utterance, 'onerror');
      processQueue();
    }
  }

  function processQueue() {
    if (!queue.length || activeUtterance) return;
    if (engineFailed) {
      for (const utterance of queue.splice(0)) nativeSpeak(utterance);
      return;
    }
    if (!engineReady) return;
    const utterance = queue.shift();
    activeUtterance = utterance;
    speakWithEngine(utterance, generation);
  }

  try {
    synthesis.speak = function (utterance) {
      normalizeHungarianNumber(utterance);
      if (!utterance || !String(utterance.lang || '').toLowerCase().startsWith('hu')) {
        return nativeSpeak(utterance);
      }
      if (engineFailed) return nativeSpeak(utterance);
      queue.push(utterance);
      processQueue();
    };

    synthesis.cancel = function () {
      generation++;
      queue = [];
      activeUtterance = null;
      if (activeSource) {
        activeSource.onended = null;
        try { activeSource.stop(); } catch (_) { /* Already stopped. */ }
        activeSource = null;
      }
      if (nativeCancel) nativeCancel();
    };
  } catch (error) {
    console.warn('Could not install the eSpeak NG speech adapter.', error);
    return;
  }

  initializeEngine();
})();
