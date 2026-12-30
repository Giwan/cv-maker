import { hasMessage, isPresent } from "../guards.ts";
import { voiceForLocale } from "../read-aloud.ts";
import type { Locale } from "../types/locale.ts";
import type { ReadAloud } from "../types/ui/read-aloud.ts";

const speechEndListeners = new Set<() => void>();

function speechEngine(): SpeechSynthesis | undefined {
  return globalThis.speechSynthesis;
}

function utteranceConstructor(): typeof SpeechSynthesisUtterance | undefined {
  return globalThis.SpeechSynthesisUtterance;
}

export function speechSupported(): boolean {
  return isPresent(speechEngine()) && isPresent(utteranceConstructor());
}

export function speechActive(): boolean {
  const synth = speechEngine();
  return isPresent(synth) && (synth.speaking || synth.pending);
}

export function onSpeechEnd(listener: () => void): () => void {
  speechEndListeners.add(listener);
  return () => {
    speechEndListeners.delete(listener);
  };
}

function notifySpeechEnd(): void {
  for (const listener of speechEndListeners) listener();
}

export function speakReadAloud(text: string, lang: Locale): void {
  const synth = speechEngine();
  const Utterance = utteranceConstructor();
  if (!isPresent(synth) || !isPresent(Utterance)) return;
  synth.cancel();
  const utterance = new Utterance(text);
  utterance.lang = lang;
  const voice = voiceForLocale(lang, synth.getVoices());
  if (isPresent(voice)) utterance.voice = voice;
  utterance.onend = notifySpeechEnd;
  synth.speak(utterance);
}

export function stopSpeaking(): void {
  speechEngine()?.cancel();
}

export function readAloudFor(lang: Locale): ReadAloud {
  return {
    speak: (utterance) => {
      if (hasMessage(utterance)) speakReadAloud(utterance, lang);
    },
  };
}
