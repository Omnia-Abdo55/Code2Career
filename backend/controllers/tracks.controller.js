const Track = require('../models/Track');
const Course = require('../models/Course');
const Lecture = require('../models/Lecture');
const { generateLectureContent } = require('../services/openai.service');

/**
 * Get all tracks
 */
async function getAllTracks(req, res) {
    try {
        const tracks = await Track.find().sort({ order: 1 });
        res.json({ tracks });
    } catch (error) {
        console.error('Get tracks error:', error);
        res.status(500).json({ error: 'Failed to get tracks' });
    }
}

/**
 * Get single track with courses
 */
async function getTrack(req, res) {
    try {
        const { trackId } = req.params;

        const track = await Track.findById(trackId);
        if (!track) {
            return res.status(404).json({ error: 'Track not found' });
        }

        const courses = await Course.find({ track: trackId }).sort({ order: 1 });

        res.json({
            track,
            courses
        });
    } catch (error) {
        console.error('Get track error:', error);
        res.status(500).json({ error: 'Failed to get track' });
    }
}

/**
 * Get courses for a track
 */
async function getCoursesByTrack(req, res) {
    try {
        const { trackId } = req.params;

        const courses = await Course.find({ track: trackId })
            .sort({ order: 1 })
            .populate('track');

        res.json({ courses });
    } catch (error) {
        console.error('Get courses error:', error);
        res.status(500).json({ error: 'Failed to get courses' });
    }
}

/**
 * Get single course with lectures
 */
async function getCourse(req, res) {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId).populate('track');
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        const lectures = await Lecture.find({ course: courseId }).sort({ order: 1 });

        res.json({
            course,
            lectures
        });
    } catch (error) {
        console.error('Get course error:', error);
        res.status(500).json({ error: 'Failed to get course' });
    }
}

/**
 * Get lectures for a course
 */
async function getLecturesByCourse(req, res) {
    try {
        const { courseId } = req.params;

        const lectures = await Lecture.find({ course: courseId })
            .sort({ order: 1 })
            .populate('course');

        res.json({ lectures });
    } catch (error) {
        console.error('Get lectures error:', error);
        res.status(500).json({ error: 'Failed to get lectures' });
    }
}

/**
 * Get lecture with content (generates if not cached)
 */
async function getLectureContent(req, res) {
    try {
        const { lectureId } = req.params;

        const lecture = await Lecture.findById(lectureId)
            .populate({
                path: 'course',
                populate: { path: 'track' }
            });

        if (!lecture) {
            return res.status(404).json({ error: 'Lecture not found' });
        }

        // Check if we need to generate content
        let content = lecture.generatedContent;

        if (!lecture.isContentCacheValid()) {
            try {
                // Generate new content using AI
                content = await generateLectureContent(
                    lecture.title,
                    lecture.course.title,
                    lecture.course.track.name,
                    lecture.topics
                );

                // Cache the content
                lecture.generatedContent = content;
                lecture.contentGeneratedAt = new Date();
                await lecture.save();
            } catch (aiError) {
                console.error('Failed to generate lecture content:', aiError);

                // If we have cached content, use it even if expired
                if (lecture.generatedContent) {
                    content = lecture.generatedContent;
                } else {
                    // No cached content and generation failed
                    return res.status(500).json({
                        error: 'Failed to generate lecture content. Please try again later.'
                    });
                }
            }
        }

        res.json({
            lecture: {
                id: lecture._id,
                title: lecture.title,
                duration: lecture.duration,
                topics: lecture.topics,
                keyPoints: lecture.keyPoints,
                order: lecture.order,
                course: lecture.course,
                content
            }
        });
    } catch (error) {
        console.error('Get lecture content error:', error);
        res.status(500).json({ error: 'Failed to get lecture content' });
    }
}

module.exports = {
    getAllTracks,
    getTrack,
    getCoursesByTrack,
    getCourse,
    getLecturesByCourse,
    getLectureContent
};
