const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    order: {
        type: Number,
        required: true,
        default: 0
    },
    duration: { type: String }, // e.g., "45 minutes"

    // Content is generated dynamically via GPT API
    // We cache it for performance
    generatedContent: { type: String },
    contentGeneratedAt: { type: Date },
    contentCacheDuration: {
        type: Number,
        default: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
    },

    topics: [{ type: String }], // Topics to cover in this lecture
    keyPoints: [{ type: String }],

    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
lectureSchema.index({ course: 1, order: 1 });

// Method to check if cached content is still valid
lectureSchema.methods.isContentCacheValid = function () {
    if (!this.generatedContent || !this.contentGeneratedAt) {
        return false;
    }

    const cacheExpiry = new Date(this.contentGeneratedAt.getTime() + this.contentCacheDuration);
    return new Date() < cacheExpiry;
};

module.exports = mongoose.model('Lecture', lectureSchema);
