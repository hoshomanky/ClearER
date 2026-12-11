import { useEffect } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { UnifiedInstitution, VentilatorSupport } from '../types/medical';
import { buildAmapNavUrl, extractPhoneNumbers, toTelHref } from '../utils/geo';
import {
  EMERGENCY_TIER_LABELS,
  INSURANCE_TIER_LABELS,
  NIGHT_STATUS_LABELS,
  OWNERSHIP_LABELS,
  TRANSPARENCY_FLAG_LABELS,
  VERIFICATION_LEVEL_LABELS,
} from '../utils/triage';

export interface HospitalDetailDrawerProps {
  institution: UnifiedInstitution | null;
  onClose: () => void;
  onOpenContribute: (inst: UnifiedInstitution) => void;
}

function renderBoolStatus(
  value: boolean | 'unknown' | 'needs_phone_check' | undefined,
  trueLabel = '具备',
  falseLabel = '无此配置',
) {
  if (value === true) {
    return (
      <span className="font-semibold text-[var(--status-ok)]">{trueLabel}</span>
    );
  }
  if (value === false) {
    return (
      <span className="font-medium text-[var(--status-danger)]">{falseLabel}</span>
    );
  }
  if (value === 'needs_phone_check') {
    return (
      <span className="font-medium text-[var(--status-warn)]">须致电核实</span>
    );
  }
  return <span className="text-[var(--ink-secondary)]">未公开 / 待核实</span>;
}

function renderVentilatorStatus(value: VentilatorSupport | undefined) {
  if (value === 'confirmed') {
    return <span className="font-semibold text-[var(--status-ok)]">确认配置</span>;
  }
  if (value === 'none') {
    return <span className="font-medium text-[var(--status-danger)]">无此配置</span>;
  }
  return <span className="text-[var(--ink-secondary)]">未公开 / 待核实</span>;
}

