const mongoose = require('mongoose');

const cvSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    // Personal Info
    fullName: { type: String },
    email: { type: String },
    phone: { type: String },
    location: { type: String },
    summary: { type: String },

    // Skills
    skills: [{ type: String }],

    // Experience
    experiences: [{
        company: { type: String },
        position: { type: String },
        duration: { type: String },
        description: { type: String }
    }],

    // Education
    education: [{
        school: { type: String },
        degree: { type: String },
        year: { type: String }
    }],

    // Portfolio Projects
    projects: [{
        title: { type: String },
        description: { type: String },
        imageUrl: { type: String },
        liveUrl: { type: String },
        githubUrl: { type: String },
        technologies: [{ type: String }]
    }],

    // Selected template
    template: {
        type: String,
        enum: ['modern', 'classic', 'minimal'],
        default: 'modern'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('CV', cvSchema);