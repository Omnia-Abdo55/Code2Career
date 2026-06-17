const mongoose = require('mongoose');

const companyPreferencesSchema = new mongoose.Schema({
    companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    preferredTracks: [{
        type: String
    }],
    preferredSkills: [{
        type: String
    }],
    industry: {
        type: String
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

companyPreferencesSchema.pre('save', function () {
    this.updatedAt = Date.now();
});

module.exports = mongoose.model('CompanyPreferences', companyPreferencesSchema);
