/**
 * Offline Google reCAPTCHA audio-challenge generator.
 *
 * Real reCAPTCHA audio is a spoken-digit MP3. We can't synthesize speech
 * offline, so we generate a real playable/downloadable WAV where every digit
 * is encoded as a DTMF dual-tone — the same encoding telephone networks use.
 * It is deterministic, decodable, and needs no network or asset files.
 *
 * Returned as a `data:audio/wav;base64,...` URL usable by both an <audio>
 * element and an <a download> link (the real `#audio-source` behaviour).
 */

const DTMF: Record<string, [number, number]> = {
  "0": [941, 1336],
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
};

function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // format = PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** Generate a base64 WAV data URL where each digit is a DTMF tone pair. */
export function generateRecaptchaAudio(digits: string): string {
  const sampleRate = 8000;
  const toneMs = 350;
  const gapMs = 130;
  const leadMs = 120;
  const tailMs = 220;
  const totalMs = leadMs + digits.length * (toneMs + gapMs) + tailMs;
  const totalSamples = Math.floor((sampleRate * totalMs) / 1000);
  const samples = new Float32Array(totalSamples);

  const fadeSamples = Math.floor(0.008 * sampleRate);
  let cursorMs = leadMs;

  for (const ch of digits) {
    const pair = DTMF[ch];
    if (!pair) continue;
    const toneSamples = Math.floor((sampleRate * toneMs) / 1000);
    const start = Math.floor((sampleRate * cursorMs) / 1000);
    for (let i = 0; i < toneSamples; i++) {
      const idx = start + i;
      if (idx >= samples.length) break;
      const t = i / sampleRate;
      let env = 1;
      if (i < fadeSamples) env = i / fadeSamples;
      else if (i > toneSamples - fadeSamples) env = (toneSamples - i) / fadeSamples;
      samples[idx] =
        0.28 *
        env *
        (Math.sin(2 * Math.PI * pair[0] * t) + Math.sin(2 * Math.PI * pair[1] * t));
    }
    cursorMs += toneMs + gapMs;
  }

  return "data:audio/wav;base64," + toBase64(encodeWav(samples, sampleRate));
}

/** A random spoken-style digit string, the answer to the audio challenge. */
export function randomAudioAnswer(length = 5): string {
  let out = "";
  for (let i = 0; i < length; i++) out += Math.floor(Math.random() * 10);
  return out;
}

/* ═══════════════ Text-to-speech playback (Web Speech API) ═══════════════ */

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Speak a digit string out loud using the browser's built-in TTS voices.
 * Digits are spaced ("4 7 1 2 9") so each one is clearly articulated, exactly
 * like the real reCAPTCHA audio challenge reads them out.
 *
 * Returns false when speech synthesis is unavailable so callers can fall back
 * to the generated WAV player.
 */
export function speakDigits(digits: string, onEnd?: () => void): boolean {
  if (!speechSupported()) return false;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(digits.split("").join(" "));

  // Prefer an English voice so "0" reads as "zero", not "oh".
  const voices = window.speechSynthesis.getVoices();
  const english =
    voices.find((v) => /en[-_]US/i.test(v.lang) && /female|samantha|zira|google us/i.test(v.name)) ||
    voices.find((v) => /en[-_]US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang));
  if (english) utterance.voice = english;

  utterance.lang = english?.lang ?? "en-US";
  utterance.rate = 0.82;
  utterance.pitch = 1;
  utterance.volume = 1;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  // Some browsers populate voices asynchronously; the first call can be empty.
  // Re-dispatch once voices arrive so playback is never silent.
  if (!voices.length) {
    let spoken = false;
    const speakOnce = () => {
      if (spoken) return;
      spoken = true;
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.speak(utterance);
    };
    window.speechSynthesis.onvoiceschanged = () => {
      const later = window.speechSynthesis.getVoices();
      const v = later.find((x) => /en[-_]US/i.test(x.lang)) ?? later[0];
      if (v) utterance.voice = v;
      speakOnce();
    };
    // fallback if onvoiceschanged never fires
    window.setTimeout(speakOnce, 200);
    return true;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}
