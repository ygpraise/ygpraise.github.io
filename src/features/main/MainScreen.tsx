import { useEffect, useMemo, useState } from 'react';
import { today, toSunday } from '../../domain/dates';
import { isNewNotice } from '../../domain/notices';
import type { Content, Song } from '../../domain/types';
import { buildWeeks, featuredWeek } from '../../domain/weeks';
import { usePlayer } from '../../player/PlayerContext';
import { FullPlayer, KidMode, MiniPlayer } from '../../player/PlayerViews';
import { DemoBadge, Empty, ErrorText, Heading, Icon } from '../../ui/components';
import { Archive, type ArchiveView } from './Archive';
import { NoticeCard } from './shared';
import { WeekView } from './WeekView';

const SEEN = 'praise:notice-seen';
const TABS = ['이번 주', '전체 주차', '공지'] as const;

interface Props {
  content: Content;
  error: string;
  onReload: () => void;
  onLogout: () => void;
}

export function MainScreen({ content, error, onReload, onLogout }: Props) {
  const player = usePlayer();
  const [tab, setTab] = useState<(typeof TABS)[number]>('이번 주');
  const [view, setView] = useState<ArchiveView>('week');
  const [opened, setOpened] = useState<string>();
  const [overlay, setOverlay] = useState<'player' | 'kid'>();
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN) ?? '');
  // 공지 탭을 보는 동안에는 "새 공지" 표시를 유지하고, 벗어날 때 읽음 처리한다
  const newest = content.notices.reduce((max, n) => (n.created_at > max ? n.created_at : max), '');
  useEffect(() => {
    if (tab === '공지') localStorage.setItem(SEEN, newest);
  }, [tab, newest]);

  const { sync } = player;
  useEffect(() => sync(content.songs), [sync, content.songs]);

  const weeks = useMemo(() => buildWeeks(content), [content]);
  const featured = featuredWeek(weeks, today());
  const detail = weeks.find((w) => w.sunday === opened);
  const fresh = content.notices.filter((n) => isNewNotice(n, seen, today()));

  const go = (next: (typeof TABS)[number]) => {
    if (tab === '공지') setSeen(newest);
    setTab(next);
    setOpened(undefined);
    scrollTo(0, 0);
  };
  const startKid = (songs?: Song[]) => {
    if (songs) player.play(songs, 0, true);
    else player.setLoop(true);
    setOverlay('kid');
  };
  const closeKid = () => {
    player.setLoop(false);
    setOverlay(undefined);
  };
  const open = (sunday: string) => {
    setOpened(sunday);
    scrollTo(0, 0);
  };
  const recent = featured && featured.sunday >= toSunday(today());

  return (
    <>
      <main className="screen page" key={`${tab}${opened ?? ''}`}>
        <div className="topbar">
          {detail ? (
            <button className="back" onClick={() => setOpened(undefined)}>
              <Icon name="left" /> 뒤로
            </button>
          ) : (
            <span className="brand">유치부 찬양반</span>
          )}
          <button className="link subtle" onClick={onLogout}>
            로그아웃
          </button>
        </div>
        <ErrorText onRetry={onReload}>{error}</ErrorText>
        {detail ? (
          <WeekView week={detail} title="말씀과 찬양" onKid={startKid} showNotices />
        ) : tab === '이번 주' ? (
          <>
            {fresh[0] && (
              <button className="banner" onClick={() => go('공지')}>
                <span className="chip">새 공지</span>
                <span className="ellipsis">{fresh[0].title}</span>
              </button>
            )}
            {featured ? (
              <WeekView week={featured} title={recent ? '이번 주 말씀과 찬양' : '지난 말씀과 찬양'} onKid={startKid} showNotices />
            ) : (
              <>
                <Heading kicker="이번 주" title="말씀과 찬양" />
                <Empty>아직 올라온 말씀과 찬양이 없어요.</Empty>
              </>
            )}
          </>
        ) : tab === '전체 주차' ? (
          <Archive content={content} weeks={weeks} view={view} onView={setView} onOpen={open} />
        ) : (
          <>
            <Heading kicker="교사 공지" title="공지" />
            {content.notices.length === 0 && <Empty>아직 공지가 없어요.</Empty>}
            {content.notices.map((n) => (
              <NoticeCard key={n.id} notice={n} isNew={isNewNotice(n, seen, today())} />
            ))}
          </>
        )}
        <DemoBadge />
      </main>
      <div className="dock">
        <MiniPlayer onOpen={() => setOverlay('player')} />
        <nav>
          {TABS.map((t) => (
            <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
              {t}
              {t === '공지' && fresh.length > 0 && tab !== '공지' && <i className="dot" aria-label="새 공지 있음" />}
            </button>
          ))}
        </nav>
      </div>
      {overlay === 'player' && <FullPlayer onClose={() => setOverlay(undefined)} onKid={() => startKid()} />}
      {overlay === 'kid' && <KidMode onClose={closeKid} />}
    </>
  );
}