export function HospitalDetailDrawer({
  institution,
  onClose,
  onOpenContribute,
}: HospitalDetailDrawerProps) {
  useEffect(() => {
    if (!institution) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [institution, onClose]);

  if (!institution) return null;

  const emergencyPhones = extractPhoneNumbers(institution.emergencyPhone);
  const generalPhones = extractPhoneNumbers(institution.phone).filter(
    (p) => !emergencyPhones.includes(p),
  );
  const insuranceMeta = INSURANCE_TIER_LABELS[institution.commercialInsuranceTier];
  const amapUrl = buildAmapNavUrl(
    institution.coordinates.lat,
    institution.coordinates.lng,
    institution.name,
  );

  return (
    <div
      className="fixed inset-0 z-[1200] flex justify-end bg-black/35 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-hospital-name"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[560px] h-full bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="min-w-0">
            <h2
              id="drawer-hospital-name"
              className="text-[18px] font-bold text-[var(--ink-primary)] leading-snug"
            >
              {institution.name}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              {institution.district}
              {institution.subdistrict ? ` · ${institution.subdistrict}` : ''}
              {` · ${institution.category}`}
              {institution.level ? ` · ${institution.level}` : ''}
            </p>
            {institution.aliases.length > 0 && (
              <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                常用简称：{institution.aliases.join('、')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭机构详情"
            className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-[14px]">
          {institution.transparencyFlag === 'opaque_risk' && (
            <div className="p-3.5 rounded-md bg-red-50 border border-red-200 border-l-4 border-l-[var(--status-danger)]">
              <div className="flex items-start gap-2">
                <ShieldAlert
                  className="w-4 h-4 text-[var(--status-danger)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-[14px] font-bold text-[var(--status-danger)]">
                    {TRANSPARENCY_FLAG_LABELS.opaque_risk.label}
                  </h3>
                  <p className="text-[13px] text-[var(--ink-primary)] leading-relaxed">
                    {institution.transparencyIssueDetail ||
                      TRANSPARENCY_FLAG_LABELS.opaque_risk.description}
                  </p>
                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    避坑建议：急危重症与商业住院险患者请勿在未核实前盲目赴院或办理住院，建议先致电 0551-12320 或查验国家卫健委执业登记（zgcx.nhc.gov.cn）。
                  </p>
                </div>
              </div>
            </div>
          )}

          {institution.transparencyFlag === 'discrepancy_warning' && (
            <div className="p-3.5 rounded-md bg-amber-50 border border-amber-200 border-l-4 border-l-[var(--status-warn)]">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-[14px] font-bold text-[var(--status-warn)]">
                    {TRANSPARENCY_FLAG_LABELS.discrepancy_warning.label}
                  </h3>
                  <p className="text-[13px] text-[var(--ink-primary)] leading-relaxed">
                    {institution.transparencyIssueDetail ||
                      TRANSPARENCY_FLAG_LABELS.discrepancy_warning.description}
                  </p>
                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    避坑建议：就医或商保报销前请以《医疗机构执业许可证》登记名称及实际所在院区为准，勿仅凭牌子或托管简称判断救治能力与赔付资格。
                  </p>
                </div>
              </div>
            </div>
          )}

          {institution.confusionWarning && (
            <div className="p-3.5 rounded-md bg-amber-50 border border-amber-200 border-l-4 border-l-[var(--status-warn)]">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">
                    院区与名称混淆预警
                  </h3>
                  <p className="mt-1 text-[13px] text-[var(--ink-primary)] leading-relaxed">
                    {institution.confusionWarning}
                  </p>
                </div>
              </div>
            </div>
          )}

          <section className="space-y-2.5 border-b border-[var(--border-hairline)] pb-4">
            <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">
              位置、高德导航与联系电话
            </h3>
            <div className="flex items-start gap-2 text-[14px] text-[var(--ink-primary)]">
              <MapPin
                className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1"
                aria-hidden="true"
              />
              <div>
                <p>{institution.address}</p>
                <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
                  {institution.coordinatePrecision === 'exact'
                    ? '坐标精度：已核实精确院区坐标（WGS-84 已转换高德 GCJ-02）'
                    : '坐标精度：按区县中心近似定位，出发导航前请核对上方街道门牌'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={amapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-90"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>高德地图导航</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              {emergencyPhones.map((phone) => (
                <a
                  key={`er-${phone}`}
                  href={toTelHref(phone)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--status-danger)] text-[var(--status-danger)] bg-red-50 text-[13px] font-semibold tabular-nums hover:bg-red-100"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>急诊电话 {phone}</span>
                </a>
              ))}

              {generalPhones.map((phone) => (
                <a
                  key={`gen-${phone}`}
                  href={toTelHref(phone)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-[var(--ink-primary)] bg-[var(--bg-surface)] text-[13px] font-medium tabular-nums hover:bg-[var(--bg-subtle)]"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>

            {institution.phone && (
              <p className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
                登记电话原文：{institution.phone}
              </p>
            )}
          </section>

          <section className="space-y-2.5 border-b border-[var(--border-hairline)] pb-4">
            <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">
              举办性质、财政归属与商保理赔口径
            </h3>
            <dl className="divide-y divide-[var(--border-hairline)] text-[13px]">
              <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                <dt className="font-semibold text-[var(--ink-secondary)]">举办性质</dt>
                <dd className="text-[var(--ink-primary)]">
                  <span className="font-semibold">
                    {OWNERSHIP_LABELS[institution.ownership]}
                  </span>
                  {institution.ownershipDetail ? `：${institution.ownershipDetail}` : ''}
                </dd>
              </div>
              {institution.creditCode && (
                <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                  <dt className="font-semibold text-[var(--ink-secondary)]">信用代码</dt>
                  <dd className="text-[var(--ink-primary)] tabular-nums font-medium">
                    {institution.creditCode}
                  </dd>
                </div>
              )}
              <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                <dt className="font-semibold text-[var(--ink-secondary)]">信息透明度</dt>
                <dd
                  className={`font-semibold ${
                    institution.transparencyFlag === 'opaque_risk'
                      ? 'text-[var(--status-danger)]'
                      : institution.transparencyFlag === 'discrepancy_warning'
                        ? 'text-[var(--status-warn)]'
                        : 'text-[var(--status-ok)]'
                  }`}
                >
                  {TRANSPARENCY_FLAG_LABELS[institution.transparencyFlag].label}
                </dd>
              </div>
              {institution.fundingNote && (
                <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                  <dt className="font-semibold text-[var(--ink-secondary)]">拨款与治理</dt>
                  <dd className="text-[var(--ink-primary)] leading-relaxed">
                    {institution.fundingNote}
                  </dd>
                </div>
              )}
              <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                <dt className="font-semibold text-[var(--ink-secondary)]">急救层级</dt>
                <dd className="text-[var(--ink-primary)]">
                  {EMERGENCY_TIER_LABELS[institution.emergencyTier]}
                </dd>
              </div>
              <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                <dt className="font-semibold text-[var(--ink-secondary)]">商保理赔</dt>
                <dd className="text-[var(--ink-primary)]">
                  <span
                    className={`font-semibold ${
                      institution.commercialInsuranceTier === 'likely_covered'
                        ? 'text-[var(--status-ok)]'
                        : institution.commercialInsuranceTier === 'private_high_risk'
                          ? 'text-[var(--status-danger)]'
                          : 'text-[var(--status-warn)]'
                    }`}
                  >
                    {insuranceMeta.label}
                  </span>
                  <p className="mt-1 text-[var(--ink-secondary)] leading-relaxed">
                    {institution.commercialInsuranceNote}
                  </p>
                </dd>
              </div>
              <div className="py-2 grid grid-cols-[104px_1fr] gap-3">
                <dt className="font-semibold text-[var(--ink-secondary)]">核验状态</dt>
                <dd className="text-[var(--ink-primary)]">
                  {VERIFICATION_LEVEL_LABELS[institution.verificationLevel]}
                </dd>
              </div>
            </dl>
          </section>

          <section className="space-y-3 border-b border-[var(--border-hairline)] pb-4">
            <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">
              急诊、重症与夜间后台能力矩阵
            </h3>

            {institution.capabilities ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] bg-[var(--bg-subtle)] p-3.5 rounded-md border border-[var(--border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">成人 ECMO</span>
                  {renderBoolStatus(institution.capabilities.ecmoAdult)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">儿童 ECMO</span>
                  {renderBoolStatus(institution.capabilities.ecmoPediatric)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">儿童重症 PICU</span>
                  {renderBoolStatus(institution.capabilities.picu)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">新生儿 NICU</span>
                  {renderBoolStatus(institution.capabilities.nicu)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">成人 ICU</span>
                  {renderBoolStatus(institution.capabilities.adultIcu)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">24h 儿科急诊</span>
                  {renderBoolStatus(
                    institution.nightPediatricEr24h ??
                      institution.capabilities.pediatricEr24h,
                    '24h开放',
                    '夜间无/停诊',
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">24h 成人急诊</span>
                  {renderBoolStatus(
                    institution.nightAdultEr24h ?? institution.capabilities.adultEr24h,
                    '24h开放',
                    '无24h成人急诊',
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">胸痛 / 卒中 / 创伤</span>
                  <span className="font-medium text-[var(--ink-primary)]">
                    {[
                      institution.capabilities.chestPainCenter ? '胸痛' : null,
                      institution.capabilities.strokeCenter ? '卒中' : null,
                      institution.capabilities.traumaCenter ? '创伤' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '未见官方认证'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[var(--ink-secondary)]">
                暂无细化重症学科台账记录；请结合下方“能做什么 / 不能做什么”与急救层级判断。
              </p>
            )}

            {institution.capabilities &&
              (institution.capabilities.ventilatorAdultInvasive !== undefined ||
                institution.capabilities.ventilatorPediatricInvasive !== undefined ||
                institution.capabilities.ventilatorNeonatal !== undefined ||
                institution.capabilities.ventilatorTransport !== undefined ||
                institution.capabilities.ventilatorNote ||
                institution.capabilities.snakebiteAntivenom === 'confirmed') && (
                <div className="space-y-2 border border-[var(--border-hairline)] rounded-md p-3.5 bg-[var(--bg-surface)]">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[13px] font-bold text-[var(--ink-primary)]">
                      呼吸机配置分层（成人 / 儿童 / 新生儿 / 转运）
                    </h4>
                    {institution.capabilities.snakebiteAntivenom === 'confirmed' && (
                      <span className="text-[13px] font-semibold text-[var(--status-ok)]">
                        储备抗蛇毒血清
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-secondary)]">成人有创呼吸机</span>
                      {renderVentilatorStatus(
                        institution.capabilities.ventilatorAdultInvasive,
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-secondary)]">儿童专用有创呼吸机</span>
                      {renderVentilatorStatus(
                        institution.capabilities.ventilatorPediatricInvasive,
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-secondary)]">新生儿 NICU 呼吸机</span>
                      {renderVentilatorStatus(
                        institution.capabilities.ventilatorNeonatal,
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-secondary)]">院前/转运呼吸机</span>
                      {renderVentilatorStatus(
                        institution.capabilities.ventilatorTransport,
                      )}
                    </div>
                  </div>
                  {institution.capabilities.ventilatorNote && (
                    <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed border-t border-[var(--border-hairline)] pt-2">
                      {institution.capabilities.ventilatorNote}
                    </p>
                  )}
                </div>
              )}

            {(institution.nightStatus || institution.nightDiagnostics) && (
              <div className="space-y-2 pt-1">
                {institution.nightStatus && (
                  <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
                    夜间状态：{NIGHT_STATUS_LABELS[institution.nightStatus]}
                  </p>
                )}
                {institution.nightDiagnostics && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[13px] border border-[var(--border-hairline)] rounded-md p-2.5">
                    <div>
                      <span className="block text-[var(--ink-secondary)]">24h CT</span>
                      {renderBoolStatus(institution.nightDiagnostics.ct24h, '具备', '无')}
                    </div>
                    <div>
                      <span className="block text-[var(--ink-secondary)]">24h 检验</span>
                      {renderBoolStatus(institution.nightDiagnostics.lab24h, '具备', '无')}
                    </div>
                    <div>
                      <span className="block text-[var(--ink-secondary)]">24h 血库</span>
                      {renderBoolStatus(institution.nightDiagnostics.bloodBank24h, '具备', '无')}
                    </div>
                    <div>
                      <span className="block text-[var(--ink-secondary)]">24h 急诊手术</span>
                      {renderBoolStatus(
                        institution.nightDiagnostics.emergencySurgery24h,
                        '具备',
                        '无',
                      )}
                    </div>
                  </div>
                )}
                {institution.nightNotes && (
                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    夜间值班说明：{institution.nightNotes}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h3 className="text-[14px] font-bold text-[var(--status-ok)] mb-2">
                能做什么
              </h3>
              <ul className="space-y-1.5 text-[13px] text-[var(--ink-primary)] list-disc pl-4 leading-relaxed">
                {institution.canDo.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-[var(--status-danger)] mb-2">
                不能做什么 / 风险边界
              </h3>
              <ul className="space-y-1.5 text-[13px] text-[var(--ink-primary)] list-disc pl-4 leading-relaxed">
                {institution.cannotDo.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-2 pb-2">
            <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">
              信息来源与纠错反馈
            </h3>
            {institution.sources.length > 0 ? (
              <ul className="space-y-1 text-[13px] text-[var(--ink-secondary)]">
                {institution.sources.map((src, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <span>•</span>
                    {src.url ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{src.label}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span>{src.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--ink-secondary)]">
                暂无附带外部链接，归入主目录核验线索。
              </p>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenContribute(institution)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-[13px] font-semibold hover:bg-[var(--border-hairline)] cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>提交此机构纠错或补充信用代码</span>
              </button>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

export default HospitalDetailDrawer;
