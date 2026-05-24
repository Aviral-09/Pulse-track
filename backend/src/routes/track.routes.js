const express = require('express');
const router = express.Router();
const { trackSingle, trackBatch } = require('../controllers/track.controller');
const { identify } = require('../controllers/identity.controller');

router.post('/', trackSingle);
router.post('/batch', trackBatch);
router.post('/identify', identify);

module.exports = router;
