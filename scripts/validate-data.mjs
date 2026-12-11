import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const VALID_TRANSPARENCY_FLAGS = new Set([
  'transparent_verified',
  'discrepancy_warning',
  'opaque_risk',
]);

const VALID_VENTILATOR_FLAGS = new Set(['confirmed', 'none', 'unknown']);

const EXPECTED_ANHUI_CITY_IDS = [
  'hefei',
  'wuhu',
  'bengbu',
  'huainan',
  'maanshan',
  'huaibei',
  'tongling',
  'anqing',
  'huangshan',
  'chuzhou',
  'fuyang',
  'suzhou_ah',
  'luan',
  'bozhou',
  'chizhou',
  'xuancheng',
];

function walkJsonFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      results.push(...walkJsonFiles(fullPath));
    } else if (entry.endsWith('.json')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function fail(message) {
  console.error(`[validate-data] ERROR: ${message}`);
  process.exitCode = 1;
}

function readJson(relPath) {
  const absPath = path.join(rootDir, relPath);
  const raw = readFileSync(absPath, 'utf8');
  return JSON.parse(raw);
}

function validateAnhuiHospital(item, tag, seenIds) {
  if (!item || typeof item !== 'object') {
    fail(`${tag} is not an object`);
    return;
  }
  if (typeof item.id !== 'string' || !item.id.trim()) {
    fail(`${tag} missing id`);
  } else if (seenIds.has(item.id)) {
    fail(`Duplicate hospital id: ${item.id} (${tag})`);
  } else {
    seenIds.add(item.id);
  }

  if (!VALID_TRANSPARENCY_FLAGS.has(item.transparencyFlag)) {
    fail(`${tag} invalid transparencyFlag: ${item.transparencyFlag}`);
  }

  const lat = item.coordinates?.lat;
  const lng = item.coordinates?.lng;
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    lat < 29.3 ||
    lat > 34.7 ||
    lng < 114.8 ||
    lng > 119.7
  ) {
    fail(`${tag} coordinates out of Anhui bounds: lat=${lat}, lng=${lng}`);
  }

  const caps = item.capabilities;
  if (!caps || typeof caps !== 'object') {
    fail(`${tag} missing capabilities object`);
    return;
  }
  for (const vk of [
    'ventilatorAdultInvasive',
    'ventilatorPediatricInvasive',
    'ventilatorNeonatal',
    'ventilatorTransport',
    'snakebiteAntivenom',
  ]) {
    if (!VALID_VENTILATOR_FLAGS.has(caps[vk])) {
      fail(`${tag} invalid capabilities.${vk}: ${caps[vk]}`);
    }
  }
}

