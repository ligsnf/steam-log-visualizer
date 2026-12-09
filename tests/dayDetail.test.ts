import { describe, expect, it } from 'vitest';
import { playtimeByGameForDay } from '../web/src/view/dayDetail';
import { buildStackedMonthSeries } from '../web/src/charts/summary';
import type { Session } from '../web/src/types';

function session(
  appid: string,
  name: string,
  start: string,
  end: string,
  account = 'u1'
): Session {
  const s = new Date(start);
  const e = new Date(end);
  return {
    account_id: account,
    appid,
    app_name: name,
    start: s,
    end: e,
    duration: Math.max(0, Math.floor((+e - +s) / 1000)),
  };
}

describe('playtimeByGameForDay', () => {
  it('splits a day across games', () => {
    const sessions = [
      session('1', 'A', '2026-01-02T10:00:00', '2026-01-02T12:00:00'),
      session('2', 'B', '2026-01-02T13:00:00', '2026-01-02T14:30:00'),
      session('1', 'A', '2026-01-03T10:00:00', '2026-01-03T11:00:00'),
    ];
    const names = new Map([
      ['1', 'A'],
      ['2', 'B'],
    ]);
    expect(playtimeByGameForDay(sessions, '2026-01-02', names)).toEqual([
      { appid: '1', name: 'A', hours: 2 },
      { appid: '2', name: 'B', hours: 1.5 },
    ]);
  });
});

describe('buildStackedMonthSeries', () => {
  it('buckets overflow games into Other', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      session(String(i + 1), `G${i + 1}`, `2026-${String(i + 1).padStart(2, '0')}-01T00:00:00`, `2026-${String(i + 1).padStart(2, '0')}-01T0${Math.min(9, i + 1)}:00:00`)
    );
    const names = new Map(sessions.map((s) => [s.appid, s.app_name || s.appid]));
    const series = buildStackedMonthSeries(sessions, names, 3, 'Other');
    expect(series).toHaveLength(4);
    expect(series[3].name).toBe('Other');
    expect(series[3].data.some((v) => v > 0)).toBe(true);
  });
});
