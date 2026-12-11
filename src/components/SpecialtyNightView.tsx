import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Moon,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import compiledDataRaw from '../data/compiledData.json';
import type {
  CompiledDataset,
  NightDiagnostics,
  NightStatus,
  TransparencyFlag,
  UnifiedInstitution,
} from '../types/medical';
import { extractPhoneNumbers, toTelHref } from '../utils/geo';

const compiledData = compiledDataRaw as unknown as CompiledDataset;

export interface SpecialtyNightViewProps {
  onSelectInstitutionById: (id: string) => void;
}

type MainTab = 'night' | 'specialty';

type NightFilter =
  | 'all'
  | 'pediatric_24h'
  | 'adult_only'
  | 'closed_at_night'
  | 'needs_phone_check'
  | 'transparency_risk';

type SpecialtyCategoryKey =
  | 'pediatricSurgeryAndAirway'
  | 'rabiesClinics'
  | 'snakebiteAntivenom'
  | 'acutePoisoningAndHyperbaricOxygen'
  | 'severeBurns'
  | 'aedLookupChannels';

interface PediatricSurgeryEntry {
  id: string;
  hospitalName: string;
  district: string;
  address: string;
  phone: string;
  pediatricEr24h: boolean | string;
  hasPediatricSurgery: boolean | string;
  hasPediatricOrthopedics: boolean | string;
  hasPediatricBronchoscopy: boolean | string;
  capabilityNote: string;
}

interface RabiesClinicEntry {
  id: string;
  name: string;
  district: string;
  address: string;
  phone: string;
  is24h: boolean | string;
  serviceHours: string;
  hasImmunoglobulin: boolean | string;
  note: string;
}

interface SnakebiteEntry {
  id: string;
  hospitalName: string;
  district: string;
  address: string;
  phone: string;
  antivenomNote: string;
}

interface PoisoningEntry {
  id: string;
  hospitalName: string;
  district: string;
  address: string;
  phone: string;
  has24hHemoperfusion: boolean | string;
  hasHyperbaricOxygen: boolean | string;
  note: string;
}

interface BurnEntry {
  id: string;
  hospitalName: string;
  district: string;
  address: string;
  phone: string;
  isBurnCenter: boolean | string;
  pediatricSevereBurns: boolean | string;
  note: string;
}

interface AedChannelEntry {
  id: string;
  channelName: string;
  platform: string;
  steps: string[];
}

const NIGHT_TRAPS = [
  {
    title: '中科大附一院（省立医院）南区 vs 总院/北区',
    detail:
      '政务区南区（天鹅湖路 1 号）明确不设独立儿科急诊；西区（肿瘤医院）无社会普通儿科夜诊。儿童夜间急症请去庐江路总院或长丰北区。',
  },
  {
    title: '合肥市第一人民医院 淮河路本部 vs 滨湖院区',
    detail:
      '儿科与儿科急诊重心设在滨湖院区（长沙路 3200 号），淮河路本部夜间带娃就诊前务必先致电 0551-62183120 核实当晚排班。',
  },
  {
    title: '安徽省儿童医院 三里庵西区 vs 望江路/深圳路',
    detail:
      '望江路本院与深圳路总院具备 24h 全套儿科抢救、CT 与 PICU/ECMO；三里庵西区无 PICU/ECMO，深夜接诊与检查须致电 0551-65172057 确认。',
  },
  {
    title: '合肥市口腔医院 长江中路总院 vs 滨湖院区',
    detail:
      '夜间牙外伤、急性牙髓炎急诊集中于长江中路 265 号总院北二楼；滨湖院区与安徽天鹅湖口腔医院夜间均不常驻口腔急诊。',
  },
  {
    title: '安徽省第二人民医院 砀山路主院区 vs 黄山路南区',
    detail:
      '24h 急诊医学中心与 24h 眼科急诊位于北二环砀山路 1868 号主院区；黄山路南区夜间必须先拨总值班 0551-63672548 确认。',
  },
];

const SPECIALTY_TYPE_ZH: Record<string, string> = {
  comprehensive: '综合急诊',
  pediatric: '儿童专科',
  maternity_pediatric: '妇产儿童',
  ophthalmology: '眼科专科',
  dental: '口腔急诊',
  oncology: '肿瘤专科',
  infectious: '传染病定点',
  chest: '胸心专科',
  psychiatry: '精神心理',
  cardio: '心血管专科',
};

