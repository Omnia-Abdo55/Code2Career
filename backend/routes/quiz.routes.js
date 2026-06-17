const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quiz.controller');
const { authenticate, requireAccountType } = require('../middleware/auth.middleware');

// All quiz routes require student authentication
router.get('/', authenticate, requireAccountType('student'), quizController.getQuiz);
router.post('/submit', authenticate, requireAccountType('student'), quizController.submitQuiz);
router.get('/result', authenticate, requireAccountType('student'), quizController.getQuizResult);
router.post('/reset', authenticate, requireAccountType('student'), quizController.resetQuiz);

module.exports = router;
