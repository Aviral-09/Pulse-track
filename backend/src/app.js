const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const db = require('./config/db');
const logger = require('./utils/logger');
const metrics = require('./utils/metrics');

const trackRoutes = require('./routes/track.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const identityRoutes = require('./routes/identity.routes');
const cohortsRoutes = require('./routes/cohorts.routes');

const app = express();
app.disable('x-powered-by');

// Security & Abuse Protection
const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 1000, 
    message: { error: 'Too many requests, please try again later.' }
});

// Middleware
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
app.use(cors({
    origin(origin, callback) {
        if (!origin || process.env.NODE_ENV !== 'production' || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin is not allowed by CORS'));
    }
}));
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});
app.use(express.json({ limit: '64kb' }));
app.use(apiLimiter);

// Request Correlation ID & Request Logging Middleware
app.use((req, res, next) => {
    const rawReqId = req.headers['x-request-id'];
    req.id = (rawReqId && typeof rawReqId === 'string' && rawReqId.length <= 64) 
        ? rawReqId 
        : crypto.randomUUID();
    res.setHeader('X-Request-ID', req.id);

    metrics.inc('http_requests_total');
    const startTime = Date.now();

    res.on('finish', () => {
        const duration_ms = Date.now() - startTime;
        if (res.statusCode >= 400) {
            metrics.inc('http_errors_total');
        }
        logger.info('HTTP Request', {
            request_id: req.id,
            method: req.method,
            route: req.path,
            status: res.statusCode,
            duration_ms
        });
    });

    next();
});

// Strip /api prefix if it exists (for Vercel routing)
app.use((req, res, next) => {
    if (req.url.startsWith('/api/') || req.url === '/api') {
        req.url = req.url.slice(4);
    }
    next();
});

// Routes
app.use('/v1/track', trackRoutes);
app.use('/v1/analytics', analyticsRoutes);
app.use('/v1/identity', identityRoutes);
app.use('/v1/cohorts', cohortsRoutes);

let isShuttingDown = false;

app.setShuttingDown = (val = true) => {
    isShuttingDown = val;
};
app.getIsShuttingDown = () => isShuttingDown;

// Liveness Check: Answers if Node.js process is alive
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Readiness Check: Answers if database is reachable for database-backed requests
app.get('/ready', async (req, res) => {
    if (isShuttingDown) {
        return res.status(503).json({ status: 'unavailable', db: 'shutting_down' });
    }
    try {
        await db.query('SELECT 1');
        res.status(200).json({ status: 'ready', db: 'ok' });
    } catch (err) {
        logger.error('[Readiness Probe Failed]', { error: err.message, request_id: req.id });
        res.status(503).json({ status: 'unavailable', db: 'error' });
    }
});

// Prometheus Metrics Endpoint
app.get('/metrics', (req, res) => {
    res.setHeader('Content-Type', 'text/plain');
    res.status(200).send(metrics.toPrometheusFormat());
});

// Sanitized Error handling middleware (hides raw PostgreSQL errors, hostnames, and credentials from clients)
app.use((err, req, res, next) => {
    logger.error('[Server Error]', { error: err.message, stack: err.stack, request_id: req.id });
    
    if (err.name === 'ZodError') {
        return res.status(400).json({ error: 'Validation Error', details: err.errors, request_id: req.id });
    }
    
    const statusCode = err.status || err.statusCode || 500;
    res.status(statusCode).json({ 
        error: 'Internal Server Error', 
        message: 'Unable to complete request',
        request_id: req.id
    });
});

module.exports = app;
