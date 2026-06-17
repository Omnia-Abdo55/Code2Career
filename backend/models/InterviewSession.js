const mongoose = require("mongoose");

const InterviewSessionSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  track: String,
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'easy'
  },

  questions: [
    {
      questionId: String,
      question: String,
      category: String,  // 'technical' or one of the behavioral categories
      answer: String,
      score: Number
    }
  ],

  status: {
    type: String,
    enum: ['in-progress', 'completed', 'failed'],
    default: "in-progress"
  },

  finalScore: Number,

  commandLog: [
    {
      command: String,    // 'hint' | 'skip'
      questionId: String,
      penalty: Number,
      timestamp: { type: Date, default: Date.now }
    }
  ],

  evaluation: {
    overallScore: Number,
    technicalScore: Number,
    communicationScore: Number,
    problemSolvingScore: Number,
    confidenceScore: Number,
    technicalStrengths: [String],
    technicalImprovements: [String],
    behavioralStrengths: [String],
    behavioralImprovements: [String],
    recommendation: String
  }

}, { timestamps: true });

module.exports = mongoose.model("InterviewSession", InterviewSessionSchema);