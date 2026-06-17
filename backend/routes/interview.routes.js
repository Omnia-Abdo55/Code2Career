const express = require('express');
const router = express.Router();
const interviewController = require('../controllers/interview.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/start', authenticate, interviewController.startInterview);
router.post('/answer', authenticate, interviewController.submitAnswer);
router.post('/command', authenticate, interviewController.handleCommand);
router.get('/result/:sessionId', authenticate, interviewController.getResult);
router.get('/history', authenticate, interviewController.getHistory);
router.get('/history/:sessionId', authenticate, interviewController.getSessionDetail);

module.exports = router;