import { aggregateByLocalDayAndApp } from '@aggregations';
import type { Session } from '@types';

export type DayGameRow = { appid: string; name: string; hours: number };

export function playtimeByGameForDay(
  sessions: Session[],
  dayKey: string,
  nameByApp: Map<string, string>
): DayGameRow[] {
  if (!sessions.length || !dayKey) return [];
  const { mapBySeries } = aggregateByLocalDayAndApp(sessions);
  const rows: DayGameRow[] = [];
  for (const [appid, dayMap] of Object.entries(mapBySeries)) {
    const hours = Number((dayMap as Map<string | number, number>).get(dayKey) || 0);
    if (hours <= 0) continue;
    rows.push({
      appid,
      name: nameByApp.get(appid) || appid,
      hours: +hours.toFixed(2),
    });
  }
  return rows.sort((a, b) => b.hours - a.hours);
}
