import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  List,
  Map as MapIcon,
  Phone,
  Search,
} from 'lucide-react';
import type {
  HefeiDistrict,
  TriageMode,
  UnifiedInstitution,
} from '../types/medical';
import { extractPrimaryPhone, toTelHref } from '../utils/geo';
import {
  HEFEI_DISTRICTS,
  INSURANCE_TIER_LABELS,
  OWNERSHIP_LABELS,
  TRIAGE_MODE_META,
  matchesTriageMode,
} from '../utils/triage';
import type { AppView } from './Header';
import { HefeiMap } from './HefeiMap';

export interface TriageWorkspaceProps {
  institutions: UnifiedInstitution[];
  selectedInstitution: UnifiedInstitution | null;
  onSelectInstitution: (inst: UnifiedInstitution) => void;
  onNavigateView: (view: AppView) => void;
}

const TRIAGE_MODES: TriageMode[] = [
  'all',
  'pediatric_critical',
  'neonatal_nicu',
  'adult_critical',
  'night_pediatric',
  'community_only',
];

function formatCapabilitySummary(inst: UnifiedInstitution): string {
  const parts: string[] = [];
  if (inst.capabilities?.ecmoPediatric === true) parts.push('儿童ECMO');
  if (inst.capabilities?.picu === true) parts.push('PICU');
  if (inst.capabilities?.ventilatorPediatricInvasive === 'confirmed') {
    parts.push('儿童有创呼吸机');
  }
  if (inst.capabilities?.nicu === true) parts.push('NICU');
  if (inst.capabilities?.ecmoAdult === true) parts.push('成人ECMO');
  if (inst.capabilities?.ventilatorAdultInvasive === 'confirmed') {
    parts.push('成人有创呼吸机');
  }
  if (inst.capabilities?.chestPainCenter) parts.push('胸痛中心');
  if (inst.capabilities?.strokeCenter) parts.push('卒中中心');
  if (inst.nightPediatricEr24h === true) parts.push('24h儿科急诊');
  else if (inst.nightAdultEr24h === true) parts.push('24h成人急诊');

  if (parts.length > 0) return parts.join(' · ');
  if (inst.emergencyTier === 'basic_clinic_only') {
    return '基层门诊与慢病公卫（无ICU抢救）';
  }
  return inst.canDo[0] ?? '点击查看完整科室与边界';
}

