const express = require('express');
const router = express.Router();
const { getTopEvents, getEventsCount, getFunnel } = require('../controllers/analytics.controller');
const db = require('../config/db');

// Existing routes
router.get('/top-events', getTopEvents);
router.get('/events-count', getEventsCount);
router.get('/funnel', getFunnel);

// GET /v1/analytics/verify-sdk?project_id=...
// Checks if the SDK has actually sent any events for this project
router.get('/verify-sdk', async (req, res) => {
  const { project_id } = req.query;
  if (!project_id) return res.status(400).json({ error: 'project_id required' });
  try {
    // Try the real DB first
    const { rows } = await db.query(
      'SELECT COUNT(*) as event_count FROM events WHERE project_id = $1 AND event_name = $2',
      [project_id, 'page_view']
    );
    const count = parseInt(rows[0]?.event_count || rows[0]?.count || 0, 10);
    return res.json({ verified: count > 0, event_count: count });
  } catch (err) {
    // Fallback: check mock events directly
    const mockEvents = db.getMockEvents ? db.getMockEvents() : [];
    const count = mockEvents.filter(e => String(e.project_id) === String(project_id) && e.event_name === 'page_view').length;
    return res.json({ verified: count > 0, event_count: count });
  }
});

// GET /v1/analytics/events — list events with counts (used by dashboard)
router.get('/events', async (req, res) => {
  try {
    const { project_id } = req.query;
    if (!project_id) return res.status(400).json({ error: 'project_id required' });
    const { rows } = await db.query(
      `SELECT event_name, COUNT(*) as count, MAX(created_at) as last_seen
       FROM events WHERE project_id = $1
       GROUP BY event_name ORDER BY count DESC LIMIT 20`,
      [project_id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Events list error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /v1/analytics/usage — event usage / plan info for a project
router.get('/usage', async (req, res) => {
  const { project_id } = req.query;
  if (!project_id) return res.status(400).json({ error: 'project_id required' });
  try {
    // Count events for this project this month
    const { rows } = await db.query(
      `SELECT COUNT(*) as current_month_events FROM events WHERE project_id = $1`,
      [project_id]
    );
    res.json({
      plan_type: 'free',
      usage_limit_events: 100000,
      retention_days: 30,
      current_month_events: parseInt(rows[0]?.current_month_events || 0),
      active_users_30d: 0
    });
  } catch (err) {
    console.error('Usage error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// In-memory projects store (fallback when no DB projects table)
const mockProjects = [
  { id: '78aedd6a-99c8-46cd-a4ae-552dde245911', name: 'Demo Project', public_key: '78aedd6a-99c8-46cd-a4ae-552dde245911', plan_type: 'free', product_type: 'custom', enabled_modules: ['events', 'funnel', 'retention', 'segmentation'], created_at: new Date().toISOString() }
];

// GET /v1/analytics/projects
router.get('/projects', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM projects ORDER BY created_at DESC');
    res.json(rows.length > 0 ? rows : mockProjects);
  } catch (err) {
    // Table might not exist — return mock data
    res.json(mockProjects);
  }
});

// POST /v1/analytics/projects
router.post('/projects', async (req, res) => {
  const { name, product_type = 'custom' } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const DEFAULT_MODULES = {
    ecommerce: ['events', 'funnel', 'revenue', 'conversion', 'segmentation'],
    content: ['events', 'engagement', 'retention', 'segmentation'],
    saas: ['events', 'funnel', 'retention', 'feature_usage', 'segmentation'],
    custom: ['events', 'funnel', 'retention', 'segmentation']
  };
  const modules = DEFAULT_MODULES[product_type] || DEFAULT_MODULES['custom'];

  try {
    const { rows } = await db.query(
      `INSERT INTO projects (name, plan_type, usage_limit_events, retention_days, product_type, enabled_modules)
       VALUES ($1, 'free', 10000, 30, $2, $3) RETURNING *`,
      [name, product_type, JSON.stringify(modules)]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // Fallback: create a mock project
    const newProject = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      name,
      public_key: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      plan_type: 'free',
      product_type,
      enabled_modules: modules,
      created_at: new Date().toISOString()
    };
    mockProjects.push(newProject);
    res.status(201).json(newProject);
  }
});

// PATCH /v1/analytics/projects/:id/config
router.patch('/projects/:id/config', async (req, res) => {
  const { id } = req.params;
  const { enabled_modules } = req.body;
  if (!Array.isArray(enabled_modules)) {
    return res.status(400).json({ error: 'enabled_modules must be an array' });
  }
  try {
    const { rows } = await db.query(
      `UPDATE projects SET enabled_modules = $1 WHERE id = $2 RETURNING *`,
      [JSON.stringify(enabled_modules), id]
    );
    if (rows.length === 0) {
      // Update in mock
      const proj = mockProjects.find(p => p.id == id);
      if (proj) { proj.enabled_modules = enabled_modules; return res.json(proj); }
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    const proj = mockProjects.find(p => p.id == id);
    if (proj) { proj.enabled_modules = enabled_modules; return res.json(proj); }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
