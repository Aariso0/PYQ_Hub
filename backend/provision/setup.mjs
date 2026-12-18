#!/usr/bin/env node

const ENDPOINT = (process.env.APPWRITE_ENDPOINT || '').trim().replace(/\/+$/, '');
const PROJECT_ID = (process.env.APPWRITE_PROJECT_ID || '').trim();
const API_KEY = (process.env.APPWRITE_API_KEY || '').trim();
const DATABASE_ID = (process.env.APPWRITE_DATABASE_ID || 'pyq_hub_db').trim();
const CHECK_ONLY = process.argv.includes('--check');
const ATTRIBUTE_WAIT_ROUNDS = 15;
const ATTRIBUTE_WAIT_INTERVAL_MS = 2000;
const BLIND_SETTLE_MS = 3000;

const COLLECTIONS = [
  {
    id: 'resources',
    name: 'Resources',
    documentSecurity: true,
    permissions: ['read("any")', 'create("label:sgsits")'],
    attributes: [
      { key: 'title', type: 'string', size: 160, required: true },
      { key: 'subjectCode', type: 'string', size: 24, required: true },
      { key: 'subjectName', type: 'string', size: 120, required: true },
      {
        key: 'department',
        type: 'enum',
        required: false,
        elements: ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE', 'IP', 'EI', 'BM', 'OTHER'],
      },
      { key: 'semester', type: 'integer', required: true, min: 1, max: 8 },
      {
        key: 'resourceType',
        type: 'enum',
        required: false,
        elements: ['PYQ', 'NOTES', 'HANDWRITTEN', 'LAB', 'SYLLABUS'],
      },
      { key: 'examYear', type: 'integer', required: false, min: 2010, max: 2030 },
      { key: 'fileId', type: 'string', size: 64, required: true },
      { key: 'fileName', type: 'string', size: 255, required: true },
      { key: 'fileSize', type: 'integer', required: true },
      { key: 'mimeType', type: 'string', size: 120, required: true },
      { key: 'uploaderId', type: 'string', size: 64, required: true },
      { key: 'uploaderHandle', type: 'string', size: 64, required: true },
      { key: 'upvotes', type: 'integer', required: false, default: 0 },
      { key: 'downvotes', type: 'integer', required: false, default: 0 },
    ],
    indexes: [
      { key: 'fulltext_search', type: 'fulltext', attributes: ['title', 'subjectName', 'subjectCode'] },
      { key: 'idx_department', type: 'key', attributes: ['department'] },
      { key: 'idx_semester', type: 'key', attributes: ['semester'] },
      { key: 'idx_resource_type', type: 'key', attributes: ['resourceType'] },
      { key: 'idx_upvotes', type: 'key', attributes: ['upvotes'] },
      { key: 'idx_created', type: 'key', attributes: ['$createdAt'] },
    ],
  },
  {
    id: 'votes',
    name: 'Votes',
    documentSecurity: true,
    permissions: ['read("any")', 'create("label:sgsits")'],
    attributes: [
      { key: 'resourceId', type: 'string', size: 64, required: true },
      { key: 'userId', type: 'string', size: 64, required: true },
      { key: 'value', type: 'integer', required: true },
    ],
    indexes: [
      { key: 'unique_vote', type: 'unique', attributes: ['resourceId', 'userId'] },
    ],
  },
];

const SMOKE_DOCUMENT = {
  title: 'Provisioning Smoke Test',
  subjectCode: 'SMOKE',
  subjectName: 'Smoke Test',
  department: 'OTHER',
  semester: 1,
  resourceType: 'NOTES',
  examYear: null,
  fileId: 'provision-smoke',
  fileName: 'smoke.txt',
  fileSize: 1,
  mimeType: 'text/plain',
  uploaderId: 'provision-script',
  uploaderHandle: 'provision',
  upvotes: 0,
  downvotes: 0,
};

const results = { created: [], skipped: [], warnings: [], failures: [] };

function log(tag, message) {
  console.log(`[${tag}] ${message}`);
}

function isPermissionError(err) {
  return err.status === 401 || err.status === 403;
}

function isConflictError(err) {
  return err.status === 409 || /already exists/i.test(err.message || '');
}

