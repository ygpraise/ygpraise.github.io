/** 연필 스케치: 흑백 → 블러 → color dodge(원본 / 블러) → 진하기 보정 */
export function sketch({ data, width, height }: { data: Uint8ClampedArray; width: number; height: number }) {
  const gray = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++)
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];

  const radius = Math.max(2, Math.round(Math.max(width, height) / 90));
  const blur = boxBlur(boxBlur(gray, width, height, radius), width, height, radius);

  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < gray.length; i++) {
    const dodge = blur[i] < 1 ? 1 : Math.min(1, gray[i] / blur[i]);
    // 선은 진하게, 어두운 면에는 옅은 연필 음영을 남긴다
    const value = 255 * Math.pow(dodge, 2.4) * (0.88 + (0.12 * gray[i]) / 255);
    out.set([value, value, value, 255], i * 4);
  }
  return out;
}

function boxBlur(src: Float32Array, width: number, height: number, r: number) {
  const pass = (input: Float32Array, length: number, lines: number, step: number, lineStep: number) => {
    const out = new Float32Array(input.length);
    for (let line = 0; line < lines; line++) {
      const at = (i: number) => input[line * lineStep + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        out[line * lineStep + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
    return out;
  };
  return pass(pass(src, width, height, 1, width), height, width, width, 1);
}
