import { useEffect, useMemo, useState } from 'react';
import { today } from '../../domain/dates';
import { isNewNotice } from '../../domain/notices';
import type { Content, Song } from '../../domain/types';
import { buildWeeks } from '../../domain/weeks';
import { usePlayer } from '../../player/PlayerContext';
import { FullPlayer, KidMode, MiniPlayer } from '../../player/PlayerViews';
import { DemoBadge, Empty, ErrorText, Heading } from '../../ui/components';
import { Icon } from '../../ui/icons';
import { Emblem } from '../brand/Emblem';
import { Archive, type ArchiveView } from './Archive';
import { NoticeCard } from './shared';
import { WeekView } from './WeekView';

const SEEN = 'praise:notice-seen';
const TABS = ['홈', '공지'] as const;
const TAB_ICONS = { 홈: 'home', 공지: 'bell' } as const;

interface Props {
  content: Content;
  error: string;
  onReload: () => void;
  onLogout: () => void;
}

export function MainScreen({ content, error, onReload, onLogout }: Props) {
  const player = usePlayer();
  const [tab, setTab] = useState<(typeof TABS)[number]>('홈');
  const [view, setView] = useState<ArchiveView>('calendar');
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

  return (
    <>
      <main className="screen page" key={`${tab}${opened ?? ''}`}>
        <div className="topbar">
          {detail ? (
            <button className="back" onClick={() => setOpened(undefined)}>
              <Icon name="left" /> 뒤로
            </button>
          ) : (
            <span className="brand">
              <Emblem size={30} />
              유치부 찬양반
            </span>
          )}
          <button className="link subtle" onClick={onLogout}>
            <Icon name="logout" size={16} />
            로그아웃
          </button>
        </div>
        <ErrorText onRetry={onReload}>{error}</ErrorText>
        {detail ? (
          <WeekView week={detail} title="말씀과 찬양" onKid={startKid} showNotices />
        ) : tab === '홈' ? (
          <>
            {fresh[0] && (
              <button className="banner" onClick={() => go('공지')}>
                <span className="tile love">
                  <Icon name="bell" size={20} />
                </span>
                <span className="grow">
                  <span className="chip love">새 공지</span>
                  <b className="ellipsis">{fresh[0].title}</b>
                </span>
                <Icon name="right" size={18} />
              </button>
            )}
            <Archive weeks={weeks} view={view} onView={setView} onOpen={open} onKid={startKid} />
          </>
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
        <nav aria-label="주 메뉴">
          {TABS.map((t) => (
            <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
              <Icon name={TAB_ICONS[t]} />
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
