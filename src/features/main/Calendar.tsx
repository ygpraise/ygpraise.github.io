import { dayLabel, monthCells, monthLabel, shiftMonth, today, toSunday } from '../../domain/dates';
import { Icon } from '../../ui/icons';
import { Decor } from '../brand/Decor';
import { Emblem } from '../brand/Emblem';

interface Props {
  month: string;
  selected: string;
  /** 말씀·찬양·사진이 있는 주의 주일 (하트) */
  media: Set<string>;
  /** 공지가 있는 날 (점) */
  notices: Set<string>;
  onMonth: (month: string) => void;
  onSelect: (day: string) => void;
}

export function Calendar({ month, selected, media, notices, onMonth, onSelect }: Props) {
  const week = toSunday(selected);
  return (
    <section className="card calendar-card">
      <div className="calendar-head">
        <Decor />
        <button className="round ghost" onClick={() => onMonth(shiftMonth(month, -1))} aria-label="이전 달">
          <Icon name="left" />
        </button>
        <h2>
          <Emblem size={30} />
          {monthLabel(month)}
        </h2>
        <button className="round ghost" onClick={() => onMonth(shiftMonth(month, 1))} aria-label="다음 달">
          <Icon name="right" />
        </button>
      </div>
      <div className="calendar">
        {[...'일월화수목금토'].map((d) => (
          <span key={d} className="weekday">
            {d}
          </span>
        ))}
        {monthCells(month).map((day, i) => {
          if (!day) return <span key={`blank${i}`} />;
          const hasMedia = media.has(day);
          const hasNotice = notices.has(day);
          const classes = [toSunday(day) === week && 'in-week', day === today() && 'today'].filter(Boolean).join(' ');
          return (
            <button
              key={day}
              className={classes}
              aria-pressed={day === selected}
              aria-label={`${dayLabel(day)}${hasMedia ? ', 자료 있음' : ''}${hasNotice ? ', 공지 있음' : ''}`}
              onClick={() => onSelect(day)}
            >
              <b>{Number(day.slice(8))}</b>
              {hasMedia ? <Icon name="heart" size={11} /> : hasNotice ? <i /> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
