export const baseGrid = { left: 30, right: 10, top: 20, bottom: 24 };

export const createBarOption = (labels: string[], values: number[]) => ({
  grid: baseGrid,
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: any) => {
      const p = Array.isArray(params) ? params[0] : params;
      const name = p.axisValue || p.name;
      const v = Number((p && (p.data?.value ?? p.value)) || 0);
      return `${name}: ${v.toFixed(2)} h`;
    },
  },
  xAxis: { type: 'category', data: labels },
  yAxis: { type: 'value', axisLabel: { formatter: (v: any) => Number(v).toFixed(2) } },
  series: [{ type: 'bar', data: values.map((v) => +Number(v || 0).toFixed(2)) }],
});

// Horizontal bar (value on X, categories on Y)
export const createBarOptionH = (labels: string[], values: number[]) => ({
  grid: { left: 60, right: 16, top: 20, bottom: 24 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: { type: 'value', axisLabel: { formatter: (v: any) => Number(v).toFixed(2) } },
  yAxis: { type: 'category', inverse: false, data: labels },
  series: [{ type: 'bar', data: values.map((v) => +Number(v || 0).toFixed(2)) }],
});

export type StackedSeries = { name: string; data: number[]; color?: string };

export const createStackedBarOption = (labels: string[], series: StackedSeries[]) => ({
  grid: { left: 40, right: 16, top: 48, bottom: 28 },
  legend: {
    type: 'scroll',
    top: 0,
    textStyle: { color: '#c7d5e0' },
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: any) => {
      const rows = Array.isArray(params) ? params : [params];
      if (!rows.length) return '';
      const title = rows[0].axisValue || rows[0].name || '';
      const lines = rows
        .filter((p: any) => Number(p.value || 0) > 0)
        .map((p: any) => `${p.marker}${p.seriesName}: ${Number(p.value || 0).toFixed(2)} h`);
      const total = rows.reduce((sum: number, p: any) => sum + Number(p.value || 0), 0);
      return [`${title}`, ...lines, `Total: ${total.toFixed(2)} h`].join('<br/>');
    },
  },
  xAxis: { type: 'category', data: labels },
  yAxis: {
    type: 'value',
    name: 'h',
    axisLabel: { formatter: (v: any) => Number(v).toFixed(1) },
  },
  series: series.map((s) => ({
    name: s.name,
    type: 'bar',
    stack: 'playtime',
    emphasis: { focus: 'series' },
    itemStyle: s.color ? { color: s.color } : undefined,
    data: s.data.map((v) => +Number(v || 0).toFixed(2)),
  })),
});
