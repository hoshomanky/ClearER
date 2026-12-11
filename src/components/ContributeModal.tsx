import { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { HefeiDistrict, UnifiedInstitution } from '../types/medical';
import { HEFEI_DISTRICTS } from '../utils/triage';

export interface ContributeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialInstitution?: UnifiedInstitution | null;
}

type SubmissionKind = 'correction' | 'credit_code' | 'night_er_update';

export function ContributeModal({
  isOpen,
  onClose,
  initialInstitution,
}: ContributeModalProps) {
  const [kind, setKind] = useState<SubmissionKind>('correction');
  const [institutionName, setInstitutionName] = useState('');
  const [district, setDistrict] = useState<HefeiDistrict>('蜀山区');
  const [creditCode, setCreditCode] = useState('');
  const [claimedOwnership, setClaimedOwnership] = useState('');
  const [details, setDetails] = useState('');
  const [sourceEvidence, setSourceEvidence] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    if (initialInstitution) {
      setInstitutionName(initialInstitution.name);
      setDistrict(initialInstitution.district);
      setKind('correction');
    } else {
      setInstitutionName('');
    }
  }, [isOpen, initialInstitution]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const creditPrefixHint = (() => {
    const trimmed = creditCode.trim();
    if (trimmed.startsWith('12')) return '12开头通常对应事业单位法人（公立性质佐证）';
    if (trimmed.startsWith('52')) return '52开头通常对应民办非企业单位（非公立，商保常拒赔）';
    if (trimmed.startsWith('91') || trimmed.startsWith('92')) {
      return '91/92开头通常对应企业工商登记（营利性民营机构）';
    }
    return '18位统一社会信用代码前缀参考：12事业单位、52民非、91营利企业';
  })();

  const payload = {
    submittedAt: new Date().toISOString(),
    submissionType: kind,
    matchedInstitutionId: initialInstitution?.id ?? null,
    institutionName: institutionName.trim() || '未填写',
    district,
    unifiedSocialCreditCode: creditCode.trim() || null,
    claimedOwnership: claimedOwnership.trim() || null,
    correctionDetails: details.trim() || '未填写',
    sourceEvidence: sourceEvidence.trim() || '未填写',
  };

  const jsonOutput = JSON.stringify(payload, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hefei-medical-correction-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/40 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contribute-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--border-hairline)]">
          <h2 id="contribute-modal-title" className="text-[16px] font-bold text-[var(--ink-primary)]">
            提交机构纠错或补充统一社会信用代码
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="p-1.5 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-[14px]">
          <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
            本项目为纯前端静态公开透明台账。填写后可一键复制或下载标准 JSON 纠错记录，用于核验更新主数据或提交代码仓库维护。核验建议同步对照国家卫健委执业查询（zgcx.nhc.gov.cn）与全国社会组织信用平台（chinanpo.mca.gov.cn）。
          </p>

          <div>
            <label className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1.5">
              提交类型
            </label>
            <div className="inline-flex flex-wrap rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
              {(
                [
                  { id: 'correction', label: '机构信息纠错' },
                  { id: 'credit_code', label: '补充18位信用代码' },
                  { id: 'night_er_update', label: '夜间急诊/电话核实' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKind(opt.id)}
                  className={`px-3 py-1.5 text-[13px] rounded cursor-pointer ${
                    kind === opt.id
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contrib-inst-name"
                className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
              >
                机构全称（含院区）
              </label>
              <input
                id="contrib-inst-name"
                type="text"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                placeholder="例如：蜀山区西园街道社区卫生服务中心"
                className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="contrib-district"
                className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
              >
                所在区县
              </label>
              <select
                id="contrib-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value as HefeiDistrict)}
                className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                {HEFEI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contrib-credit-code"
                className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
              >
                18位统一社会信用代码（选填）
              </label>
              <input
                id="contrib-credit-code"
                type="text"
                maxLength={18}
                value={creditCode}
                onChange={(e) => setCreditCode(e.target.value.toUpperCase())}
                placeholder="如 12340100... / 52340100..."
                className="w-full px-3 py-2 text-[14px] tabular-nums rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                {creditPrefixHint}
              </p>
            </div>

            <div>
              <label
                htmlFor="contrib-ownership"
                className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
              >
                执业登记性质 / 级别（选填）
              </label>
              <input
                id="contrib-ownership"
                type="text"
                value={claimedOwnership}
                onChange={(e) => setClaimedOwnership(e.target.value)}
                placeholder="如：政府办非营利 / 民办非企业 / 二级甲等"
                className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contrib-details"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              具体纠错或补充内容
            </label>
            <textarea
              id="contrib-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="请说明需更新的地址、电话、24小时急诊开放边界、儿科接诊时段或商保理赔实测反馈"
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="contrib-source"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              核实依据或官方链接
            </label>
            <input
              id="contrib-source"
              type="text"
              value={sourceEvidence}
              onChange={(e) => setSourceEvidence(e.target.value)}
              placeholder="例如：合肥市卫健委官网公示网址、天眼查/信用中国截图说明、致电急诊台时间"
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                生成标准纠错 JSON 预览
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-90 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '已复制 JSON' : '复制 JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载 JSON</span>
                </button>
              </div>
            </div>
            <pre className="p-3 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] overflow-x-auto whitespace-pre-wrap break-all tabular-nums">
              {jsonOutput}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContributeModal;
