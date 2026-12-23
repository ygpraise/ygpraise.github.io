import { useEffect, useMemo } from 'react';
import type { NoticePhoto } from '../../domain/types';

interface Props {
  saved: NoticePhoto[];
  added: Blob[];
  disabled: boolean;
  onRemoveSaved: (path: string) => void;
  onRemoveAdded: (index: number) => void;
}

/** 공지에 붙을 이미지 미리보기. 빼기는 "공지 저장"을 눌러야 반영된다. */
export function NoticeImages({ saved, added, disabled, onRemoveSaved, onRemoveAdded }: Props) {
  const previews = useMemo(() => added.map((blob) => URL.createObjectURL(blob)), [added]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  const items = [
    ...saved.map((p) => ({ key: p.path, url: p.url, remove: () => onRemoveSaved(p.path) })),
    ...previews.map((url, i) => ({ key: url, url, remove: () => onRemoveAdded(i) })),
  ];
  if (!items.length) return null;
  return (
    <div className="grid">
      {items.map((item, i) => (
        <figure key={item.key}>
          <img src={item.url} alt={`사진 ${i + 1}`} />
          <button type="button" className="btn small" disabled={disabled} onClick={item.remove}>
            빼기
          </button>
        </figure>
      ))}
    </div>
  );
}
