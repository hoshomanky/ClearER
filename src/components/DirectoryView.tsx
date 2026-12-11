import { useMemo, useState } from 'react';
import { Download, Phone, PlusCircle, RotateCcw, Search } from 'lucide-react';
import type {
  CompiledDataset,
  HefeiDistrict,
  OwnershipType,
  TransparencyFlag,
  UnifiedInstitution,
  VerificationLevel,
} from '../types/medical';
import { extractPrimaryPhone, toTelHref } from '../utils/geo';
import {
  EMERGENCY_TIER_LABELS,
  HEFEI_DISTRICTS,
  INSURANCE_TIER_LABELS,
  OWNERSHIP_LABELS,
  TRANSPARENCY_FLAG_LABELS,
  VERIFICATION_LEVEL_LABELS,
} from '../utils/triage';

export interface DirectoryViewProps {
  institutions: UnifiedInstitution[];
  summary: CompiledDataset['summary'];
  onSelectInstitution: (inst: UnifiedInstitution) => void;
  onOpenContribute: (inst?: UnifiedInstitution | null) => void;
}

const CATEGORIES = [
  '综合医院',
  '中医医院',
  '专科医院',
  '妇幼保健院',
  '社区卫生服务中心',
  '乡镇卫生院',
  '社区卫生服务站',
];

