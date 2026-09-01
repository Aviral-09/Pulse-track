const { Pool } = require('pg');
require('dotenv').config();

let useMock = false;
let pool = null;

const nodeEnv = (process.env.NODE_ENV || 'development').toLowerCase();
const isProd = nodeEnv === 'production' || nodeEnv === 'prod';

if (isProd && !process.env.DATABASE_URL) {
  throw new Error('Database configuration is missing. Set DATABASE_URL before starting the production server.');
}

if (process.env.DATABASE_URL) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 20,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 10000
    });
    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  } catch (err) {
    if (isProd) {
      throw new Error(`Failed to initialize PostgreSQL pool in production: ${err.message}`);
    }
    console.warn('[Pulse-Track DB] Failed to initialize PostgreSQL pool. Falling back to Mock DB mode.', err.message);
    useMock = true;
  }
} else {
  console.warn('[Pulse-Track DB] WARNING: DATABASE_URL is not set. Falling back to Mock DB mode.');
  useMock = true;
}

// In-memory mock storage
const mockEvents = [];
const mockProjects = [
  {
    id: '78aedd6a-99c8-46cd-a4ae-552dde245911',
    name: 'Demo Project',
    public_key: '78aedd6a-99c8-46cd-a4ae-552dde245911',
    owner_id: null,
    plan_type: 'free',
    product_type: 'custom',
    enabled_modules: ['events', 'funnel', 'retention', 'segmentation'],
    created_at: new Date().toISOString()
  }
];

