const InterestQuiz = require('../models/InterestQuiz');
const User = require('../models/User');
const Track = require('../models/Track');
const { recommendTrack } = require('../services/openai.service');

/**
 * Get quiz for current user (generated during signup)
 */

async function getQuiz(req, res) {
    try {
       let quiz = await InterestQuiz.findOne({ user: req.userId });

        const { generateQuizQuestions } = require('../services/openai.service');

        // If quiz doesn't exist, generate one for the user
        if (!quiz) {
            console.log('⚠️  Quiz not found for user. Generating new quiz...');
            const user = await User.findById(req.userId);

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            try {
                // Generate questions (uses fallback if AI fails)
                const questions = await generateQuizQuestions(user.aboutYou || "General interest in technology");

                quiz = await InterestQuiz.create({
                    user: user._id,
                    questions
                });

                console.log('✅  New quiz generated successfully for user:', user._id);
            } catch (err) {
                console.error('❌ Failed to auto-generate quiz:', err);
                return res.status(500).json({ error: 'Failed to generate quiz. Please try again later.' });
            }
        }

        // Don't send answers if quiz not completed yet
        const response = {
            questions: quiz.questions,
            completed: quiz.isCompleted()
        };

        if (quiz.isCompleted()) {
            response.userAnswers = quiz.userAnswers;
            response.recommendedTrack = quiz.recommendedTrack;
            response.scores = quiz.scores;
            response.reasoning = quiz.reasoning;
        }

        res.json(response);
    } catch (error) {
        console.error('Get quiz error:', error);
        res.status(500).json({ error: 'Failed to get quiz' });
    }
}

/**
 * Submit quiz answers and get track recommendation
 */
async function submitQuiz(req, res) {
    try {
        const { answers } = req.body;

        // Validate answers  - checks against actual quiz length
        if (!Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({ error: 'Answers are required' });
}

        // Validate each answer is 0-3
        const invalidAnswers = answers.some(a => typeof a !== 'number' || a < 0 || a > 3);
        if (invalidAnswers) {
            return res.status(400).json({ error: 'Each answer must be a number between 0 and 3' });
        }

        // Get quiz and user
        let  quiz = await InterestQuiz.findOne({ user: req.userId });
        if (!quiz) {
            return res.status(404).json({ error: 'Quiz not found' });
        }

        if (quiz.isCompleted()) {
            return res.status(400).json({ error: 'Quiz already completed' });
        }

        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Get AI recommendation
        const recommendation = await recommendTrack(
            quiz.questions,
            answers,
            user.aboutYou || ''
        );

        // Find the track by name
        const track = await Track.findOne({ name: recommendation.recommendedTrack });
        if (!track) {
            return res.status(500).json({ error: 'Recommended track not found in database' });
        }

        // Update quiz
        quiz.userAnswers = answers;
        quiz.recommendedTrack = track._id;
        quiz.scores = recommendation.scores;
        quiz.reasoning = recommendation.reasoning;
        quiz.completedAt = new Date();
        await quiz.save();

        // Update user
        user.recommendedTrack = track._id;
        user.quizCompleted = true;
        await user.save();

        // Return results with populated track
        const result = await InterestQuiz.findById(quiz._id).populate('recommendedTrack');

        res.json({
            message: 'Quiz completed successfully',
            result: {
                recommendedTrack: result.recommendedTrack,
                scores: result.scores,
                reasoning: result.reasoning
            }
        });
    } catch (error) {
        console.error('Submit quiz error:', error);
        res.status(500).json({ error: 'Failed to submit quiz: ' + error.message });
    }
}

/**
 * Get quiz result for current user
 */
async function getQuizResult(req, res) {
    try {
        const quiz = await InterestQuiz.findOne({ user: req.userId })
            .populate('recommendedTrack');

        if (!quiz) {
            return res.status(404).json({ error: 'Quiz not found' });
        }

        if (!quiz.isCompleted()) {
            return res.status(400).json({ error: 'Quiz not completed yet' });
        }

        res.json({
            recommendedTrack: quiz.recommendedTrack,
            scores: quiz.scores,
            reasoning: quiz.reasoning,
            completedAt: quiz.completedAt
        });
    } catch (error) {
        console.error('Get quiz result error:', error);
        res.status(500).json({ error: 'Failed to get quiz result' });
    }
}

async function resetQuiz(req, res) {
    try {
        const quiz = await InterestQuiz.findOne({ user: req.userId });
        if (quiz) {
            quiz.userAnswers = [];
            quiz.recommendedTrack = null;
            quiz.scores = {};
            quiz.reasoning = '';
            quiz.completedAt = null;
            await quiz.save();
        }

        await User.findByIdAndUpdate(req.userId, {
            recommendedTrack: null,
            quizCompleted: false
        });

        res.json({ message: 'Quiz reset successfully' });
    } catch (error) {
        console.error('Reset quiz error:', error);
        res.status(500).json({ error: 'Failed to reset quiz' });
    }
}

module.exports = {
    getQuiz,
    submitQuiz,
    getQuizResult,
    resetQuiz
};
