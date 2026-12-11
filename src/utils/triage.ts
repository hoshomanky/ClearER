import type {
  EmergencyTier,
  HefeiDistrict,
  NightStatus,
  OwnershipType,
  TransparencyFlag,
  TriageMode,
  UnifiedInstitution,
  VerificationLevel,
} from '../types/medical';
import { haversineDistanceKm } from './geo';

export const HEFEI_DISTRICTS: HefeiDistrict[] = [
  '蜀山区',
  '政务区',
  '高新区',
  '经开区',
  '包河区',
  '滨湖新区',
  '瑶海区',
  '新站区',
  '庐阳区',
  '肥西县',
  '肥东县',
  '长丰县',
  '庐江县',
  '巢湖市',
];

export const DISTRICT_ANCHORS: Record<HefeiDistrict, { lat: number; lng: number }> = {
  '蜀山区': { lat: 31.8531, lng: 117.225 },
  '政务区': { lat: 31.8153, lng: 117.235 },
  '高新区': { lat: 31.8371, lng: 117.1594 },
  '经开区': { lat: 31.7876, lng: 117.2127 },
  '包河区': { lat: 31.8192, lng: 117.2845 },
  '滨湖新区': { lat: 31.7336, lng: 117.2892 },
  '瑶海区': { lat: 31.8718, lng: 117.3249 },
  '新站区': { lat: 31.9321, lng: 117.3498 },
  '庐阳区': { lat: 31.8768, lng: 117.2765 },
  '肥西县': { lat: 31.7185, lng: 117.1616 },
  '肥东县': { lat: 31.883, lng: 117.465 },
  '长丰县': { lat: 32.22, lng: 117.205 },
  '庐江县': { lat: 31.255, lng: 117.29 },
  '巢湖市': { lat: 31.607, lng: 117.87 },
};

export const OWNERSHIP_LABELS: Record<OwnershipType, string> = {
  public_gov: '政府办公立',
  public_hospital_managed: '公立医院托管/延伸',
  state_enterprise: '央企/国企医疗',
  private_nonprofit_minfei: '民办非企业（非公立）',
  private_forprofit: '社会办营利性医院',
  needs_verification: '性质待进一步核验',
};

export const INSURANCE_TIER_LABELS: Record<
  UnifiedInstitution['commercialInsuranceTier'],
  { label: string; shortLabel: string; description: string }
> = {
  likely_covered: {
    label: '常规商保通常可报（公立二级及以上普通部）',
    shortLabel: '公立二级+可报',
    description: '符合主流百万医疗险“二级及以上公立医院普通部”条件（特需/国际/VIP除外）。',
  },
  public_but_grade1: {
    label: '纯公立但属一级/基层（商保常拒赔）',
    shortLabel: '公立一级常不赔',
    description: '虽属公立机构可刷医保，但多数百万医疗险限定“二级及以上医院”，基层住院常不覆盖。',
  },
  private_high_risk: {
    label: '非公立/民营（常规商保高拒赔风险）',
    shortLabel: '非公立高拒赔',
    description: '含营利性民营医院与民办非企业机构（“非营利”不等于“公立”），常规商保通常拒赔。',
  },
  check_policy: {
    label: '需核对保单条款与执业登记',
    shortLabel: '需核保单口径',
    description: '属央企国企办医、托管定级边界或性质待核验机构，理赔前务必核对执业许可证与保单释义。',
  },
};

export const NIGHT_STATUS_LABELS: Record<NightStatus, string> = {
  confirmed_24h_full: '确认 24h 综合急诊（成人+儿科）',
  confirmed_24h_adult_only: '确认 24h 成人急诊（夜间儿科停诊/受限）',
  confirmed_24h_specialty: '确认 24h 专科急诊（按专科接诊）',
  confirmed_closed_at_night: '夜间停诊（无 24h 急诊）',
  needs_phone_check: '夜间急诊边界待致电核实',
};

