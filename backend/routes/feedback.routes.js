const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedback.controller');
const { authenticate, requireAccountType } = require('../middleware/auth.middleware');

router.post('/', authenticate, requireAccountType('student'), feedbackController.submitFeedback);
router.get('/', authenticate, requireAccountType('student'), feedbackController.getMyFeedback);

module.exports = router;
