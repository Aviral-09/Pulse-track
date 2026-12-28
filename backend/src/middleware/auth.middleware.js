const db = require('../config/db');
const crypto = require('crypto');

const jwtSecret = process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET;
const jwksUrl = process.env.JWT_JWKS_URL || (process.env.SUPABASE_URL ? `${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json` : null);
if (process.env.NODE_ENV === 'production' && !jwtSecret && !jwksUrl) {
  throw new Error('Configure JWT_SECRET/SUPABASE_JWT_SECRET or SUPABASE_URL for JWT verification.');
}
let jwksCache = { expiresAt: 0, keys: [] };

/**
 * Helper to parse JWT payload safely without external library dependencies
 * Verifies HS256 access tokens signed by the configured auth provider.
 */
const parseJwtPayload = async (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    if (header.alg === 'HS256' && jwtSecret) {
      const expected = crypto.createHmac('sha256', jwtSecret).update(`${encodedHeader}.${encodedPayload}`).digest();
      const actual = Buffer.from(encodedSignature, 'base64url');
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
    } else if (['RS256', 'ES256'].includes(header.alg) && jwksUrl && header.kid) {
      if (Date.now() >= jwksCache.expiresAt) {
        const response = await fetch(jwksUrl, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
        if (!response.ok) return null;
        const body = await response.json();
        jwksCache = { keys: Array.isArray(body.keys) ? body.keys : [], expiresAt: Date.now() + 5 * 60 * 1000 };
      }
      const jwk = jwksCache.keys.find(key => key.kid === header.kid && (!key.alg || key.alg === header.alg) && (header.alg === 'RS256' ? key.kty === 'RSA' : key.kty === 'EC' && key.crv === 'P-256'));
      if (!jwk) return null;
      const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
      const valid = crypto.verify(header.alg === 'RS256' ? 'RSA-SHA256' : 'sha256', Buffer.from(`${encodedHeader}.${encodedPayload}`), header.alg === 'ES256' ? { key: publicKey, dsaEncoding: 'ieee-p1363' } : publicKey, Buffer.from(encodedSignature, 'base64url'));
      if (!valid) return null;
    } else {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp <= Date.now() / 1000) return null;
    if (typeof payload.nbf === 'number' && payload.nbf > Date.now() / 1000) return null;
    if (process.env.JWT_ISSUER && payload.iss !== process.env.JWT_ISSUER) return null;
    if (process.env.JWT_AUDIENCE && !(Array.isArray(payload.aud)
      ? payload.aud.includes(process.env.JWT_AUDIENCE)
      : payload.aud === process.env.JWT_AUDIENCE)) return null;
    return payload;
  } catch (err) {
    return null;
  }
};

/**
 * Authentication Middleware:
 * Rejects missing or invalid Bearer tokens with HTTP 401.
 * Attaches authenticated user identity to req.user.
 */
const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const payload = await parseJwtPayload(token);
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
    if (req.body.events.some(event => event?.project_id !== projectId)) {
      return res.status(400).json({ error: 'A batch must contain one project only' });
    }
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
