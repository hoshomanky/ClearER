import { useState } from 'react';
import type { JSX } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import compiledDataRaw from '../data/compiledData.json';
import {
  COMMUNITY_AND_TRAPS_GUIDE,
  ECMO_AND_GOVERNANCE_GUIDE,
  EDITORIAL_DISPATCH_CHANNELS,
} from '../data/editorialContent';
import type { CompiledDataset } from '../types/medical';
import { extractPhoneNumbers, toTelHref } from '../utils/geo';

const compiledData = compiledDataRaw as unknown as CompiledDataset;

const ANCHOR_ITEMS = [
  { id: 'matrix', label: '性质与理赔速查矩阵' },
  { id: 'district-community', label: '各区社区公私结构' },
  { id: 'governance', label: '公立自负盈亏与托管' },
  { id: 'commercial-traps', label: '商保 3 大拒赔坑' },
  { id: 'medicare-traps', label: '合肥医保 5 大规则坑' },
  { id: 'dispatch', label: '120 / 96560 / 黑救护车' },
  { id: 'scripts', label: '1 分钟核查话术' },
  { id: 'official-verify', label: '官方核验入口' },
];

const OFFICIAL_VERIFY_LINKS = [
  {
    name: '国家卫健委 · 全国医疗机构执业登记信息查询',
    url: 'https://zgcx.nhc.gov.cn/',
    domain: 'zgcx.nhc.gov.cn',
    steps:
      '选择“安徽省 -> 合肥市”，输入医院完整法定名称（非简称），核对执业许可证有效期、执业地址、所有制形式与核准诊疗科目（急诊医学科、重症医学科、儿科、小儿外科）。',
  },
  {
    name: '民政部 · 中国社会组织政务服务平台（国家社会组织法人库）',
    url: 'https://chinanpo.mca.gov.cn/',
    domain: 'chinanpo.mca.gov.cn',
    steps:
      '输入医疗机构或社区卫生服务中心全称检索；能查到登记记录的属于“民办非企业单位（社会服务机构）”，即社会办非公立机构，常规限公立百万医疗险易拒赔。',
  },
  {
    name: '合肥市卫生健康委员会官网',
    url: 'https://wjw.hefei.gov.cn/',
    domain: 'wjw.hefei.gov.cn',
    steps:
      '查阅合肥市公立医院名录、医疗机构审批公示、五大急救中心与危重儿童/新生儿救治中心官方红头文件及最新调整公告。',
  },
];

function formatPhoneAction(rawPhone: string): JSX.Element {
  const nums = extractPhoneNumbers(rawPhone);
  if (nums.length === 0) {
    return <span className="tabular-nums text-[var(--ink-primary)]">{rawPhone}</span>;
  }
  const primary = nums[0];
  return (
    <a
      href={toTelHref(primary)}
      className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-primary)] hover:underline tabular-nums whitespace-nowrap"
    >
      <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{primary}</span>
    </a>
  );
}

