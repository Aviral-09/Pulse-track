const express = require('express');
const router = express.Router();
const { identify } = require('../controllers/identity.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireProjectAccess } = require('../middleware/projectAuth.middleware');

// Identity stitching requires authentication and project ownership verification
router.post('/identify', requireAuth, requireProjectAccess, identify);

module.exports = router;
