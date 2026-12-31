const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function createSound() {
  let audio = null;
  let on = true;
  let last = 0;

  function knock(frequency, volume, length) {
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = 'triangle';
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
    land(progress) {
      if (!on || audio?.state !== 'running' || audio.currentTime - last < 0.05) return;
      last = audio.currentTime;
      knock(196 * 2 ** (NOTES[Math.floor(progress * (NOTES.length - 1))] / 12), 0.045, 0.12);
    },
    punch() {
      if (!on || audio?.state !== 'running') return;
      knock(98, 0.16, 0.3);
      knock(147, 0.09, 0.35);
    },
  };
}
