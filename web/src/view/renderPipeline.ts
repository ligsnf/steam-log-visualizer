import { use as echartsUse } from 'echarts/core';
import { BarChart as ECBarChart } from 'echarts/charts';
import {
  GridComponent as ECGridComponent,
  TooltipComponent as ECTooltipComponent,
  LegendComponent as ECLegendComponent,
} from 'echarts/components';
import { CanvasRenderer as ECCanvasRenderer } from 'echarts/renderers';
import { fmtDur, sum, escapeHtml } from '@utils/format';
import { renderCalendarHeatmapTS } from '@charts/calendar';
import { renderGameBarTS } from '@charts/gameBar';
import { renderStackedMonthChartTS } from '@charts/summary';
import { AppState, getFilteredSessions } from '@state/appState';
import type { AggregatorClient } from '@state/aggregatorClient';
import { makeAggregator } from '@state/aggregatorBound';
import type { Session } from '@types';
import { playtimeByGameForDay } from './dayDetail';

echartsUse([ECBarChart, ECGridComponent, ECTooltipComponent, ECLegendComponent, ECCanvasRenderer]);

interface GameGroup {
  appid: string;
  name: string;
  sessions: Session[];
  totalSeconds: number;
}

const ALL_YEARS_LABEL = () => {
  const i18n: any = (window as any).i18n;
  return i18n?.t?.('allYears') || 'All years';
};

export function getAvailableYearsFromSessions(sessions: Session[]): number[] {
  const years = new Set<number>();
  sessions.forEach((session) => {
    const year = session.start?.getFullYear?.();
    if (typeof year === 'number' && !Number.isNaN(year)) years.add(year);
  });
  return Array.from(years).sort((a, b) => b - a);
}

function groupByGame(sessions: Session[]): GameGroup[] {
  const byGame = new Map<string, GameGroup>();
  sessions.forEach((session) => {
    const entry = byGame.get(session.appid);
    if (!entry) {
      byGame.set(session.appid, {
        appid: session.appid,
        name: session.app_name || session.appid,
        sessions: [session],
        totalSeconds: session.duration || 0,
      });
    } else {
      entry.sessions.push(session);
      entry.totalSeconds += session.duration || 0;
    }
  });
  return Array.from(byGame.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);
}

function nameMapFromSessions(sessions: Session[]): Map<string, string> {
  const map = new Map<string, string>();
  sessions.forEach((session) => {
    if (!map.has(session.appid)) map.set(session.appid, session.app_name || session.appid);
  });
  return map;
}

function renderTextSummary(i18n: any, sessions: Session[], groups: GameGroup[]) {
  const totalSeconds = sum(sessions.map((s) => s.duration || 0));
  const accountsCount = new Set(sessions.map((s) => s.account_id)).size;
  const setText = (id: string, value: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('statSessions', sessions.length.toLocaleString());
  setText('statDuration', fmtDur(totalSeconds));
  setText('statAccounts', accountsCount.toString());
  setText('statGames', groups.length.toString());
}

function showLoading(inProgress: boolean) {
  const section = document.getElementById('sectionB');
  if (!section) return;
  let mask = document.getElementById('loadingMask') as HTMLElement | null;
  if (inProgress) {
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'loadingMask';
      mask.className = 'loading-mask';
      const i18n: any = (window as any).i18n;
      const label = escapeHtml(i18n?.t?.('processingSessions') || 'Processing...');
      mask.innerHTML = `<div class="loading-row"><span class="spinner"></span><span>${label}</span></div>`;
      section.prepend(mask);
    }
  } else if (mask) {
    mask.remove();
  }
}

function updateLabelWithYear(id: string, year: number | '', fallback: string) {
  const el = document.getElementById(id) as HTMLElement | null;
  if (!el) return;
  const memo = (el.dataset.base || el.textContent || '').trim();
  if (!el.dataset.base) el.dataset.base = memo;
  const suffix = year ? String(year) : fallback;
  el.textContent = `${el.dataset.base || memo} (${suffix})`;
}

function setSelectValue(id: string, value: string) {
  const el = document.getElementById(id) as HTMLSelectElement | null;
  if (el) el.value = value;
}

async function computeDayAggregations(
  client: AggregatorClient | null,
  sessions: Session[],
  year: number | null
): Promise<[string, number][]> {
  if (!client || !sessions.length || !year) return [];
  const aggregator = makeAggregator(client, () => ({ sessions, filters: AppState.getFilters() }));
  const dayAgg = await aggregator('day', { sessions, opts: { fillYear: year } });
  return dayAgg?.yearData || [];
}

let selectedDayKey = '';
let lastFilterContext: { year: number | ''; account: string } = { year: '', account: '' };

