import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const RESEARCH_DATA_DIR = path.join(ROOT_DIR, 'research', 'data');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'compiledData.json');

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

// Explicit crosswalk from short IDs in hospitals-raw.json & night-er-status.json
// to district-prefixed IDs in hospitals-master.json.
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

// Clarifying non-hospital entry in hospitals-raw.json intentionally absent from the 254 medical directory.
const KNOWN_NON_MASTER_RAW_IDS = new Set(['jinse-jiayuan-elderly']);

// Verified WGS-84 district centroids for approximate fallback coordinates.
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

function sanitizeUiDashes(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/\u2014/g, '，').replace(/ \u2013 /g, '-');
}

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(RESEARCH_DATA_DIR, filename), 'utf8'));
}

function normalizeText(value) {
  if (!value) return '';
  return String(value)
    .replace(/[（）()【】\[\]\s·\-—–/\\,，。:：;；]/g, '')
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

  // Sort records by severity descending so most severe explanation appears first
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

  // Enforce iron rule: any residual needs_verification or needs_phone_check must be at least opaque_risk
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

  // Build audit lookup maps and assert all audited IDs resolve cleanly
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

  // Match raw.hospitals -> master
  const rawByMasterId = new Map();
  let rawMatchedCount = 0;
  let rawSkippedKnownCount = 0;
  for (const r of raw.hospitals) {
    const { masterId, method } = resolveMasterId(r, masterInstitutions, masterById);
    if (!masterId) {
      assert.ok(
        KNOWN_NON_MASTER_RAW_IDS.has(r.id),
        `Unexpected unmatched raw hospital entry: ${r.id} (${r.name})`,
      );
      rawSkippedKnownCount += 1;
      continue;
    }
    assert.ok(!rawByMasterId.has(masterId), `Duplicate raw match for masterId ${masterId} from ${r.id}`);
    rawByMasterId.set(masterId, { entry: r, method });
    rawMatchedCount += 1;
  }

  // Match night.nightErCampuses -> master
  const nightByMasterId = new Map();
  const compiledNightCampuses = [];
  let nightMatchedCount = 0;
  for (const n of night.nightErCampuses) {
    const { masterId, method } = resolveMasterId(n, masterInstitutions, masterById);
    assert.ok(masterId, `Unmatched night ER campus: ${n.id} (${n.name})`);
    assert.ok(!nightByMasterId.has(masterId), `Duplicate night ER match for masterId ${masterId} from ${n.id}`);
    nightByMasterId.set(masterId, { entry: n, method });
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

  // Count how many approx coordinates each district needs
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
      ...(capabilities ? { capabilities } : {}),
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

  // Sync final transparencyFlag & detail onto nightErCampuses
  for (const nc of compiledNightCampuses) {
    const inst = instById.get(nc.matchedInstitutionId);
    if (inst) {
      nc.transparencyFlag = inst.transparencyFlag;
      if (inst.transparencyIssueDetail) {
        nc.transparencyIssueDetail = inst.transparencyIssueDetail;
      }
    }
  }

  // Compute summary metrics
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
  assert.equal(
    byTransparencyFlag.transparent_verified +
      byTransparencyFlag.discrepancy_warning +
      byTransparencyFlag.opaque_risk,
    254,
    'Transparency flags must partition all 254 institutions',
  );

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

  console.log('=== compile-data.mjs completed successfully ===');
  console.log(`Master institutions compiled: ${compiled.summary.total} (Hospitals: ${hospitalsCount}, Community: ${communityCount})`);
  console.log(`Raw entries matched: ${rawMatchedCount}/${raw.hospitals.length} (skipped non-medical clarifying entry: ${rawSkippedKnownCount})`);
  console.log(`Exact coordinates: ${exactCoordsCount}, Approx district coordinates: ${institutions.length - exactCoordsCount}`);
  console.log(`Night ER campuses matched: ${nightMatchedCount}/${night.nightErCampuses.length}`);
  console.log('By ownership:', byOwnership);
  console.log('By verificationLevel:', byVerificationLevel);
  console.log('By transparencyFlag:', byTransparencyFlag);
  console.log(`With creditCode: ${institutions.filter((i) => i.creditCode).length}`);
  console.log(`Output written to: ${OUTPUT_PATH}`);
}

main();
