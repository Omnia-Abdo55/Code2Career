const mongoose = require('mongoose');

const companyHireSchema = new mongoose.Schema({
    companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    hiredAt: {
        type: Date,
        default: Date.now
    },
    track: {
        type: String
    },
    candidateSnapshot: {
        fullName: { type: String },
        university: { type: String },
        recommendedTrack: { type: String },
        skills: [{ type: String }]
    }
}, {
    timestamps: true
});

// Prevent duplicate hires: same company cannot hire same candidate twice
companyHireSchema.index({ companyId: 1, candidateId: 1 }, { unique: true });

module.exports = mongoose.model('CompanyHire', companyHireSchema);