function main() {
  const researchJsonFiles = walkJsonFiles(path.join(rootDir, 'research/data'));
  const publicJsonFiles = walkJsonFiles(path.join(rootDir, 'public/data'));
  const allJsonPaths = [
    ...researchJsonFiles.map((abs) => path.relative(rootDir, abs)),
    ...publicJsonFiles.map((abs) => path.relative(rootDir, abs)),
    'src/data/compiledData.json',
  ];

  for (const relPath of allJsonPaths) {
    try {
      readJson(relPath);
    } catch (err) {
      fail(`Invalid JSON in ${relPath}: ${err.message}`);
    }
  }
  if (process.exitCode) process.exit(1);

  // 1. Validate hospitals-master.json
  const master = readJson('research/data/hospitals-master.json');
  if (!Array.isArray(master.institutions) || master.institutions.length < 254) {
    fail(`research/data/hospitals-master.json institutions count expected >= 254, got ${master.institutions?.length}`);
  } else {
    const masterIds = new Set();
    for (let i = 0; i < master.institutions.length; i += 1) {
      const item = master.institutions[i];
      const tag = `hospitals-master.institutions[${i}] (${item?.id || 'missing-id'})`;
      if (!item || typeof item !== 'object') {
        fail(`${tag} is not an object`);
        continue;
      }
      if (typeof item.id !== 'string' || !item.id.trim()) fail(`${tag} missing id`);
      if (masterIds.has(item.id)) fail(`Duplicate id in hospitals-master.json: ${item.id}`);
      masterIds.add(item.id);
      for (const field of ['name', 'district', 'ownership', 'verificationLevel']) {
        if (typeof item[field] !== 'string' || !item[field].trim()) {
          fail(`${tag} missing non-empty string ${field}`);
        }
      }
      for (const arrField of ['canDo', 'cannotDo', 'sources']) {
        if (!Array.isArray(item[arrField]) || item[arrField].length === 0) {
          fail(`${tag} missing non-empty array ${arrField}`);
        }
      }
    }
  }

  // 2. Validate compiledData.json (254 Hefei institutions + 4-tier ventilator flags)
  const compiled = readJson('src/data/compiledData.json');
  if (!Array.isArray(compiled.institutions) || compiled.institutions.length < 254) {
    fail(`src/data/compiledData.json institutions count expected >= 254, got ${compiled.institutions?.length}`);
  } else {
    const compiledIds = new Set();
    for (let i = 0; i < compiled.institutions.length; i += 1) {
      const item = compiled.institutions[i];
      const tag = `compiledData.institutions[${i}] (${item?.id || 'missing-id'})`;
      validateAnhuiHospital(item, tag, compiledIds);
    }
  }

  // 3. Validate top20-cities-medical.json
  const top20 = readJson('research/data/top20-cities-medical.json');
  if (!Array.isArray(top20.cities) || top20.cities.length !== 20) {
    fail(`research/data/top20-cities-medical.json cities count expected 20, got ${top20.cities?.length}`);
  } else {
    const cityIds = new Set();
    for (const city of top20.cities) {
      if (typeof city?.id !== 'string' || !city.id.trim()) {
        fail(`top20-cities-medical.json city missing id`);
      } else if (cityIds.has(city.id)) {
        fail(`Duplicate city id in top20-cities-medical.json: ${city.id}`);
      } else {
        cityIds.add(city.id);
      }
    }
  }

  // 4. Validate research/data/anhui/*.json (15 regional cities)
  const regionalHospitalIds = new Set();
  const regionalCityIds = new Set();
  for (const rel of [
    'research/data/anhui/anhui-north.json',
    'research/data/anhui/anhui-south.json',
    'research/data/anhui/anhui-central.json',
  ]) {
    const d = readJson(rel);
    if (!Array.isArray(d.cities) || d.cities.length !== 5) {
      fail(`${rel} expected 5 cities, got ${d.cities?.length}`);
      continue;
    }
    for (const c of d.cities) {
      if (regionalCityIds.has(c.cityId)) fail(`Duplicate cityId across regional files: ${c.cityId}`);
      regionalCityIds.add(c.cityId);
      for (let i = 0; i < (c.hospitals || []).length; i += 1) {
        validateAnhuiHospital(c.hospitals[i], `${rel}:${c.cityId}[${i}]`, regionalHospitalIds);
      }
    }
  }

  // 5. Validate public/data/registry.json, province-l1.json & all 16 cities/*.json
  const registry = readJson('public/data/registry.json');
  const provinceL1 = readJson('public/data/anhui/province-l1.json');

  if (!Array.isArray(registry.cities) || registry.cities.length !== 16) {
    fail(`public/data/registry.json expected 16 cities, got ${registry.cities?.length}`);
  } else {
    const regCitySet = new Set(registry.cities.map((c) => c.cityId));
    for (const expectedId of EXPECTED_ANHUI_CITY_IDS) {
      if (!regCitySet.has(expectedId)) {
        fail(`public/data/registry.json missing cityId: ${expectedId}`);
      }
    }
  }

  const provinceIds = new Set();
  if (!Array.isArray(provinceL1.hospitals) || provinceL1.hospitals.length === 0) {
    fail('public/data/anhui/province-l1.json missing hospitals array');
  } else {
    for (let i = 0; i < provinceL1.hospitals.length; i += 1) {
      validateAnhuiHospital(provinceL1.hospitals[i], `province-l1.hospitals[${i}]`, provinceIds);
    }
  }

  let shardedHospitalSum = 0;
  for (const cityId of EXPECTED_ANHUI_CITY_IDS) {
    const cityRel = `public/data/anhui/cities/${cityId}.json`;
    if (!existsSync(path.join(rootDir, cityRel))) {
      fail(`Missing city slice JSON: ${cityRel}`);
      continue;
    }
    const cityPayload = readJson(cityRel);
    if (cityPayload.cityId !== cityId) {
      fail(`${cityRel} cityId mismatch: expected ${cityId}, got ${cityPayload.cityId}`);
    }
    const cityHospIds = new Set();
    for (let i = 0; i < (cityPayload.hospitals || []).length; i += 1) {
      validateAnhuiHospital(cityPayload.hospitals[i], `${cityRel}[${i}]`, cityHospIds);
    }
    shardedHospitalSum += cityPayload.hospitals.length;
  }

  if (shardedHospitalSum !== provinceL1.hospitals.length) {
    fail(`Sum of 16 city slices (${shardedHospitalSum}) != province-l1.hospitals.length (${provinceL1.hospitals.length})`);
  }
  if (registry.totalL1Hospitals !== provinceL1.hospitals.length) {
    fail(`registry.totalL1Hospitals (${registry.totalL1Hospitals}) != province-l1.hospitals.length (${provinceL1.hospitals.length})`);
  }

  if (process.exitCode) {
    process.exit(1);
  }

  console.log(
    `[validate-data] PASS: ${allJsonPaths.length} JSON files parsed; ` +
      `master=${master.institutions.length}, compiled=${compiled.institutions.length}, top20=${top20.cities.length}, ` +
      `anhui16Cities=${registry.cities.length}, provinceL1=${provinceL1.hospitals.length}`
  );
}

main();
