const { Pool } = require('pg');
require('dotenv').config();

let useMock = false;
let pool = null;

if (!process.env.DATABASE_URL) {
  console.warn('[Pulse-Track DB] WARNING: DATABASE_URL is not set. Falling back to Mock DB mode.');
  useMock = true;
} else {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  } catch (err) {
    console.warn('[Pulse-Track DB] Failed to initialize PostgreSQL pool. Falling back to Mock DB mode.', err.message);
    useMock = true;
  }
}

// Simple in-memory storage for events
const mockEvents = [];

const mockQuery = async (text, params = []) => {
  const queryLower = text.toLowerCase().trim();
  
  if (queryLower.includes('select 1')) {
    return { rows: [{ 1: 1 }] };
  }
  
  if (queryLower.includes('insert into events') || queryLower.includes('insert into')) {
    // Check if bulk insert (unnest)
    if (queryLower.includes('unnest')) {
      const [projectIds, userIds, anonymousIds, eventNames, propertiesList, timestamps] = params;
      const count = projectIds ? projectIds.length : 0;
      for (let i = 0; i < count; i++) {
        mockEvents.push({
          project_id: projectIds[i],
          user_id: userIds ? userIds[i] : null,
          anonymous_id: anonymousIds[i],
          event_name: eventNames[i],
          properties: propertiesList ? propertiesList[i] : {},
          created_at: timestamps ? new Date(timestamps[i]) : new Date()
        });
      }
      return { rowCount: count };
    } else {
      // Single insert
      const [projectId, userId, anonymousId, eventName, properties, timestamp] = params;
      mockEvents.push({
        project_id: projectId,
        user_id: userId,
        anonymous_id: anonymousId,
        event_name: eventName,
        properties: properties || {},
        created_at: timestamp ? new Date(timestamp) : new Date()
      });
      return { rowCount: 1 };
    }
  }
  
  if (queryLower.includes('select event_name, count(*)')) {
    // Top events
    const counts = {};
    mockEvents.forEach(e => {
      counts[e.event_name] = (counts[e.event_name] || 0) + 1;
    });
    const rows = Object.entries(counts)
      .map(([event_name, count]) => ({ event_name, count }))
      .sort((a, b) => b.count - a.count);
    return { rows };
  }
  
  if (queryLower.includes('select date_trunc')) {
    // Events count by day
    const countsByDay = {};
    mockEvents.forEach(e => {
      const dateStr = new Date(e.created_at).toISOString().split('T')[0];
      countsByDay[dateStr] = (countsByDay[dateStr] || 0) + 1;
    });
    const rows = Object.entries(countsByDay)
      .map(([date, count]) => ({ date: new Date(date), count }))
      .sort((a, b) => a.date - b.date);
    return { rows };
  }
  
  if (queryLower.startsWith('select count(*)') || queryLower.includes('select count(*) as current_month_events') || queryLower.includes('select count(*) as event_count')) {
    // Count events for a project
    const projectId = params && params[0];
    const filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;
    return { rows: [{ count: String(filtered.length), current_month_events: String(filtered.length), event_count: String(filtered.length) }] };
  }

  return { rows: [] };
};

module.exports = {
  query: async (text, params) => {
    if (useMock) {
      return mockQuery(text, params);
    }
    try {
      return await pool.query(text, params);
    } catch (err) {
      if (err.code === 'ECONNREFUSED' || err.message.includes('connect')) {
        console.warn('[Pulse-Track DB] Connection refused. Falling back to Mock DB dynamically.');
        useMock = true;
        return mockQuery(text, params);
      }
      throw err;
    }
  },
  getClient: async () => {
    if (useMock) {
      return {
        query: mockQuery,
        release: () => {}
      };
    }
    try {
      return await pool.connect();
    } catch (err) {
      console.warn('[Pulse-Track DB] Connection refused when getting client. Falling back to Mock DB.');
      useMock = true;
      return {
        query: mockQuery,
        release: () => {}
      };
    }
  },
  // Expose mockEvents for direct inspection (used by verify-sdk endpoint)
  getMockEvents: () => mockEvents,
};
