import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const RESEARCH_DATA_DIR = path.join(ROOT_DIR, 'research', 'data');
const ANHUI_RESEARCH_DIR = path.join(RESEARCH_DATA_DIR, 'anhui');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'compiledData.json');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const PUBLIC_ANHUI_DIR = path.join(PUBLIC_DATA_DIR, 'anhui');
const PUBLIC_CITIES_DIR = path.join(PUBLIC_ANHUI_DIR, 'cities');

const HEFEI_DISTRICTS = [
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

const COMMUNITY_CATEGORIES = new Set([
  '社区卫生服务中心',
  '乡镇卫生院',
  '社区卫生服务站',
]);

const HOSPITAL_CATEGORIES = new Set([
  '综合医院',
  '中医医院',
  '专科医院',
  '妇幼保健院',
]);

const SHORT_ID_TO_MASTER_ID = {
  'ahch-wangjiang': 'bh-ahch-wangjiang',
  'ahch-shenzhen': 'fx-ahch-shenzhen',
  'ustc-main': 'ustc-luyang-main',
  'ustc-north': 'cf-ustc-north',
  'ustc-infection': 'bh-ustc-infection',
  'ayfy-north': 'xz-ayfy-north',
  'ayfy-south': 'fx-rmyy-ayfy-south',
  'hfsy-huaihe': 'hfsy-huaihe-luyang',
  'hfsy-binhu': 'bhxq-hfsy-binhu',
  'hfey-heping': 'yh-hfey-heping',
  'hfey-guangde': 'yh-hfey-guangde',
  'hfsanyuan-wangjiang': 'bh-hfsy-wangjiang',
  'hfsanyuan-shanghai': 'bh-hfsy-shanghai',
  'hffy-yimin': 'hffy-yimin-luyang',
  'hffy-east': 'yh-hffy-east',
  'hffy-binhu': 'bhxq-hffy-binhu',
  'ahs2y-dangshan': 'yh-ahs2y-dangshan',
  'hfkouqiang-changjiang': 'hf-stomatology-luyang',
  'hfkouqiang-binhu': 'bhxq-hfkouqiang-binhu',
  'feidong-rmyy': 'fd-rmyy-ayfy-east',
  'changfeng-rmyy': 'cf-rmyy',
  'lujiang-rmyy': 'lj-rmyy',
  'chaohu-ayfy': 'ch-ayfy',
  'hf8y-chaohu': 'ch-hf8y',
  'boe-hospital': 'xz-boe-hospital',
  'huaan-brain': 'hf-huaan-brain',
  'zhongshan-hf': 'yh-zhongshan',
  'changgeng-hf': 'bh-changgeng',
  'angel-ob': 'hf-angel-obgyn',
  'chc-xiaoyaojin-ly': 'ly-chc-xiaoyaojin',
  'chc-tonglinglu-yh': 'yh-chc-tonglinglu',
  'chc-jinggang-shujingkai': 'chc-shujingkai-ss',
  'chc-yandun-bh': 'bhxq-chc-yandun',
  'chc-qilitang-xz': 'xz-chc-qilitang',
  'chc-wangjiangzhong': 'bh-chc-wangjiangzhong',
};

const KNOWN_NON_MASTER_RAW_IDS = new Set(['jinse-jiayuan-elderly']);

const DISTRICT_CENTROIDS = {
  '蜀山区': { lat: 31.8531, lng: 117.225, spread: 0.022 },
  '政务区': { lat: 31.8153, lng: 117.235, spread: 0.012 },
  '高新区': { lat: 31.8371, lng: 117.1594, spread: 0.018 },
  '经开区': { lat: 31.7876, lng: 117.2127, spread: 0.018 },
  '包河区': { lat: 31.8192, lng: 117.2845, spread: 0.022 },
  '滨湖新区': { lat: 31.7336, lng: 117.2892, spread: 0.018 },
  '瑶海区': { lat: 31.8718, lng: 117.3249, spread: 0.02 },
  '新站区': { lat: 31.9321, lng: 117.3498, spread: 0.022 },
  '庐阳区': { lat: 31.8768, lng: 117.2765, spread: 0.02 },
  '肥西县': { lat: 31.7185, lng: 117.1616, spread: 0.04 },
  '肥东县': { lat: 31.883, lng: 117.465, spread: 0.042 },
  '长丰县': { lat: 32.22, lng: 117.205, spread: 0.045 },
  '庐江县': { lat: 31.255, lng: 117.29, spread: 0.042 },
  '巢湖市': { lat: 31.607, lng: 117.87, spread: 0.042 },
};

const TRANSPARENCY_RANK = {
  transparent_verified: 1,
  discrepancy_warning: 2,
  opaque_risk: 3,
};

// Verified Hefei snakebite antivenom centers from specialty-emergency-points.json
const HEFEI_SNAKEBITE_CONFIRMED_IDS = new Set([
  'ayfy-jixi',
  'fx-rmyy-ayfy-south',
  'ustc-luyang-main',
  'ustc-south',
  'ustc-west',
  'ahzy1f-meishan',
  'ay2f-furong',
  'lj-rmyy',
  'lj-zyy',
  'ch-ayfy',
]);

// Explicit Hefei L1 core hospitals/campuses for provincial L1 overview & hefei.json slice
const HEFEI_L1_EXTRA_IDS = new Set([
  'hffy-yimin-luyang',
  'hffy-west',
  'yh-hffy-east',
  'bhxq-hffy-binhu',
  'fd-rmyy-ayfy-east',
  'cf-rmyy',
  'ch-hf8y',
  'ahchest-jixi',
  'ustc-west',
  'cas-cancer-yangqiao',
  'gaoxin-cardio',
  'bh-ustc-infection',
  'ahch-sanlian',
  'bh-hfsy-wangjiang',
]);

// Explicit ventilator profiles for key Hefei hospitals/campuses
const HEFEI_VENTILATOR_OVERRIDES = {
  'bh-ahch-wangjiang': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'confirmed',
    ventilatorNeonatal: 'confirmed',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '国家儿童区域医疗中心及安徽省儿童/新生儿急救中心，常规配备儿童与新生儿专用有创呼吸机、PICU/NICU 及携带呼吸机与 ECMO 的移动 ICU 转运车；不接诊成人。',
  },
  'fx-ahch-shenzhen': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'confirmed',
    ventilatorNeonatal: 'confirmed',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '安徽省儿童医院总院（深圳路），设独立 PICU、NICU 与儿童/新生儿专用有创呼吸机及重症转运团队；不接诊成人。',
  },
  'ustc-luyang-main': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'confirmed',
    ventilatorNeonatal: 'confirmed',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '中科大附一院（安徽省立医院）庐江路总院同时具备成人综合 ICU 有创呼吸机、独立 PICU 儿童专用有创呼吸机、NICU 新生儿呼吸机与重症转运呼吸机。',
  },
  'ayfy-jixi': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'confirmed',
    ventilatorNeonatal: 'confirmed',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '安医大一附院绩溪路本部配备成人多学科 ICU 有创呼吸机、独立 PICU 儿童专用有创呼吸机（含低龄患儿 ECMO 支持）及 NICU 新生儿呼吸机。',
  },
  'ay2f-furong': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'confirmed',
    ventilatorNeonatal: 'confirmed',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '安医大二附院芙蓉路院区明确设置成人 ICU、独立 PICU（儿童有创呼吸机）及 NICU，并配重症转运呼吸机；低龄儿童 ECMO 常规开展能力待进一步官方公示。',
  },
  'ustc-south': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'confirmed',
    ventilatorNote: '南区具备成人有创/无创呼吸机与心外/神外/综合 ICU，但不设独立儿科急诊与儿童 PICU 呼吸机，儿童危重请去庐江路总院。',
  },
  'ustc-west': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'unknown',
    ventilatorNote: '西区（安徽省肿瘤医院）配备成人肿瘤重症监护室有创呼吸机，不设综合社会急诊及儿科/新生儿 PICU 呼吸机。',
  },
  'bh-ustc-infection': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'unknown',
    ventilatorNote: '感染病院按重大传染病定点医院规范配备成人 ICU 有创呼吸机与 ECMO；无儿科 PICU 呼吸机，22:00-07:00 接诊规则未在官网明示。',
  },
  'ahchest-jixi': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'unknown',
    ventilatorNote: '安徽省胸科医院配备胸心外科与呼吸 ICU 成人有创呼吸机及呼吸 ECMO 支持；无儿童 PICU 呼吸机，不接收普通社会综合急救。',
  },
  'gaoxin-cardio': {
    ventilatorAdultInvasive: 'confirmed',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'unknown',
    ventilatorNote: '心血管专科 ICU/CCU 配备成人有创呼吸机与心脏 ECMO；不接诊儿科及儿童呼吸危重症，夜间急诊边界待核。',
  },
  'ahch-sanlian': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'none',
    ventilatorNote: '三里庵西区不设 PICU 与住院有创呼吸机急救单元，儿童呼吸衰竭请直奔望江东路本院或深圳路总院。',
  },
  'bh-hfsy-wangjiang': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'none',
    ventilatorNote: '望江路院区自 2026 年 7 月起升级改造期间全面停诊所有医疗服务，急诊与重症呼吸机支持已分流至上海路院区。',
  },
  'ah-redcross-hospital': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'none',
    ventilatorNeonatal: 'none',
    ventilatorTransport: 'none',
    ventilatorNote: '环评公示披露原安徽省红十字会医院已于 2026 年 4 月停业，无法提供任何急诊或呼吸机支持。',
  },
  'jinse-tongnian': {
    ventilatorAdultInvasive: 'none',
    ventilatorPediatricInvasive: 'unknown',
    ventilatorNeonatal: 'unknown',
    ventilatorTransport: 'none',
    ventilatorNote: '官网仅提及综合内科下配呼吸机等监护设备，未公示独立 PICU 资质、有创呼吸机台数与夜间 24 小时抢救值班边界，危重患儿切勿盲目前往。',
  },
};

