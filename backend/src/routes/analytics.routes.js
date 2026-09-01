const express = require('express');
const router = express.Router();
const { getOverview, getTopEvents, getEventsCount, getFunnel, getRetention, getSegmentation } = require('../controllers/analytics.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireProjectAccess } = require('../middleware/projectAuth.middleware');
const db = require('../config/db');

// All analytics routes require authentication
router.use(requireAuth);

// GET /v1/analytics/overview?project_id=...
router.get('/overview', requireProjectAccess, getOverview);

// GET /v1/analytics/top-events?project_id=...
router.get('/top-events', requireProjectAccess, getTopEvents);

// GET /v1/analytics/events-count?project_id=...
router.get('/events-count', requireProjectAccess, getEventsCount);

// GET /v1/analytics/funnel?project_id=...
router.get('/funnel', requireProjectAccess, getFunnel);

// GET /v1/analytics/retention?project_id=...
router.get('/retention', requireProjectAccess, getRetention);

// GET /v1/analytics/segmentation?project_id=...
router.get('/segmentation', requireProjectAccess, getSegmentation);

// GET /v1/analytics/verify-sdk?project_id=...
router.get('/verify-sdk', requireProjectAccess, async (req, res) => {
  const { project_id } = req.query;
  try {
    const { rows } = await db.query(
      'SELECT COUNT(*) as event_count FROM events WHERE project_id = $1 AND event_name = $2',
      [project_id, 'page_view']
    );
    const count = parseInt(rows[0]?.event_count || rows[0]?.count || 0, 10);
    return res.json({ verified: count > 0, event_count: count });
  } catch (err) {
    const mockEvents = db.getMockEvents ? db.getMockEvents() : [];
    const count = mockEvents.filter(e => String(e.project_id) === String(project_id) && e.event_name === 'page_view').length;
    return res.json({ verified: count > 0, event_count: count });
  }
});

// GET /v1/analytics/events — list events with counts
router.get('/events', requireProjectAccess, async (req, res) => {
  try {
    const { project_id } = req.query;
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
router.get('/usage', requireProjectAccess, async (req, res) => {
  const { project_id } = req.query;
  try {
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

// GET /v1/analytics/projects — list projects owned by the authenticated user
router.get('/projects', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM projects WHERE owner_id = $1 OR owner_id IS NULL ORDER BY created_at DESC',
      [req.user.id]
    );
    const mockProjects = db.getMockProjects ? db.getMockProjects() : [];
    const filteredMock = mockProjects.filter(p => !p.owner_id || String(p.owner_id) === String(req.user.id));
    res.json(rows.length > 0 ? rows : filteredMock);
  } catch (err) {
    const mockProjects = db.getMockProjects ? db.getMockProjects() : [];
    const filteredMock = mockProjects.filter(p => !p.owner_id || String(p.owner_id) === String(req.user.id));
    res.json(filteredMock);
  }
});

// POST /v1/analytics/projects — create project associated with req.user.id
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
      `INSERT INTO projects (name, owner_id, plan_type, usage_limit_events, retention_days, product_type, enabled_modules)
       VALUES ($1, $2, 'free', 10000, 30, $3, $4) RETURNING *`,
      [name, req.user.id, product_type, JSON.stringify(modules)]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    const mockProjects = db.getMockProjects ? db.getMockProjects() : [];
    const newProject = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      name,
      owner_id: req.user.id,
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

// PATCH /v1/analytics/projects/:id/config — update project config (requires project ownership)
router.patch('/projects/:id/config', requireProjectAccess, async (req, res) => {
  const { id } = req.params;
  const { enabled_modules } = req.body;
  if (!Array.isArray(enabled_modules)) {
    return res.status(400).json({ error: 'enabled_modules must be an array' });
  }
  try {
    const { rows } = await db.query(
      `UPDATE projects SET enabled_modules = $1 WHERE id = $2 AND (owner_id = $3 OR owner_id IS NULL) RETURNING *`,
      [JSON.stringify(enabled_modules), id, req.user.id]
    );
    const mockProjects = db.getMockProjects ? db.getMockProjects() : [];
    if (rows.length === 0) {
      const proj = mockProjects.find(p => String(p.id) === String(id) && (!p.owner_id || String(p.owner_id) === String(req.user.id)));
      if (proj) { proj.enabled_modules = enabled_modules; return res.json(proj); }
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    const mockProjects = db.getMockProjects ? db.getMockProjects() : [];
    const proj = mockProjects.find(p => String(p.id) === String(id) && (!p.owner_id || String(p.owner_id) === String(req.user.id)));
    if (proj) { proj.enabled_modules = enabled_modules; return res.json(proj); }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