function csvEscape(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function DirectoryView({
  institutions,
  summary,
  onSelectInstitution,
  onOpenContribute,
}: DirectoryViewProps) {
  const [districtFilter, setDistrictFilter] = useState<HefeiDistrict | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipType | 'ALL'>('ALL');
  const [insuranceFilter, setInsuranceFilter] = useState<
    UnifiedInstitution['commercialInsuranceTier'] | 'ALL'
  >('ALL');
  const [verificationFilter, setVerificationFilter] = useState<
    VerificationLevel | 'ALL'
  >('ALL');
  const [transparencyFilter, setTransparencyFilter] = useState<
    TransparencyFlag | 'ALL'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCommunityMatrix, setShowCommunityMatrix] = useState(true);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (districtFilter !== 'ALL' && inst.district !== districtFilter) return false;
      if (categoryFilter !== 'ALL' && inst.category !== categoryFilter) return false;
      if (ownershipFilter !== 'ALL' && inst.ownership !== ownershipFilter) return false;
      if (
        insuranceFilter !== 'ALL' &&
        inst.commercialInsuranceTier !== insuranceFilter
      ) {
        return false;
      }
      if (
        verificationFilter !== 'ALL' &&
        inst.verificationLevel !== verificationFilter
      ) {
        return false;
      }
      if (
        transparencyFilter !== 'ALL' &&
        inst.transparencyFlag !== transparencyFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        inst.name,
        ...inst.aliases,
        inst.district,
        inst.subdistrict,
        inst.address,
        inst.ownershipDetail,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [
    institutions,
    districtFilter,
    categoryFilter,
    ownershipFilter,
    insuranceFilter,
    verificationFilter,
    transparencyFilter,
    searchQuery,
  ]);

  const handleReset = () => {
    setDistrictFilter('ALL');
    setCategoryFilter('ALL');
    setOwnershipFilter('ALL');
    setInsuranceFilter('ALL');
    setVerificationFilter('ALL');
    setTransparencyFilter('ALL');
    setSearchQuery('');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hefei-medical-directory-${filtered.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      '机构名称',
      '区县',
      '街道/乡镇',
      '类别',
      '级别',
      '举办性质',
      '商保核赔口径',
      '急救层级',
      '信息透明度',
      '核验状态',
      '统一社会信用代码',
      '地址',
      '电话',
    ];
    const rows = filtered.map((inst) => [
      inst.id,
      inst.name,
      inst.district,
      inst.subdistrict,
      inst.category,
      inst.level,
      OWNERSHIP_LABELS[inst.ownership],
      INSURANCE_TIER_LABELS[inst.commercialInsuranceTier].shortLabel,
      EMERGENCY_TIER_LABELS[inst.emergencyTier],
      TRANSPARENCY_FLAG_LABELS[inst.transparencyFlag].shortLabel,
      VERIFICATION_LEVEL_LABELS[inst.verificationLevel],
      inst.creditCode ?? '',
      inst.address,
      inst.phone,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => csvEscape(String(cell ?? ''))).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hefei-medical-directory-${filtered.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            合肥全城 {summary.total} 家医疗机构与 14 区社区公私结构名录
          </h2>
          <p className="mt-1 text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            汇集主城区与四县一市共 {summary.hospitalsCount} 家医院及 {summary.communityCount} 家社区卫生服务中心/乡镇卫生院/服务站。支持按举办性质、商保口径与信息透明度检索及导出。
          </p>
          <p className="mt-1.5 text-[13px] tabular-nums text-[var(--ink-primary)]">
            全库信息透明度核查：
            <button
              type="button"
              onClick={() => setTransparencyFilter('opaque_risk')}
              className="font-semibold text-[var(--status-danger)] hover:underline cursor-pointer"
            >
              信息不透明·存在风险 {summary.byTransparencyFlag.opaque_risk} 家
            </button>
            {' · '}
            <button
              type="button"
              onClick={() => setTransparencyFilter('discrepancy_warning')}
              className="font-semibold text-[var(--status-warn)] hover:underline cursor-pointer"
            >
              存在口径不一致 {summary.byTransparencyFlag.discrepancy_warning} 家
            </button>
            {' · '}
            <button
              type="button"
              onClick={() => setTransparencyFilter('transparent_verified')}
              className="font-semibold text-[var(--status-ok)] hover:underline cursor-pointer"
            >
              信息透明·可核验 {summary.byTransparencyFlag.transparent_verified} 家
            </button>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenContribute(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-90 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>提交纠错 / 补充信用代码</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>导出 CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>导出 JSON</span>
          </button>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-subtle)]">
          <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
            14 区县社区医院公私举办结构对照表（共 {summary.communityCount} 家基层机构）
          </h3>
          <button
            type="button"
            onClick={() => setShowCommunityMatrix((prev) => !prev)}
            className="text-[13px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {showCommunityMatrix ? '收起对照表' : '展开对照表'}
          </button>
        </div>

        {showCommunityMatrix && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--ink-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">区县</th>
                  <th className="py-2.5 px-3 font-semibold">基层总数</th>
                  <th className="py-2.5 px-3 font-semibold">政府办公立</th>
                  <th className="py-2.5 px-3 font-semibold">公立医院托管/延伸</th>
                  <th className="py-2.5 px-3 font-semibold">央企/国企办</th>
                  <th className="py-2.5 px-3 font-semibold">民办非企业（非公立）</th>
                  <th className="py-2.5 px-3 font-semibold">待核验</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {summary.communityByDistrict.map((row) => {
                  const hasMinfei = row.minfei > 0 || row.needsVerification > 0;
                  return (
                    <tr
                      key={row.district}
                      onClick={() => {
                        setDistrictFilter(row.district);
                        setCategoryFilter('社区卫生服务中心');
                      }}
                      className="hover:bg-[var(--bg-page)] cursor-pointer"
                    >
                      <td className="py-2 px-3 font-semibold text-[var(--ink-primary)]">
                        {row.district}
                      </td>
                      <td className="py-2 px-3 font-semibold text-[var(--ink-primary)]">
                        {row.total}
                      </td>
                      <td className="py-2 px-3 text-[var(--status-ok)] font-medium">
                        {row.publicGov}
                      </td>
                      <td className="py-2 px-3 text-[var(--accent-primary)]">
                        {row.managed}
                      </td>
                      <td className="py-2 px-3 text-[var(--ink-secondary)]">
                        {row.stateEnterprise}
                      </td>
                      <td
                        className={`py-2 px-3 font-semibold ${
                          row.minfei > 0
                            ? 'text-[var(--status-danger)]'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {row.minfei}
                      </td>
                      <td
                        className={`py-2 px-3 ${
                          hasMinfei && row.needsVerification > 0
                            ? 'text-[var(--status-warn)] font-semibold'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {row.needsVerification}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              className="w-4 h-4 text-[var(--ink-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜机构全称、简称、地址或举办单位"
              aria-label="搜索全城名录"
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <select
            aria-label="按区县筛选"
            value={districtFilter}
            onChange={(e) =>
              setDistrictFilter(e.target.value as HefeiDistrict | 'ALL')
            }
            className="px-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            <option value="ALL">全部区县</option>
            {HEFEI_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="按机构类别筛选"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            <option value="ALL">全部类别</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="按举办性质筛选"
            value={ownershipFilter}
            onChange={(e) =>
              setOwnershipFilter(e.target.value as OwnershipType | 'ALL')
            }
            className="px-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            <option value="ALL">全部举办性质</option>
            {(Object.keys(OWNERSHIP_LABELS) as OwnershipType[]).map((key) => (
              <option key={key} value={key}>
                {OWNERSHIP_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            aria-label="按商保理赔口径筛选"
            value={insuranceFilter}
            onChange={(e) =>
              setInsuranceFilter(
                e.target.value as
                  | UnifiedInstitution['commercialInsuranceTier']
                  | 'ALL',
              )
            }
            className="px-3 py-2 text-[13px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            <option value="ALL">全部商保口径</option>
            {(
              Object.keys(INSURANCE_TIER_LABELS) as Array<
                UnifiedInstitution['commercialInsuranceTier']
              >
            ).map((key) => (
              <option key={key} value={key}>
                {INSURANCE_TIER_LABELS[key].shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-secondary)]">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              当前显示 <strong className="text-[var(--ink-primary)] tabular-nums">{filtered.length}</strong> /{' '}
              <span className="tabular-nums">{institutions.length}</span> 家机构
            </span>
            <select
              aria-label="按信息透明度筛选"
              value={transparencyFilter}
              onChange={(e) =>
                setTransparencyFilter(e.target.value as TransparencyFlag | 'ALL')
              }
              className="px-2.5 py-1 text-[13px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            >
              <option value="ALL">全部信息透明度</option>
              <option value="opaque_risk">
                存在风险 · 信息不透明 ({summary.byTransparencyFlag.opaque_risk})
              </option>
              <option value="discrepancy_warning">
                存在口径不一致 ({summary.byTransparencyFlag.discrepancy_warning})
              </option>
              <option value="transparent_verified">
                信息透明 · 可核验 ({summary.byTransparencyFlag.transparent_verified})
              </option>
            </select>
            <select
              aria-label="按核验状态筛选"
              value={verificationFilter}
              onChange={(e) =>
                setVerificationFilter(e.target.value as VerificationLevel | 'ALL')
              }
              className="px-2.5 py-1 text-[13px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            >
              <option value="ALL">全部核验状态</option>
              {(Object.keys(VERIFICATION_LEVEL_LABELS) as VerificationLevel[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {VERIFICATION_LEVEL_LABELS[key]}
                  </option>
                ),
              )}
            </select>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>重置全部筛选</span>
          </button>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                <th className="py-3 px-3 font-semibold min-w-[240px]">机构名称与地址</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">区县</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">类别与等级</th>
                <th className="py-3 px-3 font-semibold min-w-[140px]">举办性质</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">商保口径</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">信息透明度</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">核验状态</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">联系电话</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((inst) => {
                const phone = extractPrimaryPhone(inst.emergencyPhone || inst.phone);
                const insMeta = INSURANCE_TIER_LABELS[inst.commercialInsuranceTier];
                return (
                  <tr
                    key={inst.id}
                    onClick={() => onSelectInstitution(inst)}
                    className="hover:bg-[var(--bg-page)] cursor-pointer align-top"
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[14px] text-[var(--accent-primary)] hover:underline">
                        {inst.name}
                      </div>
                      <div className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
                        {inst.address}
                      </div>
                      {inst.confusionWarning && (
                        <div className="mt-0.5 text-[13px] text-[var(--status-warn)]">
                          混淆预警：{inst.confusionWarning}
                        </div>
                      )}
                      {inst.transparencyFlag !== 'transparent_verified' &&
                        inst.transparencyIssueDetail && (
                          <div
                            className={`mt-0.5 text-[13px] ${
                              inst.transparencyFlag === 'opaque_risk'
                                ? 'text-[var(--status-danger)]'
                                : 'text-[var(--status-warn)]'
                            }`}
                          >
                            {inst.transparencyIssueDetail}
                          </div>
                        )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[var(--ink-primary)]">
                      {inst.district}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[var(--ink-primary)]">
                      {inst.category}
                      {inst.level ? ` · ${inst.level}` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ink-primary)]">
                      {OWNERSHIP_LABELS[inst.ownership]}
                      {inst.creditCode && (
                        <div className="mt-0.5 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                          代码：{inst.creditCode}
                        </div>
                      )}
                    </td>
                    <td
                      className={`py-2.5 px-3 whitespace-nowrap font-semibold ${
                        inst.commercialInsuranceTier === 'likely_covered'
                          ? 'text-[var(--status-ok)]'
                          : inst.commercialInsuranceTier === 'private_high_risk'
                            ? 'text-[var(--status-danger)]'
                            : 'text-[var(--status-warn)]'
                      }`}
                    >
                      {insMeta.shortLabel}
                    </td>
                    <td
                      className={`py-2.5 px-3 whitespace-nowrap font-semibold ${
                        inst.transparencyFlag === 'opaque_risk'
                          ? 'text-[var(--status-danger)]'
                          : inst.transparencyFlag === 'discrepancy_warning'
                            ? 'text-[var(--status-warn)]'
                            : 'text-[var(--status-ok)]'
                      }`}
                    >
                      {TRANSPARENCY_FLAG_LABELS[inst.transparencyFlag].shortLabel}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[var(--ink-secondary)]">
                      {VERIFICATION_LEVEL_LABELS[inst.verificationLevel]}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                      {phone ? (
                        <a
                          href={toTelHref(phone)}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{phone}</span>
                        </a>
                      ) : (
                        <span className="text-[var(--ink-secondary)]">未公开</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default DirectoryView;
