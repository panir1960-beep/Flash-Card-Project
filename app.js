/* Flashcard PWA – tap to speak, swipe to navigate */
(() => {
  const cardEl = document.getElementById('card');
  const wordEl = document.getElementById('word');
  const hintEl = document.getElementById('hint');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const speakBtn = document.getElementById('speakBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const dlg = document.getElementById('settingsDialog');
  const voiceSelect = document.getElementById('voiceSelect');
  const shuffleToggle = document.getElementById('shuffleToggle');
  const loopToggle = document.getElementById('loopToggle');
  const listSelect = document.getElementById('listSelect');
  const customList = document.getElementById('customList');
  const resetProgress = document.getElementById('resetProgress');
  const saveSettings = document.getElementById('saveSettings');
  const countEl = document.getElementById('count');
  const totalEl = document.getElementById('total');

  const STORAGE_KEY = 'pj_flashcards_v1';

  let state = {
    index: 0,
    order: [],
    words: window.WORD_LISTS.ladybird_sample.slice(),
    voiceURI: null,
    shuffle: false,
    loop: true
  };

  // Load stored state
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) Object.assign(state, saved);
  } catch(e){}

  // Build order (respecting shuffle)
  function buildOrder() {
    state.order = Array.from(state.words.keys());
    if (state.shuffle) {
      for (let i = state.order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [state.order[i], state.order[j]] = [state.order[j], state.order[i]];
      }
    }
    totalEl.textContent = state.words.length;
    clampIndex();
  }

  function clampIndex() {
    if (state.index >= state.order.length) state.index = state.loop ? 0 : state.order.length - 1;
    if (state.index < 0) state.index = state.loop ? state.order.length - 1 : 0;
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      index: state.index,
      order: state.order,
      words: state.words,
      voiceURI: state.voiceURI,
      shuffle: state.shuffle,
      loop: state.loop
    }));
  }

  function currentWord() { return state.words[state.order[state.index]]; }

  function render() {
    const w = currentWord();
    wordEl.textContent = (w || '').toUpperCase();
    countEl.textContent = (state.index + 1);
    persist();
  }

  // Speech
  let voices = [];
  function populateVoices() {
    voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'));
    voiceSelect.innerHTML = '';
    voices.forEach(v => {
      const option = document.createElement('option');
      option.value = v.voiceURI;
      option.textContent = `${v.name} (${v.lang})` + (v.localService ? ' • on-device' : '');
      voiceSelect.appendChild(option);
    });
    if (state.voiceURI) voiceSelect.value = state.voiceURI;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = populateVoices;
    populateVoices();
  } else {
    hintEl.textContent = "Text‑to‑speech not supported on this device";
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const chosen = voices.find(v => v.voiceURI === state.voiceURI);
    if (chosen) utter.voice = chosen;
    utter.rate = 0.95; // a bit slower for kids
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  }

  // Gestures
  let startX = 0, startY = 0, startT = 0, moved = false;
  const SWIPE_THRESHOLD = 50;
  cardEl.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    startX = t.clientX; startY = t.clientY; startT = Date.now(); moved = false;
  }, {passive:true});
  cardEl.addEventListener('touchmove', e => { moved = true; }, {passive:true});
  cardEl.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const dt = Date.now() - startT;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_THRESHOLD) {
      if (dx < 0) next(); else prev();
      return;
    }
    // Tap
    if (!moved || dt < 300) speak(currentWord());
  });

  // Clicks (fallback)
  cardEl.addEventListener('click', () => speak(currentWord()));
  prevBtn.addEventListener('click', () => prev());
  nextBtn.addEventListener('click', () => next());
  speakBtn.addEventListener('click', () => speak(currentWord()));

  function next() { state.index++; clampIndex(); render(); }
  function prev() { state.index--; clampIndex(); render(); }

  // Settings
  settingsBtn.addEventListener('click', () => dlg.showModal());
  resetProgress.addEventListener('click', () => { state.index = 0; render(); });
  saveSettings.addEventListener('click', (e) => {
    e.preventDefault();
    state.shuffle = !!shuffleToggle.checked;
    state.loop = !!loopToggle.checked;
    state.voiceURI = voiceSelect.value || null;
    if (listSelect.value === 'custom') {
      const lines = customList.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      if (lines.length > 0) state.words = lines.slice(0, 100);
    } else {
      state.words = (window.WORD_LISTS.ladybird_sample || []).slice();
    }
    buildOrder();
    dlg.close();
    render();
  });

  // Initialize settings UI
  function initSettingsUI() {
    shuffleToggle.checked = state.shuffle;
    loopToggle.checked = state.loop;
    if (state.voiceURI) voiceSelect.value = state.voiceURI;
  }

  // Build initial
  if (!state.order || state.order.length !== state.words.length) buildOrder();
  initSettingsUI();
  render();

  // PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js');
    });
  }
})();