const mongoose = require('mongoose');

const quizFeedbackSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    quiz: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterestQuiz',
        required: true
    },
    questionRelevance: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    trackAccuracy: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: {
        type: String,
        maxlength: 500,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('QuizFeedback', quizFeedbackSchema);
