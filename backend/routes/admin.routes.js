
const express = require('express');
const router  = express.Router();
const adminController = require('../controllers/admin.controller');
const { requireAdmin } = require('../middleware/admin.middleware');

router.post('/login', adminController.adminLogin);

router.use(requireAdmin);

router.get('/stats',           adminController.getDashboardStats);
router.get('/students',        adminController.getStudents);
router.get('/companies',       adminController.getCompanies);
router.get('/tracks',          adminController.getTracksOverview);
router.get('/interviews',      adminController.getInterviewAnalytics);
router.get('/workhub',         adminController.getWorkHubOverview);
router.put('/users/:userId',   adminController.updateUserStatus);
router.get('/recommendations',adminController.getRecommendationAnalytics);
router.get('/quiz-feedback', adminController.getQuizFeedback);
router.get(
 '/cv-analytics',
 adminController.getCVAnalytics
);
router.get(
  '/hiring',
  adminController.getHiringAnalytics
);
module.exports = router;