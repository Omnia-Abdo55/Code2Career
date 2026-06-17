const mongoose = require('mongoose');

const interestQuizSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true // Each user can only have one quiz
        // unique: true already creates an index automatically
        // so we do NOT need interestQuizSchema.index({ user: 1 }) below
    },

    // Generated questions from GPT based on "aboutYou" text
    questions: [{
        question: { type: String, required: true },
        options: [{ type: String, required: true }]
    }],

    // User's answers (index of selected option for each question)
    userAnswers: [{ type: Number }],

    // Recommended track after quiz completion
    recommendedTrack: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Track'
    },

    // Scores for each track (0-100)
    scores: {
        softwareEngineering: { type: Number, min: 0, max: 100 },
        devops: { type: Number, min: 0, max: 100 },
        cybersecurity: { type: Number, min: 0, max: 100 },
        aiml: { type: Number, min: 0, max: 100 },
        dataScienceAnalytics: { type: Number, min: 0, max: 100 },
        cloudInfrastructure: { type: Number, min: 0, max: 100 },
        mobileAppDevelopment: { type: Number, min: 0, max: 100 },
        productManagement: { type: Number, min: 0, max: 100 },
        qualityAssurance: { type: Number, min: 0, max: 100 },
        dataEngineering: { type: Number, min: 0, max: 100 }
    },

    // AI reasoning for the recommendation
    reasoning: { type: String },

    completedAt: { type: Date },

}, {
    timestamps: true
});

// ✅ REMOVED: interestQuizSchema.index({ user: 1 })
// Reason: unique:true above already creates this index
// Having both causes the "Duplicate schema index" warning

// ✅ FIXED: isCompleted now checks against actual question count
// Old version checked for exactly 10 which broke when AI generated different amounts
interestQuizSchema.methods.isCompleted = function () {
    // Quiz is complete when:
    // 1. There are questions
    // 2. User answered all of them
    // 3. completedAt date is set
    if (!this.questions || this.questions.length === 0) {
        return false;
    }

    if (!this.userAnswers || this.userAnswers.length === 0) {
        return false;
    }

    if (this.userAnswers.length !== this.questions.length) {
        return false;
    }

    if (!this.completedAt) {
        return false;
    }

    return true;
};

module.exports = mongoose.model('InterestQuiz', interestQuizSchema);