export const VERIFICATION_LEVEL_LABELS: Record<VerificationLevel, string> = {
  official: '官方核验',
  public_report: '公开报道佐证',
  needs_verification: '待核验线索',
};

export const EMERGENCY_TIER_LABELS: Record<EmergencyTier, string> = {
  critical_center: '极危重症中心（含 ICU/五大中心/ECMO 梯队）',
  comprehensive_er: '综合急诊医院',
  specialty_er: '专科急诊 / 专科定点',
  basic_clinic_only: '基层门诊 / 慢病公卫（无急救抢救）',
};

export const TRANSPARENCY_FLAG_LABELS: Record<
  TransparencyFlag,
  { label: string; shortLabel: string; description: string }
> = {
  transparent_verified: {
    label: '信息透明 · 关键资质与边界可核验',
    shortLabel: '信息透明',
    description: '法定所有制、医院等级与主要急诊接诊边界已在公开权威渠道核实。',
  },
  discrepancy_warning: {
    label: '存在口径不一致（挂牌/能力与法定主体有落差）',
    shortLabel: '口径不一致',
    description: '存在托管冠名与独立法人不一致、院区停诊旧名录未同步或第三方与官网口径冲突，就医与商保理赔前须核验具体主体与院区。',
  },
  opaque_risk: {
    label: '信息不透明 · 存在风险（公开渠道查不到关键信息）',
    shortLabel: '信息不透明·有风险',
    description: '经公开政务、信用代码与医院官网检索，仍缺失关键法定资质（如 18 位统一社会信用代码）或夜间 22:00-07:00 急诊/PICU 边界，存在就医延误与理赔风险。',
  },
};

export const TRIAGE_MODE_META: Record<
  TriageMode,
  { label: string; shortLabel: string; description: string; alert?: string }
> = {
  all: {
    label: '全部机构',
    shortLabel: '全部',
    description: '显示合肥全域 254 家已建档医疗机构与基层社区中心。',
  },
  pediatric_critical: {
    label: '儿童极危重症（PICU / 儿童 ECMO）',
    shortLabel: '儿童危重',
    description: '筛选具备已核实 PICU 或儿童 ECMO 救治能力的省级核心院区，避免误送仅有成人 ICU 的分院。',
    alert: '儿童休克、暴发性心肌炎、持续抽搐或呼吸衰竭，切忌前往社区医院或无 PICU 的分院。',
  },
  neonatal_nicu: {
    label: '新生儿重症（NICU，≤28 天）',
    shortLabel: '新生儿 NICU',
    description: '筛选具备新生儿重症监护病房（NICU）的院区，覆盖早产、窒息、严重黄疸与新生儿败血症。',
    alert: '出生 28 天以内新生儿急症与 28 天以上儿童 PICU 分属不同病区，拨打 120 时请报清日龄。',
  },
  adult_critical: {
    label: '成人极危重症（胸痛 / 卒中 / 创伤 / 成人 ECMO）',
    shortLabel: '成人危重',
    description: '筛选具备胸痛中心、卒中中心、创伤中心或成人 ECMO 能力的综合/专科急救核心院区。',
    alert: '突发胸痛大汗或言语不清、偏瘫请立即拨打 120，就近进入已获批胸痛/卒中中心院区。',
  },
  night_pediatric: {
    label: '夜间（22:00-07:00）确认有 24h 儿科急诊',
    shortLabel: '夜间儿科 24h',
    description: '严格依据夜间急诊核查台账，仅保留确认 22:00 后开放 24 小时儿科急诊的 18 个院区。',
    alert: '部分综合医院白天有儿科门诊，但夜间儿科停诊或仅保留成人急诊，出门前请务必先核电话。',
  },
  community_only: {
    label: '社区卫生中心 / 乡镇卫生院 / 服务站',
    shortLabel: '社区基层',
    description: '汇总全合肥 121 家基层社区中心、乡镇卫生院及服务站，可对比公办、托管、央企与民非结构。',
    alert: '无论公立还是民非，社区基层机构均无 ICU/PICU 与危重症抢救能力，仅用于慢病、公卫与轻症首诊。',
  },
};