function renderPhoneLinks(rawPhone: string, fallbackText = '暂无公开电话'): JSX.Element {
  const phones = extractPhoneNumbers(rawPhone);
  if (phones.length === 0) {
    return <span className="text-[13px] text-[var(--ink-secondary)]">{fallbackText}</span>;
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {phones.map((num) => (
        <a
          key={num}
          href={toTelHref(num)}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent-primary)] hover:underline tabular-nums whitespace-nowrap"
        >
          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{num}</span>
        </a>
      ))}
    </div>
  );
}

function getNightStatusMeta(status: NightStatus): { label: string; colorClass: string } {
  switch (status) {
    case 'confirmed_24h_full':
      return { label: '24h 成人+儿科', colorClass: 'text-[var(--status-ok)] font-semibold' };
    case 'confirmed_24h_adult_only':
      return { label: '仅成人 · 无儿科', colorClass: 'text-[var(--status-warn)] font-semibold' };
    case 'confirmed_24h_specialty':
      return { label: '24h 专科急诊', colorClass: 'text-[var(--accent-primary)] font-semibold' };
    case 'confirmed_closed_at_night':
      return { label: '夜间停诊', colorClass: 'text-[var(--status-danger)] font-semibold' };
    case 'needs_phone_check':
    default:
      return { label: '须致电核实', colorClass: 'text-[var(--status-warn)] font-semibold' };
  }
}

function renderBoolCell(val: boolean | 'needs_phone_check' | string): JSX.Element {
  if (val === true) {
    return <span className="text-[13px] font-semibold text-[var(--status-ok)]">开放</span>;
  }
  if (val === false) {
    return <span className="text-[13px] font-medium text-[var(--status-danger)]">不开设</span>;
  }
  return <span className="text-[13px] font-medium text-[var(--status-warn)]">须电询</span>;
}

function renderDiagSummary(diag: NightDiagnostics): JSX.Element {
  const items: Array<{ label: string; val: boolean | 'needs_phone_check' }> = [
    { label: 'CT', val: diag.ct24h },
    { label: '检验', val: diag.lab24h },
    { label: '血库', val: diag.bloodBank24h },
    { label: '手术', val: diag.emergencySurgery24h },
  ];
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[13px] tabular-nums">
      {items.map((item) => {
        const mark = item.val === true ? '✓' : item.val === false ? '✕' : '?';
        const color =
          item.val === true
            ? 'text-[var(--status-ok)]'
            : item.val === false
              ? 'text-[var(--status-danger)]'
              : 'text-[var(--status-warn)]';
        return (
          <span key={item.label} className="whitespace-nowrap">
            <span className="text-[var(--ink-secondary)]">{item.label} </span>
            <span className={`font-semibold ${color}`}>{mark}</span>
          </span>
        );
      })}
    </div>
  );
}

