export interface Sermon {
  sunday: string;
  title: string;
  youtube_id: string | null;
  video_path: string | null;
  created_at: string;
  url?: string;
}
export interface Chant {
  id: string;
  sunday: string;
  title: string;
  youtube_id: string | null;
  video_path: string | null;
  created_at: string;
  url?: string;
}
export interface Song {
  id: string;
  sunday: string;
  title: string;
  position: number;
  path: string;
  duration: number;
  created_at: string;
  url?: string;
}
export interface Photo {
  id: string;
  sunday: string;
  path: string;
  created_at: string;
  url?: string;
}
export interface Notice {
  id: string;
  day: string;
  title: string;
  body: string;
  created_at: string;
  photos?: NoticePhoto[];
}
export interface NoticePhoto {
  id: string;
  notice_id: string;
  path: string;
  created_at: string;
  url?: string;
}
export interface IntroPhoto {
  id: string;
  path: string;
  position: number;
  created_at: string;
  url?: string;
}
export interface Family {
  id: string;
  code: string;
  label: string;
  revoked: boolean;
  created_at: string;
}
export interface Content {
  chants: Chant[];
  /** 서버에 아직 첸트 테이블이 없다 (schema.sql 재실행 필요) */
  chantsMissing?: boolean;
  noticeImagesMissing?: boolean;
  sermons: Sermon[];
  songs: Song[];
  photos: Photo[];
  notices: Notice[];
}
