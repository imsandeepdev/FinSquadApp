/** Read aloud with the phone's own voice (native module `Speech`): the text never leaves the phone. */
import { NativeModules } from 'react-native';

type SpeechModule = { speak: (text: string, language: string) => Promise<boolean>; stop: () => void };
const native = (): SpeechModule | undefined => NativeModules.Speech;

const VOICE: Record<string, string> = { en: 'en-IN', hi: 'hi-IN' };

/**
 * Resolves true when the text was read to its end, false when it was stopped. Rejects with a message to show when the phone
 * has no voice for the language: the officer then reads it out himself.
 */
export const speak = async (text: string, language: string): Promise<boolean> => {
  const speech = native();
  if (!speech) throw new Error('Reading aloud is not in this build. Read the text out yourself.');
  try {
    return await speech.speak(text, VOICE[language] ?? language);
  } catch {
    throw new Error(`This phone has no ${language === 'hi' ? 'Hindi' : 'English'} voice. Read the text out yourself.`);
  }
};

export const stopSpeaking = () => native()?.stop();
