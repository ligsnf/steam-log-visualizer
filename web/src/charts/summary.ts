import { init, use, getInstanceByDom } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

import { aggregateByMonthAndApp } from '@aggregations';
import { palette } from '@utils/colors';
import type { Session } from '@types';
import { createStackedBarOption, type StackedSeries } from './options';

use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

const MONTH_LABELS = [...Array(12)].map((_, i) => String(i + 1).padStart(2, '0'));
const DEFAULT_TOP_N = 8;

export function buildStackedMonthSeries(
  sessions: Session[],
  nameByApp: Map<string, string>,
  topN = DEFAULT_TOP_N,
  otherLabel = 'Other'
): StackedSeries[] {
  if (!sessions.length) return [];
  const { axis, mapBySeries } = aggregateByMonthAndApp(sessions);
  const totals = Object.entries(mapBySeries).map(([appid, monthMap]) => {
    const map = monthMap as Map<string | number, number>;
    let total = 0;
    const data = axis.map((label: string) => {
      const v = Number(map.get(label) || 0);
      total += v;
      return v;
    });
    return { appid, total, data };
  });
  totals.sort((a, b) => b.total - a.total);

  const top = totals.slice(0, topN);
  const rest = totals.slice(topN);
  const series: StackedSeries[] = top.map((entry, index) => ({
    name: nameByApp.get(entry.appid) || entry.appid,
    data: entry.data,
    color: palette(index),
  }));

  if (rest.length) {
    const otherData = MONTH_LABELS.map((_, monthIdx) =>
      rest.reduce((sum, entry) => sum + (entry.data[monthIdx] || 0), 0)
    );
    series.push({
      name: otherLabel,
      data: otherData,
      color: '#64748b',
    });
  }

  return series;
}

export function renderStackedMonthChartTS(sessions: Session[] | null, nameByApp: Map<string, string>) {
  const mEl = document.querySelector('#monthChart') as HTMLElement | null;
  if (!mEl) return;
  const chart = (getInstanceByDom(mEl) as any) || init(mEl, null, { renderer: 'canvas' });
  if (!sessions || !sessions.length) {
    chart.clear();
    return;
  }
  const i18n: any = (window as any).i18n;
  const series = buildStackedMonthSeries(
    sessions,
    nameByApp,
    DEFAULT_TOP_N,
    i18n?.t?.('otherGames') || 'Other'
  );
  if (!series.length) {
    chart.clear();
    return;
  }
  chart.setOption(createStackedBarOption(MONTH_LABELS, series) as any, true);
}