async function api(method, path, body) {
  const response = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Project': PROJECT_ID,
      'X-Appwrite-Key': API_KEY,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const detail = (data && data.message) || (text ? text.slice(0, 160) : 'empty body');
    const error = new Error(`${method} ${path} failed (${response.status}): ${detail}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function attributeSegment(type) {
  if (type === 'string' || type === 'integer' || type === 'enum') return type;
  throw new Error(`Unsupported attribute type: ${type}`);
}

function attributeBody(attribute) {
  const base = { key: attribute.key, required: attribute.required };
  if (attribute.type === 'string') {
    return { ...base, size: attribute.size };
  }
  if (attribute.type === 'integer') {
    const body = { ...base };
    if (attribute.min !== undefined) body.min = attribute.min;
    if (attribute.max !== undefined) body.max = attribute.max;
    if (attribute.default !== undefined) body.default = attribute.default;
    return body;
  }
  const body = { ...base, elements: attribute.elements };
  if (attribute.default !== undefined) body.default = attribute.default;
  return body;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function databaseState() {
  try {
    await api('GET', `/databases/${DATABASE_ID}`);
    return 'exists';
  } catch (err) {
    if (err.status === 404) return 'missing';
    if (isPermissionError(err)) return 'unknown';
    throw err;
  }
}

async function tryListCollections() {
  try {
    const res = await api('GET', `/databases/${DATABASE_ID}/collections?limit=100`);
    return res.collections || [];
  } catch (err) {
    if (isPermissionError(err)) return null;
    throw err;
  }
}

async function tryListAttributeKeys(collectionId) {
  try {
    const res = await api('GET', `/databases/${DATABASE_ID}/collections/${collectionId}/attributes?limit=100`);
    return (res.attributes || []).map((item) => item.key);
  } catch (err) {
    if (isPermissionError(err)) return null;
    throw err;
  }
}

async function tryListIndexKeys(collectionId) {
  try {
    const res = await api('GET', `/databases/${DATABASE_ID}/collections/${collectionId}/indexes?limit=100`);
    return (res.indexes || []).map((item) => item.key);
  } catch (err) {
    if (isPermissionError(err)) return null;
    throw err;
  }
}

async function ensureCollection(collection) {
  const existing = await tryListCollections();
  if (existing && existing.some((item) => item.$id === collection.id)) {
    log('skip', `collection ${collection.id} already exists`);
    results.skipped.push(`collection:${collection.id}`);
    return;
  }
  try {
    await api('POST', `/databases/${DATABASE_ID}/collections`, {
      collectionId: collection.id,
      name: collection.name,
      permissions: collection.permissions,
      documentSecurity: collection.documentSecurity,
      enabled: true,
    });
    log('create', `collection ${collection.id}`);
    results.created.push(`collection:${collection.id}`);
  } catch (err) {
    if (isConflictError(err)) {
      log('skip', `collection ${collection.id} already exists`);
      results.skipped.push(`collection:${collection.id}`);
      return;
    }
    throw err;
  }
}

async function ensureAttributes(collection) {
  const existing = await tryListAttributeKeys(collection.id);
  for (const attribute of collection.attributes) {
    if (existing && existing.includes(attribute.key)) {
      results.skipped.push(`attribute:${collection.id}.${attribute.key}`);
      continue;
    }
    try {
      await api(
        'POST',
        `/databases/${DATABASE_ID}/collections/${collection.id}/attributes/${attributeSegment(attribute.type)}`,
        attributeBody(attribute)
      );
      log('create', `attribute ${collection.id}.${attribute.key} (${attribute.type})`);
      results.created.push(`attribute:${collection.id}.${attribute.key}`);
    } catch (err) {
      if (isConflictError(err)) {
        results.skipped.push(`attribute:${collection.id}.${attribute.key}`);
        continue;
      }
      throw err;
    }
  }
}

async function waitForAttributes(collection) {
  const wanted = collection.attributes.map((attribute) => attribute.key);
  for (let round = 0; round < ATTRIBUTE_WAIT_ROUNDS; round += 1) {
    const present = await tryListAttributeKeys(collection.id);
    if (present === null) {
      log('warn', `cannot poll attribute readiness for ${collection.id} (missing read scopes); settling briefly`);
      await delay(BLIND_SETTLE_MS);
      return;
    }
    if (wanted.every((key) => present.includes(key))) return;
    await delay(ATTRIBUTE_WAIT_INTERVAL_MS);
  }
  throw new Error(`Attributes for ${collection.id} did not become ready in time`);
}

async function createIndex(collection, index) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await api('POST', `/databases/${DATABASE_ID}/collections/${collection.id}/indexes`, {
        key: index.key,
        type: index.type,
        attributes: index.attributes,
      });
      log('create', `index ${collection.id}.${index.key} (${index.type})`);
      results.created.push(`index:${collection.id}.${index.key}`);
      return;
    } catch (err) {
      if (isConflictError(err)) {
        log('skip', `index ${collection.id}.${index.key} already exists`);
        results.skipped.push(`index:${collection.id}.${index.key}`);
        return;
      }
      if (attempt === 0) {
        await delay(BLIND_SETTLE_MS);
        continue;
      }
      if (index.attributes.includes('$createdAt')) {
        log('warn', `index ${collection.id}.${index.key} not supported by the API: ${err.message}`);
        results.warnings.push(`index:${collection.id}.${index.key}`);
        return;
      }
      throw err;
    }
  }
}

async function ensureIndexes(collection) {
  const existing = await tryListIndexKeys(collection.id);
  for (const index of collection.indexes) {
    if (existing && existing.includes(index.key)) {
      results.skipped.push(`index:${collection.id}.${index.key}`);
      continue;
    }
    await createIndex(collection, index);
  }
}

async function smokeTest() {
  const documentId = 'provision-smoke-test';
  try {
    try {
      await api('DELETE', `/databases/${DATABASE_ID}/collections/resources/documents/${documentId}`);
    } catch (err) {
      if (err.status !== 404) throw err;
    }
    await api('POST', `/databases/${DATABASE_ID}/collections/resources/documents`, {
      documentId,
      data: SMOKE_DOCUMENT,
    });
    log('create', 'smoke-test document resources.provision-smoke-test');
    await api('DELETE', `/databases/${DATABASE_ID}/collections/resources/documents/${documentId}`);
    log('ok', 'smoke-test document deleted');
  } catch (err) {
    if (isPermissionError(err)) {
      log('warn', `smoke test skipped (missing document scopes): ${err.message}`);
      results.warnings.push('smoke-test');
      return;
    }
    throw err;
  }
}

async function checkMode() {
  const collections = await tryListCollections();
  if (collections === null) {
    log('check', 'cannot audit: the API key lacks collection read scopes');
    return;
  }
  const ids = collections.map((item) => item.$id);
  log('check', `collections present: ${ids.length > 0 ? ids.join(', ') : '(none)'}`);
  for (const collection of COLLECTIONS) {
    if (!ids.includes(collection.id)) {
      log('check', `collection ${collection.id}: MISSING`);
      continue;
    }
    const attributeKeys = await tryListAttributeKeys(collection.id);
    const indexKeys = await tryListIndexKeys(collection.id);
    const missingAttributes =
      attributeKeys === null
        ? ['<unknown>']
        : collection.attributes.map((a) => a.key).filter((key) => !attributeKeys.includes(key));
    const missingIndexes =
      indexKeys === null
        ? ['<unknown>']
        : collection.indexes.map((i) => i.key).filter((key) => !indexKeys.includes(key));
    log('check', `collection ${collection.id}: attributes missing=[${missingAttributes.join(', ')}] indexes missing=[${missingIndexes.join(', ')}]`);
  }
}

async function report() {
  log('summary', `created=${results.created.length} skipped=${results.skipped.length} warnings=${results.warnings.length} failures=${results.failures.length}`);
  if (results.warnings.length > 0) {
    for (const warning of results.warnings) log('warn', warning);
  }
  if (results.failures.length > 0) {
    for (const failure of results.failures) log('fail', failure);
    process.exitCode = 1;
  }
}

async function main() {
  if (!ENDPOINT || !PROJECT_ID || !API_KEY) {
    log('fail', 'APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY environment variables are required.');
    process.exit(1);
  }

  const state = await databaseState();
  if (state === 'missing') {
    log('fail', `database ${DATABASE_ID} does not exist; create it first (console or MCP).`);
    process.exit(1);
  }
  if (state === 'unknown') {
    log('warn', `cannot verify database existence (missing databases.read scope); continuing`);
  } else {
    log('ok', `database ${DATABASE_ID} exists`);
  }

  if (CHECK_ONLY) {
    await checkMode();
    return;
  }

  for (const collection of COLLECTIONS) {
    await ensureCollection(collection);
  }
  for (const collection of COLLECTIONS) {
    await ensureAttributes(collection);
    await waitForAttributes(collection);
    await ensureIndexes(collection);
  }
  await smokeTest();
  await report();
}

main().catch((err) => {
  log('fail', err.message);
  process.exit(1);
});