export function isCommunityInstitution(inst: UnifiedInstitution): boolean {
  return (
    inst.category === '社区卫生服务中心' ||
    inst.category === '乡镇卫生院' ||
    inst.category === '社区卫生服务站'
  );
}

export function matchesTriageMode(inst: UnifiedInstitution, mode: TriageMode): boolean {
  switch (mode) {
    case 'all':
      return true;
    case 'pediatric_critical':
      return inst.capabilities?.ecmoPediatric === true || inst.capabilities?.picu === true;
    case 'neonatal_nicu':
      return inst.capabilities?.nicu === true;
    case 'adult_critical': {
      const isClosedCampus =
        inst.nightStatus === 'confirmed_closed_at_night' &&
        inst.capabilities?.adultEr24h === false;
      if (isClosedCampus) return false;
      const isPediatricOnly =
        inst.capabilities?.adultEr24h === false &&
        inst.capabilities?.adultIcu === false &&
        inst.capabilities?.ecmoAdult === false;
      if (isPediatricOnly) return false;
      return (
        inst.emergencyTier === 'critical_center' ||
        inst.capabilities?.ecmoAdult === true ||
        inst.capabilities?.chestPainCenter === true ||
        inst.capabilities?.strokeCenter === true ||
        inst.capabilities?.traumaCenter === true
      );
    }
    case 'night_pediatric':
      return inst.nightPediatricEr24h === true;
    case 'community_only':
      return isCommunityInstitution(inst);
    default:
      return true;
  }
}

export interface FamilyEmergencyCardRecommendation {
  district: HefeiDistrict;
  adultCritical: { primary: UnifiedInstitution; backup?: UnifiedInstitution; note: string };
  pediatricCritical: { primary: UnifiedInstitution; backup?: UnifiedInstitution; note: string };
  neonatalNicu: { primary: UnifiedInstitution; note: string };
  nightPediatricEr: { primary: UnifiedInstitution; note: string };
  communityCare: { primary?: UnifiedInstitution; note: string };
}

function sortByProximityToDistrict(
  candidates: UnifiedInstitution[],
  district: HefeiDistrict,
): UnifiedInstitution[] {
  const anchor = DISTRICT_ANCHORS[district];
  return [...candidates].sort((a, b) => {
    const aSame = a.district === district ? 0 : 1;
    const bSame = b.district === district ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    const distA = haversineDistanceKm(anchor.lat, anchor.lng, a.coordinates.lat, a.coordinates.lng);
    const distB = haversineDistanceKm(anchor.lat, anchor.lng, b.coordinates.lat, b.coordinates.lng);
    return distA - distB;
  });
}

function sortByStrictDistance(
  candidates: UnifiedInstitution[],
  district: HefeiDistrict,
): UnifiedInstitution[] {
  const anchor = DISTRICT_ANCHORS[district];
  return [...candidates].sort((a, b) => {
    const distA = haversineDistanceKm(anchor.lat, anchor.lng, a.coordinates.lat, a.coordinates.lng);
    const distB = haversineDistanceKm(anchor.lat, anchor.lng, b.coordinates.lat, b.coordinates.lng);
    return distA - distB;
  });
}

/**
 * 为指定区县生成《家庭急救备忘卡》推荐机构组合（严格基于已核实公立/核心救治能力）
 */
