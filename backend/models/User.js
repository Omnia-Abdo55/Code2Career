const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    accountType: {
        type: String,
        enum: ['student', 'company'],
        required: true
    },

    // Student-specific fields
    fullName: { type: String },
    university: { type: String },
    major: { type: String },
    graduationYear: { type: Number },
    phone: { type: String },
    aboutYou: { type: String, maxlength: 500 },

    // Company-specific fields
    companyName: { type: String },
    businessType: { type: String },
    industryType: { type: String },
    companySize: { type: String },
    website: { type: String },
    location: { type: String },
    contactPerson: { type: String },
    description: { type: String },

    // Common fields
    recommendedTrack: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Track'
    },
    quizCompleted: {
        type: Boolean,
        default: false
    },

    createdAt: {
        type: Date,
        default: Date.now
    },
    interviewHistory: [{
        sessionId: { type: mongoose.Schema.Types.ObjectId },
        track: { type: String },
        overallScore: { type: Number },
        technicalScore: { type: Number },
        communicationScore: { type: Number },
        problemSolvingScore: { type: Number },
        confidenceScore: { type: Number },
        completedAt: { type: Date }
    }],
    lastInterviewScore: { type: Number, default: null },

    updatedAt: {
        type: Date,
        default: Date.now
    },

    isOnWorkHub: {
        type: Boolean,
        default: false
    },
    workHubUploadedAt: {
        type: Date
    },
    connectedCandidates: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],

    // Security
    isBlocked: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

// Pre-save hook to update timestamps
userSchema.pre('save', async function () {
    this.updatedAt = Date.now();
});
userSchema.methods.toJSON = function() {
    const user = this.toObject();
    delete user.password;
    delete user.__v;
    return user;
};



module.exports = mongoose.model('User', userSchema);