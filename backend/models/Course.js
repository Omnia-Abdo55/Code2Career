const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    track: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Track',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    order: {
        type: Number,
        required: true,
        default: 0
    },
    duration: { type: String }, // e.g., "2 weeks"
    difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Beginner'
    },
    prerequisites: [{ type: String }],
    learningOutcomes: [{ type: String }],
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
courseSchema.index({ track: 1, order: 1 });

module.exports = mongoose.model('Course', courseSchema);
