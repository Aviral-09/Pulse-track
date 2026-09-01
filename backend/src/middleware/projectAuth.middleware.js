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
  const projectId = 
    req.query.project_id || 
    req.body.project_id || 
    req.params.projectId || 
    req.params.id;

  if (!projectId) {
    return res.status(400).json({ error: 'project_id required' });
  }

  try {
    const isOwner = await db.userOwnsProject(req.user.id, projectId);
    if (!isOwner) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    req.projectId = projectId;
    next();
  } catch (err) {
    console.error('Project Authorization Error:', err);
    return res.status(403).json({ error: 'Forbidden' });
  }
};

module.exports = {
  requireProjectAccess
};
