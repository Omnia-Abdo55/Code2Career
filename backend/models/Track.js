const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
        // Removed enum restriction - now accepts any track name
    },
    slug: {
        type: String,
        required: true,
        unique: true
    },
    description: {
        type: String,
        required: true
    },
    icon: { type: String },
    color: { type: String },
    difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Beginner'
    },
    estimatedDuration: { type: String }, // e.g., "6 months"
    skillsGained: [{ type: String }],
    careerOpportunities: [{ type: String }],
    averageSalary: { type: String },
    order: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Track', trackSchema);
