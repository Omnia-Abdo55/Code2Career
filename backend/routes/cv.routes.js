const express = require('express');
const router = express.Router();
const cvController = require('../controllers/cv.controller');
const { authenticate, requireAccountType } = require('../middleware/auth.middleware');

router.get('/', authenticate, cvController.getCV);
router.post('/', authenticate, cvController.saveCV);
router.post('/projects', authenticate, cvController.addProject);
router.put('/projects/:projectId', authenticate, cvController.updateProject);
router.delete('/projects/:projectId', authenticate, cvController.deleteProject);
router.post('/workhub', authenticate, requireAccountType('student'), cvController.toggleWorkHub);

module.exports = router;