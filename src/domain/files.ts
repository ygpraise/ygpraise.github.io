export const MAX_BYTES = 50 * 1024 * 1024;
export type FileKind = 'video' | 'audio' | 'image';
type FileLike = { name: string; type: string; size: number };

const TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
};
const ALLOWED: Record<FileKind, RegExp> = {
  video: /^video\/(mp4|quicktime|webm)$/,
  audio: /^audio\//,
  image: /^image\/(jpeg|png|webp|heic|heif)$/,
};
const NAMES: Record<FileKind, string> = { video: '영상(mp4, mov, webm)', audio: '음원', image: '사진(jpg, png, webp)' };

const nameExtension = (name: string) => name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
export const mimeOf = (f: { name: string; type: string }) => f.type || TYPES[nameExtension(f.name) ?? ''] || '';
export const extensionOf = (f: { name: string; type: string }) =>
  nameExtension(f.name) ?? Object.keys(TYPES).find((k) => TYPES[k] === f.type) ?? 'bin';

/** 문제가 없으면 null, 있으면 사용자에게 보여줄 메시지 */
export function validateFile(file: FileLike, kind: FileKind): string | null {
  if (file.size === 0) return '빈 파일은 올릴 수 없어요.';
  if (!ALLOWED[kind].test(mimeOf(file))) return `${NAMES[kind]} 파일만 올릴 수 있어요.`;
  // 사진은 올리기 전에 줄이므로 원본 크기를 제한하지 않는다
  if (kind !== 'image' && file.size > MAX_BYTES)
    return '파일이 50MB를 넘어요. 영상은 유튜브(일부 공개) 링크를 사용해 주세요.';
  return null;
}

export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
