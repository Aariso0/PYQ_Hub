const DATABASE_ID = 'pyq_hub_db';
const RESOURCES_COLLECTION_ID = 'resources';
const VOTES_COLLECTION_ID = 'votes';
const ALLOWED_DOMAIN = 'sgsits.ac.in';
const STUDENT_LABEL = 'sgsits';
const INACTIVE_THRESHOLD_MS = 14 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 100;

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function buildUrl(path, query) {
  const base = requireEnv('APPWRITE_FUNCTION_API_ENDPOINT').replace(/\/+$/, '');
  const url = new URL(`${base}${path}`);
  for (const [key, value] of Object.entries(query || {})) {
    url.searchParams.append(key, value);
  }
  return url;
}

async function api(method, path, { query, body } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Appwrite-Project': requireEnv('APPWRITE_FUNCTION_PROJECT_ID'),
    'X-Appwrite-Key': requireEnv('PYQ_GUARD_API_KEY'),
  };
  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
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
    const detail = data && data.message ? data.message : text ? text.slice(0, 120) : 'empty body';
    const failure = new Error(`Appwrite API error ${response.status}: ${detail}`);
    failure.status = response.status;
    throw failure;
  }
  return data;
}

function parseRequestBody(req) {
  if (!req) return null;
  let body = req.body;
  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return null;
    try {
      body = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!body || typeof body !== 'object') return null;
  if (body.payload && typeof body.payload === 'object') return body.payload;
  return body;
}

async function guardUser(userId, log) {
  let user;
  try {
    user = await api('GET', `/users/${encodeURIComponent(userId)}`);
  } catch (err) {
    if (err.status === 404) {
      log(`guard: user ${userId} no longer exists, skipping`);
      return { action: 'skipped' };
    }
    throw err;
  }
  const email = String(user.email || '').trim().toLowerCase();
  const parts = email.split('@');
  const domain = parts.length === 2 ? parts[1] : '';
  if (domain !== ALLOWED_DOMAIN) {
    await api('DELETE', `/users/${encodeURIComponent(userId)}`);
    return { action: 'deleted', domain };
  }
  const existing = Array.isArray(user.labels)
    ? user.labels.filter((label) => label !== STUDENT_LABEL)
    : [];
  await api('PUT', `/users/${encodeURIComponent(userId)}/labels`, {
    body: { labels: [...existing, STUDENT_LABEL] },
  });
  return { action: 'labeled' };
}

async function countVotes(resourceId, value) {
  const result = await api(
    'GET',
    `/databases/${DATABASE_ID}/collections/${VOTES_COLLECTION_ID}/documents`,
    {
      query: {
        'queries[0]': JSON.stringify({
          method: 'equal',
          attribute: 'resourceId',
          values: [resourceId],
        }),
        'queries[1]': JSON.stringify({
          method: 'equal',
          attribute: 'value',
          values: [value],
        }),
        limit: '1',
        total: 'true',
      },
    }
  );
  return Number(result && result.total) || 0;
}

async function recountResource(resourceId, log) {
  const upvotes = await countVotes(resourceId, 1);
  const downvotes = await countVotes(resourceId, -1);
  try {
    await api(
      'PATCH',
      `/databases/${DATABASE_ID}/collections/${RESOURCES_COLLECTION_ID}/documents/${encodeURIComponent(resourceId)}`,
      { body: { data: { upvotes, downvotes } } }
    );
  } catch (err) {
    if (err.status === 404) {
      log(`recount: resource ${resourceId} no longer exists`);
      return null;
    }
    throw err;
  }
  return { upvotes, downvotes };
}

async function sweepInactiveUsers(log) {
  const cutoff = Date.now() - INACTIVE_THRESHOLD_MS;
  let offset = 0;
  let scanned = 0;
  let purged = 0;
  for (;;) {
    const page = await api('GET', '/users', {
      query: { limit: String(PAGE_SIZE), offset: String(offset) },
    });
    const users = Array.isArray(page && page.users) ? page.users : [];
    scanned += users.length;
    for (const user of users) {
      const lastActive = Date.parse(user.accessedAt || user.registration || '');
      if (!Number.isFinite(lastActive) || lastActive >= cutoff) continue;
      try {
        await api('DELETE', `/users/${encodeURIComponent(user.$id)}/sessions`);
        purged += 1;
      } catch (err) {
        log(`sweep: failed to purge sessions for ${user.$id}: ${err.message}`);
      }
    }
    if (users.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return { scanned, purged };
}

export default async ({ req, res, log, error }) => {
  const payload = parseRequestBody(req);
  try {
    if (payload && payload.resourceId !== undefined && (payload.value === 1 || payload.value === -1)) {
      log(`vote event: recounting ${String(payload.resourceId)}`);
      const counts = await recountResource(String(payload.resourceId), log);
      return res.json({
        handled: 'vote-recount',
        resourceId: String(payload.resourceId),
        ...(counts || {}),
      });
    }
    if (payload && typeof payload.email === 'string' && payload.email.includes('@')) {
      const userId = String(payload.userId || payload.$id || '');
      if (!userId) {
        return res.json({ handled: 'user-guard', skipped: 'payload carries no user id' });
      }
      const result = await guardUser(userId, log);
      return res.json({ handled: 'user-guard', userId, ...result });
    }
    if (payload) {
      log(`unrecognized payload, ignoring: ${JSON.stringify(payload).slice(0, 200)}`);
      return res.json({ handled: 'ignored', reason: 'payload matches no known trigger shape' });
    }
    const result = await sweepInactiveUsers(log);
    return res.json({ handled: 'inactivity-sweep', ...result });
  } catch (err) {
    error(`pyq-hub-guard failure: ${err.message}`);
    return res.json({ ok: false, message: err.message });
  }
};