function sanitizeUiDashes(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/\u2014/g, '，').replace(/ \u2013 /g, '-');
}

function readJsonAbs(absPath) {
  return JSON.parse(fs.readFileSync(absPath, 'utf8'));
}

function readJson(filename) {
  return readJsonAbs(path.join(RESEARCH_DATA_DIR, filename));
}

function normalizeText(value) {
  if (!value) return '';
  return String(value)
    .replace(/[（）()【】\[\]\s·\-\u2014\u2013/\\,，。:：;；]/g, '')
    .replace(/安徽省合肥市/g, '')
    .replace(/合肥市/g, '')
    .toLowerCase();
}

function extractRoadTokens(address) {
  if (!address) return [];
  const matches = String(address).match(/[\u4e00-\u9fa5]{2,8}(?:路|大道|街|巷)/g);
  return matches ? [...new Set(matches)] : [];
}

function resolveMasterId(entry, masterInstitutions, masterById) {
  if (masterById.has(entry.id)) {
    return { masterId: entry.id, method: 'direct_id' };
  }
  if (SHORT_ID_TO_MASTER_ID[entry.id] && masterById.has(SHORT_ID_TO_MASTER_ID[entry.id])) {
    return { masterId: SHORT_ID_TO_MASTER_ID[entry.id], method: 'crosswalk' };
  }
  const targetName = normalizeText(entry.name);
  const targetCampus = normalizeText(entry.campusName || '');
  const targetRoads = extractRoadTokens(entry.address || '');

  let best = null;
  let bestScore = 0;
  for (const m of masterInstitutions) {
    if (m.district !== entry.district) continue;
    const mName = normalizeText(m.name);
    let score = 0;
    if (mName === targetName) score += 100;
    else if (mName.includes(targetName.slice(0, 6)) || targetName.includes(mName.slice(0, 6))) score += 45;
    if (targetCampus && mName.includes(targetCampus.slice(0, 3))) score += 35;
    for (const r of targetRoads) {
      if (m.address && m.address.includes(r)) score += 25;
      if (m.name.includes(r.replace(/[路大道街巷]/g, ''))) score += 15;
    }
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (best && bestScore >= 70) {
    return { masterId: best.id, method: `normalized_match(${bestScore})` };
  }
  return { masterId: null, method: 'unmatched' };
}

function mergeSources(listA = [], listB = []) {
  const seen = new Set();
  const out = [];
  for (const src of [...listA, ...listB]) {
    if (!src || !src.label) continue;
    const label = sanitizeUiDashes(src.label.trim());
    const url = (src.url || '').trim();
    const key = `${label}|${url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url ? { label, url } : { label });
  }
  return out;
}

function mergeAliases(listA = [], listB = [], primaryName = '') {
  const seen = new Set();
  const out = [];
  for (const alias of [...listA, ...listB]) {
    const trimmed = String(alias || '').trim();
    if (!trimmed || trimmed === primaryName || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function deriveInsuranceTier(inst) {
  const { ownership, level, category, commercialInsuranceNote = '' } = inst;
  if (ownership === 'private_forprofit' || ownership === 'private_nonprofit_minfei') {
    return 'private_high_risk';
  }
  if (ownership === 'needs_verification') {
    if (/已核实为社会办民营医院/.test(commercialInsuranceNote)) {
      return 'private_high_risk';
    }
    if (/社会办民营|非公立/.test(commercialInsuranceNote) && !/待进一步|尚待|若实为/.test(commercialInsuranceNote)) {
      return 'private_high_risk';
    }
    return 'check_policy';
  }
  if (ownership === 'state_enterprise') {
    return 'check_policy';
  }
  if (COMMUNITY_CATEGORIES.has(category)) {
    return level === '二级' ? 'check_policy' : 'public_but_grade1';
  }
  if (level === '三甲' || level === '三级未定等' || level === '二级') {
    return 'likely_covered';
  }
  if (level === '一级/社区') {
    return 'public_but_grade1';
  }
  return 'check_policy';
}

function computeApproxCoords(district, indexInDistrict, totalApproxInDistrict, bounds) {
  const center = DISTRICT_CENTROIDS[district];
  assert.ok(center, `Missing centroid for district: ${district}`);
  const goldenAngle = 2.399963229728653;
  const fraction = (indexInDistrict + 0.5) / Math.max(totalApproxInDistrict, 1);
  const r = center.spread * Math.sqrt(fraction);
  const theta = indexInDistrict * goldenAngle;
  const lat = Math.min(bounds.latMax, Math.max(bounds.latMin, +(center.lat + r * Math.sin(theta)).toFixed(6)));
  const lng = Math.min(
    bounds.lngMax,
    Math.max(bounds.lngMin, +(center.lng + r * 1.18 * Math.cos(theta)).toFixed(6)),
  );
  return { lat, lng };
}

function extractCreditCodeFromText(text) {
  if (!text) return undefined;
  const m = String(text).match(/\b([159][123459][0-9A-Z]{16})\b/);
  return m ? m[1] : undefined;
}

function combineTransparency(records, inst) {
  let highestFlag = 'transparent_verified';
  const details = [];
  const seenDetails = new Set();

  const sorted = [...records]
    .filter(Boolean)
    .sort((a, b) => (TRANSPARENCY_RANK[b.transparencyFlag] || 1) - (TRANSPARENCY_RANK[a.transparencyFlag] || 1));

  for (const rec of sorted) {
    if (TRANSPARENCY_RANK[rec.transparencyFlag] > TRANSPARENCY_RANK[highestFlag]) {
      highestFlag = rec.transparencyFlag;
    }
    const cleaned = sanitizeUiDashes((rec.transparencyIssueDetail || '').trim());
    if (cleaned && !seenDetails.has(cleaned)) {
      seenDetails.add(cleaned);
      details.push(cleaned);
    }
  }

  const hasResidualOpaque =
    inst.ownership === 'needs_verification' ||
    inst.verificationLevel === 'needs_verification' ||
    inst.nightStatus === 'needs_phone_check' ||
    inst.nightAdultEr24h === 'needs_phone_check' ||
    inst.nightPediatricEr24h === 'needs_phone_check';

  if (hasResidualOpaque && TRANSPARENCY_RANK[highestFlag] < TRANSPARENCY_RANK.opaque_risk) {
    highestFlag = 'opaque_risk';
    if (details.length === 0) {
      details.push('公开渠道查不到关键法定资质或夜间急救边界，信息不透明，存在就医与理赔风险。');
    }
  }

  return {
    transparencyFlag: highestFlag,
    transparencyIssueDetail: details.length > 0 ? details.join(' ') : undefined,
  };
}

function enrichHefeiVentilatorAndAntivenom(inst) {
  const existing = inst.capabilities ? { ...inst.capabilities } : {};
  const isCommunity = COMMUNITY_CATEGORIES.has(inst.category);
  const isPureNonVentSpecialty =
    inst.emergencyTier === 'basic_clinic_only' ||
    /(口腔|眼科|精神|皮肤|康复|肛肠|美容|白癜风|骨科医院|骨伤)/.test(inst.name) ||
    inst.id === 'ahs2y-huangshan';

  let snakebiteAntivenom = 'unknown';
  if (HEFEI_SNAKEBITE_CONFIRMED_IDS.has(inst.id)) {
    snakebiteAntivenom = 'confirmed';
  } else if (isCommunity || isPureNonVentSpecialty || inst.id === 'bh-ahch-wangjiang' || inst.id === 'fx-ahch-shenzhen' || inst.id === 'ahch-sanlian' || inst.id === 'bh-hfsy-wangjiang' || inst.id === 'ah-redcross-hospital' || inst.category === '妇幼保健院') {
    snakebiteAntivenom = 'none';
  }

  const override = HEFEI_VENTILATOR_OVERRIDES[inst.id];
  if (override) {
    return {
      ...existing,
      ...override,
      snakebiteAntivenom,
    };
  }

  if (isCommunity) {
    return {
      ...existing,
      ventilatorAdultInvasive: 'none',
      ventilatorPediatricInvasive: 'none',
      ventilatorNeonatal: 'none',
      ventilatorTransport: 'none',
      ventilatorNote: '基层社区卫生服务中心/乡镇卫生院/服务站，无综合 ICU 有创呼吸机与危重症抢救条件，突发呼吸困难请立即呼叫 120。',
      snakebiteAntivenom: 'none',
    };
  }

  if (isPureNonVentSpecialty) {
    return {
      ...existing,
      ventilatorAdultInvasive: 'none',
      ventilatorPediatricInvasive: 'none',
      ventilatorNeonatal: 'none',
      ventilatorTransport: 'none',
      ventilatorNote: '专科或门诊/康复机构，不配备综合 ICU 或儿童 PICU 有创机械通气单元。',
      snakebiteAntivenom: 'none',
    };
  }

  if (inst.category === '妇幼保健院') {
    const hasNicu = existing.nicu === true;
    return {
      ...existing,
      ventilatorAdultInvasive: hasNicu ? 'unknown' : 'none',
      ventilatorPediatricInvasive: 'unknown',
      ventilatorNeonatal: hasNicu ? 'confirmed' : 'unknown',
      ventilatorTransport: hasNicu ? 'confirmed' : 'unknown',
      ventilatorNote: hasNicu
        ? '配备 NICU 新生儿专用呼吸机及高危孕产妇急救保障；未设独立大龄儿童 PICU 有创呼吸机与常规成人综合 ICU。'
        : '县级妇幼保健机构新生儿与儿科有创呼吸机配置未公开明确，早产或危重新生儿建议对接省级 NICU 转运。',
      snakebiteAntivenom: 'none',
    };
  }

  if (existing.adultIcu === true) {
    const hasNicu = existing.nicu === true;
    const hasPicu = existing.picu === true;
    return {
      ...existing,
      ventilatorAdultInvasive: 'confirmed',
      ventilatorPediatricInvasive: hasPicu ? 'confirmed' : 'unknown',
      ventilatorNeonatal: hasNicu ? 'confirmed' : 'none',
      ventilatorTransport: inst.emergencyTier === 'critical_center' ? 'confirmed' : 'unknown',
      ventilatorNote: hasNicu
        ? '具备成人 ICU 有创呼吸机及 NICU 新生儿呼吸机支持；未设独立 PICU 成科建制，大龄儿童极危重建议转省儿童医院/安医大一附院/中科大附一院总院。'
        : '具备成人 ICU 有创呼吸机；无独立 PICU 与 NICU 建制，危重患儿仅能初级稳态后转送省级儿童重症中心。',
      snakebiteAntivenom,
    };
  }

  // Remaining hospitals (comprehensive_er / specialty_er without audited ICU data)
  return {
    ...existing,
    ventilatorAdultInvasive: 'unknown',
    ventilatorPediatricInvasive: 'unknown',
    ventilatorNeonatal: 'unknown',
    ventilatorTransport: 'unknown',
    ventilatorNote: '公开渠道未披露成人 ICU、独立 PICU 及有创呼吸机确切台数与夜间值守边界，危重呼吸衰竭建议首选已确认的三甲核心院区。',
    snakebiteAntivenom,
  };
}

function buildHefeiL1NetworkData(institutions) {
  const hefeiL1Insts = institutions.filter(
    (inst) => inst.emergencyTier === 'critical_center' || HEFEI_L1_EXTRA_IDS.has(inst.id),
  );

  const hospitals = hefeiL1Insts.map((inst) => ({
    id: inst.id,
    cityId: 'hefei',
    cityName: '合肥市',
    district: inst.district,
    name: inst.name,
    aliases: inst.aliases,
    category: inst.category,
    level: inst.level,
    ownership: inst.ownership,
    ownershipDetail: inst.ownershipDetail,
    commercialInsuranceNote: inst.commercialInsuranceNote,
    emergencyTier: inst.emergencyTier,
    address: inst.address,
    phone: inst.emergencyPhone || inst.phone,
    coordinates: inst.coordinates,
    coordinatePrecision: inst.coordinatePrecision,
    capabilities: {
      ecmoAdult: inst.capabilities?.ecmoAdult ?? 'unknown',
      ecmoPediatric: inst.capabilities?.ecmoPediatric ?? 'unknown',
      picu: inst.capabilities?.picu ?? 'unknown',
      nicu: inst.capabilities?.nicu ?? 'unknown',
      adultIcu: inst.capabilities?.adultIcu ?? 'unknown',
      pediatricEr24h: inst.capabilities?.pediatricEr24h ?? 'unknown',
      adultEr24h: inst.capabilities?.adultEr24h ?? 'unknown',
      chestPainCenter: Boolean(inst.capabilities?.chestPainCenter),
      strokeCenter: Boolean(inst.capabilities?.strokeCenter),
      traumaCenter: Boolean(inst.capabilities?.traumaCenter),
      ventilatorAdultInvasive: inst.capabilities?.ventilatorAdultInvasive ?? 'unknown',
      ventilatorPediatricInvasive: inst.capabilities?.ventilatorPediatricInvasive ?? 'unknown',
      ventilatorNeonatal: inst.capabilities?.ventilatorNeonatal ?? 'unknown',
      ventilatorTransport: inst.capabilities?.ventilatorTransport ?? 'unknown',
      ventilatorNote: inst.capabilities?.ventilatorNote || '',
      snakebiteAntivenom: inst.capabilities?.snakebiteAntivenom ?? 'unknown',
    },
    canDo: inst.canDo,
    cannotDo: inst.cannotDo,
    transparencyFlag: inst.transparencyFlag,
    ...(inst.transparencyIssueDetail ? { transparencyIssueDetail: inst.transparencyIssueDetail } : {}),
    sources: inst.sources,
    verificationLevel: inst.verificationLevel,
  }));

  return {
    cityId: 'hefei',
    cityName: '合肥市',
    region: 'central',
    populationWan: 1000.2,
    coverageTier: 'L3',
    roleSummary: '安徽省医疗核心极核与唯一 L3 全量建档城市（全城 254 家机构）。拥有 5 家国家区域医疗中心、3 个儿童 ECMO 救治体系与 13 家成人 ECMO 核心院区，同时作为皖中及全省危重症终极转运枢纽。',
    crossProvinceCorridors: [
      {
        targetCity: '南京',
        travelTime: '高铁约 50 分钟',
        whenToUse: '需当日往返的高阶风湿免疫、肾脏病、复杂骨科及儿科协同会诊。',
        targetHospitals: ['江苏省人民医院', '南京鼓楼医院', '东部战区总医院', '南京市儿童医院'],
      },
      {
        targetCity: '上海',
        travelTime: '高铁约 1.5-2 小时',
        whenToUse: '极低龄儿童罕见危重病、复杂恶性肿瘤 MDT 及大型心肺脑疑难手术（且复旦儿科/上海六院/仁济已在肥共建安徽医院）。',
        targetHospitals: ['复旦大学附属儿科医院', '上海交通大学医学院附属瑞金医院', '上海市第六人民医院', '复旦大学附属肿瘤医院'],
      },
      {
        targetCity: '杭州',
        travelTime: '高铁约 1.5-2 小时',
        whenToUse: '终末期肝病器官移植、重症感染及复杂儿童微创外科救治。',
        targetHospitals: ['浙江大学医学院附属第一医院', '浙江大学医学院附属第二医院', '浙江大学医学院附属儿童医院'],
      },
      {
        targetCity: '武汉',
        travelTime: '高铁约 1.5-2 小时',
        whenToUse: '疑难血液病、复杂心脏外科及大器官移植评估。',
        targetHospitals: ['华中科技大学同济医学院附属同济医院', '华中科技大学同济医学院附属协和医院'],
      },
    ],
    hospitals,
  };
}

function summarizeCityStats(cityObj, totalInstitutionsCount) {
  const hList = cityObj.hospitals;
  return {
    cityId: cityObj.cityId,
    cityName: cityObj.cityName,
    region: cityObj.region,
    populationWan: cityObj.populationWan,
    coverageTier: cityObj.coverageTier,
    l1HospitalsCount: hList.length,
    totalInstitutionsCount,
    pediatricInvasiveVentilatorCount: hList.filter(
      (h) => h.capabilities?.ventilatorPediatricInvasive === 'confirmed',
    ).length,
    picuCount: hList.filter((h) => h.capabilities?.picu === true).length,
    ecmoAdultCount: hList.filter((h) => h.capabilities?.ecmoAdult === true).length,
    ecmoPediatricCount: hList.filter((h) => h.capabilities?.ecmoPediatric === true).length,
    snakebiteAntivenomCount: hList.filter(
      (h) => h.capabilities?.snakebiteAntivenom === 'confirmed',
    ).length,
    opaqueRiskCount: hList.filter((h) => h.transparencyFlag === 'opaque_risk').length,
    discrepancyWarningCount: hList.filter((h) => h.transparencyFlag === 'discrepancy_warning').length,
    dataUrl: `data/anhui/cities/${cityObj.cityId}.json`,
    roleSummary: sanitizeUiDashes(cityObj.roleSummary),
    crossProvinceCorridors: cityObj.crossProvinceCorridors || [],
    claimStatus: cityObj.cityId === 'hefei' ? 'completed_l3' : 'open_for_l2_l3',
    claimUrl: 'https://github.com/hoshomanky/ClearER/issues/new?template=01-claim-city.yml',
  };
}

function main() {
  const master = readJson('hospitals-master.json');
  const raw = readJson('hospitals-raw.json');
  const night = readJson('night-er-status.json');
  const specialty = readJson('specialty-emergency-points.json');
  const auditOwnership = readJson('audit-ownership.json');
  const auditCapabilities = readJson('audit-capabilities.json');

  const masterInstitutions = master.institutions;
  assert.equal(masterInstitutions.length, 254, 'Expected 254 master institutions');

  const masterById = new Map(masterInstitutions.map((m) => [m.id, m]));

  const ownTargetById = new Map();
  for (const t of auditOwnership.targetAudits) {
    assert.ok(masterById.has(t.id), `audit-ownership target id not in master: ${t.id}`);
    ownTargetById.set(t.id, t);
  }
  const brandingById = new Map();
  for (const b of auditOwnership.brandingDiscrepancies) {
    assert.ok(masterById.has(b.id), `audit-ownership branding id not in master: ${b.id}`);
    brandingById.set(b.id, b);
  }
  const capAuditById = new Map();
  for (const c of auditCapabilities.capabilityAudits) {
    assert.ok(masterById.has(c.id), `audit-capabilities target id not in master: ${c.id}`);
    capAuditById.set(c.id, c);
  }
  const nightAuditByNightId = new Map();
  const nightAuditByMasterId = new Map();
  for (const na of auditCapabilities.nightAudits) {
    assert.ok(masterById.has(na.matchedInstitutionId), `nightAudit master id not in master: ${na.matchedInstitutionId}`);
    nightAuditByNightId.set(na.nightId, na);
    nightAuditByMasterId.set(na.matchedInstitutionId, na);
  }

  const rawByMasterId = new Map();
  let rawMatchedCount = 0;
  let rawSkippedKnownCount = 0;
  for (const r of raw.hospitals) {
    const { masterId } = resolveMasterId(r, masterInstitutions, masterById);
    if (!masterId) {
      assert.ok(
        KNOWN_NON_MASTER_RAW_IDS.has(r.id),
        `Unexpected unmatched raw hospital entry: ${r.id} (${r.name})`,
      );
      rawSkippedKnownCount += 1;
      continue;
    }
    assert.ok(!rawByMasterId.has(masterId), `Duplicate raw match for masterId ${masterId} from ${r.id}`);
    rawByMasterId.set(masterId, { entry: r });
    rawMatchedCount += 1;
  }

  const nightByMasterId = new Map();
  const compiledNightCampuses = [];
  let nightMatchedCount = 0;
  for (const n of night.nightErCampuses) {
    const { masterId } = resolveMasterId(n, masterInstitutions, masterById);
    assert.ok(masterId, `Unmatched night ER campus: ${n.id} (${n.name})`);
    assert.ok(!nightByMasterId.has(masterId), `Duplicate night ER match for masterId ${masterId} from ${n.id}`);
    nightByMasterId.set(masterId, { entry: n });
    nightMatchedCount += 1;

    const nightAudit = nightAuditByNightId.get(n.id) || nightAuditByMasterId.get(masterId);
    compiledNightCampuses.push({
      id: n.id,
      matchedInstitutionId: masterId,
      name: n.name,
      district: n.district,
      level: n.level,
      ownership: n.ownership,
      nightStatus: nightAudit ? nightAudit.nightStatusUpdate : n.nightStatus,
      adultEr24h: nightAudit ? nightAudit.adultEr24hUpdate : n.adultEr24h,
      pediatricEr24h: nightAudit ? nightAudit.pediatricEr24hUpdate : n.pediatricEr24h,
      nightDiagnostics: n.nightDiagnostics,
      nightSpecialtyType: n.nightSpecialtyType,
      erPhone: n.erPhone,
      nightNotes: sanitizeUiDashes(nightAudit ? nightAudit.nightNotesUpdate : n.nightNotes),
      sources: mergeSources(n.sources || [], nightAudit?.sources || []),
    });
  }

  const approxCountByDistrict = new Map();
  for (const m of masterInstitutions) {
    if (!rawByMasterId.has(m.id)) {
      approxCountByDistrict.set(m.district, (approxCountByDistrict.get(m.district) || 0) + 1);
    }
  }
  const approxCursorByDistrict = new Map();

  const bounds = raw.bounds;
  const instById = new Map();

  const institutions = masterInstitutions.map((m) => {
    const rawMatch = rawByMasterId.get(m.id)?.entry;
    const nightMatch = nightByMasterId.get(m.id)?.entry;
    const ownTarget = ownTargetById.get(m.id);
    const branding = brandingById.get(m.id);
    const capAudit = capAuditById.get(m.id);
    const nightAudit = nightAuditByMasterId.get(m.id);

    let coordinates;
    let coordinatePrecision;
    if (rawMatch?.coordinates) {
      coordinates = {
        lat: +rawMatch.coordinates.lat.toFixed(6),
        lng: +rawMatch.coordinates.lng.toFixed(6),
      };
      coordinatePrecision = 'exact';
    } else {
      const idx = approxCursorByDistrict.get(m.district) || 0;
      approxCursorByDistrict.set(m.district, idx + 1);
      coordinates = computeApproxCoords(
        m.district,
        idx,
        approxCountByDistrict.get(m.district) || 1,
        bounds,
      );
      coordinatePrecision = 'approx_district';
    }

    assert.ok(
      coordinates.lat >= bounds.latMin &&
        coordinates.lat <= bounds.latMax &&
        coordinates.lng >= bounds.lngMin &&
        coordinates.lng <= bounds.lngMax,
      `Coordinates out of Hefei bounds for ${m.id}: ${JSON.stringify(coordinates)}`,
    );

    const ownership = ownTarget ? ownTarget.resolvedOwnership : m.ownership;
    const ownershipDetail = sanitizeUiDashes(
      ownTarget ? ownTarget.ownershipDetailUpdate : m.ownershipDetail,
    );
    const verificationLevel = ownTarget ? ownTarget.resolvedVerificationLevel : m.verificationLevel;

    const creditCode =
      (ownTarget?.creditCode && ownTarget.creditCode.trim()) ||
      extractCreditCodeFromText(branding?.transparencyIssueDetail) ||
      extractCreditCodeFromText(ownershipDetail) ||
      undefined;

    let capabilities = rawMatch?.capabilities ? { ...rawMatch.capabilities } : undefined;
    if (capAudit?.updates) {
      capabilities = { ...(capabilities || {}), ...capAudit.updates };
    }

    const nightStatus = nightAudit ? nightAudit.nightStatusUpdate : nightMatch?.nightStatus;
    const nightAdultEr24h = nightAudit ? nightAudit.adultEr24hUpdate : nightMatch?.adultEr24h;
    const nightPediatricEr24h = nightAudit
      ? nightAudit.pediatricEr24hUpdate
      : nightMatch?.pediatricEr24h;
    const nightNotes = nightAudit
      ? sanitizeUiDashes(nightAudit.nightNotesUpdate)
      : nightMatch?.nightNotes
      ? sanitizeUiDashes(nightMatch.nightNotes)
      : undefined;

    const emergencyPhone = rawMatch?.emergencyPhone || nightMatch?.erPhone || undefined;
    const aliases = mergeAliases(m.aliases, rawMatch?.aliases, m.name);
    const sources = mergeSources(m.sources, [
      ...(rawMatch?.sources || []),
      ...(nightMatch?.sources || []),
      ...(ownTarget?.sources || []),
      ...(branding?.sources || []),
      ...(capAudit?.sources || []),
      ...(nightAudit?.sources || []),
    ]);

    const provisionalInst = {
      id: m.id,
      name: m.name,
      aliases,
      district: m.district,
      subdistrict: m.subdistrict || '',
      category: m.category,
      level: m.level,
      ownership,
      ownershipDetail,
      commercialInsuranceNote: sanitizeUiDashes(m.commercialInsuranceNote),
      commercialInsuranceTier: deriveInsuranceTier({
        ownership,
        level: m.level,
        category: m.category,
        commercialInsuranceNote: m.commercialInsuranceNote,
      }),
      emergencyTier: m.emergencyTier,
      address: m.address,
      phone: m.phone || '',
      ...(emergencyPhone ? { emergencyPhone } : {}),
      canDo: (m.canDo || []).map(sanitizeUiDashes),
      cannotDo: (m.cannotDo || []).map(sanitizeUiDashes),
      ...(rawMatch?.confusionWarning ? { confusionWarning: sanitizeUiDashes(rawMatch.confusionWarning) } : {}),
      ...(rawMatch?.fundingNote ? { fundingNote: sanitizeUiDashes(rawMatch.fundingNote) } : {}),
      capabilities: enrichHefeiVentilatorAndAntivenom({
        id: m.id,
        name: m.name,
        category: m.category,
        level: m.level,
        emergencyTier: m.emergencyTier,
        capabilities,
      }),
      ...(nightStatus ? { nightStatus } : {}),
      ...(nightAdultEr24h !== undefined ? { nightAdultEr24h } : {}),
      ...(nightPediatricEr24h !== undefined ? { nightPediatricEr24h } : {}),
      ...(nightMatch?.nightDiagnostics ? { nightDiagnostics: nightMatch.nightDiagnostics } : {}),
      ...(nightNotes ? { nightNotes } : {}),
      coordinates,
      coordinatePrecision,
      sources,
      verificationLevel,
    };

    const { transparencyFlag, transparencyIssueDetail } = combineTransparency(
      [ownTarget, branding, capAudit, nightAudit],
      provisionalInst,
    );

    const unified = {
      ...provisionalInst,
      transparencyFlag,
      ...(transparencyIssueDetail ? { transparencyIssueDetail } : {}),
      ...(creditCode ? { creditCode } : {}),
    };

    instById.set(unified.id, unified);
    return unified;
  });

  for (const nc of compiledNightCampuses) {
    const inst = instById.get(nc.matchedInstitutionId);
    if (inst) {
      nc.transparencyFlag = inst.transparencyFlag;
      if (inst.transparencyIssueDetail) {
        nc.transparencyIssueDetail = inst.transparencyIssueDetail;
      }
    }
  }

  const byOwnership = {};
  const byVerificationLevel = {};
  const byTransparencyFlag = {
    transparent_verified: 0,
    discrepancy_warning: 0,
    opaque_risk: 0,
  };
  const districtStatsMap = new Map(
    HEFEI_DISTRICTS.map((d) => [
      d,
      {
        district: d,
        total: 0,
        publicGov: 0,
        managed: 0,
        stateEnterprise: 0,
        minfei: 0,
        needsVerification: 0,
      },
    ]),
  );

  let hospitalsCount = 0;
  let communityCount = 0;
  let exactCoordsCount = 0;

  for (const inst of institutions) {
    byOwnership[inst.ownership] = (byOwnership[inst.ownership] || 0) + 1;
    byVerificationLevel[inst.verificationLevel] =
      (byVerificationLevel[inst.verificationLevel] || 0) + 1;
    byTransparencyFlag[inst.transparencyFlag] =
      (byTransparencyFlag[inst.transparencyFlag] || 0) + 1;

    if (HOSPITAL_CATEGORIES.has(inst.category)) hospitalsCount += 1;
    if (COMMUNITY_CATEGORIES.has(inst.category)) {
      communityCount += 1;
      const row = districtStatsMap.get(inst.district);
      assert.ok(row, `Unknown district: ${inst.district}`);
      row.total += 1;
      if (inst.ownership === 'public_gov') row.publicGov += 1;
      else if (inst.ownership === 'public_hospital_managed') row.managed += 1;
      else if (inst.ownership === 'state_enterprise') row.stateEnterprise += 1;
      else if (inst.ownership === 'private_nonprofit_minfei') row.minfei += 1;
      else if (inst.ownership === 'needs_verification') row.needsVerification += 1;
    }
    if (inst.coordinatePrecision === 'exact') exactCoordsCount += 1;
  }

  assert.equal(institutions.length, 254, 'Total institutions must be 254');
  assert.equal(hospitalsCount + communityCount, 254, 'Hospital + community counts must equal 254');
  assert.equal(rawMatchedCount, 51, 'Expected 51 raw hospitals matched to master');
  assert.equal(rawSkippedKnownCount, 1, 'Expected 1 known non-medical raw clarifying entry');
  assert.equal(exactCoordsCount, 51, 'Expected 51 institutions with exact coordinates');
  assert.equal(nightMatchedCount, 42, 'Expected 42 night ER campuses matched to master');

  const compiled = {
    generatedAt: master.generatedAt || '2026-12-10',
    summary: {
      total: institutions.length,
      hospitalsCount,
      communityCount,
      exactCoordsCount,
      nightAuditCount: compiledNightCampuses.length,
      byOwnership,
      byVerificationLevel,
      byTransparencyFlag,
      communityByDistrict: HEFEI_DISTRICTS.map((d) => districtStatsMap.get(d)),
    },
    institutions,
    nightErCampuses: compiledNightCampuses,
    specialtyEmergency: {
      criticalDisclaimer: sanitizeUiDashes(specialty.criticalDisclaimer),
      pediatricSurgeryAndAirway: specialty.categories.pediatricSurgeryAndAirway.entries,
      rabiesClinics: specialty.categories.rabiesClinics.entries,
      snakebiteAntivenom: specialty.categories.snakebiteAntivenom.entries,
      acutePoisoningAndHyperbaricOxygen: specialty.categories.acutePoisoningAndHyperbaricOxygen.entries,
      severeBurns: specialty.categories.severeBurns.entries,
      aedLookupChannels: specialty.categories.aedLookupChannels.entries,
    },
    pendingVerificationList: raw.pendingVerificationList || [],
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(compiled, null, 2), 'utf8');

  // === Step 2: Merge all 16 Anhui cities into dynamic sharded public/data/ JSONs ===
  const hefeiL1City = buildHefeiL1NetworkData(institutions);
  const regionalFiles = ['anhui-north.json', 'anhui-south.json', 'anhui-central.json'];
  const allCities = [hefeiL1City];

  for (const rel of regionalFiles) {
    const data = readJsonAbs(path.join(ANHUI_RESEARCH_DIR, rel));
    const region = data.region;
    for (const c of data.cities) {
      allCities.push({
        cityId: c.cityId,
        cityName: c.cityName,
        region,
        populationWan: c.populationWan,
        coverageTier: c.coverageTier || 'L1',
        roleSummary: sanitizeUiDashes(c.roleSummary),
        crossProvinceCorridors: (c.crossProvinceCorridors || []).map((corr) => ({
          ...corr,
          whenToUse: sanitizeUiDashes(corr.whenToUse),
        })),
        hospitals: c.hospitals.map((h) => ({
          ...h,
          ownershipDetail: sanitizeUiDashes(h.ownershipDetail),
          commercialInsuranceNote: sanitizeUiDashes(h.commercialInsuranceNote),
          capabilities: {
            ...h.capabilities,
            ventilatorNote: sanitizeUiDashes(h.capabilities?.ventilatorNote || ''),
          },
          canDo: (h.canDo || []).map(sanitizeUiDashes),
          cannotDo: (h.cannotDo || []).map(sanitizeUiDashes),
          ...(h.transparencyIssueDetail
            ? { transparencyIssueDetail: sanitizeUiDashes(h.transparencyIssueDetail) }
            : {}),
          sources: mergeSources(h.sources || []),
        })),
      });
    }
  }

  assert.equal(allCities.length, 16, `Expected 16 Anhui cities, got ${allCities.length}`);
  const seenProvinceIds = new Set();
  const allProvinceHospitals = [];
  for (const cityObj of allCities) {
    for (const h of cityObj.hospitals) {
      assert.ok(!seenProvinceIds.has(h.id), `Duplicate Anhui L1 hospital id: ${h.id}`);
      seenProvinceIds.add(h.id);
      allProvinceHospitals.push(h);
    }
  }

  const registryCities = allCities.map((c) =>
    summarizeCityStats(c, c.cityId === 'hefei' ? institutions.length : c.hospitals.length),
  );

  const corridors = [
    {
      id: 'corridor-nanjing',
      name: '皖东及合肥 -> 南京 1 小时急救通道',
      sourceCities: ['chuzhou', 'maanshan', 'wuhu', 'xuancheng', 'hefei'],
      targetCity: '南京',
      targetCityCoords: { lat: 32.0603, lng: 118.7969 },
      travelTime: '滁州约 18 分钟 / 马鞍山约 30 分钟 / 芜湖约 40 分钟 / 合肥约 50 分钟',
      targetHospitals: ['江苏省人民医院', '南京鼓楼医院', '东部战区总医院', '南京市儿童医院'],
      note: '滁州、马鞍山、芜湖、宣城东与合肥具备极高同城化时效，南京拥有 4 家复旦 A+++/A++ 医院及国家儿童区域医疗中心。',
    },
    {
      id: 'corridor-hangzhou',
      name: '皖南山区 -> 杭州 1.5 小时急救通道',
      sourceCities: ['huangshan', 'xuancheng'],
      targetCity: '杭州',
      targetCityCoords: { lat: 30.2741, lng: 120.1551 },
      travelTime: '高铁约 1.2-1.8 小时',
      targetHospitals: ['浙江大学医学院附属第一医院', '浙江大学医学院附属第二医院', '浙江大学医学院附属儿童医院'],
      note: '黄山与宣城南部缺乏独立儿童 PICU/儿童有创呼吸机或 ECMO 中心时，沿杭黄高铁直达浙大儿院与浙大一/二院效率最高。',
    },
    {
      id: 'corridor-xuzhou',
      name: '皖北北缘 -> 徐州 30 分钟急救通道',
      sourceCities: ['suzhou_ah', 'huaibei'],
      targetCity: '徐州',
      targetCityCoords: { lat: 34.2044, lng: 117.2857 },
      travelTime: '高铁约 20-35 分钟',
      targetHospitals: ['徐州医科大学附属医院', '徐州市儿童医院', '徐州市中心医院'],
      note: '宿州、淮北跨省北上徐州远近于南下合肥，是淮海经济区及皖北极危重症与儿童专科重要分流通道。',
    },
    {
      id: 'corridor-wuhan',
      name: '皖西大别山 -> 武汉 1.5 小时急救通道',
      sourceCities: ['anqing', 'luan'],
      targetCity: '武汉',
      targetCityCoords: { lat: 30.5928, lng: 114.3055 },
      travelTime: '高铁约 1.2-1.8 小时',
      targetHospitals: ['华中科技大学同济医学院附属同济医院', '华中科技大学同济医学院附属协和医院', '武汉儿童医院'],
      note: '六安西部（金寨）与安庆西部（宿松/太湖/岳西）经合武或安九高铁赴武汉同济/协和与武汉儿童医院距离短且能级高。',
    },
  ];

  const registryPayload = {
    generatedAt: '2026-12-11',
    province: '安徽省',
    citiesTotal: 16,
    litCitiesCount: 16,
    totalL1Hospitals: allProvinceHospitals.length,
    totalPediatricVentilatorHospitals: allProvinceHospitals.filter(
      (h) => h.capabilities?.ventilatorPediatricInvasive === 'confirmed',
    ).length,
    totalPicuHospitals: allProvinceHospitals.filter((h) => h.capabilities?.picu === true).length,
    totalEcmoAdultHospitals: allProvinceHospitals.filter(
      (h) => h.capabilities?.ecmoAdult === true,
    ).length,
    totalEcmoPediatricHospitals: allProvinceHospitals.filter(
      (h) => h.capabilities?.ecmoPediatric === true,
    ).length,
    corridorsCount: corridors.length,
    cities: registryCities,
  };

  const provinceOverviewPayload = {
    generatedAt: '2026-12-11',
    province: '安徽省',
    summary: {
      citiesTotal: 16,
      l1HospitalsTotal: allProvinceHospitals.length,
      pediatricVentilatorHospitals: registryPayload.totalPediatricVentilatorHospitals,
      picuHospitals: registryPayload.totalPicuHospitals,
      ecmoAdultHospitals: registryPayload.totalEcmoAdultHospitals,
      ecmoPediatricHospitals: registryPayload.totalEcmoPediatricHospitals,
      snakebiteAntivenomHospitals: allProvinceHospitals.filter(
        (h) => h.capabilities?.snakebiteAntivenom === 'confirmed',
      ).length,
      opaqueOrDiscrepancyHospitals: allProvinceHospitals.filter(
        (h) => h.transparencyFlag === 'opaque_risk' || h.transparencyFlag === 'discrepancy_warning',
      ).length,
    },
    corridors,
    hospitals: allProvinceHospitals,
  };

  fs.mkdirSync(PUBLIC_CITIES_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(PUBLIC_DATA_DIR, 'registry.json'),
    JSON.stringify(registryPayload, null, 2),
    'utf8',
  );
  fs.writeFileSync(
    path.join(PUBLIC_ANHUI_DIR, 'province-l1.json'),
    JSON.stringify(provinceOverviewPayload, null, 2),
    'utf8',
  );

  for (const cityObj of allCities) {
    const cityPayload = {
      generatedAt: '2026-12-11',
      ...cityObj,
    };
    fs.writeFileSync(
      path.join(PUBLIC_CITIES_DIR, `${cityObj.cityId}.json`),
      JSON.stringify(cityPayload, null, 2),
      'utf8',
    );
  }

  console.log('=== compile-data.mjs completed successfully ===');
  console.log(`Hefei compiled: ${compiled.summary.total} (Hospitals: ${hospitalsCount}, Community: ${communityCount})`);
  console.log(`Hefei raw matched: ${rawMatchedCount}/${raw.hospitals.length}; Night ER matched: ${nightMatchedCount}/${night.nightErCampuses.length}`);
  console.log('Hefei transparency:', byTransparencyFlag);
  console.log('Hefei ventilatorPediatricInvasive confirmed:', institutions.filter((i) => i.capabilities?.ventilatorPediatricInvasive === 'confirmed').length);
  console.log('Hefei ventilatorAdultInvasive confirmed:', institutions.filter((i) => i.capabilities?.ventilatorAdultInvasive === 'confirmed').length);
  console.log(`Anhui 16 cities sharded: ${allCities.length} cities, ${allProvinceHospitals.length} L1 hospitals`);
  console.log('Province summary:', provinceOverviewPayload.summary);
}

main();
