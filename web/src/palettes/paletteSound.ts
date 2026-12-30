const TONES = [
  { hertz: 1250, start: 0, seconds: 0.06 },
  { hertz: 1870, start: 0.07, seconds: 0.09 },
];
const VOLUME = 0.08;
const FADE_SECONDS = 0.008;

let context: AudioContext | undefined;

export function playPaletteSound() {
  context ??= new AudioContext();
  scheduleTones(context);
}

function scheduleTones(audio: AudioContext) {
  for (const { hertz, start, seconds } of TONES) {
    const from = audio.currentTime + start;
    const until = from + seconds;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = hertz;
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(VOLUME, from + FADE_SECONDS);
    volume.gain.setValueAtTime(VOLUME, until - FADE_SECONDS);
    volume.gain.linearRampToValueAtTime(0, until);
    tone.connect(volume).connect(audio.destination);
    tone.start(from);
    tone.stop(until);
  }
}