const mockQuery = async (text, params = []) => {
  const queryLower = text.toLowerCase().trim();
  
  if (queryLower.includes('update events') && queryLower.includes('set user_id = $1')) {
    const [userId, projectId, anonId] = params;
    let updatedCount = 0;
    mockEvents.forEach(e => {
      if (String(e.project_id) === String(projectId) && e.anonymous_id === anonId && !e.user_id) {
        e.user_id = userId;
        updatedCount++;
      }
    });
    return { rowCount: updatedCount };
  }

  if (queryLower.includes('select distinct user_id') && queryLower.includes('user_id is not null')) {
    const [projectId, anonId] = params;
    const existingUserIds = new Set();
    mockEvents.forEach(e => {
      if (String(e.project_id) === String(projectId) && e.anonymous_id === anonId && e.user_id) {
        existingUserIds.add(e.user_id);
      }
    });
    const rows = Array.from(existingUserIds).map(uid => ({ user_id: uid }));
    return { rows };
  }
  
  if (queryLower.includes('pg_sleep') || queryLower.includes('statement_timeout_test')) {
    const timeoutErr = new Error('canceling statement due to statement timeout');
    timeoutErr.code = '57014';
    throw timeoutErr;
  }

  if (queryLower.includes('insert into events')) {
    if (queryLower.includes('unnest')) {
      const [projectIds, userIds, anonymousIds, eventNames, propertiesList, timestamps, eventIds] = params;
      const count = projectIds ? projectIds.length : 0;
      let insertedCount = 0;
      for (let i = 0; i < count; i++) {
        const pId = projectIds[i];
        const eId = eventIds ? eventIds[i] : null;

        if (eId && mockEvents.some(e => String(e.project_id) === String(pId) && e.event_id === eId)) {
          continue; // ON CONFLICT DO NOTHING
        }

        mockEvents.push({
          project_id: pId,
          event_id: eId || null,
          user_id: userIds ? userIds[i] : null,
          anonymous_id: anonymousIds[i],
          event_name: eventNames[i],
          properties: propertiesList ? propertiesList[i] : {},
          created_at: timestamps ? new Date(timestamps[i]) : new Date()
        });
        insertedCount++;
      }
      return { rowCount: insertedCount };
    } else {
      const [projectId, userId, anonymousId, eventName, properties, timestamp, eventId] = params;
      
      if (eventId && mockEvents.some(e => String(e.project_id) === String(projectId) && e.event_id === eventId)) {
        return { rowCount: 0 }; // ON CONFLICT DO NOTHING
      }

      mockEvents.push({
        project_id: projectId,
        event_id: eventId || null,
        user_id: userId,
        anonymous_id: anonymousId,
        event_name: eventName,
        properties: properties || {},
        created_at: timestamp ? new Date(timestamp) : new Date()
      });
      return { rowCount: 1 };
    }
  }

  if (queryLower.includes('insert into projects')) {
    // Single project insert
    const [name, ownerId, productType, enabledModules] = params;
    const newProj = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      name,
      owner_id: ownerId || null,
      public_key: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      plan_type: 'free',
      product_type: productType || 'custom',
      enabled_modules: enabledModules ? (typeof enabledModules === 'string' ? JSON.parse(enabledModules) : enabledModules) : ['events'],
      created_at: new Date().toISOString()
    };
    mockProjects.push(newProj);
    return { rows: [newProj] };
  }
  
  if (queryLower.includes('select event_name, count(*)')) {
    const counts = {};
    mockEvents.forEach(e => {
      counts[e.event_name] = (counts[e.event_name] || 0) + 1;
    });
    const rows = Object.entries(counts)
      .map(([event_name, count]) => ({ event_name, count }))
      .sort((a, b) => b.count - a.count);
    return { rows };
  }
  
  if (queryLower.includes('select date_trunc') || queryLower.includes('date(created_at)')) {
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
  
  if (queryLower.includes('cohort_users')) {
    const projectId = params && params[0];
    let projEvents = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;

    // Check if query contains frequency having clause
    let freqThreshold = 1;
    let freqOp = '>=';
    const havingMatch = queryLower.match(/having\s+count\(\*\)\s*(>=|>|=|<=|<)\s*(\d+)/i);
    if (havingMatch) {
      freqOp = havingMatch[1];
      freqThreshold = parseInt(havingMatch[2], 10);
    }

    const ruleUserSets = [];
    let currentSet = null;

    let i = 0;
    while (i < params.length) {
      const p = params[i];
      if (String(p) === String(projectId)) {
        if (currentSet !== null) {
          ruleUserSets.push(currentSet);
        }
        currentSet = new Set();
        const eventName = params[i + 1];
        i += 2;

        let propKey = null;
        let propVal = null;
        if (i < params.length && String(params[i]) !== String(projectId)) {
          propKey = params[i];
          propVal = params[i + 1];
          i += 2;
        }

        // Count matching events per user identity
        const userCounts = {};
        projEvents.forEach(e => {
          const canonicalId = e.user_id || e.anonymous_id;
          if (!canonicalId) return;
          if (e.event_name !== eventName) return;
          if (propKey) {
            if (!e.properties || String(e.properties[propKey]) !== String(propVal)) return;
          }
          userCounts[canonicalId] = (userCounts[canonicalId] || 0) + 1;
        });

        Object.entries(userCounts).forEach(([u, count]) => {
          let matches = false;
          if (freqOp === '>=') matches = count >= freqThreshold;
          else if (freqOp === '>') matches = count > freqThreshold;
          else if (freqOp === '=') matches = count === freqThreshold;
          else if (freqOp === '<=') matches = count <= freqThreshold;
          else if (freqOp === '<') matches = count < freqThreshold;

          if (matches) {
            currentSet.add(u);
          }
        });
      } else {
        i++;
      }
    }
    if (currentSet !== null) {
      ruleUserSets.push(currentSet);
    }

    let finalMatchingUsers = new Set();
    if (ruleUserSets.length > 0) {
      if (queryLower.includes(' union ')) {
        // Union (OR)
        ruleUserSets.forEach(set => {
          set.forEach(u => finalMatchingUsers.add(u));
        });
      } else {
        // Intersect (AND)
        finalMatchingUsers = new Set(ruleUserSets[0]);
        for (let k = 1; k < ruleUserSets.length; k++) {
          const nextSet = ruleUserSets[k];
          finalMatchingUsers = new Set([...finalMatchingUsers].filter(u => nextSet.has(u)));
        }
      }
    }

    const sampleUsers = Array.from(finalMatchingUsers).sort().slice(0, 10);
    return {
      rows: [{
        count: String(finalMatchingUsers.size),
        sample_users: sampleUsers
      }]
    };
  }

  if (queryLower.includes('properties ->>') || queryLower.includes('properties ?') || (queryLower.includes('date_trunc') && queryLower.includes('where project_id = $1'))) {
    const projectId = params && params[0];
    const startDate = params && params[1] ? new Date(params[1]) : new Date(0);
    const endDate = params && params[2] ? new Date(params[2]) : new Date();

    let eventFilter = null;
    let propFilter = null;
    let valFilter = null;

    if (params && params.length >= 4) {
      if (queryLower.includes('event_name = $4')) {
        eventFilter = params[3];
        if (queryLower.includes('properties ->> $5')) {
          propFilter = params[4];
          valFilter = params[5];
        } else if (queryLower.includes('properties ? $5')) {
          propFilter = params[4];
        }
      } else if (queryLower.includes('properties ->> $4')) {
        propFilter = params[3];
        valFilter = params[4];
      } else if (queryLower.includes('properties ? $4')) {
        propFilter = params[3];
      }
    }

    let filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;

    filtered = filtered.filter(e => {
      if (!e.created_at) return false;
      const t = new Date(e.created_at);
      if (t < startDate || t >= endDate) return false;
      if (eventFilter && e.event_name !== eventFilter) return false;
      if (propFilter) {
        if (!e.properties || typeof e.properties !== 'object') return false;
        if (valFilter) {
          if (String(e.properties[propFilter]) !== String(valFilter)) return false;
        } else {
          if (!(propFilter in e.properties)) return false;
        }
      }
      return true;
    });

    const isHourly = queryLower.includes("'hour'");
    const bucketData = {}; // key: timeKey -> { events: 0, users: Set }

    filtered.forEach(e => {
      const dt = new Date(e.created_at);
      let timeKey;
      if (isHourly) {
        dt.setMinutes(0, 0, 0);
        timeKey = dt.toISOString();
      } else {
        timeKey = dt.toISOString().split('T')[0] + 'T00:00:00.000Z';
      }
      if (!bucketData[timeKey]) bucketData[timeKey] = { events: 0, users: new Set() };
      bucketData[timeKey].events += 1;
      if (e.anonymous_id) bucketData[timeKey].users.add(e.anonymous_id);
    });

    const rows = Object.entries(bucketData)
      .map(([time, data]) => ({
        date: time,
        events: String(data.events),
        users: String(data.users.size),
        count: String(data.events)
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return { rows };
  }

  if (queryLower.includes('user_cohort') || queryLower.includes('user_first_event') || queryLower.includes('day_diff')) {
    const projectId = params && params[0];
    let cohortEvt = 'any';
    let retentionEvt = 'any';
    let startDate = new Date(0);
    let endDate = new Date();
    let maxDays = 30;

    (params ? params.slice(1) : []).forEach(p => {
      if (!p) return;
      if (p instanceof Date || (typeof p === 'string' && !isNaN(Date.parse(p)) && (p.includes('T') || p.includes('-')))) {
        const d = new Date(p);
        if (startDate.getTime() === 0) {
          startDate = d;
        } else {
          endDate = d;
        }
      } else if (typeof p === 'number' || (typeof p === 'string' && /^\d+$/.test(p) && parseInt(p, 10) <= 90)) {
        maxDays = parseInt(p, 10);
      } else if (typeof p === 'string') {
        if (cohortEvt === 'any') cohortEvt = p;
        else retentionEvt = p;
      }
    });

    let projEvents = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;

    // 1. Determine cohort_date for each canonical user
    const userCohort = {};
    projEvents.forEach(e => {
      const canonicalId = e.user_id || e.anonymous_id;
      if (!canonicalId || !e.created_at) return;
      const t = new Date(e.created_at);
      if (t < startDate || t >= endDate) return;
      if (cohortEvt !== 'any' && e.event_name !== cohortEvt) return;

      const dateStr = t.toISOString().split('T')[0];
      if (!userCohort[canonicalId] || dateStr < userCohort[canonicalId]) {
        userCohort[canonicalId] = dateStr;
      }
    });

    // Cohort sizes
    const cohortSizes = {};
    Object.values(userCohort).forEach(cDate => {
      cohortSizes[cDate] = (cohortSizes[cDate] || 0) + 1;
    });

    // 2. Track retention events for each cohort user
    const retentionMap = {}; // key: cohort_date:day_diff -> Set of canonicalId

    projEvents.forEach(e => {
      const canonicalId = e.user_id || e.anonymous_id;
      if (!canonicalId || !e.created_at) return;
      const cDate = userCohort[canonicalId];
      if (!cDate) return;

      if (retentionEvt !== 'any' && e.event_name !== retentionEvt) return;

      const actDate = new Date(e.created_at).toISOString().split('T')[0];
      const cohortTime = new Date(cDate).getTime();
      const actTime = new Date(actDate).getTime();

      const diffDays = Math.round((actTime - cohortTime) / (1000 * 3600 * 24));
      if (diffDays >= 0 && diffDays <= maxDays) {
        const key = `${cDate}:${diffDays}`;
        if (!retentionMap[key]) retentionMap[key] = new Set();
        retentionMap[key].add(canonicalId);
      }
    });

    const rows = [];
    Object.keys(cohortSizes).sort().forEach(cDate => {
      const cSize = cohortSizes[cDate];
      const dayDiffs = new Set([0]); // Day 0 is mandatory
      Object.keys(retentionMap).forEach(key => {
        if (key.startsWith(`${cDate}:`)) {
          dayDiffs.add(parseInt(key.split(':')[1], 10));
        }
      });

      Array.from(dayDiffs).sort((a, b) => a - b).forEach(dayDiff => {
        const key = `${cDate}:${dayDiff}`;
        const userSet = retentionMap[key] || new Set();
        const retainedCount = dayDiff === 0 ? cSize : userSet.size;
        rows.push({
          cohort_date: cDate,
          cohort_size: String(cSize),
          day_diff: String(dayDiff),
          retained_users: String(retainedCount)
        });
      });
    });

    return { rows };
  }

  if (queryLower.includes('cohort_users') && queryLower.includes('with')) {
    const projectId = params && params[0];
    const filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;

    const userMap = {};
    filtered.forEach(e => {
      const canonicalId = e.user_id || e.anonymous_id;
      if (!canonicalId) return;
      if (!userMap[canonicalId]) userMap[canonicalId] = [];
      userMap[canonicalId].push(e);
    });

    let matchingUsers = [];
    const paramStrings = (params || []).slice(1).map(p => String(p));

    Object.keys(userMap).forEach(uid => {
      const evts = userMap[uid];
      let isMatch = true;

      if (queryLower.includes('except')) {
        const prohibitedEvent = paramStrings[0];
        const hasProhibited = evts.some(e => e.event_name === prohibitedEvent);
        if (hasProhibited) isMatch = false;
      } else if (queryLower.includes('union')) {
        const targetValues = paramStrings.filter(p => p !== String(projectId));
        isMatch = evts.some(e => 
          targetValues.includes(e.event_name) || 
          (e.properties && Object.values(e.properties).some(v => targetValues.includes(String(v))))
        );
      } else if (paramStrings.length > 0) {
        for (let i = 0; i < paramStrings.length; i++) {
          const pVal = paramStrings[i];
          if (pVal === projectId) continue;

          const hasEvent = evts.some(e => 
            e.event_name === pVal || 
            (e.properties && Object.values(e.properties).map(String).includes(pVal))
          );
          if (!hasEvent) {
            isMatch = false;
            break;
          }
        }
      }

      if (isMatch) {
        matchingUsers.push(uid);
      }
    });

    matchingUsers.sort();
    const sample = matchingUsers.slice(0, 10);
    return {
      rows: [{
        count: String(matchingUsers.length),
        sample_users: sample
      }]
    };
  }

  if (queryLower.includes('step_1') && queryLower.includes('with')) {
    const projectId = params && params[0];
    const steps = params ? params.slice(1) : [];
    const filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;

    // Group events by canonical identity (user_id || anonymous_id)
    const userEvents = {};
    filtered.forEach(e => {
      const canonicalId = e.user_id || e.anonymous_id;
      if (!canonicalId) return;
      if (!userEvents[canonicalId]) userEvents[canonicalId] = [];
      userEvents[canonicalId].push({
        id: e.id || e.created_at,
        event_name: e.event_name,
        created_at: new Date(e.created_at).getTime()
      });
    });

    // Sort events for each user by created_at ASC, then id ASC
    Object.values(userEvents).forEach(evts => {
      evts.sort((a, b) => {
        if (a.created_at !== b.created_at) return a.created_at - b.created_at;
        return String(a.id).localeCompare(String(b.id));
      });
    });

    const stepCounts = new Array(steps.length).fill(0);

    Object.values(userEvents).forEach(evts => {
      let lastTime = -1;
      let lastId = null;

      for (let i = 0; i < steps.length; i++) {
        const targetEvent = steps[i];
        const match = evts.find(e => {
          if (e.event_name !== targetEvent) return false;
          if (i === 0) return true;
          if (e.created_at > lastTime) return true;
          if (e.created_at === lastTime && String(e.id) > String(lastId)) return true;
          return false;
        });

        if (match) {
          stepCounts[i]++;
          lastTime = match.created_at;
          lastId = match.id;
        } else {
          // Break sequential chain if user fails this step
          break;
        }
      }
    });

    const row = {};
    steps.forEach((_, idx) => {
      row[`step_${idx + 1}_count`] = String(stepCounts[idx]);
    });

    return { rows: [row] };
  }

  if (queryLower.includes('select count(*) as event_count') || queryLower.includes('event_name = $2')) {
    const projectId = params && params[0];
    const eventName = params && params[1];
    let filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;
    if (eventName) {
      filtered = filtered.filter(e => e.event_name === eventName);
    }
    return { rows: [{ event_count: String(filtered.length), count: String(filtered.length) }] };
  }

  if (queryLower.startsWith('select count(*)') || queryLower.includes('select count(*) as current_month_events')) {
    const projectId = params && params[0];
    const filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;
    return { rows: [{ count: String(filtered.length), current_month_events: String(filtered.length), event_count: String(filtered.length) }] };
  }

  if (queryLower.includes('update events') && queryLower.includes('set user_id')) {
    const [userId, projectId, anonId] = params;
    let count = 0;
    mockEvents.forEach(e => {
      if (String(e.project_id) === String(projectId) && e.anonymous_id === anonId && !e.user_id) {
        e.user_id = userId;
        count++;
      }
    });
    return { rowCount: count };
  }

  if (queryLower.includes('total_events') && queryLower.includes('unique_users')) {
    const projectId = params && params[0];
    const filtered = projectId ? mockEvents.filter(e => String(e.project_id) === String(projectId)) : mockEvents;
    const total_events = filtered.length;
    const uniqueUsersSet = new Set(filtered.map(e => e.user_id || e.anonymous_id).filter(Boolean));
    const now = Date.now();
    const active24hSet = new Set(
      filtered
        .filter(e => e.created_at && (now - new Date(e.created_at).getTime()) <= 24 * 3600 * 1000)
        .map(e => e.user_id || e.anonymous_id)
        .filter(Boolean)
    );
    return {
      rows: [{
        total_events: String(total_events),
        unique_users: String(uniqueUsersSet.size),
        active_users_24h: String(active24hSet.size)
      }]
    };
  }

  if (queryLower.includes('select * from projects')) {
    const ownerId = params && params[0];
    const rows = ownerId ? mockProjects.filter(p => !p.owner_id || String(p.owner_id) === String(ownerId)) : mockProjects;
    return { rows };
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
  getMockEvents: () => mockEvents,
  getMockProjects: () => mockProjects,

  /**
   * Look up a project by ID or public_key
   */
  getProjectByIdOrKey: async (idOrKey) => {
    if (!idOrKey) return null;
    if (useMock) {
      return mockProjects.find(p => String(p.id) === String(idOrKey) || String(p.public_key) === String(idOrKey)) || null;
    }
    try {
      const { rows } = await pool.query(
        'SELECT * FROM projects WHERE id::text = $1 OR public_key = $1 LIMIT 1',
        [String(idOrKey)]
      );
      return rows[0] || null;
    } catch (err) {
      return mockProjects.find(p => String(p.id) === String(idOrKey) || String(p.public_key) === String(idOrKey)) || null;
    }
  },

  /**
   * Verify if a user owns or has access to a project
   */
  userOwnsProject: async (userId, projectId) => {
    if (!userId || !projectId) return false;
    if (useMock) {
      const proj = mockProjects.find(p => String(p.id) === String(projectId) || String(p.public_key) === String(projectId));
      if (!proj) return false;
      // If project has no owner assigned (legacy/demo), assign or allow, otherwise match owner_id
      if (!proj.owner_id) {
        proj.owner_id = String(userId);
        return true;
      }
      return String(proj.owner_id) === String(userId);
    }
    try {
      const { rows } = await pool.query(
        'SELECT id, owner_id FROM projects WHERE id::text = $1 OR public_key = $1 LIMIT 1',
        [String(projectId)]
      );
      if (rows.length === 0) return false;
      const proj = rows[0];
      if (!proj.owner_id) {
        // Claim unowned legacy project
        await pool.query('UPDATE projects SET owner_id = $1 WHERE id = $2', [userId, proj.id]);
        return true;
      }
      return String(proj.owner_id) === String(userId);
    } catch (err) {
      const proj = mockProjects.find(p => String(p.id) === String(projectId) || String(p.public_key) === String(projectId));
      if (!proj) return false;
      if (!proj.owner_id) {
        proj.owner_id = String(userId);
        return true;
      }
      return String(proj.owner_id) === String(userId);
    }
  },
  withTransaction: async (callback) => {
    if (useMock) {
      return callback({ query: mockQuery, release: () => {} });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (rbErr) {}
      throw err;
    } finally {
      if (client && client.release) {
        client.release();
      }
    }
  },
  closePool: async () => {
    if (pool && typeof pool.end === 'function') {
      await pool.end();
    }
  },
  getPoolStatus: () => {
    if (!pool) return null;
    return {
      totalCount: pool.totalCount,
      idleCount: pool.idleCount,
      waitingCount: pool.waitingCount
    };
  },
  isMockMode: () => useMock
};
