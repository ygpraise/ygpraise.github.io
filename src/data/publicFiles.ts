/** public/ 아래 파일은 공개 인트로 사진. 나머지는 모두 비공개다. */
export const PUBLIC_FOLDER = 'public';
export const isPublicFile = (path: string) => path.startsWith(`${PUBLIC_FOLDER}/`);
