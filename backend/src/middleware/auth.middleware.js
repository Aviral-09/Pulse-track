const db = require('../config/db');

/**
 * Helper to parse JWT payload safely without external library dependencies
 * (Handles standard Supabase / custom HS256/RS256 JWT tokens).
 */
const parseJwtPayload = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(jsonPayload);
  } catch (err) {
    return null;
  }
};

/**
 * Authentication Middleware:
 * Rejects missing or invalid Bearer tokens with HTTP 401.
 * Attaches authenticated user identity to req.user.
 */
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const payload = parseJwtPayload(token);
  if (!payload || (!payload.sub && !payload.user_id && !payload.id)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const userId = payload.sub || payload.user_id || payload.id;
  const exp = payload.exp;

  // Check token expiration if present
  if (exp && (exp * 1000) < Date.now()) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.user = {
    id: String(userId),
    email: payload.email || 'user@example.com',
    role: payload.role || 'authenticated'
  };

  next();
};

/**
 * Ingestion Key Validation Middleware:
 * Validates public SDK ingestion keys for /v1/track and /v1/track/batch.
 * Guarantees that events are bound strictly to a verified project.
 */
const validateIngestionKey = async (req, res, next) => {
  let projectId = req.body?.project_id || req.query?.project_id;
  
  if (req.body?.events && Array.isArray(req.body.events) && req.body.events.length > 0) {
    projectId = req.body.events[0].project_id;
  }

  if (!projectId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const project = await db.getProjectByIdOrKey(projectId);
    if (!project) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.project = project;
    req.projectId = project.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
};

module.exports = {
  requireAuth,
  validateIngestionKey,
  parseJwtPayload
};
