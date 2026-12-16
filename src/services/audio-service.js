/**
 * KANJI QUEST — Unified Audio / TTS Service
 * - Strips <rt> furigana tags before speaking (fixes legacy DocThanhTieng double-reading bug)
 * - Chunks long Japanese passages against Chrome ~15s SpeechSynthesis cutoff
 * - Handles asynchronous voiceschanged voice loading
 * - Respects global mute and playback speed (0.75x / 1.0x)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.AudioService = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function stripHtmlAndRuby(input) {
    return String(input || '')
      .replace(/<rt[^>]*>.*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>.*?<\/rp>/gi, '')
      .replace(/<(?:br\s*\/?|\/p|\/div)>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/[～~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function chunkJapaneseText(text, maxLen = 110) {
    const clean = stripHtmlAndRuby(text);
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];

    const sentences = clean.split(/(?<=[。！？!?])/);
    const chunks = [];
    let current = '';
    for (const s of sentences) {
      if ((current + s).length <= maxLen) {
        current += s;
      } else {
        if (current.trim()) chunks.push(current.trim());
        current = s;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  }

  function createAudioService() {
    let muted = false;
    let voices = [];
    let activeRunId = 0;

    function refreshVoices() {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        voices = window.speechSynthesis.getVoices() || [];
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      }
    }

    function pickVoice(langPrefix) {
      refreshVoices();
      const lower = String(langPrefix || 'ja').toLowerCase();
      if (lower.startsWith('ja')) {
        return (
          voices.find(v => /otoya|kyoko/i.test(v.name) && v.lang.toLowerCase().startsWith('ja')) ||
          voices.find(v => v.lang.toLowerCase().startsWith('ja')) ||
          null
        );
      }
      return voices.find(v => v.lang.toLowerCase().startsWith(lower)) || null;
    }

    function isSupported() {
      return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    }

    function stop() {
      activeRunId++;
      if (isSupported()) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    }

    function speakJapanese(rawText, options = {}) {
      if (muted || !isSupported()) return false;
      const chunks = chunkJapaneseText(rawText);
      if (chunks.length === 0) return false;

      stop();
      const myRun = activeRunId;
      const rate = Number(options.rate) || 0.88;
      const voice = pickVoice('ja');

      const speakAt = (idx) => {
        if (myRun !== activeRunId || idx >= chunks.length) {
          if (typeof options.onEnd === 'function' && myRun === activeRunId) options.onEnd();
          return;
        }
        const utt = new SpeechSynthesisUtterance(chunks[idx]);
        utt.lang = 'ja-JP';
        utt.rate = rate;
        if (voice) utt.voice = voice;
        utt.onend = () => speakAt(idx + 1);
        utt.onerror = () => speakAt(idx + 1);
        window.speechSynthesis.speak(utt);
      };

      speakAt(0);
      return true;
    }

    return {
      stripHtmlAndRuby,
      chunkJapaneseText,
      isSupported,
      setMuted: v => { muted = Boolean(v); if (muted) stop(); },
      isMuted: () => muted,
      stop,
      speakJapanese
    };
  }

  return {
    stripHtmlAndRuby,
    chunkJapaneseText,
    createAudioService
  };
});