export function SpecialtyNightView({
  onSelectInstitutionById,
}: SpecialtyNightViewProps): JSX.Element {
  const [mainTab, setMainTab] = useState<MainTab>('night');
  const [nightFilter, setNightFilter] = useState<NightFilter>('all');
  const [nightDistrict, setNightDistrict] = useState<string>('ALL');
  const [specialtyCategory, setSpecialtyCategory] =
    useState<SpecialtyCategoryKey>('pediatricSurgeryAndAirway');
  const [rabiesDistrict, setRabiesDistrict] = useState<string>('ALL');

  const nightCampuses = compiledData.nightErCampuses;
  const specialty = compiledData.specialtyEmergency;

  const institutionMap = useMemo(() => {
    const map = new Map<string, UnifiedInstitution>();
    for (const inst of compiledData.institutions) {
      map.set(inst.id, inst);
    }
    return map;
  }, []);

  const enrichedNightCampuses = useMemo(() => {
    return nightCampuses.map((campus) => {
      const linked = campus.matchedInstitutionId
        ? institutionMap.get(campus.matchedInstitutionId)
        : undefined;
      const transparencyFlag: TransparencyFlag =
        campus.transparencyFlag ?? linked?.transparencyFlag ?? 'transparent_verified';
      const transparencyIssueDetail =
        campus.transparencyIssueDetail ?? linked?.transparencyIssueDetail ?? '';
      return {
        ...campus,
        transparencyFlag,
        transparencyIssueDetail,
      };
    });
  }, [nightCampuses, institutionMap]);

  const pediatricSurgeryList = specialty.pediatricSurgeryAndAirway as PediatricSurgeryEntry[];
  const rabiesList = specialty.rabiesClinics as RabiesClinicEntry[];
  const snakebiteList = specialty.snakebiteAntivenom as SnakebiteEntry[];
  const poisoningList = specialty.acutePoisoningAndHyperbaricOxygen as PoisoningEntry[];
  const burnsList = specialty.severeBurns as BurnEntry[];
  const aedList = specialty.aedLookupChannels as AedChannelEntry[];

  const totalSpecialtyCount =
    pediatricSurgeryList.length +
    rabiesList.length +
    snakebiteList.length +
    poisoningList.length +
    burnsList.length +
    aedList.length;

  const nightDistrictOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of nightCampuses) set.add(c.district);
    return Array.from(set);
  }, [nightCampuses]);

  const rabiesDistrictOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rabiesList) set.add(r.district);
    return Array.from(set);
  }, [rabiesList]);

  const nightCounts = useMemo(() => {
    return {
      all: enrichedNightCampuses.length,
      pediatric_24h: enrichedNightCampuses.filter((c) => c.pediatricEr24h === true).length,
      adult_only: enrichedNightCampuses.filter(
        (c) =>
          c.nightStatus === 'confirmed_24h_adult_only' ||
          (c.adultEr24h === true && c.pediatricEr24h === false),
      ).length,
      closed_at_night: enrichedNightCampuses.filter(
        (c) => c.nightStatus === 'confirmed_closed_at_night',
      ).length,
      needs_phone_check: enrichedNightCampuses.filter(
        (c) =>
          c.nightStatus === 'needs_phone_check' ||
          c.pediatricEr24h === 'needs_phone_check' ||
          c.adultEr24h === 'needs_phone_check',
      ).length,
      transparency_risk: enrichedNightCampuses.filter(
        (c) =>
          c.transparencyFlag === 'opaque_risk' ||
          c.transparencyFlag === 'discrepancy_warning',
      ).length,
    };
  }, [enrichedNightCampuses]);

  const filteredNightCampuses = useMemo(() => {
    return enrichedNightCampuses.filter((c) => {
      if (nightDistrict !== 'ALL' && c.district !== nightDistrict) return false;
      switch (nightFilter) {
        case 'pediatric_24h':
          return c.pediatricEr24h === true;
        case 'adult_only':
          return (
            c.nightStatus === 'confirmed_24h_adult_only' ||
            (c.adultEr24h === true && c.pediatricEr24h === false)
          );
        case 'closed_at_night':
          return c.nightStatus === 'confirmed_closed_at_night';
        case 'needs_phone_check':
          return (
            c.nightStatus === 'needs_phone_check' ||
            c.pediatricEr24h === 'needs_phone_check' ||
            c.adultEr24h === 'needs_phone_check'
          );
        case 'transparency_risk':
          return (
            c.transparencyFlag === 'opaque_risk' ||
            c.transparencyFlag === 'discrepancy_warning'
          );
        case 'all':
        default:
          return true;
      }
    });
  }, [enrichedNightCampuses, nightFilter, nightDistrict]);

  const filteredRabies = useMemo(() => {
    if (rabiesDistrict === 'ALL') return rabiesList;
    return rabiesList.filter((r) => r.district === rabiesDistrict);
  }, [rabiesList, rabiesDistrict]);

  const nightFilterItems: Array<{ key: NightFilter; label: string; count: number }> = [
    { key: 'all', label: '全部', count: nightCounts.all },
    { key: 'pediatric_24h', label: '24h儿科确认开放', count: nightCounts.pediatric_24h },
    { key: 'adult_only', label: '仅成人·无儿科', count: nightCounts.adult_only },
    { key: 'closed_at_night', label: '夜间停诊', count: nightCounts.closed_at_night },
    { key: 'needs_phone_check', label: '须致电核实', count: nightCounts.needs_phone_check },
    { key: 'transparency_risk', label: '信息不透明/口径冲突', count: nightCounts.transparency_risk },
  ];

  const specialtyTabs: Array<{ key: SpecialtyCategoryKey; label: string; count: number }> = [
    {
      key: 'pediatricSurgeryAndAirway',
      label: '小儿外科与支气管镜',
      count: pediatricSurgeryList.length,
    },
    { key: 'rabiesClinics', label: '犬伤门诊', count: rabiesList.length },
    { key: 'snakebiteAntivenom', label: '抗蛇毒血清', count: snakebiteList.length },
    {
      key: 'acutePoisoningAndHyperbaricOxygen',
      label: '急性中毒与高压氧',
      count: poisoningList.length,
    },
    { key: 'severeBurns', label: '重度烧伤', count: burnsList.length },
    { key: 'aedLookupChannels', label: 'AED 查找入口', count: aedList.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1.5">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug">
            夜间急诊可用性与特种专科急救定点
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            针对 22:00-07:00 夜间错跑风险与六类高时效特种急症（异物、犬伤、蛇伤、中毒、烧伤、AED）提供可致电核实的定点清单。
          </p>
        </div>

        <div
          role="tablist"
          aria-label="夜间急诊与特种专科切换"
          className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'night'}
            onClick={() => setMainTab('night')}
            className={`px-3.5 py-2 rounded-md text-[14px] font-semibold tabular-nums whitespace-nowrap cursor-pointer ${
              mainTab === 'night'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            夜间急诊红绿灯 ({nightCampuses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'specialty'}
            onClick={() => setMainTab('specialty')}
            className={`px-3.5 py-2 rounded-md text-[14px] font-semibold tabular-nums whitespace-nowrap cursor-pointer ${
              mainTab === 'specialty'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            特种专科急救 ({totalSpecialtyCount})
          </button>
        </div>
      </section>

      {mainTab === 'night' ? (
        <div className="space-y-6">
          <section
            aria-label="5 大夜间错跑陷阱"
            className="rounded-lg border border-[#FECACA] border-l-4 border-l-[var(--status-danger)] bg-[#FEF2F2] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-[var(--status-danger)]">
              <Moon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h3 className="text-[16px] font-bold text-[var(--status-danger)]">
                5 大夜间错跑陷阱（22:00-07:00 出门前必看）
              </h3>
            </div>
            <p className="text-[14px] text-[var(--ink-primary)] max-w-[65ch]">
              官网未明示夜间儿科值班或急诊 CT/血库/手术资质的院区，一律标注为“须电询”，请先拨急诊电话确认再出发。
            </p>
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-[14px] text-[var(--ink-primary)] list-decimal pl-5">
              {NIGHT_TRAPS.map((trap) => (
                <li key={trap.title} className="leading-relaxed">
                  <span className="font-semibold">{trap.title}：</span>
                  <span className="text-[var(--ink-secondary)]">{trap.detail}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div
                role="tablist"
                aria-label="夜间急诊状态筛选"
                className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
              >
                {nightFilterItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={nightFilter === item.key}
                    onClick={() => setNightFilter(item.key)}
                    className={`px-3 py-1.5 rounded-md text-[13px] font-semibold tabular-nums whitespace-nowrap cursor-pointer ${
                      nightFilter === item.key
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.label} ({item.count})
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="night-district-filter"
                  className="text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap"
                >
                  按区县筛选
                </label>
                <select
                  id="night-district-filter"
                  value={nightDistrict}
                  onChange={(e) => setNightDistrict(e.target.value)}
                  className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--ink-primary)]"
                >
                  <option value="ALL">全部区县 ({nightCampuses.length})</option>
                  {nightDistrictOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <span className="text-[13px] text-[var(--ink-secondary)] tabular-nums whitespace-nowrap">
                  当前显示 {filteredNightCampuses.length} 家
                </span>
              </div>
            </div>

            <div className="text-[13px] text-[var(--ink-secondary)] flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>24h 后台图例：</span>
              <span className="text-[var(--status-ok)] font-semibold">✓ 公开确认具备</span>
              <span className="text-[var(--status-danger)] font-semibold">✕ 明确不具备</span>
              <span className="text-[var(--status-warn)] font-semibold">? 须致电核实</span>
              <span>· 点击蓝色院区名称可查看机构完整能力档案</span>
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                    <th className="py-3 px-3.5 min-w-[210px]">医院 / 分院区</th>
                    <th className="py-3 px-3 whitespace-nowrap">夜间判定</th>
                    <th className="py-3 px-3 whitespace-nowrap">24h 成人</th>
                    <th className="py-3 px-3 whitespace-nowrap">24h 儿科</th>
                    <th className="py-3 px-3 min-w-[140px]">CT / 检验 / 血库 / 手术</th>
                    <th className="py-3 px-3 min-w-[155px]">急诊 / 总值班电话</th>
                    <th className="py-3 px-3.5 min-w-[230px]">夜间实操提示</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  {filteredNightCampuses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 px-4 text-center text-[14px] text-[var(--ink-secondary)]">
                        当前筛选条件下暂无匹配院区，
                        <button
                          type="button"
                          onClick={() => {
                            setNightFilter('all');
                            setNightDistrict('ALL');
                          }}
                          className="ml-1 font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          查看全部 {nightCampuses.length} 家院区
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredNightCampuses.map((campus) => {
                    const statusMeta = getNightStatusMeta(campus.nightStatus);
                    const typeText =
                      SPECIALTY_TYPE_ZH[campus.nightSpecialtyType] ?? campus.nightSpecialtyType;
                    return (
                      <tr
                        key={campus.id}
                        className="align-top hover:bg-[var(--bg-page)]"
                      >
                        <td className="py-3 px-3.5">
                          {campus.matchedInstitutionId ? (
                            <button
                              type="button"
                              onClick={() => onSelectInstitutionById(campus.matchedInstitutionId!)}
                              className="text-left font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-start gap-1 cursor-pointer text-[14px]"
                            >
                              <span>{campus.name}</span>
                              <ExternalLink
                                className="w-3.5 h-3.5 mt-1 shrink-0 opacity-75"
                                aria-hidden="true"
                              />
                            </button>
                          ) : (
                            <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                              {campus.name}
                            </div>
                          )}
                          <div className="text-[13px] text-[var(--ink-secondary)] mt-0.5">
                            {campus.district} · {campus.level} · {typeText}
                          </div>
                        </td>
                        <td className={`py-3 px-3 whitespace-nowrap ${statusMeta.colorClass}`}>
                          {statusMeta.label}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(campus.adultEr24h)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(campus.pediatricEr24h)}
                        </td>
                        <td className="py-3 px-3">{renderDiagSummary(campus.nightDiagnostics)}</td>
                        <td className="py-3 px-3">{renderPhoneLinks(campus.erPhone)}</td>
                        <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed space-y-1.5">
                          <div>{campus.nightNotes}</div>
                          {campus.transparencyFlag === 'opaque_risk' && (
                            <div className="rounded bg-[#FEF2F2] px-2.5 py-1.5 text-[13px] text-[var(--status-danger)]">
                              <span className="font-bold">信息不透明 · 夜间存在跑空风险：</span>
                              <span>
                                {campus.transparencyIssueDetail ||
                                  '公开渠道未明确披露夜间急诊或儿科值班边界，出发前务必致电核实。'}
                              </span>
                            </div>
                          )}
                          {campus.transparencyFlag === 'discrepancy_warning' && (
                            <div className="rounded bg-[#FFFBEB] px-2.5 py-1.5 text-[13px] text-[var(--status-warn)]">
                              <span className="font-bold">存在口径不一致 · 须核实：</span>
                              <span>
                                {campus.transparencyIssueDetail ||
                                  '存在挂牌名义、停诊公告或第三方口径差异，请按官方公告核对。'}
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile list layout (zero horizontal overflow on 390px) */}
            <div className="md:hidden divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {filteredNightCampuses.length === 0 ? (
                <div className="p-6 text-center text-[14px] text-[var(--ink-secondary)]">
                  当前筛选条件下暂无匹配院区，
                  <button
                    type="button"
                    onClick={() => {
                      setNightFilter('all');
                      setNightDistrict('ALL');
                    }}
                    className="ml-1 font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    重置筛选
                  </button>
                </div>
              ) : (
                filteredNightCampuses.map((campus) => {
                const statusMeta = getNightStatusMeta(campus.nightStatus);
                return (
                  <div key={campus.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {campus.matchedInstitutionId ? (
                          <button
                            type="button"
                            onClick={() => onSelectInstitutionById(campus.matchedInstitutionId!)}
                            className="text-left font-semibold text-[var(--accent-primary)] hover:underline text-[14px] cursor-pointer"
                          >
                            {campus.name}
                          </button>
                        ) : (
                          <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                            {campus.name}
                          </div>
                        )}
                        <div className="text-[13px] text-[var(--ink-secondary)]">
                          {campus.district} · {campus.level}
                        </div>
                      </div>
                      <span className={`text-[13px] shrink-0 ${statusMeta.colorClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[13px] bg-[var(--bg-page)] rounded-md p-2.5">
                      <div>
                        <span className="text-[var(--ink-secondary)]">24h 成人：</span>
                        {renderBoolCell(campus.adultEr24h)}
                      </div>
                      <div>
                        <span className="text-[var(--ink-secondary)]">24h 儿科：</span>
                        {renderBoolCell(campus.pediatricEr24h)}
                      </div>
                      <div className="col-span-2 pt-1 border-t border-[var(--border-hairline)]">
                        {renderDiagSummary(campus.nightDiagnostics)}
                      </div>
                    </div>

                    <div>{renderPhoneLinks(campus.erPhone)}</div>
                    <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                      {campus.nightNotes}
                    </p>
                    {campus.transparencyFlag === 'opaque_risk' && (
                      <div className="rounded bg-[#FEF2F2] px-2.5 py-1.5 text-[13px] text-[var(--status-danger)] leading-relaxed">
                        <span className="font-bold">信息不透明 · 夜间存在跑空风险：</span>
                        <span>
                          {campus.transparencyIssueDetail ||
                            '公开渠道未明确披露夜间急诊或儿科值班边界，出发前务必致电核实。'}
                        </span>
                      </div>
                    )}
                    {campus.transparencyFlag === 'discrepancy_warning' && (
                      <div className="rounded bg-[#FFFBEB] px-2.5 py-1.5 text-[13px] text-[var(--status-warn)] leading-relaxed">
                        <span className="font-bold">存在口径不一致 · 须核实：</span>
                        <span>
                          {campus.transparencyIssueDetail ||
                            '存在挂牌名义、停诊公告或第三方口径差异，请按官方公告核对。'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Dynamic stock warning for rabies immunoglobulin & antivenom serum */}
          <section
            aria-label="冷链生物制品动态库存提醒"
            className="rounded-lg border border-[#FDE68A] border-l-4 border-l-[var(--status-warn)] bg-[#FFFBEB] p-4 sm:p-5 flex items-start gap-3"
          >
            <AlertTriangle
              className="w-5 h-5 text-[var(--status-warn)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-[16px] font-bold text-[var(--status-warn)]">
                狂犬病免疫球蛋白与抗蛇毒血清动态库存提醒
              </h3>
              <p className="text-[14px] text-[var(--ink-primary)] max-w-[65ch]">
                {specialty.criticalDisclaimer}
              </p>
            </div>
          </section>

          {/* 6-category segmented switcher */}
          <div
            role="tablist"
            aria-label="特种专科急救分类"
            className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {specialtyTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={specialtyCategory === tab.key}
                onClick={() => setSpecialtyCategory(tab.key)}
                className={`px-3 py-2 rounded-md text-[13px] font-semibold tabular-nums whitespace-nowrap cursor-pointer ${
                  specialtyCategory === tab.key
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {specialtyCategory === 'pediatricSurgeryAndAirway' && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  小儿外科、小儿骨科与儿童气道异物（支气管镜）24 小时急诊医院
                </h3>
                <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                  区分仅设普通小儿内科门诊的医院与真正具备 24 小时小儿外科手术、儿童骨科及儿童支气管镜异物取出能力的头部三甲医院。
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                      <th className="py-3 px-3.5 min-w-[200px]">医院与院区</th>
                      <th className="py-3 px-3 whitespace-nowrap">24h 儿科急诊</th>
                      <th className="py-3 px-3 whitespace-nowrap">小儿外科</th>
                      <th className="py-3 px-3 whitespace-nowrap">小儿骨科</th>
                      <th className="py-3 px-3 whitespace-nowrap">儿童支气管镜</th>
                      <th className="py-3 px-3 min-w-[140px]">电话</th>
                      <th className="py-3 px-3.5 min-w-[230px]">能力说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {pediatricSurgeryList.map((item) => (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                            {item.hospitalName}
                          </div>
                          <div className="text-[var(--ink-secondary)] mt-0.5">
                            {item.district} · {item.address}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.pediatricEr24h)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.hasPediatricSurgery)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.hasPediatricOrthopedics)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.hasPediatricBronchoscopy)}
                        </td>
                        <td className="py-3 px-3">{renderPhoneLinks(item.phone)}</td>
                        <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                          {item.capabilityNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-1.5 text-[14px] text-[var(--ink-secondary)]">
                <p className="font-semibold text-[var(--ink-primary)]">
                  普通小儿内科急诊与儿童外科/异物专科区别提醒
                </p>
                <p className="max-w-[65ch]">
                  合肥市一院滨湖院区、市二院、市三院虽设 24 小时儿科急诊，但主要承担小儿内科急诊或一般外伤清创；遇明确气管异物、肠套叠/睾丸扭转急诊手术或复杂小儿骨折，优先前往安徽省儿童医院、安医大一附院本部、中科大附一院总院或安医大二附院。
                </p>
              </div>
            </section>
          )}

          {specialtyCategory === 'rabiesClinics' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                    合肥市狂犬病暴露预防处置门诊（犬伤门诊）清单
                  </h3>
                  <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                    Ⅲ级暴露（出血、穿透伤、黏膜污染或舔舐破损皮肤）必须同时注射狂犬病免疫球蛋白；多数基层门诊球蛋白库存动态变化，出发前先致电确认。
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <label
                    htmlFor="rabies-district-filter"
                    className="text-[13px] font-medium text-[var(--ink-secondary)]"
                  >
                    区县筛选
                  </label>
                  <select
                    id="rabies-district-filter"
                    value={rabiesDistrict}
                    onChange={(e) => setRabiesDistrict(e.target.value)}
                    className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--ink-primary)]"
                  >
                    <option value="ALL">全部区县 ({rabiesList.length})</option>
                    {rabiesDistrictOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Explicit highlight for Shushan Xiyuan non-24h clinic */}
              <div className="rounded-lg border border-[#FECACA] border-l-4 border-l-[var(--status-danger)] bg-[#FEF2F2] p-4 flex items-start gap-3">
                <ShieldAlert
                  className="w-5 h-5 text-[var(--status-danger)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-[14px] text-[var(--ink-primary)] space-y-1">
                  <p className="font-bold text-[var(--status-danger)]">
                    夜间避坑：蜀山区西园街道社区卫生服务中心犬伤门诊开放时间为 08:00-20:00（非 24 小时）
                  </p>
                  <p className="text-[var(--ink-secondary)] max-w-[65ch]">
                    每日 20:00 后切勿跑往西园中心，蜀山及城区夜间动物致伤可前往中科大附一院感染病院（市传染病院 0551-63362999）、市一院淮河路本部（0551-62183120）、市一院滨湖院区（0551-82138120）或蜀经开中心。
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                      <th className="py-3 px-3.5 min-w-[220px]">犬伤门诊名称</th>
                      <th className="py-3 px-3 whitespace-nowrap">区县</th>
                      <th className="py-3 px-3 whitespace-nowrap">接诊时段</th>
                      <th className="py-3 px-3 whitespace-nowrap">免疫球蛋白</th>
                      <th className="py-3 px-3 min-w-[140px]">电话</th>
                      <th className="py-3 px-3.5 min-w-[210px]">地址与实操备注</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {filteredRabies.map((clinic) => {
                      const isNon24h = clinic.is24h === false;
                      return (
                        <tr
                          key={clinic.id}
                          className={`align-top ${isNon24h ? 'bg-[#FEF2F2]' : ''}`}
                        >
                          <td className="py-3 px-3.5 font-semibold text-[var(--ink-primary)] text-[14px]">
                            {clinic.name}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[var(--ink-secondary)]">
                            {clinic.district}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                            {clinic.is24h === true ? (
                              <span className="font-semibold text-[var(--status-ok)]">
                                {clinic.serviceHours}
                              </span>
                            ) : clinic.is24h === false ? (
                              <span className="font-bold text-[var(--status-danger)]">
                                {clinic.serviceHours}（非 24 小时）
                              </span>
                            ) : (
                              <span className="font-medium text-[var(--status-warn)]">
                                {clinic.serviceHours}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {clinic.hasImmunoglobulin === true ? (
                              <span className="font-semibold text-[var(--status-ok)]">备有</span>
                            ) : (
                              <span className="font-medium text-[var(--status-warn)]">
                                须致电核实
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">{renderPhoneLinks(clinic.phone, '暂未收录')}</td>
                          <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                            <div className="text-[var(--ink-primary)]">{clinic.address}</div>
                            <div className="mt-0.5">{clinic.note}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {specialtyCategory === 'snakebiteAntivenom' && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  蛇咬伤与抗蛇毒血清定点救治医院
                </h3>
                <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                  合肥以蝮蛇咬伤最常见；抗蛇毒血清效期短、库存动态波动（银环蛇/五步蛇血清尤稀缺），出发前或救护车上务必先致电急诊科或通过 120 调度核实现货。
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                      <th className="py-3 px-3.5 min-w-[220px]">医院名称</th>
                      <th className="py-3 px-3 whitespace-nowrap">区域</th>
                      <th className="py-3 px-3 min-w-[155px]">急诊电话</th>
                      <th className="py-3 px-3.5 min-w-[260px]">地址与血清储备说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {snakebiteList.map((item) => (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-3.5 font-semibold text-[var(--ink-primary)] text-[14px]">
                          {item.hospitalName}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[var(--ink-secondary)]">
                          {item.district}
                        </td>
                        <td className="py-3 px-3">{renderPhoneLinks(item.phone)}</td>
                        <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                          <div className="text-[var(--ink-primary)]">{item.address}</div>
                          <div className="mt-0.5">{item.antivenomNote}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {specialtyCategory === 'acutePoisoningAndHyperbaricOxygen' && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  急性中毒血液灌流解毒与一氧化碳中毒高压氧舱
                </h3>
                <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                  急性农药/药物中毒需 24h 急诊血液灌流（HP）/CRRT 清除毒物；重度一氧化碳中毒需尽早启动高压氧（HBO）预防迟发性脑病。
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                      <th className="py-3 px-3.5 min-w-[220px]">医院名称</th>
                      <th className="py-3 px-3 whitespace-nowrap">24h 血液灌流</th>
                      <th className="py-3 px-3 whitespace-nowrap">高压氧舱</th>
                      <th className="py-3 px-3 min-w-[150px]">电话</th>
                      <th className="py-3 px-3.5 min-w-[260px]">地址与救治说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {poisoningList.map((item) => (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                            {item.hospitalName}
                          </div>
                          <div className="text-[var(--ink-secondary)] mt-0.5">{item.district}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.has24hHemoperfusion)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.hasHyperbaricOxygen)}
                        </td>
                        <td className="py-3 px-3">{renderPhoneLinks(item.phone)}</td>
                        <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                          <div className="text-[var(--ink-primary)]">{item.address}</div>
                          <div className="mt-0.5">{item.note}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {specialtyCategory === 'severeBurns' && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  重度烧伤与烫伤（含儿童特重度烧伤）专科急救医院
                </h3>
                <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                  特重度大面积烧伤或伴吸入性气道损伤核心在于早期抗休克液体复苏、气管切开与烧伤 ICU；儿童特重度烧伤优先直达国家级烧伤临床重点专科。
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                      <th className="py-3 px-3.5 min-w-[220px]">医院名称</th>
                      <th className="py-3 px-3 whitespace-nowrap">烧伤专科中心</th>
                      <th className="py-3 px-3 whitespace-nowrap">儿童重度烧伤</th>
                      <th className="py-3 px-3 min-w-[150px]">电话</th>
                      <th className="py-3 px-3.5 min-w-[250px]">地址与救治定位</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {burnsList.map((item) => (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                            {item.hospitalName}
                          </div>
                          <div className="text-[var(--ink-secondary)] mt-0.5">{item.district}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.isBurnCenter)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {renderBoolCell(item.pediatricSevereBurns)}
                        </td>
                        <td className="py-3 px-3">{renderPhoneLinks(item.phone)}</td>
                        <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                          <div className="text-[var(--ink-primary)]">{item.address}</div>
                          <div className="mt-0.5">{item.note}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {specialtyCategory === 'aedLookupChannels' && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  合肥市 AED（自动体外除颤器）公共急救查找入口
                </h3>
                <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
                  院外心脏骤停黄金抢救时间仅 4 分钟；发现无意识无呼吸患者先立即拨打 120 并开始胸外按压，同步安排同伴按以下入口取最近 AED（地铁站、政务大厅、商圈、学校高频覆盖）。
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aedList.map((channel) => (
                  <div
                    key={channel.id}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
                      <h4 className="text-[16px] font-bold text-[var(--ink-primary)]">
                        {channel.channelName}
                      </h4>
                      <span className="text-[13px] font-medium text-[var(--accent-primary)]">
                        {channel.platform}
                      </span>
                    </div>
                    <ol className="list-decimal pl-5 space-y-1.5 text-[14px] text-[var(--ink-secondary)]">
                      {channel.steps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default SpecialtyNightView;
