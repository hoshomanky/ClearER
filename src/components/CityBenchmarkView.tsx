import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  TrainFront,
} from 'lucide-react';
import {
  CATCHUP_PATH_COMPARISON,
  CITY_TIER_LABELS,
  CROSS_PROVINCE_REFERRAL_TIPS,
  FUDAN_EDITION,
  HEFEI_BENCHMARK_INSIGHTS,
  HEFEI_RANKINGS_SUMMARY,
  REFERRAL_CORRIDOR_CITIES,
  TOP20_CITIES_BENCHMARK,
  type CityBenchmarkItem,
  type CityTier,
} from '../data/cityBenchmark';

type MetricKey =
  | 'fudanTop100Count'
  | 'tertiaryGradeAHospitals'
  | 'physiciansPer1000'
  | 'bedsPer1000'
  | 'gdp2024BillionRmb';

type TierFilter = 'all' | CityTier;

type TableSortKey =
  | 'gdpRank2024'
  | 'fudanTop100Count'
  | 'physiciansPer1000'
  | 'bedsPer1000'
  | 'nationalRegionalCentersCount';

const METRIC_OPTIONS: Array<{
  key: MetricKey;
  label: string;
  unit: string;
  note: string;
}> = [
  {
    key: 'fudanTop100Count',
    label: '复旦百强医院数',
    unit: '家',
    note: '依据复旦版《中国医院综合排行榜》2023 年度五级榜（2024 年 11 月发布）。',
  },
  {
    key: 'tertiaryGradeAHospitals',
    label: '三甲医院数',
    unit: '家',
    note: '仅统计地方统计/卫健公报明确单列汇总数；未单列城市标注为“公报未单列”。',
  },
  {
    key: 'physiciansPer1000',
    label: '每千人医师数',
    unit: '人',
    note: '每千常住人口执业（助理）医师数；深圳 2024 公报未单列期末值。',
  },
  {
    key: 'bedsPer1000',
    label: '每千人床位数',
    unit: '张',
    note: '每千常住人口医疗卫生机构床位数。',
  },
  {
    key: 'gdp2024BillionRmb',
    label: 'GDP (亿元)',
    unit: '亿元',
    note: '2024 年地区生产总值（GDP），体现城市经济体量与财政底座。',
  },
];

const TIER_FILTER_OPTIONS: Array<{ key: TierFilter; label: string }> = [
  { key: 'all', label: '全部 20 城' },
  { key: 'national_peak', label: '国家医疗高地' },
  { key: 'regional_hub', label: '大区医疗中心' },
  { key: 'economic_catchup', label: '强经济追赶型' },
];

function getMetricValue(city: CityBenchmarkItem, key: MetricKey): number | null {
  switch (key) {
    case 'fudanTop100Count':
      return city.fudanTop100Count;
    case 'tertiaryGradeAHospitals':
      return city.tertiaryGradeAHospitals;
    case 'physiciansPer1000':
      return city.physiciansPer1000;
    case 'bedsPer1000':
      return city.bedsPer1000;
    case 'gdp2024BillionRmb':
      return city.gdp2024BillionRmb;
  }
}

function formatMetricValue(val: number | null, key: MetricKey): string {
  if (val === null) return '公报未单列';
  switch (key) {
    case 'fudanTop100Count':
    case 'tertiaryGradeAHospitals':
      return `${val} 家`;
    case 'physiciansPer1000':
      return `${val.toFixed(2)} 人`;
    case 'bedsPer1000':
      return `${val.toFixed(2)} 张`;
    case 'gdp2024BillionRmb':
      return `${val.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 亿元`;
  }
}

