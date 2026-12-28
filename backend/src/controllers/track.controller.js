const db = require('../config/db');
const cache = require('../utils/cache');
const { eventSchema, batchEventSchema } = require('../schemas/events.schema');

async function registerUsers(client, userIds) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length) {
    await client.query('INSERT INTO users (id) SELECT DISTINCT UNNEST($1::uuid[]) ON CONFLICT (id) DO NOTHING', [ids]);
  }
}

const trackSingle = async (req, res) => {
  try {
    const validatedData = eventSchema.parse(req.body);
    
    // Bind event strictly to verified project_id from middleware if available
    const projectId = req.projectId || validatedData.project_id;
    const eventId = validatedData.event_id || validatedData.id || null;

    let query = '';
    let values = [];

    if (eventId) {
      query = `
        INSERT INTO events (project_id, user_id, anonymous_id, event_name, properties, created_at, event_id)
        VALUES ($1, $2, $3, $4, $5, COALESCE($6, NOW()), $7)
        ON CONFLICT (project_id, event_id) DO NOTHING
      `;
      values = [
        projectId,
        validatedData.user_id || null,
        validatedData.anonymous_id,
        validatedData.event_name,
        validatedData.properties,
        validatedData.timestamp || null,
        eventId
      ];
    } else {
      query = `
        INSERT INTO events (project_id, user_id, anonymous_id, event_name, properties, created_at)
        VALUES ($1, $2, $3, $4, $5, COALESCE($6, NOW()))
      `;
      values = [
        projectId,
        validatedData.user_id || null,
        validatedData.anonymous_id,
        validatedData.event_name,
        validatedData.properties,
        validatedData.timestamp || null
      ];
    }

    await db.withTransaction(async client => {
      await registerUsers(client, [validatedData.user_id]);
      await client.query(query, values);
    });
    cache.invalidateProject(projectId);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Tracking Error:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation Error', details: error.errors });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const trackBatch = async (req, res) => {
  try {
    const validatedData = batchEventSchema.parse(req.body);
    const events = validatedData.events;
    
    const projectId = req.projectId || events[0].project_id;

    const projectIds = events.map(() => projectId);
    const eventIds = events.map(e => e.event_id || e.id || null);
    const userIds = events.map(e => e.user_id || null);
    const anonymousIds = events.map(e => e.anonymous_id);
    const eventNames = events.map(e => e.event_name);
    const properties = events.map(e => e.properties);
    const timestamps = events.map(e => e.timestamp ? new Date(e.timestamp) : new Date());

    const hasEventIds = eventIds.some(Boolean);

    let query = '';
    let params = [];

    if (hasEventIds) {
      query = `
        INSERT INTO events (project_id, user_id, anonymous_id, event_name, properties, created_at, event_id)
        SELECT * FROM UNNEST($1::uuid[], $2::uuid[], $3::text[], $4::text[], $5::jsonb[], $6::timestamptz[], $7::text[])
        ON CONFLICT (project_id, event_id) DO NOTHING
      `;
      params = [projectIds, userIds, anonymousIds, eventNames, properties, timestamps, eventIds];
    } else {
      query = `
        INSERT INTO events (project_id, user_id, anonymous_id, event_name, properties, created_at)
        SELECT * FROM UNNEST($1::uuid[], $2::uuid[], $3::text[], $4::text[], $5::jsonb[], $6::timestamptz[])
      `;
      params = [projectIds, userIds, anonymousIds, eventNames, properties, timestamps];
    }
    
    await db.withTransaction(async client => {
      await registerUsers(client, userIds);
      await client.query(query, params);
    });
    cache.invalidateProject(projectId);
    
    res.status(200).json({ success: true, count: events.length });
  } catch (error) {
    console.error('Batch Tracking Error:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation Error', details: error.errors });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const deleteUserData = async (req, res) => {
  const { userId } = req.params;
  const projectId = req.projectId || req.query.project_id || req.body.project_id;

  if (!userId) return res.status(400).json({ error: 'userId parameter required' });
  if (!projectId) return res.status(400).json({ error: 'project_id required' });

  let client = null;
  try {
    client = await db.getClient();
    if (client.query && typeof client.query === 'function') {
      await client.query('BEGIN');
      await client.query('DELETE FROM events WHERE user_id = $1 AND project_id = $2', [userId, projectId]);
      await client.query('DELETE FROM identity_merges WHERE user_id = $1 AND project_id = $2', [userId, projectId]);
      await client.query('COMMIT');
    }
    if (client.release) client.release();
    res.json({ status: 'ok', message: 'User data deleted' });
  } catch (err) {
    if (client && client.query) {
      try { await client.query('ROLLBACK'); } catch (rbErr) {}
      if (client.release) client.release();
    }
    console.error('Delete User Data Error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { trackSingle, trackBatch, deleteUserData };
