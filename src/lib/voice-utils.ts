// ─── Voice Interaction Utilities (Wake Word & Stop Phrase Processing) ───

export const WAKE_WORDS_REGEX =
  /\b((?:hey|hay|hai|hi|hello|oye|oe|ok|a|k|ay|aye|eh|he|ha|yo)\s*(?:vibe|vive|bhai|wipe|wide|five|live|vaib|vyb|r[ou]+a?m+(?:y+|i+|e+|u+i+|ie+|ey+|it)|roam|rome|rohmi|romeo|row\s*me|rohit|roam\s*it)|hero\s*me|hear\s*me\s*roam|heavy|high\s*vibe|r[ou]+a?m+(?:y+|i+|e{2,}|u+i+|ie+|ey+|it)|roam\s*it)\b/i;

export const STOP_PHRASE_REGEX = /\b(that'?s\s*it|that\s*is\s*all|done|plan\s*it|go\s*ahead|that'?s\s*all|wrap\s*it\s*up)\b[.!?,]?\s*$/i;

/**
 * Checks if the spoken transcript contains the hands-free wake word ("Hey Roamy" / "Hey Vibe").
 */
export function matchesWakeWord(text: string): boolean {
  if (!text) return false;
  return WAKE_WORDS_REGEX.test(text);
}

/**
 * Inspects a transcript for a wake word. If found, extracts the trailing command
 * spoken in the same breath (e.g. "Hey Roamy, plan a 2-day trip to Pune").
 * Strips leading wake words and trailing stop phrases.
 */
export function extractWakeCommand(text: string): { hasWake: boolean; command: string } {
  if (!text) return { hasWake: false, command: "" };
  const match = text.match(WAKE_WORDS_REGEX);
  if (!match || match.index === undefined) {
    return { hasWake: false, command: "" };
  }

  // Extract everything after the wake word match
  const afterWake = text.slice(match.index + match[0].length);
  // Remove leading punctuation (commas, colons, dashes, spaces)
  const sanitized = afterWake.replace(/^[\s,;:\-–—]+/, "").trim();

  if (!sanitized) {
    return { hasWake: true, command: "" };
  }

  // Clean any trailing verbal stop phrases (e.g. "that's it")
  const { cleaned } = cleanVoiceTranscript(sanitized);
  return { hasWake: true, command: cleaned || sanitized };
}

/**
 * Detects if a transcript ends with a stop phrase (e.g. "that's it", "done")
 * and strips it so the AI Agent receives the pristine travel instruction.
 */
export function cleanVoiceTranscript(text: string): { cleaned: string; hasStopPhrase: boolean } {
  if (!text) return { cleaned: "", hasStopPhrase: false };
  const trimmed = text.trim();
  const hasStopPhrase = STOP_PHRASE_REGEX.test(trimmed);

  if (!hasStopPhrase) {
    return { cleaned: trimmed, hasStopPhrase: false };
  }

  // Remove the trailing stop phrase and any trailing punctuation
  const cleaned = trimmed.replace(STOP_PHRASE_REGEX, "").trim().replace(/[,.-]+$/, "").trim();
  return { cleaned, hasStopPhrase: true };
}

/**
 * Dispatches an event notifying ambient voice listeners that speech playback has started.
 */
export function notifySpeechStart(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("roam:speech-start"));
  }
}

/**
 * Dispatches an event notifying ambient voice listeners that speech playback has ended.
 */
export function notifySpeechEnd(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("roam:speech-end"));
  }
}

// Global reference for active audio playback to allow instant interruption/barge-in
let activeAudioElement: HTMLAudioElement | null = null;

/**
 * Selects the best natural/warm voice (preferring Indian natural female voices like Neerja, Heera, Swara, Zira, Google)
 * instead of the OS default robotic male voice ("default dude").
 */
export function pickBestVoice(lang = "en-IN"): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // 1. High-priority warm natural & Indian voices
  const preferred = [
    "Neerja", "Heera", "Swara", "Aarohi", "Geeta", "Kavya",
    "Google UK English Female", "Google English (India)", "Google हिन्दी", "Google UK English",
    "Aria", "Jenny", "Zira", "Natasha"
  ];
  for (const name of preferred) {
    const v = voices.find((x) => x.name.toLowerCase().includes(name.toLowerCase()));
    if (v) return v;
  }

  // 2. Language match with natural / female indicator
  const langPrefix = lang.toLowerCase().slice(0, 2);
  const langFemale = voices.find(
    (x) => x.lang.toLowerCase().startsWith(langPrefix) &&
           (x.name.toLowerCase().includes("female") || x.name.toLowerCase().includes("natural"))
  );
  if (langFemale) return langFemale;

  // 3. Any voice matching language code (e.g. en-IN or hi-IN)
  const langMatch = voices.find((x) => x.lang.toLowerCase().includes(lang.toLowerCase().replace("_", "-")));
  if (langMatch) return langMatch;

  // 4. Any female/natural voice across all languages
  const anyFemale = voices.find((x) => /female|natural/i.test(x.name));
  if (anyFemale) return anyFemale;

  // 5. Avoid robotic Microsoft David / default male OS voices if another option exists
  const notDavid = voices.find((x) => !/david|george|mark|richard/i.test(x.name));
  if (notDavid) return notDavid;

  return voices[0] || null;
}

function fallbackBrowserSpeak(text: string, lang = "en-IN"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  notifySpeechStart();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const v = pickBestVoice(lang);
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  u.onend = () => notifySpeechEnd();
  u.onerror = () => notifySpeechEnd();
  speechSynthesis.speak(u);
}

/**
 * Plays speech using Studio-Grade Neural TTS (Neerja / Swara / Aarohi) with graceful
 * fallback to browser speech synthesis. Coordinates mic pausing/re-arming.
 */
export function speakWithCoordination(text: string, lang = "en-IN"): void {
  if (typeof window === "undefined" || !text.trim()) return;
  interruptAllSpeech();
  notifySpeechStart();

  const langCode = lang.startsWith("hi") ? "hi" : lang.startsWith("mr") ? "mr" : "en";
  fetch("/api/voice/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang: langCode }),
  })
    .then((res) => {
      if (!res.ok) throw new Error("TTS failed");
      return res.blob();
    })
    .then((blob) => {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      activeAudioElement = audio;
      audio.onended = () => {
        activeAudioElement = null;
        URL.revokeObjectURL(url);
        notifySpeechEnd();
      };
      audio.onerror = () => {
        activeAudioElement = null;
        URL.revokeObjectURL(url);
        fallbackBrowserSpeak(text, lang);
      };
      return audio.play();
    })
    .catch(() => {
      fallbackBrowserSpeak(text, lang);
    });
}

/**
 * Dispatches an event notifying all speech synthesizers and audio players to immediately stop.
 */
export function interruptAllSpeech(): void {
  if (typeof window !== "undefined") {
    if (activeAudioElement) {
      try {
        activeAudioElement.pause();
        activeAudioElement.currentTime = 0;
      } catch {}
      activeAudioElement = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    window.dispatchEvent(new CustomEvent("roam:speech-interrupt"));
    window.dispatchEvent(new CustomEvent("roam:speech-end"));
  }
}
