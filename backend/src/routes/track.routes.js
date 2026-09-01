const express = require('express');
const router = express.Router();
const { trackSingle, trackBatch, deleteUserData } = require('../controllers/track.controller');
const { identify } = require('../controllers/identity.controller');
const { requireAuth, validateIngestionKey } = require('../middleware/auth.middleware');
const { requireProjectAccess } = require('../middleware/projectAuth.middleware');

// Public SDK ingestion endpoints validate project key without requiring browser session
router.post('/', validateIngestionKey, trackSingle);
router.post('/batch', validateIngestionKey, trackBatch);

// User identity stitching requires authentication and project ownership verification
router.post('/identify', requireAuth, requireProjectAccess, identify);

// Destructive user data deletion requires authentication and project ownership verification
router.delete('/user/:userId', requireAuth, requireProjectAccess, deleteUserData);

module.exports = router;
