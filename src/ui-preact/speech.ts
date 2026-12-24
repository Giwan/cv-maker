import { hasMessage, isPresent } from "../guards.ts";
import { voiceForLocale } from "../read-aloud.ts";
import type { Locale } from "../types/locale.ts";
import type { ReadAloud } from "../types/ui/read-aloud.ts";

function speechEngine(): SpeechSynthesis | undefined {
  return globalThis.speechSynthesis;
}

function utteranceConstructor(): typeof SpeechSynthesisUtterance | undefined {
  return globalThis.SpeechSynthesisUtterance;
}

export function speechSupported(): boolean {
  return isPresent(speechEngine()) && isPresent(utteranceConstructor());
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