export function CityBenchmarkView(): JSX.Element {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('fudanTop100Count');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [compareCityId, setCompareCityId] = useState<string>('shanghai');
  const [tableSort, setTableSort] = useState<TableSortKey>('gdpRank2024');
  const [expandedCityIds, setExpandedCityIds] = useState<Record<string, boolean>>({});

  const hefeiCity = useMemo(
    () => TOP20_CITIES_BENCHMARK.find((c) => c.id === 'hefei') ?? TOP20_CITIES_BENCHMARK[0],
    [],
  );

  const compareCity = useMemo(
    () =>
      TOP20_CITIES_BENCHMARK.find((c) => c.id === compareCityId) ??
      TOP20_CITIES_BENCHMARK.find((c) => c.id !== 'hefei') ??
      TOP20_CITIES_BENCHMARK[0],
    [compareCityId],
  );

  const activeMetricMeta = useMemo(
    () => METRIC_OPTIONS.find((m) => m.key === selectedMetric) ?? METRIC_OPTIONS[0],
    [selectedMetric],
  );

  const chartCities = useMemo(() => {
    const base =
      tierFilter === 'all'
        ? TOP20_CITIES_BENCHMARK
        : TOP20_CITIES_BENCHMARK.filter((c) => c.tier === tierFilter || c.id === 'hefei');

    return [...base].sort((a, b) => {
      const va = getMetricValue(a, selectedMetric);
      const vb = getMetricValue(b, selectedMetric);
      if (va === null && vb === null) return a.gdpRank2024 - b.gdpRank2024;
      if (va === null) return 1;
      if (vb === null) return -1;
      if (vb !== va) return vb - va;
      return a.gdpRank2024 - b.gdpRank2024;
    });
  }, [tierFilter, selectedMetric]);

  const maxChartValue = useMemo(() => {
    let maxVal = 0;
    for (const c of chartCities) {
      const v = getMetricValue(c, selectedMetric);
      if (v !== null && v > maxVal) maxVal = v;
    }
    return maxVal > 0 ? maxVal : 1;
  }, [chartCities, selectedMetric]);

  const sortedTableCities = useMemo(() => {
    return [...TOP20_CITIES_BENCHMARK].sort((a, b) => {
      if (tableSort === 'gdpRank2024') {
        return a.gdpRank2024 - b.gdpRank2024;
      }
      const va = a[tableSort];
      const vb = b[tableSort];
      if (va === null && vb === null) return a.gdpRank2024 - b.gdpRank2024;
      if (va === null) return 1;
      if (vb === null) return -1;
      if (vb !== va) return vb - va;
      return a.gdpRank2024 - b.gdpRank2024;
    });
  }, [tableSort]);

  function toggleCityExpand(id: string): void {
    setExpandedCityIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {/* 1. Header + Hefei Coordinate 4-cell Summary */}
      <section className="space-y-5">
        <div className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug">
            全国前 20 重点城市医疗资源与合肥坐标对比
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            {HEFEI_RANKINGS_SUMMARY.scissorsGapSummary}
          </p>
          <p className="text-[13px] text-[var(--ink-secondary)] max-w-[65ch]">
            排行榜口径：{FUDAN_EDITION}；经济与人口统计年份为 2024 年度（部分城市官方公报未单列三甲汇总数或期末医师数，均如实标注）。
          </p>
        </div>

        {/* 4-cell hairline summary bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              2024 年 GDP 与人口底座
            </div>
            <div className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              第 {HEFEI_RANKINGS_SUMMARY.gdpRankNationwide} 位
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              {HEFEI_RANKINGS_SUMMARY.gdp2024BillionRmb.toLocaleString('zh-CN')} 亿元 · 常住{' '}
              {HEFEI_RANKINGS_SUMMARY.populationWan} 万人
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              复旦版全国百强医院
            </div>
            <div className="text-[22px] font-bold text-[var(--accent-primary)] tabular-nums">
              {HEFEI_RANKINGS_SUMMARY.fudanTop100Count} 家（双 A+）
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              按等级 20 城第 {HEFEI_RANKINGS_SUMMARY.fudanTop100RankInSample} 位 · 高于深圳/苏州/青岛/宁波/无锡
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              每千人口执业医师密度
            </div>
            <div className="text-[22px] font-bold text-[var(--status-warn)] tabular-nums">
              {HEFEI_RANKINGS_SUMMARY.physiciansPer1000.toFixed(2)} 人
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              19 城第 {HEFEI_RANKINGS_SUMMARY.physiciansPer1000RankInSample} 位（仅高于重庆 · 深圳未单列）
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              床位密度与国家区域医疗中心
            </div>
            <div className="text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              {HEFEI_RANKINGS_SUMMARY.bedsPer1000.toFixed(2)} 张 / {HEFEI_RANKINGS_SUMMARY.nationalRegionalCentersCount} 个中心
            </div>
            <div className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
              千人床位第 {HEFEI_RANKINGS_SUMMARY.bedsPer1000RankInSample} 位 · 区域中心 20 城第{' '}
              {HEFEI_RANKINGS_SUMMARY.nationalRegionalCentersRankInSample} 位
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Horizontal Bar Chart */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            多维医疗资源横向柱状对比
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            切换下方 5 项核心指标与城市梯队，观察合肥在头部城市中的真实水位；按梯队筛选时，合肥将始终保留作为对比参照标尺。
          </p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div
            role="tablist"
            aria-label="横向对比指标切换"
            className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={selectedMetric === opt.key}
                onClick={() => setSelectedMetric(opt.key)}
                className={`px-3 py-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  selectedMetric === opt.key
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="tablist"
            aria-label="城市梯队筛选"
            className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 self-start lg:self-auto"
          >
            {TIER_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={tierFilter === opt.key}
                onClick={() => setTierFilter(opt.key)}
                className={`px-3 py-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  tierFilter === opt.key
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
          <div className="text-[13px] text-[var(--ink-secondary)] border-b border-[var(--border-hairline)] pb-2.5">
            {activeMetricMeta.note}
          </div>

          <div className="space-y-2">
            {chartCities.map((city, idx) => {
              const val = getMetricValue(city, selectedMetric);
              const isHefei = city.id === 'hefei';
              const pct =
                val === null
                  ? 0
                  : val === 0
                    ? 0
                    : Math.max(3, Math.round((val / maxChartValue) * 100));

              return (
                <div
                  key={city.id}
                  className={`grid grid-cols-12 items-center gap-2 sm:gap-3 rounded-md px-2.5 py-2 ${
                    isHefei ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-page)]'
                  }`}
                >
                  <div className="col-span-4 sm:col-span-3 flex items-baseline gap-2 min-w-0">
                    <span className="text-[13px] text-[var(--ink-secondary)] tabular-nums w-5 shrink-0">
                      {idx + 1}.
                    </span>
                    <span
                      className={`text-[14px] truncate ${
                        isHefei
                          ? 'font-bold text-[var(--accent-primary)]'
                          : 'font-semibold text-[var(--ink-primary)]'
                      }`}
                    >
                      {city.name}
                      {isHefei ? '（本市）' : ''}
                    </span>
                  </div>

                  <div className="col-span-5 sm:col-span-6">
                    {val === null ? (
                      <div className="h-3 rounded bg-[var(--bg-subtle)] w-full opacity-50" />
                    ) : (
                      <div className="h-3.5 w-full rounded bg-[var(--bg-subtle)] overflow-hidden">
                        <div
                          className={`h-full rounded ${
                            isHefei
                              ? 'bg-[var(--accent-primary)]'
                              : city.tier === 'national_peak'
                                ? 'bg-[#1E3A5F]'
                                : city.tier === 'regional_hub'
                                  ? 'bg-[#475B6F]'
                                  : 'bg-[#7A90A4]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div
                    className={`col-span-3 text-right text-[13px] tabular-nums whitespace-nowrap ${
                      val === null
                        ? 'text-[var(--ink-secondary)]'
                        : isHefei
                          ? 'font-bold text-[var(--accent-primary)]'
                          : 'font-semibold text-[var(--ink-primary)]'
                    }`}
                  >
                    {formatMetricValue(val, selectedMetric)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Two-City Direct Comparison (Hefei vs Selected City) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
              双城直面对比器（合肥 vs 任选一城）
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
              选择任意对标城市，直接对照硬指标、儿童危重症高地与核心医学院校差距。
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label
              htmlFor="city-compare-select"
              className="text-[13px] font-semibold text-[var(--ink-primary)] whitespace-nowrap"
            >
              对比城市
            </label>
            <select
              id="city-compare-select"
              value={compareCityId}
              onChange={(e) => setCompareCityId(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              {TOP20_CITIES_BENCHMARK.filter((c) => c.id !== 'hefei').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}（GDP 第 {c.gdpRank2024} · {CITY_TIER_LABELS[c.tier]}）
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
          {[
            { city: hefeiCity, isHefei: true },
            { city: compareCity, isHefei: false },
          ].map(({ city, isHefei }) => (
            <div key={city.id} className="p-4 sm:p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                <h3
                  className={`text-[16px] font-bold ${
                    isHefei ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-primary)]'
                  }`}
                >
                  {city.name}
                  {isHefei ? '（本市基准）' : ''}
                </h3>
                <span className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
                  {CITY_TIER_LABELS[city.tier]} · GDP 第 {city.gdpRank2024} 位
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-[13px] tabular-nums">
                <div className="bg-[var(--bg-page)] rounded-md p-3">
                  <dt className="text-[var(--ink-secondary)]">2024 GDP / 人口</dt>
                  <dd className="font-bold text-[var(--ink-primary)] text-[14px] mt-0.5">
                    {city.gdp2024BillionRmb.toLocaleString('zh-CN')} 亿 / {city.populationWan} 万
                  </dd>
                </div>
                <div className="bg-[var(--bg-page)] rounded-md p-3">
                  <dt className="text-[var(--ink-secondary)]">复旦百强医院</dt>
                  <dd className="font-bold text-[var(--ink-primary)] text-[14px] mt-0.5">
                    {city.fudanTop100Count} 家（最高 {city.fudanTop100BestRank}）
                  </dd>
                </div>
                <div className="bg-[var(--bg-page)] rounded-md p-3">
                  <dt className="text-[var(--ink-secondary)]">每千人医师 / 床位</dt>
                  <dd className="font-bold text-[var(--ink-primary)] text-[14px] mt-0.5">
                    {city.physiciansPer1000 !== null
                      ? `${city.physiciansPer1000.toFixed(2)} 人`
                      : '未单列'}{' '}
                    / {city.bedsPer1000.toFixed(2)} 张
                  </dd>
                </div>
                <div className="bg-[var(--bg-page)] rounded-md p-3">
                  <dt className="text-[var(--ink-secondary)]">国家医学 / 区域中心</dt>
                  <dd className="font-bold text-[var(--ink-primary)] text-[14px] mt-0.5">
                    {city.nationalMedicalCenters.length} 个 / {city.nationalRegionalCentersCount} 个
                  </dd>
                </div>
              </dl>

              <div className="space-y-2.5 text-[14px]">
                <div>
                  <div className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                    三甲医院口径
                  </div>
                  <p className="text-[var(--ink-primary)] leading-relaxed mt-0.5 tabular-nums">
                    {city.tertiaryGradeAHospitals !== null
                      ? `${city.tertiaryGradeAHospitals} 家（${city.tertiaryHospitalsNote}）`
                      : city.tertiaryHospitalsNote}
                  </p>
                </div>

                <div>
                  <div className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                    儿童危重症与专科高地
                  </div>
                  <p className="text-[var(--ink-primary)] leading-relaxed mt-0.5">
                    {city.pediatricPeakSummary}
                  </p>
                </div>

                <div>
                  <div className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                    核心医学院校底座
                  </div>
                  <p className="text-[var(--ink-primary)] leading-relaxed mt-0.5">
                    {city.medicalSchools.join('、')}
                  </p>
                </div>

                <div className="rounded-md bg-[var(--bg-subtle)] p-3 text-[13px] text-[var(--ink-primary)] leading-relaxed">
                  <span className="font-semibold">对标结论：</span>
                  {city.hefeiComparisonTakeaway}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Full 20-City Comparison Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
              20 城医疗资源完整横向对比总表
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
              可切换排序维度，点击任意城市行的“详情与来源”可展开儿科高地、医学院校与官方数据出处链接。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-4 h-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            <label
              htmlFor="table-sort-select"
              className="text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap"
            >
              排序方式
            </label>
            <select
              id="table-sort-select"
              value={tableSort}
              onChange={(e) => setTableSort(e.target.value as TableSortKey)}
              className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--ink-primary)]"
            >
              <option value="gdpRank2024">按 2024 GDP 位次</option>
              <option value="fudanTop100Count">按复旦百强医院数</option>
              <option value="physiciansPer1000">按每千人医师数</option>
              <option value="bedsPer1000">按每千人床位数</option>
              <option value="nationalRegionalCentersCount">按国家区域医疗中心数</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 whitespace-nowrap">城市 / 梯队</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">2024 GDP (亿元)</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">人口 (万)</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">复旦百强</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">三甲数</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">千人医师</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">千人床位</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">医学/区域中心</th>
                <th className="py-3 px-3.5 whitespace-nowrap text-right">出处与详情</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
              {sortedTableCities.map((city) => {
                const isHefei = city.id === 'hefei';
                const isExpanded = Boolean(expandedCityIds[city.id]);
                return (
                  <FragmentRow
                    key={city.id}
                    city={city}
                    isHefei={isHefei}
                    isExpanded={isExpanded}
                    onToggle={() => toggleCityExpand(city.id)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Root Causes + Catch-up Comparison + 2h Rail Referral Corridor */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            合肥医疗滞后于经济排位的 4 大结构根因
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            医疗学科建设与临床名医梯队存在 10-20 年刚性成长周期，不能仅靠新建院区大楼在短期内抹平历史差距。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HEFEI_BENCHMARK_INSIGHTS.map((insight) => (
            <div
              key={insight.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{insight.title}</h3>
                <span className="text-[13px] font-semibold text-[var(--accent-primary)] tabular-nums shrink-0">
                  {insight.metricBadge}
                </span>
              </div>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
                {insight.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Catchup Path Comparison: Hefei vs Shenzhen vs Suzhou */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            强经济追赶城市路径对比：合肥 vs 深圳 vs 苏州
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            同为工业与经济高速崛起的新晋千万级城市，三座城市采取了截然不同的医疗补短板路径。
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 whitespace-nowrap">城市</th>
                <th className="py-3 px-3 min-w-[160px]">GDP 与人口体量</th>
                <th className="py-3 px-3 min-w-[180px]">百强与医师床位</th>
                <th className="py-3 px-3 min-w-[220px]">核心追赶策略</th>
                <th className="py-3 px-3.5 min-w-[220px]">当前优势与短板</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
              {CATCHUP_PATH_COMPARISON.map((row) => (
                <tr
                  key={row.city}
                  className={row.city === '合肥' ? 'bg-[var(--accent-soft)] align-top' : 'align-top'}
                >
                  <td className="py-3 px-3.5 font-bold text-[var(--ink-primary)] text-[14px] whitespace-nowrap">
                    {row.city}
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-secondary)] leading-relaxed">
                    <div className="font-semibold text-[var(--ink-primary)]">{row.gdpRankLabel}</div>
                    <div>{row.populationLabel}</div>
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-secondary)] leading-relaxed">
                    <div className="font-medium text-[var(--ink-primary)]">
                      {row.fudanTop100Summary}
                    </div>
                    <div>{row.physiciansAndBeds}</div>
                  </td>
                  <td className="py-3 px-3 leading-relaxed">
                    <div className="font-semibold text-[var(--accent-primary)]">
                      {row.strategyName}
                    </div>
                    <div className="text-[var(--ink-secondary)] mt-0.5">{row.strategyDetail}</div>
                  </td>
                  <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.advantagesAndGaps}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2-hour High-Speed Rail Cross-Province Referral Corridor */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            普通合肥家庭高铁 2 小时异地转诊圈与医保备案指南
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            面对本地未覆盖的极罕见病或超复杂亚专科手术，合肥可依托米字形高铁网 1-2 小时直达南京、上海、杭州、武汉或 4 小时达北京国家医学中心。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {REFERRAL_CORRIDOR_CITIES.map((item) => (
            <div key={item.city} className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-3 space-y-1">
                <div className="flex items-center gap-2">
                  <TrainFront
                    className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{item.city}</h3>
                </div>
                <div className="text-[13px] font-semibold text-[var(--accent-primary)] tabular-nums">
                  {item.railTimeFromHefei}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-1.5 text-[13px]">
                <div className="font-semibold text-[var(--ink-primary)]">
                  代表国家医学中心 / 百强医院
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[var(--ink-secondary)]">
                  {item.topHospitals.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-4 space-y-1.5 text-[13px]">
                <div>
                  <span className="font-semibold text-[var(--ink-primary)]">核心强项：</span>
                  <span className="text-[var(--ink-secondary)]">{item.strongestSpecialties}</span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--ink-primary)]">适用时机：</span>
                  <span className="text-[var(--ink-secondary)]">{item.whenToRefer}</span>
                </div>
                {item.localBridgeNote && (
                  <div className="rounded bg-[var(--accent-soft)] p-2.5 text-[var(--accent-primary)]">
                    本地衔接：{item.localBridgeNote}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5 space-y-2.5">
          <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
            安徽参保家庭跨省异地就医备案与报销实操 4 步
          </h3>
          <ul className="space-y-1.5 text-[14px] text-[var(--ink-primary)] max-w-[65ch]">
            {CROSS_PROVINCE_REFERRAL_TIPS.map((tip) => (
              <li key={tip} className="leading-relaxed">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

interface FragmentRowProps {
  city: CityBenchmarkItem;
  isHefei: boolean;
  isExpanded: boolean;
  onToggle: () => void;
}

function FragmentRow({ city, isHefei, isExpanded, onToggle }: FragmentRowProps): JSX.Element {
  return (
    <>
      <tr className={isHefei ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-page)]'}>
        <td className="py-3 px-3.5">
          <div
            className={`text-[14px] ${
              isHefei ? 'font-bold text-[var(--accent-primary)]' : 'font-semibold text-[var(--ink-primary)]'
            }`}
          >
            {city.name}
            {isHefei ? '（本市）' : ''}
          </div>
          <div className="text-[13px] text-[var(--ink-secondary)]">
            #{city.gdpRank2024} · {CITY_TIER_LABELS[city.tier]}
          </div>
        </td>
        <td className="py-3 px-3 text-right font-medium text-[var(--ink-primary)] whitespace-nowrap">
          {city.gdp2024BillionRmb.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}
        </td>
        <td className="py-3 px-3 text-right text-[var(--ink-secondary)] whitespace-nowrap">
          {city.populationWan.toFixed(1)}
        </td>
        <td className="py-3 px-3 text-right whitespace-nowrap">
          <span className="font-semibold text-[var(--ink-primary)]">{city.fudanTop100Count}</span>
          <span className="text-[var(--ink-secondary)]"> ({city.fudanTop100BestRank})</span>
        </td>
        <td className="py-3 px-3 text-right whitespace-nowrap text-[var(--ink-primary)]">
          {city.tertiaryGradeAHospitals !== null ? `${city.tertiaryGradeAHospitals}` : '未单列'}
        </td>
        <td className="py-3 px-3 text-right whitespace-nowrap text-[var(--ink-primary)]">
          {city.physiciansPer1000 !== null ? city.physiciansPer1000.toFixed(2) : '未单列'}
        </td>
        <td className="py-3 px-3 text-right whitespace-nowrap text-[var(--ink-primary)]">
          {city.bedsPer1000.toFixed(2)}
        </td>
        <td className="py-3 px-3 text-right whitespace-nowrap text-[var(--ink-primary)]">
          {city.nationalMedicalCenters.length} / {city.nationalRegionalCentersCount}
        </td>
        <td className="py-3 px-3.5 text-right whitespace-nowrap">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isExpanded}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            <span>{isExpanded ? '收起' : '详情与来源'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </td>
      </tr>
      {isExpanded && (
        <tr className="bg-[var(--bg-page)]">
          <td colSpan={9} className="py-3.5 px-4 text-[13px] text-[var(--ink-secondary)] space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">复旦百强医院代表：</span>
                <span>
                  {city.fudanTop100Hospitals.length > 0
                    ? city.fudanTop100Hospitals.join('；')
                    : '暂无医院进入复旦综合百强榜'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">三甲统计口径：</span>
                <span>{city.tertiaryHospitalsNote}</span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">儿科危重症实力：</span>
                <span>{city.pediatricPeakSummary}</span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">核心医学院校：</span>
                <span>{city.medicalSchools.join('、')}</span>
              </div>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-primary)]">与合肥对比结论：</span>
              <span>{city.hefeiComparisonTakeaway}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
              <span className="font-semibold text-[var(--ink-primary)]">数据来源：</span>
              {city.sources.map((src, i) => (
                <a
                  key={`${city.id}-src-${i}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                >
                  <span>{src.label}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default CityBenchmarkView;
