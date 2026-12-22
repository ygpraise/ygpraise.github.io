const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25];
const RATE = 8000;

/** 데모용 합성 멜로디(WAV). 저작권 있는 음원 없이 재생 화면을 시험한다. */
export function wavBlob(seed: number, notes = 24, noteSeconds = 0.5): Blob {
  const perNote = RATE * noteSeconds;
  const samples = notes * perNote;
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples * 2, true);

  let r = seed * 7919 + 13;
  for (let n = 0; n < notes; n++) {
    r = (r * 9301 + 49297) % 233280;
    const hz = SCALE[Math.floor((r / 233280) * SCALE.length)];
    for (let i = 0; i < perNote; i++) {
      const envelope = Math.min(1, i / 200) * (1 - i / perNote);
      view.setInt16(44 + (n * perNote + i) * 2, Math.sin((2 * Math.PI * hz * i) / RATE) * envelope * 9000, true);
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}
