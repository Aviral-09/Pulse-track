const crypto = require('crypto');

const DEFAULT_TTL_MS = (parseInt(process.env.ANALYTICS_CACHE_TTL_SECONDS, 10) || 30) * 1000;

class AnalyticsCache {
  constructor(defaultTtlMs = DEFAULT_TTL_MS) {
    this.cache = new Map();
    this.defaultTtlMs = defaultTtlMs;
  }

  generateKey(projectId, endpoint, params = {}) {
    if (!projectId) throw new Error('Cache key requires a valid project_id');
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((acc, k) => {
        if (k !== 'project_id' && typeof params[k] !== 'undefined') {
          acc[k] = params[k];
        }
        return acc;
      }, {});

    const paramStr = JSON.stringify(sortedParams);
    const hash = crypto.createHash('md5').update(paramStr).digest('hex');
    return `analytics:${projectId}:${endpoint}:${hash}`;
  }

  get(key) {
    try {
      const entry = this.cache.get(key);
      if (!entry) return null;

      if (Date.now() > entry.expiresAt) {
        this.cache.delete(key);
        return null;
      }

      return entry.value;
    } catch (err) {
      console.warn('[AnalyticsCache] Get error, falling back to DB:', err);
      return null;
    }
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    try {
      const expiresAt = Date.now() + ttlMs;
      this.cache.set(key, { value: JSON.parse(JSON.stringify(value)), expiresAt });
    } catch (err) {
      console.warn('[AnalyticsCache] Set error:', err);
    }
  }

  delete(key) {
    this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }

  invalidateProject(projectId) {
    const prefix = `analytics:${projectId}:`;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }
}

module.exports = new AnalyticsCache();
