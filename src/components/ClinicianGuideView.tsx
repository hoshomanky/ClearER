import { useState } from 'react';
import type { JSX } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  HeartPulse,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { CLINICIAN_SELF_RESCUE_GUIDE } from '../data/editorialContent';

const SECTION_ANCHORS = [
  { id: 'red-flags', label: '儿童致命红旗征' },
  { id: 'triage-4-tier', label: '急诊四级分诊与 15 秒话术' },
  { id: 'backends', label: '真急救 5 大后台' },
  { id: 'pediatric-splits', label: '儿科年龄与专科切割' },
  { id: 'transfer-kit', label: '稳定化转运与资料 4 件套' },
  { id: 'consent', label: '知情同意 3 问' },
  { id: 'first-aid', label: '黄金 4 分钟家庭急救' },
];

function getTriageZoneClass(zone: string): string {
  if (zone.includes('红')) return 'text-[var(--status-danger)] font-bold';
  if (zone.includes('橙')) return 'text-[#C2410C] font-bold';
  if (zone.includes('黄')) return 'text-[var(--status-warn)] font-semibold';
  return 'text-[var(--status-ok)] font-semibold';
}

export function ClinicianGuideView(): JSX.Element {
  const [copiedNurseScript, setCopiedNurseScript] = useState(false);
  const [checkedKit, setCheckedKit] = useState<boolean[]>(() =>
    CLINICIAN_SELF_RESCUE_GUIDE.transferFourItemKit.map(() => false),
  );
  const [heimlichMode, setHeimlichMode] = useState<'infant' | 'child_adult'>('infant');

  const checkedCount = checkedKit.filter(Boolean).length;

  async function handleCopyNurseScript(): Promise<void> {
    try {
      await navigator.clipboard.writeText(CLINICIAN_SELF_RESCUE_GUIDE.fifteenSecondNurseScript);
      setCopiedNurseScript(true);
      window.setTimeout(() => setCopiedNurseScript(false), 2200);
    } catch {
      setCopiedNurseScript(false);
    }
  }

  function toggleKitItem(idx: number): void {
    setCheckedKit((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  }

  function resetKit(): void {
    setCheckedKit(CLINICIAN_SELF_RESCUE_GUIDE.transferFourItemKit.map(() => false));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {/* Prominent Medical Disclaimer */}
      <section
        aria-label="重要医学免责声明"
        className="rounded-lg border border-[#FECACA] border-l-4 border-l-[var(--status-danger)] bg-[#FEF2F2] p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="w-5 h-5 text-[var(--status-danger)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-[16px] font-bold text-[var(--status-danger)]">
              重要医学免责声明与紧急呼救提示
            </h2>
            <p className="text-[14px] text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
              {CLINICIAN_SELF_RESCUE_GUIDE.medicalDisclaimer}
            </p>
          </div>
        </div>

        <a
          href="tel:120"
          className="inline-flex items-center gap-2 self-start md:self-center px-4 py-2.5 rounded-md bg-[var(--status-danger)] text-white text-[14px] font-bold tabular-nums hover:opacity-95 whitespace-nowrap shrink-0"
        >
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          <span>立即拨打 120</span>
        </a>
      </section>

      {/* Page heading + anchor bar */}
      <section className="space-y-4 border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1.5">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)] leading-snug">
            急诊与重症医生视角：院前自救与抢救室沟通指南
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            帮助家庭识别心肺脑失代偿红旗征、用 15 秒客观体征配合急诊预检分诊、在黄金 4 分钟内实施正确现场急救并规避致命禁忌。
          </p>
        </div>

        <nav aria-label="医生自救指南导航" className="flex flex-wrap gap-2">
          {SECTION_ANCHORS.map((item) => (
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

      {/* 1. Pediatric Red Flags */}
      <section id="red-flags" className="space-y-6 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            儿童致命红旗征速辨卡
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            医生在抢救室最盯紧的不是体温计上的 39℃ 还是 40℃，而是提示循环灌注、呼吸肌代偿与中枢神经即将失守的客观信号。
          </p>
        </div>

        {/* Myocarditis disguise */}
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-[var(--status-danger)]">
            <HeartPulse className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.myocarditis.title}
            </h3>
          </div>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            <span className="font-semibold text-[var(--ink-primary)]">早期伪装：</span>
            {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.myocarditis.disguise}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[14px] text-[var(--ink-primary)] max-w-[65ch]">
            {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.myocarditis.inconsistentSignals.map(
              (sig) => (
                <li key={sig} className="leading-relaxed">
                  {sig}
                </li>
              ),
            )}
          </ul>
          <p className="rounded-md bg-[#FEF2F2] px-3.5 py-2.5 text-[14px] font-semibold text-[var(--status-danger)] max-w-[65ch]">
            立即行动：{CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.myocarditis.action}
          </p>
        </div>

        {/* WHO Respiratory Rate Table */}
        <div className="space-y-3">
          <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
            儿童正常心率与 WHO 分龄呼吸增快红旗阈值（安静未哭闹时计数整 1 分钟）
          </h3>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                  <th className="py-3 px-3.5 min-w-[160px]">年龄段</th>
                  <th className="py-3 px-3 whitespace-nowrap">安静正常心率</th>
                  <th className="py-3 px-3 whitespace-nowrap">正常呼吸频率</th>
                  <th className="py-3 px-3 whitespace-nowrap">WHO 呼吸增快红旗阈值</th>
                  <th className="py-3 px-3.5 min-w-[230px]">极危重呼吸信号</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
                {CLINICIAN_SELF_RESCUE_GUIDE.whoRespiratoryTable.map((row) => (
                  <tr key={row.ageGroup} className="align-top">
                    <td className="py-3 px-3.5 font-semibold text-[var(--ink-primary)] text-[14px]">
                      {row.ageGroup}
                    </td>
                    <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                      {row.normalHr}
                    </td>
                    <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                      {row.normalRr}
                    </td>
                    <td className="py-3 px-3 font-bold text-[var(--status-danger)] whitespace-nowrap">
                      {row.whoThreshold}
                    </td>
                    <td className="py-3 px-3.5 text-[var(--ink-primary)] leading-relaxed">
                      {row.criticalSigns}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-[14px] font-medium text-[var(--status-warn)]">
            关键警示：呼吸从特别快突然变得很慢、很微弱，不是好转，而是呼吸肌疲劳、即将呼吸骤停的极端危象！
          </p>
        </div>

        {/* CRT Test + Febrile Seizure */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              {CLINICIAN_SELF_RESCUE_GUIDE.crtTest.title}
            </h3>
            <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed tabular-nums">
              <span className="font-semibold text-[var(--ink-primary)]">操作方法：</span>
              {CLINICIAN_SELF_RESCUE_GUIDE.crtTest.method}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[14px] tabular-nums">
              <div className="rounded-md bg-[var(--bg-page)] p-3">
                <div className="font-semibold text-[var(--status-ok)]">正常参考值</div>
                <div className="text-[var(--ink-primary)] mt-1">
                  {CLINICIAN_SELF_RESCUE_GUIDE.crtTest.normal}
                </div>
              </div>
              <div className="rounded-md bg-[#FEF2F2] p-3">
                <div className="font-bold text-[var(--status-danger)]">红旗警告（冷休克）</div>
                <div className="text-[var(--ink-primary)] mt-1">
                  {CLINICIAN_SELF_RESCUE_GUIDE.crtTest.warning}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.febrileSeizureVsCns.title}
            </h3>
            <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed tabular-nums">
              <span className="font-semibold text-[var(--status-ok)]">单纯性热性惊厥：</span>
              {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.febrileSeizureVsCns.simpleFeatures}
            </p>
            <div className="space-y-1.5">
              <div className="text-[14px] font-semibold text-[var(--status-danger)]">
                必须高度警惕复杂性热性惊厥或颅内感染的红旗信号：
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[14px] text-[var(--ink-primary)] tabular-nums">
                {CLINICIAN_SELF_RESCUE_GUIDE.pediatricRedFlags.febrileSeizureVsCns.dangerRedFlags.map(
                  (flag) => (
                    <li key={flag} className="leading-relaxed">
                      {flag}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ER 4-tier triage & 15s nurse script */}
      <section id="triage-4-tier" className="space-y-5 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            急诊预检分诊四级四区制与分诊台 15 秒汇报话术
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            国家卫健委急诊规范明确急诊按病情危重度分级分区接诊，绝不按挂号先后排队。发现红旗征时，15 秒报出客观生命体征能最快争取红区或橙区评估。
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 whitespace-nowrap">分诊级别</th>
                <th className="py-3 px-3 whitespace-nowrap">病情定义</th>
                <th className="py-3 px-3 whitespace-nowrap">分区颜色</th>
                <th className="py-3 px-3 whitespace-nowrap">目标响应时间</th>
                <th className="py-3 px-3.5 min-w-[280px]">典型情形</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
              {CLINICIAN_SELF_RESCUE_GUIDE.erFourTierTriage.map((row) => (
                <tr key={row.tier} className="align-top">
                  <td className="py-3 px-3.5 font-bold text-[var(--ink-primary)] whitespace-nowrap text-[14px]">
                    {row.tier}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className={`py-3 px-3 whitespace-nowrap ${getTriageZoneClass(row.zone)}`}>
                    {row.zone}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                    {row.response}
                  </td>
                  <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.examples}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              分诊台 15 秒救命汇报话术
            </h3>
            <button
              type="button"
              onClick={handleCopyNurseScript}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] text-[13px] font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              {copiedNurseScript ? (
                <>
                  <Check className="w-4 h-4 text-[var(--status-ok)]" aria-hidden="true" />
                  <span className="text-[var(--status-ok)]">已复制汇报话术</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>一键复制话术</span>
                </>
              )}
            </button>
          </div>
          <blockquote className="rounded-md bg-[var(--accent-soft)] px-4 py-3 text-[14px] text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
            {CLINICIAN_SELF_RESCUE_GUIDE.fifteenSecondNurseScript}
          </blockquote>
        </div>
      </section>

      {/* 3. 5 Hidden Hospital Backends */}
      <section id="backends" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            真急救必需的 5 大后台配套（不能只看门头急诊灯箱）
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            能否真正救活危重病人，取决于这 5 个急诊后台与值班梯队是否 24 小时同步在线。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {CLINICIAN_SELF_RESCUE_GUIDE.fiveHiddenHospitalBackends.map((item) => (
            <div key={item.title} className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-2">
              <div className="md:col-span-4 text-[14px] font-bold text-[var(--ink-primary)]">
                {item.title}
              </div>
              <p className="md:col-span-8 text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch] tabular-nums">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Pediatric Department Splits */}
      <section id="pediatric-splits" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            儿科年龄与内外专科切割表（别跑错科和年龄段）
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            新生儿与大龄儿童分属不同重症单元；气道异物、睾丸扭转、肠套叠属小儿外科或内镜急症，普通儿科内科门诊无法处理。
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--ink-primary)]">
                <th className="py-3 px-3.5 min-w-[190px]">病症 / 年龄段</th>
                <th className="py-3 px-3 min-w-[210px]">必须去对的科室 / 中心</th>
                <th className="py-3 px-3.5 min-w-[280px]">黄金时间窗与踩坑提醒</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
              {CLINICIAN_SELF_RESCUE_GUIDE.pediatricDepartmentSplits.map((row) => (
                <tr key={row.condition} className="align-top">
                  <td className="py-3 px-3.5 font-semibold text-[var(--ink-primary)] text-[14px]">
                    {row.condition}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[var(--accent-primary)]">
                    {row.department}
                  </td>
                  <td className="py-3 px-3.5 text-[var(--ink-secondary)] leading-relaxed">
                    {row.windowAndTrap}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Stabilization & Transfer + Interactive 4-item Kit */}
      <section id="transfer-kit" className="space-y-6 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            稳定化优先于转运与救命资料包 4 件套
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            严禁在呼吸循环未稳态时自行“拔针开私家车冲去大医院”。转运前务必先稳住气道和循环，并由首诊医生直接向接收医院对接关键指标。
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 120 & Transfer checklist */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
              院际转运与 120 沟通核心核查项
            </h3>
            <ul className="space-y-2 text-[14px] text-[var(--ink-secondary)]">
              {CLINICIAN_SELF_RESCUE_GUIDE.call120Guide.interhospitalFiveChecks.map((chk) => (
                <li key={chk} className="leading-relaxed">
                  {chk}
                </li>
              ))}
            </ul>
            <div className="border-t border-[var(--border-hairline)] pt-3 space-y-1.5">
              <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                拨打 120 必讲清的 4 要素
              </div>
              <ul className="space-y-1.5 text-[13px] text-[var(--ink-secondary)]">
                {CLINICIAN_SELF_RESCUE_GUIDE.call120Guide.fourKeyElements.map((el) => (
                  <li key={el} className="leading-relaxed">
                    {el}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive 4-item transfer kit */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  转院随身“救命资料包 4 件套”交互核对
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                  已备齐 {checkedCount} / {CLINICIAN_SELF_RESCUE_GUIDE.transferFourItemKit.length} 项（可省下接诊至少 30 分钟摸索）
                </p>
              </div>
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={resetKit}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>重置</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {CLINICIAN_SELF_RESCUE_GUIDE.transferFourItemKit.map((item, idx) => {
                const isChecked = checkedKit[idx];
                return (
                  <label
                    key={item}
                    className={`flex items-start gap-3 rounded-md p-3 cursor-pointer ${
                      isChecked ? 'bg-[var(--accent-soft)]' : 'bg-[var(--bg-page)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleKitItem(idx)}
                      className="mt-1 h-4 w-4 accent-[var(--accent-primary)] shrink-0 cursor-pointer"
                    />
                    <span
                      className={`text-[14px] leading-relaxed ${
                        isChecked
                          ? 'text-[var(--ink-primary)] font-medium'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {item}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Informed Consent 3 Questions */}
      <section id="consent" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            抢救室知情同意沟通防僵局 3 问
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            面对气管插管、深静脉置管、CRRT 或 ECMO 知情同意书时，冷静问清这 3 句话，避免因害怕签字风险而错失最后抢救时间窗。
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {CLINICIAN_SELF_RESCUE_GUIDE.informedConsentThreeQuestions.map((q) => (
            <div key={q} className="p-4 sm:p-5 text-[14px] font-medium text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
              {q}
            </div>
          ))}
        </div>
      </section>

      {/* 7. Golden 4 Minutes Home First Aid */}
      <section id="first-aid" className="space-y-5 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            跑赢 120 的“黄金 4 分钟”家庭急救操作与致命禁忌
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            心跳骤停或完全气道窒息发生后 4-6 分钟内大脑即可能发生不可逆损伤，第一目击者的规范动作与避开错误土方决定预后。
          </p>
        </div>

        <div className="space-y-4">
          {CLINICIAN_SELF_RESCUE_GUIDE.goldenFourMinutesFirstAid.map((item, idx) => {
            const isHeimlich = idx === 1;
            return (
              <div
                key={item.title}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{item.title}</h3>

                  {isHeimlich && (
                    <div
                      role="tablist"
                      aria-label="海姆立克急救法年龄切换"
                      className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 self-start sm:self-auto"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={heimlichMode === 'infant'}
                        onClick={() => setHeimlichMode('infant')}
                        className={`px-3 py-1 rounded text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                          heimlichMode === 'infant'
                            ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        &lt; 1 岁婴儿
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={heimlichMode === 'child_adult'}
                        onClick={() => setHeimlichMode('child_adult')}
                        className={`px-3 py-1 rounded text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                          heimlichMode === 'child_adult'
                            ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        ≥ 1 岁儿童及成人
                      </button>
                    </div>
                  )}
                </div>

                {isHeimlich ? (
                  <div className="space-y-3 text-[14px]">
                    <p className="text-[var(--ink-secondary)] max-w-[65ch]">
                      {item.dos[0]}
                    </p>
                    {heimlichMode === 'infant' ? (
                      <div className="rounded-md bg-[var(--bg-page)] p-3.5 space-y-1.5">
                        <div className="font-bold text-[var(--accent-primary)]">
                          1 岁以下婴儿：5 次拍背 + 5 次胸部按压
                        </div>
                        <p className="text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
                          {item.dos[1]}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-md bg-[var(--bg-page)] p-3.5 space-y-1.5">
                        <div className="font-bold text-[var(--accent-primary)]">
                          1 岁以上儿童及成人：5 次背部拍击 + 5 次腹部冲击
                        </div>
                        <p className="text-[var(--ink-primary)] leading-relaxed max-w-[65ch]">
                          {item.dos[2]}
                        </p>
                      </div>
                    )}
                    <div className="flex items-start gap-2 rounded-md bg-[#FEF2F2] p-3 text-[var(--status-danger)] font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>禁忌：{item.donts.join(' ')}</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-[14px]">
                    <div className="md:col-span-7 space-y-2">
                      <div className="font-semibold text-[var(--status-ok)]">规范操作步骤</div>
                      <ul className="list-disc pl-5 space-y-1.5 text-[var(--ink-primary)] tabular-nums">
                        {item.dos.map((d) => (
                          <li key={d} className="leading-relaxed">
                            {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="md:col-span-5 rounded-md bg-[#FEF2F2] p-3.5 space-y-2 self-start">
                      <div className="font-bold text-[var(--status-danger)]">致命禁忌</div>
                      <ul className="list-disc pl-5 space-y-1.5 text-[var(--status-danger)]">
                        {item.donts.map((dont) => (
                          <li key={dont} className="leading-relaxed">
                            {dont}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default ClinicianGuideView;
