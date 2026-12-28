const db = require('../config/db');

/**
 * Project Authorization Middleware:
 * Verifies that the authenticated user (req.user) owns / has explicit access
 * to the requested project_id. Rejects cross-tenant BOLA attempts with HTTP 403.
 */
const requireProjectAccess = async (req, res, next) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Extract project_id from query, body, or route parameters
  const ids = [req.query.project_id, req.body?.project_id, req.params.projectId, req.params.id]
    .filter(value => value !== undefined && value !== null);
  if (ids.some(value => typeof value !== 'string') || new Set(ids).size > 1) {
    return res.status(400).json({ error: 'Conflicting or invalid project identifiers' });
  }
  const projectId = ids[0];

  if (!projectId) {
    return res.status(400).json({ error: 'project_id required' });
  }

  try {
    const project = await db.getProjectByIdOrKey(projectId);
    if (!project || !(await db.userOwnsProject(req.user.id, project.id))) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    req.projectId = project.id;
    next();
  } catch (err) {
    console.error('Project Authorization Error:', err);
    return res.status(500).json({ error: 'Unable to verify project access' });
  }
};

module.exports = {
  requireProjectAccess
};
