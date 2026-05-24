const express = require('express');
const router = express.Router();
const db = require('../config/db');

// In-memory fallback cohorts store
const mockCohorts = [];

// GET /v1/cohorts?project_id=...
router.get('/', async (req, res) => {
  const { project_id } = req.query;
  if (!project_id) return res.status(400).json({ error: 'project_id required' });
  try {
    const { rows } = await db.query(
      'SELECT * FROM cohorts WHERE project_id = $1 ORDER BY created_at DESC',
      [project_id]
    );
    res.json(rows.length > 0 ? rows : mockCohorts.filter(c => c.project_id == project_id));
  } catch (err) {
    res.json(mockCohorts.filter(c => c.project_id == project_id));
  }
});

// POST /v1/cohorts
router.post('/', async (req, res) => {
  const { project_id, name, definition } = req.body;
  if (!project_id || !name) return res.status(400).json({ error: 'project_id and name required' });
  try {
    const { rows } = await db.query(
      'INSERT INTO cohorts (project_id, name, definition) VALUES ($1, $2, $3) RETURNING *',
      [project_id, name, JSON.stringify(definition || {})]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    const newCohort = { id: Date.now().toString(), project_id, name, definition: definition || {}, created_at: new Date().toISOString() };
    mockCohorts.push(newCohort);
    res.status(201).json(newCohort);
  }
});

// POST /v1/cohorts/preview
router.post('/preview', async (req, res) => {
  res.json({ count: 0, sample_users: [] });
});

// DELETE /v1/cohorts/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM cohorts WHERE id = $1', [id]);
  } catch (err) {
    const idx = mockCohorts.findIndex(c => c.id == id);
    if (idx !== -1) mockCohorts.splice(idx, 1);
  }
  res.json({ success: true });
});

module.exports = router;
