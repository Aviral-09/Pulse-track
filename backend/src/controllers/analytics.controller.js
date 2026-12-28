const db = require('../config/db');
const cache = require('../utils/cache');

const getOverview = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id;
    if (!projectId) return res.status(400).json({ error: 'project_id is required' });

    const cacheKey = cache.generateKey(projectId, 'overview', req.query);
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(cachedData);
    }

    const query = `
      SELECT 
        (SELECT COUNT(*) FROM events WHERE project_id = $1) as total_events,
        (SELECT COUNT(DISTINCT COALESCE(user_id::text, anonymous_id)) FROM events WHERE project_id = $1) as unique_users,
        (SELECT COUNT(DISTINCT COALESCE(user_id::text, anonymous_id)) FROM events WHERE project_id = $1 AND created_at >= NOW() - INTERVAL '24 hours') as active_users_24h
    `;
    const { rows } = await db.query(query, [projectId]);
    const row = rows[0] || {};

    const responseData = {
      total_events: parseInt(row.total_events || 0, 10),
      unique_users: parseInt(row.unique_users || 0, 10),
      active_users_24h: parseInt(row.active_users_24h || 0, 10)
    };

    cache.set(cacheKey, responseData);
    res.status(200).json(responseData);
  } catch (error) {
    console.error('Overview Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getTopEvents = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id;
    const { limit = 10 } = req.query;
    if (!projectId) return res.status(400).json({ error: 'project_id is required' });

    const cacheKey = cache.generateKey(projectId, 'top_events', req.query);
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(cachedData);
    }

    const query = `
      SELECT event_name, COUNT(*) as count
      FROM events
      WHERE project_id = $1
      GROUP BY event_name
      ORDER BY count DESC
      LIMIT $2
    `;
    const { rows } = await db.query(query, [projectId, parseInt(limit, 10)]);
    const formattedRows = rows.map(r => ({
      event_name: r.event_name,
      count: parseInt(r.count || 0, 10)
    }));

    cache.set(cacheKey, formattedRows);
    res.status(200).json(formattedRows);
  } catch (error) {
    console.error('Top Events Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getEventsCount = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id;
    const { days = 7 } = req.query;
    if (!projectId) return res.status(400).json({ error: 'project_id is required' });

    const query = `
      SELECT DATE_TRUNC('day', created_at) as date, COUNT(*) as count
      FROM events
      WHERE project_id = $1 AND created_at >= NOW() - INTERVAL '1 day' * $2
      GROUP BY date
      ORDER BY date ASC
    `;
    const { rows } = await db.query(query, [projectId, parseInt(days, 10)]);
    const formattedRows = rows.map(r => ({
      date: r.date,
      count: parseInt(r.count || 0, 10)
    }));
    res.status(200).json(formattedRows);
  } catch (error) {
    console.error('Events Count Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getFunnel = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id || (req.body && req.body.project_id);
    const rawSteps = req.query.steps || (req.body && req.body.steps);
    if (!projectId || !rawSteps) return res.status(400).json({ error: 'project_id and steps are required' });

    const stepArray = typeof rawSteps === 'string' 
      ? rawSteps.split(',').map(s => s.trim()).filter(Boolean)
      : Array.isArray(rawSteps) ? rawSteps.map(s => String(s).trim()).filter(Boolean) : [];

    if (stepArray.length === 0) return res.status(200).json({ steps: [] });
    if (stepArray.length > 10) return res.status(400).json({ error: 'Exceeded maximum allowable funnel steps (10)' });
    
    let withClauses = [];
    let selects = [];
    
    stepArray.forEach((step, index) => {
      const stepNum = index + 1;
      const paramIdx = index + 2;

      if (index === 0) {
        withClauses.push(`
          step_1 AS (
            SELECT DISTINCT ON (COALESCE(user_id::text, anonymous_id))
              COALESCE(user_id::text, anonymous_id) AS identity,
              created_at AS s1_time,
              id AS s1_id
            FROM events
            WHERE project_id = $1 AND event_name = $2
            ORDER BY COALESCE(user_id::text, anonymous_id), created_at ASC, id ASC
          )
        `);
      } else {
        const prevNum = index;
        withClauses.push(`
          step_${stepNum} AS (
            SELECT DISTINCT ON (s${prevNum}.identity)
              s${prevNum}.identity,
              e${stepNum}.created_at AS s${stepNum}_time,
              e${stepNum}.id AS s${stepNum}_id
            FROM step_${prevNum} s${prevNum}
            JOIN events e${stepNum} ON e${stepNum}.project_id = $1
              AND COALESCE(e${stepNum}.user_id::text, e${stepNum}.anonymous_id) = s${prevNum}.identity
              AND e${stepNum}.event_name = $${paramIdx}
              AND (e${stepNum}.created_at > s${prevNum}.s${prevNum}_time OR (e${stepNum}.created_at = s${prevNum}.s${prevNum}_time AND e${stepNum}.id > s${prevNum}.s${prevNum}_id))
            ORDER BY s${prevNum}.identity, e${stepNum}.created_at ASC, e${stepNum}.id ASC
          )
        `);
      }

      selects.push(`(SELECT COUNT(*) FROM step_${stepNum}) as step_${stepNum}_count`);
    });

    const query = `
      WITH ${withClauses.join(',\n')}
      SELECT ${selects.join(', ')}
    `;
    
    const params = [projectId, ...stepArray];
    const { rows } = await db.query(query, params);
    
    if (!rows || rows.length === 0 || !rows[0]) {
      return res.status(200).json({
        steps: stepArray.map(name => ({ event_name: name, count: 0 }))
      });
    }

    const row = rows[0];
    const stepsResult = stepArray.map((eventName, idx) => ({
      event_name: eventName,
      count: parseInt(row[`step_${idx + 1}_count`] || 0, 10)
    }));

    res.status(200).json({ steps: stepsResult });
  } catch (error) {
    console.error('Sequential Funnel Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getRetention = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id;
    const { 
      cohort_event,
      retention_event,
      event,
      event_name,
      start_date,
      end_date,
      days
    } = req.query;

    if (!projectId) return res.status(400).json({ error: 'project_id is required' });

    if (days !== undefined && days !== null) {
      const parsedDays = parseInt(days, 10);
      if (isNaN(parsedDays) || parsedDays <= 0 || parsedDays > 90) {
        return res.status(400).json({ error: 'Invalid days parameter: must be between 1 and 90' });
      }
    }

    const maxDays = Math.min(Math.max(parseInt(days, 10) || 30, 1), 90);

    const cohortEvt = (cohort_event || event_name || event || 'any').trim();
    const retentionEvt = (retention_event || event_name || event || 'any').trim();

    let startDate = start_date ? new Date(start_date) : null;
    let endDate = end_date ? new Date(end_date) : new Date();

    if (start_date && (isNaN(startDate.getTime()) || startDate.toString() === 'Invalid Date')) {
      return res.status(400).json({ error: 'Invalid start_date parameter' });
    }
    if (end_date && (isNaN(endDate.getTime()) || endDate.toString() === 'Invalid Date')) {
      return res.status(400).json({ error: 'Invalid end_date parameter' });
    }

    if (!startDate) {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
    }

    if (startDate >= endDate) {
      return res.status(400).json({ error: 'Invalid date range: end_date cannot be before or equal to start_date' });
    }

    const queryParams = [projectId, startDate, endDate];
    let paramIdx = 4;

    let cohortEvtClause = '';
    if (cohortEvt !== 'any') {
      cohortEvtClause = `AND event_name = $${paramIdx}`;
      queryParams.push(cohortEvt);
      paramIdx++;
    }

    let retentionEvtClause = '';
    if (retentionEvt !== 'any') {
      retentionEvtClause = `AND e.event_name = $${paramIdx}`;
      queryParams.push(retentionEvt);
      paramIdx++;
    }

    const maxDaysParamIdx = paramIdx;
    queryParams.push(maxDays);

    const query = `
      WITH user_cohort AS (
        SELECT 
          COALESCE(user_id::text, anonymous_id) AS identity,
          MIN(created_at::date) AS cohort_date
        FROM events
        WHERE project_id = $1 
          ${cohortEvtClause}
          AND created_at >= $2 AND created_at < $3
        GROUP BY COALESCE(user_id::text, anonymous_id)
      ),
      cohort_sizes AS (
        SELECT 
          cohort_date,
          COUNT(DISTINCT identity) AS cohort_size
        FROM user_cohort
        GROUP BY cohort_date
      ),
      user_retention AS (
        SELECT DISTINCT
          c.identity,
          c.cohort_date,
          (e.created_at::date - c.cohort_date) AS day_diff
        FROM user_cohort c
        JOIN events e ON e.project_id = $1
          AND COALESCE(e.user_id::text, e.anonymous_id) = c.identity
          ${retentionEvtClause}
          AND e.created_at::date >= c.cohort_date
          AND (e.created_at::date - c.cohort_date) <= $${maxDaysParamIdx}
      )
      SELECT 
        s.cohort_date::text,
        s.cohort_size,
        r.day_diff,
        COUNT(DISTINCT r.identity) AS retained_users
      FROM cohort_sizes s
      LEFT JOIN user_retention r ON r.cohort_date = s.cohort_date
      GROUP BY s.cohort_date, s.cohort_size, r.day_diff
      ORDER BY s.cohort_date ASC, r.day_diff ASC
    `;

    const { rows } = await db.query(query, queryParams);

    const cohortMap = {};
    const retentionList = [];
    const todayStr = new Date().toISOString().split('T')[0];

    (rows || []).forEach(r => {
      if (!r.cohort_date) return;
      const cDateStr = r.cohort_date;
      const cSize = parseInt(r.cohort_size, 10);
      const dayDiff = r.day_diff !== null && r.day_diff !== undefined ? parseInt(r.day_diff, 10) : null;
      const retainedCount = r.retained_users !== null && r.retained_users !== undefined ? parseInt(r.retained_users, 10) : 0;

      if (!cohortMap[cDateStr]) {
        cohortMap[cDateStr] = {
          cohort_date: cDateStr,
          cohort_size: cSize,
          retention: []
        };
      }

      if (dayDiff !== null) {
        const targetDate = new Date(cDateStr);
        targetDate.setDate(targetDate.getDate() + dayDiff);
        const isObservable = targetDate.toISOString().split('T')[0] <= todayStr;

        const pct = cSize > 0 ? parseFloat(((retainedCount / cSize) * 100).toFixed(2)) : 0;

        cohortMap[cDateStr].retention.push({
          day: dayDiff,
          users: retainedCount,
          percentage: isObservable ? pct : null,
          observable: isObservable
        });

        retentionList.push({
          cohort_date: cDateStr,
          day_diff: dayDiff,
          users: retainedCount,
          percentage: isObservable ? pct : null,
          observable: isObservable
        });
      }
    });

    const cohortsArray = Object.values(cohortMap);

    res.status(200).json({
      cohorts: cohortsArray,
      retention: retentionList,
      meta: {
        cohort_event: cohortEvt,
        retention_event: retentionEvt,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        max_days: maxDays
      }
    });
  } catch (error) {
    console.error('Retention Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getSegmentation = async (req, res) => {
  try {
    const projectId = req.projectId || req.query.project_id;
    const { 
      event, 
      event_name, 
      prop, 
      property,
      property_key, 
      val, 
      value,
      property_value, 
      range = '30d', 
      interval: requestedInterval,
      bucket: requestedBucket,
      start_date,
      end_date
    } = req.query;

    if (!projectId) return res.status(400).json({ error: 'project_id is required' });

    const eventFilter = (event || event_name || '').trim();
    const propFilter = (prop || property || property_key || '').trim();
    const valFilter = (val || value || property_value || '').trim();

    if (propFilter && !/^[a-zA-Z0-9_\-\.]+$/.test(propFilter)) {
      return res.status(400).json({ error: 'Invalid property key format' });
    }

    const allowedBuckets = { hour: 'hour', day: 'day', week: 'week' };
    const rawBucket = requestedBucket || requestedInterval;
    let bucket = 'day';

    if (rawBucket) {
      const lowerB = String(rawBucket).toLowerCase().trim();
      if (allowedBuckets[lowerB]) {
        bucket = allowedBuckets[lowerB];
      } else {
        return res.status(400).json({ error: 'Invalid time bucket. Allowed values: hour, day, week' });
      }
    } else if (range === '24h') {
      bucket = 'hour';
    }

    let endDate = end_date ? new Date(end_date) : new Date();
    let startDate = start_date ? new Date(start_date) : null;

    if (start_date && (isNaN(new Date(start_date).getTime()) || new Date(start_date).toString() === 'Invalid Date')) {
      return res.status(400).json({ error: 'Invalid start_date parameter' });
    }
    if (end_date && (isNaN(new Date(end_date).getTime()) || new Date(end_date).toString() === 'Invalid Date')) {
      return res.status(400).json({ error: 'Invalid end_date parameter' });
    }

    if (!startDate) {
      startDate = new Date();
      if (range === '24h') {
        startDate.setHours(startDate.getHours() - 24);
      } else if (range === '7d') {
        startDate.setDate(startDate.getDate() - 7);
      } else {
        startDate.setDate(startDate.getDate() - 30);
      }
    }

    if (startDate >= endDate) {
      return res.status(400).json({ error: 'Invalid date range: start_date must be before end_date' });
    }

    const whereConditions = ['project_id = $1', 'created_at >= $2', 'created_at < $3'];
    const queryParams = [projectId, startDate, endDate];
    let paramIdx = 4;

    if (eventFilter) {
      whereConditions.push(`event_name = $${paramIdx}`);
      queryParams.push(eventFilter);
      paramIdx++;
    }

    let query = '';
    const hasProp = Boolean(propFilter);
    const hasVal = Boolean(valFilter);

    if (hasProp && hasVal) {
      whereConditions.push(`(properties ->> $${paramIdx}) = $${paramIdx + 1}`);
      queryParams.push(propFilter, valFilter);
      paramIdx += 2;

      query = `
        SELECT 
          DATE_TRUNC('${bucket}', created_at) AS date,
          COUNT(*) AS events,
          COUNT(DISTINCT COALESCE(user_id::text, anonymous_id)) AS users
        FROM events
        WHERE ${whereConditions.join(' AND ')}
        GROUP BY date
        ORDER BY date ASC
      `;
    } else if (hasProp && !hasVal) {
      whereConditions.push(`properties ? $${paramIdx}`);
      queryParams.push(propFilter);
      const propParamIdx = paramIdx;
      paramIdx++;

      query = `
        SELECT 
          DATE_TRUNC('${bucket}', created_at) AS date,
          COALESCE(properties ->> $${propParamIdx}, 'unknown') AS value,
          COUNT(*) AS events,
          COUNT(DISTINCT COALESCE(user_id::text, anonymous_id)) AS users
        FROM events
        WHERE ${whereConditions.join(' AND ')}
        GROUP BY date, value
        ORDER BY date ASC, value ASC
      `;
    } else {
      query = `
        SELECT 
          DATE_TRUNC('${bucket}', created_at) AS date,
          COUNT(*) AS events,
          COUNT(DISTINCT COALESCE(user_id::text, anonymous_id)) AS users
        FROM events
        WHERE ${whereConditions.join(' AND ')}
        GROUP BY date
        ORDER BY date ASC
      `;
    }

    const { rows } = await db.query(query, queryParams);

    const formattedData = (rows || []).map(r => {
      const dt = new Date(r.date);
      const isoStr = dt.toISOString();
      const dateOnlyStr = isoStr.split('T')[0];
      const eventCount = parseInt(r.events || r.count || 0, 10);
      const userCount = parseInt(r.users || 0, 10);
      const valStr = r.value !== undefined ? String(r.value) : (valFilter || null);

      return {
        date: dateOnlyStr,
        time: isoStr,
        value: valStr,
        events: eventCount,
        users: userCount,
        count: eventCount
      };
    });

    res.status(200).json({
      property: propFilter || null,
      value: valFilter || null,
      bucket,
      data: formattedData,
      series: formattedData,
      meta: {
        event: eventFilter || null,
        property_key: propFilter || null,
        property_value: valFilter || null,
        interval: bucket,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString()
      }
    });
  } catch (error) {
    console.error('Segmentation Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { getOverview, getTopEvents, getEventsCount, getFunnel, getRetention, getSegmentation };
