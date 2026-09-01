const sanitizeMeta = (meta = {}) => {
  if (!meta || typeof meta !== 'object') return {};
  const clean = { ...meta };
  const sensitiveKeys = ['authorization', 'bearer', 'token', 'jwt', 'password', 'secret', 'key', 'ingestion_key', 'database_url'];
  
  for (const k of Object.keys(clean)) {
    if (sensitiveKeys.some(s => k.toLowerCase().includes(s))) {
      clean[k] = '[REDACTED]';
    }
  }
  return clean;
};

const formatLog = (level, message, meta = {}) => {
  const safeMeta = sanitizeMeta(meta);
  const logObj = {
    timestamp: new Date().toISOString(),
    level,
    service: 'pulse-track-backend',
    environment: process.env.NODE_ENV || 'development',
    message,
    ...safeMeta
  };

  return JSON.stringify(logObj);
};

const logger = {
  info: (msg, meta) => console.log(formatLog('info', msg, meta)),
  warn: (msg, meta) => console.warn(formatLog('warn', msg, meta)),
  error: (msg, meta) => console.error(formatLog('error', msg, meta)),
  debug: (msg, meta) => console.log(formatLog('debug', msg, meta))
};

module.exports = logger;
