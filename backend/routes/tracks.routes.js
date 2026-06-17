const express = require('express');
const router = express.Router();
const tracksController = require('../controllers/tracks.controller');
const { optionalAuth } = require('../middleware/auth.middleware');



router.get('/courses/:courseId/lectures', optionalAuth, 
    tracksController.getLecturesByCourse);
    
router.get('/courses/:courseId', optionalAuth, 
    tracksController.getCourse);
    
router.get('/lectures/:lectureId', optionalAuth, 
    tracksController.getLectureContent);

router.get('/', optionalAuth, tracksController.getAllTracks);

router.get('/:trackId/courses', optionalAuth, 
    tracksController.getCoursesByTrack);
    
router.get('/:trackId', optionalAuth, tracksController.getTrack);

module.exports = router;