const express = require('express');
const { z } = require('zod');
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
  const project_id = req.projectId;
  try {
    const { rows } = await db.query(
      'SELECT COUNT(*) as event_count FROM events WHERE project_id = $1 AND event_name = $2',
      [project_id, 'page_view']
    );
    const count = parseInt(rows[0]?.event_count || rows[0]?.count || 0, 10);
    return res.json({ verified: count > 0, event_count: count });
  } catch (err) {
    console.error('SDK verification error:', err);
    return res.status(500).json({ error: 'Unable to verify SDK events' });
  }
});

// GET /v1/analytics/events — list events with counts
router.get('/events', requireProjectAccess, async (req, res) => {
  try {
    const project_id = req.projectId;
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
  const project_id = req.projectId;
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
      'SELECT * FROM projects WHERE owner_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Project list error:', err);
    res.status(500).json({ error: 'Unable to list projects' });
  }
});

// POST /v1/analytics/projects — create project associated with req.user.id
router.post('/projects', async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(1).max(120),
    product_type: z.enum(['ecommerce', 'content', 'saas', 'custom']).default('custom')
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project details', details: parsed.error.issues });
  const { name, product_type } = parsed.data;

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
    console.error('Project creation error:', err);
    res.status(500).json({ error: 'Unable to create project' });
  }
});

// PATCH /v1/analytics/projects/:id/config — update project config (requires project ownership)
router.patch('/projects/:id/config', requireProjectAccess, async (req, res) => {
  const { id } = req.params;
  const { enabled_modules } = req.body;
  const moduleNames = new Set(['events', 'funnel', 'revenue', 'conversion', 'segmentation', 'engagement', 'retention', 'feature_usage']);
  if (!Array.isArray(enabled_modules) || enabled_modules.some(module => typeof module !== 'string' || !moduleNames.has(module))) {
    return res.status(400).json({ error: 'enabled_modules must contain supported module names' });
  }
  try {
    const { rows } = await db.query(
      `UPDATE projects SET enabled_modules = $1 WHERE id = $2 AND owner_id = $3 RETURNING *`,
      [JSON.stringify(enabled_modules), id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('Project config update error:', err);
    res.status(500).json({ error: 'Unable to update project configuration' });
  }
});

module.exports = router;
