const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireProjectAccess } = require('../middleware/projectAuth.middleware');
const { buildCohortQuery } = require('../utils/cohortEngine');

// All cohort routes require authentication
router.use(requireAuth);

// GET /v1/cohorts?project_id=...
router.get('/', requireProjectAccess, async (req, res) => {
  const project_id = req.projectId;
  try {
    const { rows } = await db.query(
      'SELECT * FROM cohorts WHERE project_id = $1 ORDER BY created_at DESC',
      [project_id]
    );
    res.status(200).json(rows || []);
  } catch (err) {
    console.error('Fetch Cohorts Error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// POST /v1/cohorts
router.post('/', requireProjectAccess, async (req, res) => {
  const { name, description = '', definition } = req.body; const project_id = req.projectId;
  if (!project_id || !name || !definition) {
    return res.status(400).json({ error: 'project_id, name, and definition are required' });
  }

  try {
    // Validate rules before saving
    buildCohortQuery(definition, project_id);

    const { rows } = await db.query(
      'INSERT INTO cohorts (project_id, name, description, definition) VALUES ($1, $2, $3, $4) RETURNING *',
      [project_id, name, description, JSON.stringify(definition)]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Create Cohort Error:', err);
    if (err.message && err.message.includes('required')) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// POST /v1/cohorts/preview
router.post('/preview', requireProjectAccess, async (req, res) => {
  const { definition } = req.body; const project_id = req.projectId;
  if (!project_id || !definition) {
    return res.status(400).json({ error: 'project_id and definition are required' });
  }

  try {
    const { sql, params } = buildCohortQuery(definition, project_id);

    const query = `
      WITH cohort_users AS (
        ${sql}
      )
      SELECT 
        (SELECT COUNT(*) FROM cohort_users) as count,
        ARRAY(SELECT anonymous_id FROM cohort_users ORDER BY anonymous_id ASC LIMIT 10) as sample_users
    `;

    const { rows } = await db.query(query, params);
    const row = (rows && rows[0]) || {};

    const count = parseInt(row.count || 0, 10);
    const sampleUsers = Array.isArray(row.sample_users) 
      ? row.sample_users.filter(Boolean)
      : (typeof row.sample_users === 'string' ? row.sample_users.replace(/[{}]/g, '').split(',').filter(Boolean) : []);

    res.status(200).json({
      count,
      sample_users: sampleUsers
    });
  } catch (err) {
    console.error('Cohort Preview Error:', err);
    if (err.message && (err.message.includes('required') || err.message.includes('Cohort definition'))) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// DELETE /v1/cohorts/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { rows: cohortRows } = await db.query('SELECT project_id FROM cohorts WHERE id = $1', [id]);
    const projectId = cohortRows[0]?.project_id;
    
    if (!projectId) {
      return res.status(404).json({ error: 'Cohort not found' });
    }

    const isOwner = await db.userOwnsProject(req.user.id, projectId);
    if (!isOwner) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await db.query('DELETE FROM cohorts WHERE id = $1 AND project_id = $2', [id, projectId]);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error('Delete Cohort Error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