export function PolicyTrapsView(): JSX.Element {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showAllCommunityDistricts, setShowAllCommunityDistricts] = useState(false);

  const communityRows = compiledData.summary.communityByDistrict;
  const visibleCommunityRows = showAllCommunityDistricts
    ? communityRows
    : communityRows.slice(0, 7);

  async function handleCopyScript(text: string, idx: number): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => {
        setCopiedIdx((prev) => (prev === idx ? null : prev));
      }, 2200);
    } catch {
      setCopiedIdx(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {/* Page title + Anchor strip */}
      <section className="space-y-4 border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1.5">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug">
            医院性质、医保商保避坑与官方核验指南
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            拆解合肥多院区托管法人边界、社区医院公私结构差异、商业医疗险与合肥基本医保常见拒赔落差，并提供可复制核查话术与官方入口。
          </p>
        </div>

        <nav aria-label="本页章节导航" className="flex flex-wrap gap-2">
          {ANCHOR_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </section>

      {/* 1. Double Avoidance Matrix */}
      <section id="matrix" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            性质 × 等级 × 医保 × 商保 × 急救能力双避坑速查矩阵
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            看病不能只看门头大字或是否能刷医保卡。下表按法定性质与注册等级对照基本医保、百万医疗险和急救抢救上限。
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 min-w-[180px]">机构类型与代表实例</th>
                <th className="py-3 px-3 min-w-[160px]">所有制与注册等级</th>
                <th className="py-3 px-3 min-w-[175px]">合肥基本医保</th>
                <th className="py-3 px-3 min-w-[165px]">常规商业医疗险</th>
                <th className="py-3 px-3 min-w-[160px]">急救 / 重症能力</th>
                <th className="py-3 px-3.5 min-w-[180px]">避坑结论</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
              {COMMUNITY_AND_TRAPS_GUIDE.doubleAvoidanceMatrix.map((row) => (
                <tr key={row.type} className="align-top">
                  <td className="py-3 px-3.5">
                    <div className="font-semibold text-[var(--ink-primary)] text-[14px]">
                      {row.type}
                    </div>
                    <div className="text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      {row.examples}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-secondary)] leading-relaxed">
                    {row.ownershipAndLevel}
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-primary)] leading-relaxed tabular-nums">
                    {row.medicare}
                  </td>
                  <td className="py-3 px-3 leading-relaxed">
                    <span
                      className={
                        row.commercial.includes('常规全支持') || row.commercial.includes('多数支持')
                          ? 'text-[var(--status-ok)] font-semibold'
                          : 'text-[var(--status-danger)] font-semibold'
                      }
                    >
                      {row.commercial}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[var(--ink-secondary)] leading-relaxed">
                    {row.emergency}
                  </td>
                  <td className="py-3 px-3.5 font-medium text-[var(--ink-primary)] leading-relaxed">
                    {row.conclusion}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. District Community Public vs Private Breakdown */}
      <section id="district-community" className="space-y-6 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            蜀山 vs 包河及各区社区医院公私结构解析
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            合肥 121 家基层社区机构并非全是“政府办”。包河与庐阳高度纯公立化，而蜀山区（含政务区）同时存在政府办、三甲托管、央企运营与民办非企业四类主体。
          </p>
        </div>

        {/* 14-district summary table */}
        <div className="space-y-2.5">
          <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                  <th className="py-2.5 px-3.5 whitespace-nowrap">区县</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">基层总数</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">政府办纯公立</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">公立医院托管</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">央企医疗</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">民办非企业</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap text-right">性质待核验</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
                {visibleCommunityRows.map((row) => (
                  <tr
                    key={row.district}
                    className={row.district === '蜀山区' ? 'bg-[#FFFBEB]' : ''}
                  >
                    <td className="py-2.5 px-3.5 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      {row.district}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[var(--ink-primary)]">
                      {row.total}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--status-ok)] font-medium">
                      {row.publicGov}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--accent-primary)]">
                      {row.managed}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-secondary)]">
                      {row.stateEnterprise}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right ${
                        row.minfei > 0
                          ? 'text-[var(--status-warn)] font-semibold'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {row.minfei}
                    </td>
                    <td
                      className={`py-2.5 px-3.5 text-right ${
                        row.needsVerification > 0
                          ? 'text-[var(--status-warn)] font-semibold'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {row.needsVerification}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => setShowAllCommunityDistricts((v) => !v)}
            className="text-[13px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {showAllCommunityDistricts
              ? '收起后半部分区县'
              : `展开全部 ${communityRows.length} 个区县基层分布（含四县一市）`}
          </button>
        </div>

        {/* District structural contrast */}
        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {COMMUNITY_AND_TRAPS_GUIDE.districtCommunityProfiles.map((prof) => (
            <div key={prof.district} className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3 space-y-1">
                <div className="text-[14px] font-bold text-[var(--ink-primary)]">
                  {prof.district}
                </div>
                <div className="text-[13px] font-medium text-[var(--accent-primary)]">
                  {prof.pattern}
                </div>
              </div>
              <div className="md:col-span-6 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                {prof.anchors}
              </div>
              <div className="md:col-span-3 text-[13px] text-[var(--ink-primary)] bg-[var(--bg-page)] rounded-md p-2.5 leading-relaxed">
                {prof.tip}
              </div>
            </div>
          ))}
        </div>

        {/* Public vs Private community comparison */}
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-2.5 px-3.5 min-w-[140px]">对比维度</th>
                <th className="py-2.5 px-3.5 min-w-[240px]">政府办 / 公立医院托管社区中心</th>
                <th className="py-2.5 px-3.5 min-w-[240px]">社会办 / 民办非企业社区机构</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
              {COMMUNITY_AND_TRAPS_GUIDE.communityComparisonRows.map((row) => (
                <tr key={row.dimension} className="align-top">
                  <td className="py-2.5 px-3.5 font-semibold text-[var(--ink-primary)]">
                    {row.dimension}
                  </td>
                  <td className="py-2.5 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.publicText}
                  </td>
                  <td className="py-2.5 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.privateText}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 3 steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COMMUNITY_AND_TRAPS_GUIDE.communityThreeSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-1.5"
            >
              <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">{s.step}</h3>
              <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                {s.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Public Hospital Self-financing & Managed Custody Legal Responsibilities */}
      <section id="governance" className="space-y-6 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            公立医院自负盈亏机制与托管医联体法律权责
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            理解为什么“挂三甲牌子”的托管分院夜间抢救能力、医保结算等级和医疗赔偿责任主体与直属院区完全不同。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ECMO_AND_GOVERNANCE_GUIDE.governanceAndFinance.coreMechanism.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-2"
            >
              <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{item.title}</h3>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 min-w-[130px]">法律与运营维度</th>
                <th className="py-3 px-3.5 min-w-[240px]">直属多院区（同法人分支机构）</th>
                <th className="py-3 px-3.5 min-w-[240px]">托管 / 医联体合作医院（独立法人）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
              {ECMO_AND_GOVERNANCE_GUIDE.governanceAndFinance.legalModeComparison.map((row) => (
                <tr key={row.dimension} className="align-top">
                  <td className="py-3 px-3.5 font-semibold text-[var(--ink-primary)]">
                    {row.dimension}
                  </td>
                  <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.modeA}
                  </td>
                  <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.modeB}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Commercial Insurance 3 Traps */}
      <section id="commercial-traps" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            商业医疗险最常踩中的 3 大拒赔陷阱
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            普通百万医疗险条款通常要求“二级及以上公立医院普通部”，以下三类机构最易出现“能刷医保但商保拒赔”的情况。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {COMMUNITY_AND_TRAPS_GUIDE.commercialInsuranceTraps.map((trap) => (
            <div key={trap.title} className="p-4 sm:p-5 space-y-1.5">
              <h3 className="text-[16px] font-bold text-[var(--status-danger)]">{trap.title}</h3>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
                {trap.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Hefei Medicare 5 Traps */}
      <section id="medicare-traps" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            合肥基本医保 5 大报销规则落差
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            急诊留观未办住院、跨县域未规范转诊、新生儿超期参保都会带来数倍自付差异。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {COMMUNITY_AND_TRAPS_GUIDE.hefeiMedicareTraps.map((trap) => (
            <div key={trap.title} className="p-4 sm:p-5 space-y-1.5">
              <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{trap.title}</h3>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch] tabular-nums">
                {trap.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. 120 / 96560 / Black Ambulance Guide */}
      <section id="dispatch" className="space-y-5 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            分清 120、96560 官方非急救转运与非法“黑救护车”
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            危及生命的抢救拨打 120；稳定出院或非急救助行请认准合肥官方 0551-96560，拒绝院外非法改装黑救护车。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {EDITORIAL_DISPATCH_CHANNELS.map((ch) => (
            <div
              key={ch.name}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2"
            >
              <div className="text-[14px] font-bold text-[var(--ink-primary)]">{ch.name}</div>
              <div className="text-[16px]">{formatPhoneAction(ch.phone)}</div>
              <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">{ch.desc}</p>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[#FDE68A] border-l-4 border-l-[var(--status-warn)] bg-[#FFFBEB] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-[var(--status-warn)]">
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="text-[16px] font-bold text-[var(--status-warn)]">
              院外转运、夜间急诊与高价药保障提示
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[14px]">
            {COMMUNITY_AND_TRAPS_GUIDE.transportAndOutOfPocketGuide.map((item) => (
              <div key={item.title} className="space-y-1">
                <div className="font-semibold text-[var(--ink-primary)]">{item.title}</div>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. 1-minute verification scripts with Copy button */}
      <section id="scripts" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            1 分钟电话核查话术（一键复制直接使用）
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            就医住院或呼车前花 1 分钟按以下话术致电保险客服、医院导诊台或急救调度，可提前排除绝大部分理赔与跑空风险。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {COMMUNITY_AND_TRAPS_GUIDE.oneMinuteVerificationScripts.map((item, idx) => {
            const isCopied = copiedIdx === idx;
            return (
              <div key={item.scenario} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                    {item.scenario}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopyScript(item.script, idx)}
                    className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[13px] font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4 text-[var(--status-ok)]" aria-hidden="true" />
                        <span className="text-[var(--status-ok)]">已复制话术</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>一键复制话术</span>
                      </>
                    )}
                  </button>
                </div>
                <blockquote className="rounded-md bg-[var(--bg-subtle)] px-4 py-3 text-[14px] text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
                  {item.script}
                </blockquote>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Official Verification Links */}
      <section id="official-verify" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            官方免费核验入口与交叉查证方法
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            任何医院或社区中心的法定名称、所有制形式、执业地址与诊疗科目均可通过以下官方平台免费核对。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {OFFICIAL_VERIFY_LINKS.map((link) => (
            <div
              key={link.url}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-[65ch]">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{link.name}</h3>
                </div>
                <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                  {link.steps}
                </p>
              </div>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 self-start md:self-center px-3.5 py-2 rounded-md border border-[var(--accent-primary)] text-[13px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] whitespace-nowrap"
              >
                <span>打开 {link.domain}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          ))}

          <div className="p-4 sm:p-5 space-y-1.5">
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              微信小程序：“安徽医保公共服务”与“国家社会组织法人库”
            </h3>
            <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]">
              在微信搜索“安徽医保公共服务”，进入【地方专区：合肥市】→【定点医疗机构查询】可核对医保定点与官方登记等级（三级/二级/一级）；搜索“国家社会组织法人库”可快速排查是否属民办非企业单位。
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default PolicyTrapsView;
