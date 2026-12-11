import { useMemo, useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import type { HefeiDistrict, UnifiedInstitution } from '../types/medical';
import { extractPrimaryPhone, toTelHref } from '../utils/geo';
import {
  HEFEI_DISTRICTS,
  INSURANCE_TIER_LABELS,
  OWNERSHIP_LABELS,
  recommendFamilyEmergencyCard,
} from '../utils/triage';

export interface FamilyCardViewProps {
  institutions: UnifiedInstitution[];
  onSelectInstitution: (inst: UnifiedInstitution) => void;
}

type HouseholdGroup = 'infant' | 'child' | 'adult' | 'elderly';

const HOUSEHOLD_OPTIONS: Array<{ id: HouseholdGroup; label: string }> = [
  { id: 'infant', label: '婴幼儿（含新生儿≤28天）' },
  { id: 'child', label: '儿童（1-14岁）' },
  { id: 'adult', label: '中青年成人' },
  { id: 'elderly', label: '高龄老人' },
];

export function FamilyCardView({
  institutions,
  onSelectInstitution,
}: FamilyCardViewProps) {
  const [district, setDistrict] = useState<HefeiDistrict>('蜀山区');
  const [members, setMembers] = useState<HouseholdGroup[]>(['child', 'adult', 'elderly']);
  const [hasCommercialInsurance, setHasCommercialInsurance] = useState(true);
  const [homeAddress, setHomeAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const toggleMember = (id: HouseholdGroup) => {
    setMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const card = useMemo(
    () => recommendFamilyEmergencyCard(institutions, district),
    [institutions, district],
  );

  const showPediatric = members.includes('infant') || members.includes('child');
  const showInfant = members.includes('infant');
  const showAdult = members.includes('adult') || members.includes('elderly') || members.length === 0;

  const wechatSummaryText = useMemo(() => {
    const lines: string[] = [
      `【合肥家庭急救备忘卡｜${district}】`,
      `120 调度口述地址：${homeAddress.trim() || `合肥市${district}（请提前填好小区+楼栋门牌）`}`,
      `紧急联系人：${emergencyContact.trim() || '请填写姓名与电话'}`,
      `常用热线：急救 120 ｜ 非急救转运 0551-96560 ｜ 卫生核查 0551-12320`,
    ];

    if (showAdult) {
      lines.push(
        '',
        `1. 成人极危重症（胸痛/卒中/重创）：${card.adultCritical.primary.name}`,
        `   地址：${card.adultCritical.primary.address} ｜ 电话：${card.adultCritical.primary.emergencyPhone || card.adultCritical.primary.phone}`,
      );
      if (card.adultCritical.backup) {
        lines.push(`   备选：${card.adultCritical.backup.name}`);
      }
    }

    if (showPediatric) {
      lines.push(
        '',
        `2. 儿童极危重症（PICU/儿童ECMO）：${card.pediatricCritical.primary.name}`,
        `   地址：${card.pediatricCritical.primary.address} ｜ 电话：${card.pediatricCritical.primary.emergencyPhone || card.pediatricCritical.primary.phone}`,
        `3. 夜间 24h 儿科急诊：${card.nightPediatricEr.primary.name}`,
        `   地址：${card.nightPediatricEr.primary.address} ｜ 电话：${card.nightPediatricEr.primary.emergencyPhone || card.nightPediatricEr.primary.phone}`,
      );
    }

    if (showInfant) {
      lines.push(
        '',
        `4. 新生儿 NICU（出生≤28天）：${card.neonatalNicu.primary.name}`,
        `   地址：${card.neonatalNicu.primary.address}`,
      );
    }

    if (card.communityCare.primary) {
      lines.push(
        '',
        `5. 慢病/疫苗社区中心（严禁急救）：${card.communityCare.primary.name}`,
        `   性质：${OWNERSHIP_LABELS[card.communityCare.primary.ownership]} ｜ ${INSURANCE_TIER_LABELS[card.communityCare.primary.commercialInsuranceTier].shortLabel}`,
      );
    }

    if (hasCommercialInsurance) {
      lines.push(
        '',
        '【商保理赔提醒】常规百万医疗险通常要求“二级及以上公立医院普通部”，避免误入一级基层或民非/民营机构住院。',
      );
    }
    if (medicalNotes.trim()) {
      lines.push(`【过敏/基础病备注】${medicalNotes.trim()}`);
    }
    return lines.join('\n');
  }, [
    district,
    homeAddress,
    emergencyContact,
    medicalNotes,
    showAdult,
    showPediatric,
    showInfant,
    hasCommercialInsurance,
    card,
  ]);

  const handleCopyWechat = async () => {
    try {
      await navigator.clipboard.writeText(wechatSummaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const renderHospitalSlot = (
    title: string,
    inst: UnifiedInstitution,
    note: string,
    backup?: UnifiedInstitution,
  ) => {
    const phone = extractPrimaryPhone(inst.emergencyPhone || inst.phone);
    const insShort = INSURANCE_TIER_LABELS[inst.commercialInsuranceTier].shortLabel;
    return (
      <div className="py-3 border-b border-[var(--border-hairline)] last:border-b-0 print-avoid-break">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h3 className="text-[15px] font-bold text-[var(--ink-primary)]">{title}</h3>
          <span className="text-[13px] text-[var(--ink-secondary)]">
            {OWNERSHIP_LABELS[inst.ownership]} · {insShort}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectInstitution(inst)}
            className="text-left text-[15px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {inst.name}
          </button>
          {phone && (
            <a
              href={toTelHref(phone)}
              className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums hover:underline"
            >
              {phone}
            </a>
          )}
        </div>
        <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
          地址：{inst.address}
        </p>
        <p className="mt-1 text-[13px] text-[var(--ink-primary)] leading-relaxed">
          {note}
        </p>
        {backup && (
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            同梯队备选：
            <button
              type="button"
              onClick={() => onSelectInstitution(backup)}
              className="text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
            >
              {backup.name}
            </button>
            {`（${backup.district}）`}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="text-[22px] font-bold text-[var(--ink-primary)]">
            定制合肥家庭急救备忘卡（支持 A4 打印贴冰箱门）
          </h2>
          <p className="mt-1 text-[14px] text-[var(--ink-secondary)] max-w-[65ch]">
            根据所在区县与家庭成员结构，自动匹配已核实的成人极危重症、儿童 PICU/ECMO、夜间 24h 儿科急诊及慢病社区中心。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white text-[13px] font-semibold hover:opacity-90 cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>打印 A4 急救卡</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWechat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[13px] font-semibold hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[var(--status-ok)]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '已复制微信群版' : '复制微信家庭群版'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
        <div className="no-print bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5 space-y-4">
          <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
            填写家庭信息
          </h3>

          <div>
            <label
              htmlFor="family-district"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              常住区县
            </label>
            <select
              id="family-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value as HefeiDistrict)}
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            >
              {HEFEI_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1.5">
              家庭成员构成
            </span>
            <div className="space-y-1.5">
              {HOUSEHOLD_OPTIONS.map((opt) => {
                const checked = members.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2 text-[14px] text-[var(--ink-primary)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(opt.id)}
                      className="w-4 h-4 accent-[var(--accent-primary)]"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ink-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={hasCommercialInsurance}
                onChange={(e) => setHasCommercialInsurance(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>家庭成员配置有商业住院/百万医疗险</span>
            </label>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              开启后将在卡片中重点标注公立二级以上普通部理赔边界。
            </p>
          </div>

          <div>
            <label
              htmlFor="family-address"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              120 调度标准口述地址（小区与楼栋门牌）
            </label>
            <input
              id="family-address"
              type="text"
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              placeholder={`例如：${district}某某路某某小区 8 栋 1204 室（近南门）`}
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="family-contact"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              紧急联系人（供老人或保姆急救时拨打）
            </label>
            <input
              id="family-contact"
              type="text"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="例如：张某某 138xxxxxxxx"
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="family-notes"
              className="block text-[13px] font-semibold text-[var(--ink-primary)] mb-1"
            >
              过敏史 / 长期用药 / 基础疾病备注
            </label>
            <textarea
              id="family-notes"
              rows={2}
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="例如：青霉素过敏；老人长期服用阿司匹林"
              className="w-full px-3 py-2 text-[14px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            />
          </div>
        </div>

        <div className="print-sheet bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-[var(--ink-primary)] pb-3">
            <div>
              <h3 className="text-[20px] font-bold text-[var(--ink-primary)]">
                合肥家庭急救备忘卡（{district}）
              </h3>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                危及生命直拨 120 · 非急救转运 0551-96560 · 卫生热线 0551-12320
              </p>
            </div>
            <div className="text-[13px] font-bold text-[var(--status-danger)] tabular-nums">
              急救电话：120
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[var(--bg-subtle)] p-3.5 rounded-md border border-[var(--border-hairline)] text-[13px] print-avoid-break">
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">
                120 调度标准口述地址：
              </span>
              <span className="font-semibold text-[var(--ink-primary)]">
                {homeAddress.trim() || `合肥市${district}（请在左侧填写详细小区、楼栋、单元门牌与最近大门）`}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">
                家庭紧急联系人：
              </span>
              <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
                {emergencyContact.trim() || '请填写家属姓名与手机'}
              </span>
            </div>
            {medicalNotes.trim() && (
              <div className="md:col-span-2">
                <span className="font-semibold text-[var(--ink-secondary)]">
                  过敏与基础病提示：
                </span>
                <span className="text-[var(--ink-primary)]">{medicalNotes.trim()}</span>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {showAdult &&
              renderHospitalSlot(
                '1. 成人极危重症（胸痛 / 卒中 / 严重创伤 / 成人 ECMO）',
                card.adultCritical.primary,
                card.adultCritical.note,
                card.adultCritical.backup,
              )}

            {showPediatric &&
              renderHospitalSlot(
                '2. 儿童极危重症（PICU / 儿童 ECMO / 暴发性心肌炎）',
                card.pediatricCritical.primary,
                card.pediatricCritical.note,
                card.pediatricCritical.backup,
              )}

            {showPediatric &&
              renderHospitalSlot(
                '3. 夜间 24 小时儿科急诊（22:00-07:00 确认接诊）',
                card.nightPediatricEr.primary,
                card.nightPediatricEr.note,
              )}

            {showInfant &&
              renderHospitalSlot(
                '4. 新生儿重症监护（NICU，出生 28 天以内）',
                card.neonatalNicu.primary,
                card.neonatalNicu.note,
              )}

            {card.communityCare.primary &&
              renderHospitalSlot(
                '5. 日常慢病开药与疫苗接种（社区基层，严禁危重急救）',
                card.communityCare.primary,
                card.communityCare.note,
              )}
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)] text-[13px] text-[var(--ink-secondary)] space-y-1 print-avoid-break">
            {hasCommercialInsurance && (
              <p className="text-[var(--ink-primary)] font-medium">
                商保防坑提示：住院理赔前请确认“二级及以上公立医院普通部”，避免在民办非企业社区站、未定级机构或特需国际部产生大额住院自费。
              </p>
            )}
            <p>
              免责声明：本卡由合肥医疗透明地图依据公开卫健台账生成，出发前往急诊前请电话二次确认当晚床位与接诊状态，危及生命优先拨打 120 统一调度。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FamilyCardView;
