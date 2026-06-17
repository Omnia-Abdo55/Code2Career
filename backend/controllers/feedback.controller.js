const QuizFeedback = require('../models/QuizFeedback');
const InterestQuiz = require('../models/InterestQuiz');

/**
 * Submit quiz feedback (student only, after completing quiz)
 */
async function submitFeedback(req, res) {
    try {
        const { questionRelevance, trackAccuracy, comment } = req.body;

        if (!questionRelevance || !trackAccuracy) {
            return res.status(400).json({ error: 'Both ratings are required' });
        }

        const qr = Number(questionRelevance);
        const ta = Number(trackAccuracy);

        if (qr < 1 || qr > 5 || ta < 1 || ta > 5) {
            return res.status(400).json({ error: 'Ratings must be between 1 and 5' });
        }

        if (comment && comment.length > 500) {
            return res.status(400).json({ error: 'Comment must be under 500 characters' });
        }

        // Check user has completed a quiz
        const quiz = await InterestQuiz.findOne({ user: req.userId });
        if (!quiz || !quiz.isCompleted()) {
            return res.status(400).json({ error: 'You must complete the quiz before giving feedback' });
        }

        // Check if already submitted
        const existing = await QuizFeedback.findOne({ user: req.userId });
        if (existing) {
            return res.status(400).json({ error: 'You have already submitted feedback' });
        }

        const feedback = await QuizFeedback.create({
            user: req.userId,
            quiz: quiz._id,
            questionRelevance: qr,
            trackAccuracy: ta,
            comment: comment || ''
        });

        res.status(201).json({
            message: 'Feedback submitted successfully',
            feedback: {
                questionRelevance: feedback.questionRelevance,
                trackAccuracy: feedback.trackAccuracy,
                comment: feedback.comment
            }
        });
    } catch (error) {
        console.error('Submit feedback error:', error);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
}

/**
 * Check if current user has submitted feedback
 */
async function getMyFeedback(req, res) {
    try {
        const feedback = await QuizFeedback.findOne({ user: req.userId });
        res.json({
            submitted: !!feedback,
            feedback: feedback ? {
                questionRelevance: feedback.questionRelevance,
                trackAccuracy: feedback.trackAccuracy,
                comment: feedback.comment,
                createdAt: feedback.createdAt
            } : null
        });
    } catch (error) {
        console.error('Get feedback error:', error);
        res.status(500).json({ error: 'Failed to get feedback' });
    }
}

module.exports = {
    submitFeedback,
    getMyFeedback
};