export function TriageWorkspace({
  institutions,
  selectedInstitution,
  onSelectInstitution,
  onNavigateView,
}: TriageWorkspaceProps) {
  const [triageMode, setTriageMode] = useState<TriageMode>('all');
  const [activeDistrict, setActiveDistrict] = useState<HefeiDistrict | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyRiskyTransparency, setOnlyRiskyTransparency] = useState(false);
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');

  const modeCounts = useMemo(() => {
    const counts: Record<TriageMode, number> = {
      all: institutions.length,
      pediatric_critical: 0,
      neonatal_nicu: 0,
      adult_critical: 0,
      night_pediatric: 0,
      community_only: 0,
    };
    for (const inst of institutions) {
      if (matchesTriageMode(inst, 'pediatric_critical')) counts.pediatric_critical += 1;
      if (matchesTriageMode(inst, 'neonatal_nicu')) counts.neonatal_nicu += 1;
      if (matchesTriageMode(inst, 'adult_critical')) counts.adult_critical += 1;
      if (matchesTriageMode(inst, 'night_pediatric')) counts.night_pediatric += 1;
      if (matchesTriageMode(inst, 'community_only')) counts.community_only += 1;
    }
    return counts;
  }, [institutions]);

  const filteredInstitutions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (!matchesTriageMode(inst, triageMode)) return false;
      if (activeDistrict !== 'ALL' && inst.district !== activeDistrict) return false;
      if (onlyRiskyTransparency && inst.transparencyFlag === 'transparent_verified') {
        return false;
      }
      if (!q) return true;
      const haystack = [
        inst.name,
        ...inst.aliases,
        inst.district,
        inst.subdistrict,
        inst.address,
        inst.category,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [institutions, triageMode, activeDistrict, onlyRiskyTransparency, searchQuery]);

  const riskyCountInCurrentScope = useMemo(
    () =>
      institutions.filter(
        (inst) =>
          matchesTriageMode(inst, triageMode) &&
          (activeDistrict === 'ALL' || inst.district === activeDistrict) &&
          inst.transparencyFlag !== 'transparent_verified',
      ).length,
    [institutions, triageMode, activeDistrict],
  );

  const activeMeta = TRIAGE_MODE_META[triageMode];

  return (
    <section
      aria-label="急救分诊工作台"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 pb-6 space-y-3"
    >
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div
            role="tablist"
            aria-label="分诊需求模式"
            className="inline-flex flex-wrap items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 gap-0.5"
          >
            {TRIAGE_MODES.map((mode) => {
              const active = triageMode === mode;
              const meta = TRIAGE_MODE_META[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTriageMode(mode)}
                  className={`px-3 py-1.5 rounded text-[13px] whitespace-nowrap tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {meta.shortLabel} ({modeCounts[mode]})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <label htmlFor="triage-district-select" className="sr-only">
              筛选区县
            </label>
            <select
              id="triage-district-select"
              value={activeDistrict}
              onChange={(e) =>
                setActiveDistrict(e.target.value as HefeiDistrict | 'ALL')
              }
              className="px-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="ALL">全部区县 (14)</option>
              {HEFEI_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-4 h-4 text-[var(--ink-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜医院全称、院区、街道或路名"
                aria-label="搜索机构"
                className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap cursor-pointer hover:bg-[var(--bg-subtle)]">
              <input
                type="checkbox"
                checked={onlyRiskyTransparency}
                onChange={(e) => setOnlyRiskyTransparency(e.target.checked)}
                className="w-4 h-4 accent-[var(--status-danger)]"
              />
              <span className="tabular-nums">
                仅看信息不透明/口径冲突 ({riskyCountInCurrentScope})
              </span>
            </label>

            <div className="lg:hidden inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobilePane('list')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[13px] cursor-pointer ${
                  mobilePane === 'list'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>列表</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('map')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[13px] cursor-pointer ${
                  mobilePane === 'map'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>地图</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`flex flex-col md:flex-row md:items-center justify-between gap-2 px-3 py-2.5 rounded-md border text-[13px] ${
            activeMeta.alert
              ? 'bg-amber-50 border-amber-200 text-[var(--ink-primary)]'
              : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--ink-primary)]'
          }`}
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                activeMeta.alert
                  ? 'text-[var(--status-warn)]'
                  : 'text-[var(--accent-primary)]'
              }`}
              aria-hidden="true"
            />
            <p className="leading-snug">
              <span className="font-semibold">{activeMeta.label}：</span>
              {activeMeta.alert ?? activeMeta.description}
              {(triageMode === 'pediatric_critical' ||
                triageMode === 'neonatal_nicu') &&
                ' 切记区分成人有创呼吸机与儿童/新生儿专用有创呼吸机，仅配成人呼吸机的分院无法直接承担婴幼儿机械通气。'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0 tabular-nums text-[13px]">
            <a
              href="tel:055196560"
              className="text-[var(--accent-primary)] font-medium hover:underline"
            >
              非急救转运 0551-96560
            </a>
            <button
              type="button"
              onClick={() => onNavigateView('specialty_night')}
              className="text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
            >
              犬伤/蛇毒/夜间台账
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('family_card')}
              className="text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
            >
              打印家庭急救卡
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] xl:grid-cols-[470px_1fr] gap-4 items-start">
        <div
          className={`${
            mobilePane === 'list' ? 'block' : 'hidden lg:block'
          } bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg overflow-hidden`}
        >
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-between text-[13px] text-[var(--ink-secondary)] tabular-nums">
            <span>
              当前匹配机构：<strong className="text-[var(--ink-primary)]">{filteredInstitutions.length}</strong> 家
            </span>
            <span>点击机构查看能力矩阵与导航</span>
          </div>

          <div className="max-h-[60dvh] lg:max-h-[calc(100dvh-260px)] min-h-[380px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {filteredInstitutions.length === 0 ? (
              <div className="p-8 text-center text-[14px] text-[var(--ink-secondary)]">
                当前筛选条件下暂无匹配机构，可切换区县或清空搜索词。
              </div>
            ) : (
              filteredInstitutions.map((inst) => {
                const selected = selectedInstitution?.id === inst.id;
                const primaryPhone = extractPrimaryPhone(
                  inst.emergencyPhone || inst.phone,
                );
                const insuranceShort =
                  INSURANCE_TIER_LABELS[inst.commercialInsuranceTier].shortLabel;

                return (
                  <div
                    key={inst.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectInstitution(inst)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectInstitution(inst);
                      }
                    }}
                    className={`w-full text-left px-4 py-3 cursor-pointer ${
                      selected
                        ? 'bg-[var(--accent-soft)] border-l-4 border-l-[var(--accent-primary)]'
                        : 'hover:bg-[var(--bg-page)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {inst.name}
                      </h3>
                      <span
                        className={`shrink-0 text-[13px] font-semibold ${
                          inst.emergencyTier === 'critical_center'
                            ? 'text-[var(--status-danger)]'
                            : inst.emergencyTier === 'basic_clinic_only'
                              ? 'text-[var(--ink-secondary)]'
                              : 'text-[var(--accent-primary)]'
                        }`}
                      >
                        {inst.level || inst.category}
                      </span>
                    </div>

                    <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                      {inst.district} · {OWNERSHIP_LABELS[inst.ownership]} ·{' '}
                      <span
                        className={
                          inst.commercialInsuranceTier === 'likely_covered'
                            ? 'text-[var(--status-ok)] font-medium'
                            : inst.commercialInsuranceTier === 'private_high_risk'
                              ? 'text-[var(--status-danger)] font-medium'
                              : 'text-[var(--status-warn)] font-medium'
                        }
                      >
                        {insuranceShort}
                      </span>
                    </p>

                    <p className="mt-1 text-[13px] text-[var(--ink-primary)]">
                      {formatCapabilitySummary(inst)}
                    </p>

                    {inst.transparencyFlag === 'opaque_risk' && (
                      <p className="mt-1 flex items-start gap-1.5 text-[13px] font-semibold text-[var(--status-danger)]">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          信息不透明 · 存在风险
                          {inst.transparencyIssueDetail ? `：${inst.transparencyIssueDetail}` : ''}
                        </span>
                      </p>
                    )}

                    {inst.transparencyFlag === 'discrepancy_warning' && (
                      <p className="mt-1 flex items-start gap-1.5 text-[13px] font-semibold text-[var(--status-warn)]">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          存在口径不一致
                          {inst.transparencyIssueDetail ? `：${inst.transparencyIssueDetail}` : ''}
                        </span>
                      </p>
                    )}

                    {inst.confusionWarning && (
                      <p className="mt-1 text-[13px] text-[var(--status-warn)] line-clamp-1">
                        院区提示：{inst.confusionWarning}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2 text-[13px]">
                      <span className="text-[var(--ink-secondary)] truncate">
                        {inst.address}
                      </span>
                      {primaryPhone && (
                        <a
                          href={toTelHref(primaryPhone)}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 shrink-0 text-[var(--accent-primary)] font-medium tabular-nums hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{primaryPhone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div
          className={`${
            mobilePane === 'map' ? 'block' : 'hidden lg:block'
          } bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg overflow-hidden h-[62dvh] lg:h-[calc(100dvh-215px)] min-h-[460px]`}
        >
          <HefeiMap
            institutions={filteredInstitutions}
            selectedId={selectedInstitution?.id ?? null}
            onSelect={onSelectInstitution}
            activeDistrict={activeDistrict}
            onSelectDistrict={setActiveDistrict}
            triageMode={triageMode}
          />
        </div>
      </div>
    </section>
  );
}

export default TriageWorkspace;
