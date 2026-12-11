import { readdirSync, readFileSync, statSync } from 'node:fs';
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

function walkJsonFiles(dir) {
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

function main() {
  const researchJsonFiles = walkJsonFiles(path.join(rootDir, 'research/data'));
  const allJsonPaths = [
    ...researchJsonFiles.map((abs) => path.relative(rootDir, abs)),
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

  const compiled = readJson('src/data/compiledData.json');
  if (!Array.isArray(compiled.institutions) || compiled.institutions.length < 254) {
    fail(`src/data/compiledData.json institutions count expected >= 254, got ${compiled.institutions?.length}`);
  } else {
    const compiledIds = new Set();
    for (let i = 0; i < compiled.institutions.length; i += 1) {
      const item = compiled.institutions[i];
      const tag = `compiledData.institutions[${i}] (${item?.id || 'missing-id'})`;
      if (!item || typeof item !== 'object') {
        fail(`${tag} is not an object`);
        continue;
      }
      if (typeof item.id !== 'string' || !item.id.trim()) fail(`${tag} missing id`);
      if (compiledIds.has(item.id)) fail(`Duplicate id in compiledData.json: ${item.id}`);
      compiledIds.add(item.id);
      if (!VALID_TRANSPARENCY_FLAGS.has(item.transparencyFlag)) {
        fail(`${tag} invalid transparencyFlag: ${item.transparencyFlag}`);
      }
      const lat = item.coordinates?.lat;
      const lng = item.coordinates?.lng;
      if (typeof lat !== 'number' || typeof lng !== 'number' || lat < 29.3 || lat > 34.7 || lng < 114.8 || lng > 119.7) {
        fail(`${tag} coordinates out of Anhui bounds: lat=${lat}, lng=${lng}`);
      }
    }
  }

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

  if (process.exitCode) {
    process.exit(1);
  }

  console.log(
    `[validate-data] PASS: ${allJsonPaths.length} JSON files parsed; ` +
      `master=${master.institutions.length}, compiled=${compiled.institutions.length}, top20=${top20.cities.length}`
  );
}

main();