function renderDayDetail(i18n: any, sessions: Session[], nameByApp: Map<string, string>) {
  const hintEl = document.getElementById('dayDetailHint');
  const bodyEl = document.getElementById('dayDetailBody');
  if (!hintEl || !bodyEl) return;

  if (!selectedDayKey) {
    hintEl.textContent = i18n?.t?.('dayDetailHint') || 'Click a day to see per-game playtime.';
    hintEl.classList.remove('is-hidden');
    bodyEl.classList.add('is-hidden');
    bodyEl.innerHTML = '';
    return;
  }

  const rows = playtimeByGameForDay(sessions, selectedDayKey, nameByApp);
  const totalHours = rows.reduce((sum, row) => sum + row.hours, 0);
  hintEl.classList.add('is-hidden');
  bodyEl.classList.remove('is-hidden');

  if (!rows.length) {
    bodyEl.innerHTML = `<p class="day-detail__title">${escapeHtml(selectedDayKey)}</p><p class="day-detail__total">${escapeHtml(i18n?.t?.('dayDetailEmpty') || 'No playtime this day.')}</p>`;
    return;
  }

  const list = rows
    .map(
      (row) =>
        `<li class="day-detail__row"><span class="day-detail__name">${escapeHtml(row.name)}</span><span class="day-detail__hours">${row.hours.toFixed(2)} h</span></li>`
    )
    .join('');
  bodyEl.innerHTML = `
    <p class="day-detail__title">${escapeHtml(selectedDayKey)}</p>
    <p class="day-detail__total">${escapeHtml(i18n?.t?.('dayDetailTotal') || 'Total')}: ${totalHours.toFixed(2)} h</p>
    <ul class="day-detail__list">${list}</ul>
  `;
}

export async function renderApp(
  i18n: any,
  aggregatorClient: AggregatorClient | null,
  _onRender?: () => void
) {
  const sessions = getFilteredSessions();
  const groups = groupByGame(sessions);
  const nameByApp = nameMapFromSessions(sessions);

  let yearData: [string, number][] = [];
  const globalYearRaw = AppState.getFilter('year') as number | '';
  const globalAccount = (AppState.getFilter('account') as string) || '';
  const selectedYear =
    typeof globalYearRaw === 'number' && globalYearRaw > 0 ? globalYearRaw : null;

  const contextChanged =
    globalYearRaw !== lastFilterContext.year || globalAccount !== lastFilterContext.account;
  if (contextChanged) selectedDayKey = '';
  lastFilterContext = { year: globalYearRaw, account: globalAccount };

  if (sessions.length && selectedYear) {
    showLoading(true);
    try {
      yearData = await computeDayAggregations(aggregatorClient, sessions, selectedYear);
    } finally {
      showLoading(false);
    }
  } else {
    showLoading(false);
  }

  renderTextSummary(i18n, sessions, groups);
  renderGameBarTS(groups);

  updateLabelWithYear('lblMonthChart', selectedYear ?? '', ALL_YEARS_LABEL());
  renderStackedMonthChartTS(selectedYear ? sessions : null, nameByApp);

  updateLabelWithYear('lblDailyHeatmap', selectedYear ?? '', ALL_YEARS_LABEL());
  const calendarTarget = document.getElementById('calendarYear');
  renderCalendarHeatmapTS(calendarTarget, selectedYear, selectedYear ? yearData : [], (dateKey) => {
    selectedDayKey = dateKey;
    renderDayDetail(i18n, sessions, nameByApp);
  });

  renderDayDetail(i18n, sessions, nameByApp);
}

export function populateFilters() {
  const sessions = AppState.getSessions();
  const accountFilter = document.getElementById('accountFilter') as HTMLSelectElement | null;
  const summaryYearFilter = document.getElementById(
    'summaryYearFilter'
  ) as HTMLSelectElement | null;
  const i18n: any = (window as any).i18n;

  const accounts = Array.from(new Set(sessions.map((session) => session.account_id))).sort();
  const years = getAvailableYearsFromSessions(sessions);

  if (accountFilter) {
    accountFilter.innerHTML =
      `<option value="">${i18n?.t?.('allAccounts') || 'All accounts'}</option>` +
      accounts.map((account) => `<option value="${account}">${account}</option>`).join('');
  }

  if (summaryYearFilter) {
    summaryYearFilter.innerHTML =
      `<option value="">${ALL_YEARS_LABEL()}</option>` +
      years.map((year) => `<option value="${year}">${year}</option>`).join('');
  }

  setSelectValue('accountFilter', (AppState.getFilter('account') as string) || '');
  const rawGlobalYear = AppState.getFilter('year') as number | '';
  setSelectValue('summaryYearFilter', rawGlobalYear ? String(rawGlobalYear) : '');
}
