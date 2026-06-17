const express = require('express');
const router = express.Router();
const { authenticate, requireAccountType } = require('../middleware/auth.middleware');
const { getRecommendations } = require('../controllers/recommendations.controller.js');

router.get('/candidates', authenticate, requireAccountType('company'), getRecommendations);

module.exports = router;