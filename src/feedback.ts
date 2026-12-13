import type { Lang } from './types';

/** Глобальные переключатели звука и озвучки. Их выставляет хранилище при каждом изменении настроек. */
export const fx = { sound: true, speech: true };

let ctx: AudioContext | null = null;

/** Тихий мягкий звук без резкой атаки (сенсорно-безопасный). */
export function chime(kind: 'ok' | 'soft' = 'ok') {
  if (!fx.sound || typeof window === 'undefined') return;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes = kind === 'ok' ? [523.25, 659.25] : [392];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      const t0 = ctx!.currentTime + i * 0.12;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.06, t0 + 0.05);
      g.gain.linearRampToValueAtTime(0, t0 + 0.45);
      o.connect(g).connect(ctx!.destination);
      o.start(t0);
      o.stop(t0 + 0.5);
    });
  } catch {
    /* звук не обязателен */
  }
}

const voiceFor = (lang: Lang): SpeechSynthesisVoice | undefined => {
  const prefix = lang === 'kk' ? 'kk' : 'ru';
  return window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
};

/** Есть ли на устройстве голос для языка. Без голоса задания показываются только текстом. */
export function hasVoice(lang: Lang): boolean {
  return typeof window !== 'undefined' && !!window.speechSynthesis && !!voiceFor(lang);
}

export function speak(text: string, lang: Lang) {
  if (!fx.speech || typeof window === 'undefined' || !window.speechSynthesis) return;
  const v = voiceFor(lang);
  if (!v) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.9;
  u.pitch = 1.05;
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
}
