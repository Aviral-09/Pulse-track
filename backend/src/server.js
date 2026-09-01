require('dotenv').config();
const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 5000;
const SHUTDOWN_TIMEOUT_MS = parseInt(process.env.SHUTDOWN_TIMEOUT_MS, 10) || 10000;

let server = null;
let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[Pulse-Track] ${signal} received. Initiating graceful shutdown...`);

    if (app.setShuttingDown) {
        app.setShuttingDown(true);
    }

    const forceExitTimer = setTimeout(() => {
        console.error('[Pulse-Track] Forceful shutdown timeout reached. Exiting immediately.');
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExitTimer.unref();

    if (server) {
        server.close(async () => {
            console.log('[Pulse-Track] HTTP server drained and closed.');
            try {
                await db.closePool();
                console.log('[Pulse-Track] Database pool closed.');
            } catch (err) {
                console.error('[Pulse-Track] Error during DB pool shutdown:', err);
            }
            clearTimeout(forceExitTimer);
            process.exit(0);
        });
    } else {
        await db.closePool();
        clearTimeout(forceExitTimer);
        process.exit(0);
    }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

const startServer = async () => {
    try {
        await db.query('SELECT 1');
        console.log('Database connected successfully.');

        server = app.listen(PORT, () => {
            console.log(`[Pulse-Track] Production Server running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Failed to connect to the database', err);
        process.exit(1);
    }
};

startServer();
