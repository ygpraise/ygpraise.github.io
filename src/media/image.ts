import { fitWithin } from '../domain/files';
import { sketch } from '../domain/sketch';

async function draw(file: Blob, max: number) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('이 사진 형식은 열 수 없어요. jpg나 png로 올려 주세요.');
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return { canvas, context };
}

const toJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('사진을 변환하지 못했어요.'))), 'image/jpeg', 0.82),
  );

/** 올리기 전 축소. 다시 인코딩하면서 촬영 위치 같은 EXIF 정보도 사라진다. */
export async function resizeImage(file: Blob, max = 1600) {
  return toJpeg((await draw(file, max)).canvas);
}

export async function sketchImage(file: Blob, max = 900) {
  const { canvas, context } = await draw(file, max);
  const source = context.getImageData(0, 0, canvas.width, canvas.height);
  context.putImageData(new ImageData(sketch(source), canvas.width, canvas.height), 0, 0);
  return toJpeg(canvas);
}
