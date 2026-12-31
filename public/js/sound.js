const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function createSound() {
  let audio = null;
  let on = true;

  function knock(frequency, volume, length, shape = 'triangle', delay = 0) {
    const now = audio.currentTime + delay;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = shape;
    tone.frequency.setValueAtTime(frequency * 1.5, now);
    tone.frequency.exponentialRampToValueAtTime(frequency, now + 0.03);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + length);
  }

  return {
    wake() {
      if (!audio && window.AudioContext) audio = new AudioContext();
      audio?.resume();
    },
    toggle() { on = !on; return on; },
    blip(pitch) {
      if (!on || audio?.state !== 'running') return;
      knock(150 + pitch * 90, 0.05, 0.07, 'square');
    },
    build() {
      if (!on || audio?.state !== 'running') return;
      for (let i = 0; i < 14; i++) knock(196 * 2 ** (NOTES[Math.floor(i / 14 * NOTES.length)] / 12), 0.03, 0.14, 'triangle', 0.25 + i * 0.085);
    },
    punch() {
      if (!on || audio?.state !== 'running') return;
      knock(98, 0.16, 0.3);
      knock(147, 0.09, 0.35);
    },
  };
}
