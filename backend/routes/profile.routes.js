const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profile.controller');
const { authenticate } = require('../middleware/auth.middleware');

// All profile routes require authentication
router.get('/', authenticate, profileController.getProfile);
router.put('/', authenticate, profileController.updateProfile);
router.get('/notifications', authenticate, profileController.getNotifications);
router.put('/notifications/:id/read', authenticate, profileController.markNotificationRead);

module.exports = router;