export function recommendFamilyEmergencyCard(
  institutions: UnifiedInstitution[],
  district: HefeiDistrict,
): FamilyEmergencyCardRecommendation {
  const isPublic = (i: UnifiedInstitution) =>
    i.ownership === 'public_gov' || i.ownership === 'public_hospital_managed';

  // 1. 成人极危重症（优先同区或最近具备成人 ECMO/胸痛/卒中的公立三甲核心院区）
  const adultEcmoPool = institutions.filter(
    (i) => isPublic(i) && i.capabilities?.ecmoAdult === true && i.category !== '专科医院',
  );
  const adultSorted = sortByStrictDistance(adultEcmoPool, district);
  const adultPrimary = adultSorted[0];
  const adultBackup = adultSorted[1];

  // 2. 儿童极危重症（优先具备已核实儿童 ECMO + PICU 的省级核心院区）
  const pedConfirmedEcmoPool = institutions.filter(
    (i) => isPublic(i) && i.capabilities?.ecmoPediatric === true && i.capabilities?.picu === true,
  );
  const pedPicuFallbackPool = institutions.filter(
    (i) => isPublic(i) && i.capabilities?.picu === true && i.capabilities?.ecmoPediatric !== true,
  );
  const pedSorted = [
    ...sortByStrictDistance(pedConfirmedEcmoPool, district),
    ...sortByStrictDistance(pedPicuFallbackPool, district),
  ];
  const pedPrimary = pedSorted[0];
  const pedBackup = pedSorted[1];

  // 3. 新生儿 NICU（优先同区或最近公立 NICU/危重新生儿中心）
  const nicuPool = institutions.filter((i) => isPublic(i) && i.capabilities?.nicu === true);
  const nicuSorted = sortByProximityToDistrict(nicuPool, district);
  const nicuPrimary = nicuSorted[0];

  // 4. 夜间 24h 儿科急诊（优先同区已核实 24h 儿科急诊公立院区）
  const nightPedPool = institutions.filter(
    (i) => isPublic(i) && i.nightPediatricEr24h === true,
  );
  const nightPedSorted = sortByProximityToDistrict(nightPedPool, district);
  const nightPedPrimary = nightPedSorted[0];

  // 5. 日常慢病与疫苗接种社区中心（优先同区政府办纯公立或公立托管中心）
  const communityPool = institutions.filter(
    (i) => i.district === district && isCommunityInstitution(i) && isPublic(i),
  );
  const fallbackCommunityPool = institutions.filter(
    (i) => i.district === district && isCommunityInstitution(i),
  );
  const communityPrimary = communityPool[0] || fallbackCommunityPool[0];

  const isCounty = ['肥西县', '肥东县', '长丰县', '庐江县', '巢湖市'].includes(district);

  return {
    district,
    adultCritical: {
      primary: adultPrimary,
      backup: adultBackup,
      note:
        adultPrimary.district === district
          ? '本区即有已核实成人 ECMO 及五大中心公立三甲院区，突发胸痛/卒中/重创请直达或呼 120。'
          : `${district}无本区直驻成人 ECMO 综合三甲，紧急先就近县/区医院稳态，或由 120 对接最近核心三甲（${adultPrimary.name}）。`,
    },
    pediatricCritical: {
      primary: pedPrimary,
      backup: pedBackup,
      note: '儿童极危重症（暴发性心肌炎、休克、重度呼吸衰竭）请直达具备 PICU 与儿童 ECMO 能力的省级核心院区，切勿误送无 PICU 的分院。',
    },
    neonatalNicu: {
      primary: nicuPrimary,
      note: '仅适用于出生 ≤28 天新生儿急症；切记在出生 90 天内完成合肥新生儿居民医保参保以追溯出生起住院费用。',
    },
    nightPediatricEr: {
      primary: nightPedPrimary,
      note:
        nightPedPrimary.district === district
          ? '已核实 22:00 后夜间开放 24 小时儿科急诊；夜间外出前建议仍先致电急诊台确认当晚候诊与检验状态。'
          : `${district}暂无已核实夜间接诊 24h 儿科急诊的独立确认记录（或需电话核实），夜间跨区建议首选 ${nightPedPrimary.name}。`,
    },
    communityCare: {
      primary: communityPrimary,
      note: isCounty
        ? '仅用于慢病开药、预防接种与日常健康建档；县域突发危重症请直达县人民医院或拨打 120，严禁在基层卫生院硬扛。'
        : '仅用于慢病开药、疫苗接种与轻症首诊（多数为一级基层机构，常规百万医疗险不赔住院）；急危重症严禁前往。',
    },
  };
}
